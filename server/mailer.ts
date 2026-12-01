import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import tls from "node:tls";

const DATA_DIR = path.resolve(process.cwd(), ".data");
const DEV_MAIL_LOG = path.join(DATA_DIR, "dev-mail.log");

export interface SendMailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface SendMailResult {
  deliveredVia: "resend" | "smtp" | "dev_log";
}

function encodeBase64(input: string): string {
  return Buffer.from(input, "utf8").toString("base64");
}

async function sendViaRawSmtp(opts: SendMailOptions): Promise<void> {
  const host = process.env.SMTP_HOST || "";
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER || "";
  const pass = process.env.SMTP_PASS || "";
  const fromRaw = process.env.EMAIL_FROM || user || "no-reply@mindora.edu";
  const fromEmail = fromRaw.match(/<([^>]+)>/)?.[1] || fromRaw;

  await new Promise<void>((resolve, reject) => {
    const useImplicitTls = port === 465;
    let socket: net.Socket | tls.TLSSocket = useImplicitTls
      ? tls.connect({ host, port, servername: host })
      : net.createConnection({ host, port });

    let buffer = "";
    let step = 0;

    const cleanup = () => {
      socket.removeAllListeners();
      socket.end();
    };

    const sendLine = (line: string) => {
      socket.write(`${line}\r\n`);
    };

    const handleResponse = (code: number, msg: string) => {
      if (code >= 400) {
        cleanup();
        reject(new Error(`SMTP error ${code}: ${msg.trim()}`));
        return;
      }
      if (step === 0 && code === 220) {
        step = 1;
        sendLine("EHLO mindora.local");
      } else if (step === 1 && code === 250) {
        if (!useImplicitTls && msg.includes("STARTTLS") && !(socket instanceof tls.TLSSocket)) {
          step = 2;
          sendLine("STARTTLS");
        } else {
          step = 3;
          sendLine("AUTH LOGIN");
        }
      } else if (step === 2 && code === 220) {
        const plain = socket as net.Socket;
        const upgraded = tls.connect({ socket: plain, servername: host }, () => {
          step = 3;
          sendLine("EHLO mindora.local");
        });
        socket = upgraded;
        bindSocket(upgraded);
      } else if (step === 3 && code === 250) {
        step = 4;
        sendLine("AUTH LOGIN");
      } else if (step === 3 && code === 334) {
        step = 5;
        sendLine(encodeBase64(user));
      } else if (step === 4 && code === 334) {
        step = 5;
        sendLine(encodeBase64(user));
      } else if (step === 5 && code === 334) {
        step = 6;
        sendLine(encodeBase64(pass));
      } else if (step === 6 && code === 235) {
        step = 7;
        sendLine(`MAIL FROM:<${fromEmail}>`);
      } else if (step === 7 && code === 250) {
        step = 8;
        sendLine(`RCPT TO:<${opts.to}>`);
      } else if (step === 8 && (code === 250 || code === 251)) {
        step = 9;
        sendLine("DATA");
      } else if (step === 9 && code === 354) {
        step = 10;
        const payload = [
          `From: ${fromRaw}`,
          `To: ${opts.to}`,
          `Subject: ${opts.subject}`,
          "MIME-Version: 1.0",
          'Content-Type: text/plain; charset="UTF-8"',
          "",
          opts.text,
          ".",
        ].join("\r\n");
        sendLine(payload);
      } else if (step === 10 && code === 250) {
        step = 11;
        sendLine("QUIT");
        cleanup();
        resolve();
      }
    };

    const bindSocket = (s: net.Socket | tls.TLSSocket) => {
      s.setTimeout(12000);
      s.on("timeout", () => {
        cleanup();
        reject(new Error("SMTP connection timed out"));
      });
      s.on("error", (err) => {
        cleanup();
        reject(err);
      });
      s.on("data", (chunk) => {
        buffer += chunk.toString("utf8");
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || "";
        const full = lines.join("\n");
        const last = lines[lines.length - 1];
        if (last && /^\d{3} /.test(last)) {
          const code = Number(last.slice(0, 3));
          handleResponse(code, full);
        }
      });
    };

    bindSocket(socket);
  });
}

export async function sendEmail(opts: SendMailOptions): Promise<SendMailResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "MINDORA <onboarding@resend.dev>";

  if (resendKey) {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [opts.to],
        subject: opts.subject,
        text: opts.text,
        html: opts.html,
      }),
    });
    if (!resp.ok) {
      const errText = await resp.text().catch(() => resp.statusText);
      throw new Error(`Resend delivery failed (${resp.status}): ${errText}`);
    }
    return { deliveredVia: "resend" };
  }

  if (process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()) {
    await sendViaRawSmtp(opts);
    return { deliveredVia: "smtp" };
  }

  // Development fallback: log ONLY server-side (never returned in HTTP JSON or exposed to client)
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const logEntry = `[${new Date().toISOString()}] TO=${opts.to} | SUBJECT="${opts.subject}" | BODY=${JSON.stringify(opts.text)}\n`;
  fs.appendFileSync(DEV_MAIL_LOG, logEntry, "utf8");
  console.info(`[MAILER][DEV_LOG] Dispatched email to ${opts.to} (${opts.subject})`);
  return { deliveredVia: "dev_log" };
}
