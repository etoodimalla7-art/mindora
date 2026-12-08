export interface ReconnectingSocketOptions {
  url: string;
  onMessage: (event: MessageEvent) => void;
  onStatusChange?: (connected: boolean) => void;
  onReconnect?: () => void;
  onOpen?: (ws: WebSocket) => void;
}

export interface ReconnectingSocketHandle {
  send: (payload: unknown) => void;
  close: () => void;
}

/**
 * Exponential-backoff WebSocket wrapper for unstable mobile / Render networks.
 * Automatically triggers REST catch-up synchronization via `onReconnect` after disconnects.
 */
export function createReconnectingSocket(
  options: ReconnectingSocketOptions
): ReconnectingSocketHandle {
  let ws: WebSocket | null = null;
  let disposed = false;
  let attempt = 0;
  let hasOpenedOnce = false;
  let retryTimer: number | null = null;

  const scheduleReconnect = () => {
    if (disposed || retryTimer !== null) return;
    const delayMs = Math.min(15_000, 1000 * Math.pow(2, attempt));
    attempt = Math.min(attempt + 1, 5);
    retryTimer = window.setTimeout(() => {
      retryTimer = null;
      connect();
    }, delayMs);
  };

  const connect = () => {
    if (disposed) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      scheduleReconnect();
      return;
    }
    try {
      const socket = new WebSocket(options.url);
      ws = socket;

      socket.onopen = () => {
        if (disposed) {
          socket.close();
          return;
        }
        const wasReconnect = hasOpenedOnce;
        hasOpenedOnce = true;
        attempt = 0;
        options.onStatusChange?.(true);
        options.onOpen?.(socket);
        if (wasReconnect) {
          options.onReconnect?.();
        }
      };

      socket.onmessage = (ev) => {
        if (!disposed) {
          options.onMessage(ev);
        }
      };

      socket.onerror = () => {
        options.onStatusChange?.(false);
      };

      socket.onclose = () => {
        options.onStatusChange?.(false);
        if (ws === socket) {
          ws = null;
        }
        if (!disposed) {
          scheduleReconnect();
        }
      };
    } catch {
      options.onStatusChange?.(false);
      scheduleReconnect();
    }
  };

  const onOnline = () => {
    if (disposed) return;
    if (!ws || ws.readyState === WebSocket.CLOSED) {
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
        retryTimer = null;
      }
      attempt = 0;
      connect();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("online", onOnline);
  }

  connect();

  return {
    send: (payload: unknown) => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(typeof payload === "string" ? payload : JSON.stringify(payload));
      }
    },
    close: () => {
      disposed = true;
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
        retryTimer = null;
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("online", onOnline);
      }
      if (ws) {
        try {
          ws.close();
        } catch {
          // Ignore close error
        }
        ws = null;
      }
    },
  };
}
