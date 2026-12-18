import React from "react";

export function formatPresenceLabel(
  isOnline: boolean | undefined,
  lastSeenAt: string | undefined,
  isFr: boolean
): string {
  if (isOnline) {
    return isFr ? "En ligne" : "Online";
  }
  if (!lastSeenAt) {
    return isFr ? "Hors ligne" : "Offline";
  }
  const ms = Date.parse(lastSeenAt);
  if (!Number.isFinite(ms)) {
    return isFr ? "Hors ligne" : "Offline";
  }
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60_000));
  if (diffMin < 1) {
    return isFr ? "Vu à l'instant" : "Last seen just now";
  }
  if (diffMin < 60) {
    return isFr ? `Vu il y a ${diffMin} min` : `Last seen ${diffMin}m ago`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return isFr ? `Vu il y a ${diffHours} h` : `Last seen ${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) {
    return isFr ? "Vu hier" : "Last seen yesterday";
  }
  return isFr ? `Vu il y a ${diffDays} j` : `Last seen ${diffDays}d ago`;
}

interface PresenceDotProps {
  isOnline?: boolean;
  className?: string;
}

export const PresenceDot: React.FC<PresenceDotProps> = ({ isOnline, className = "" }) => (
  <span
    aria-label={isOnline ? "Online" : "Offline"}
    className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white dark:ring-[#131824] ${
      isOnline ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
    } ${className}`}
  />
);
