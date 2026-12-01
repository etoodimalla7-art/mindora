import type { Request } from "express";

export interface ParsedMultipartFile {
  fieldName: string;
  filename: string;
  mimeType: string;
  buffer: Buffer;
}

export interface ParsedMultipartForm {
  fields: Record<string, string>;
  files: Record<string, ParsedMultipartFile>;
}

function readRawBody(req: Request, maxBytes: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let aborted = false;

    req.on("data", (chunk: Buffer) => {
      if (aborted) return;
      total += chunk.length;
      if (total > maxBytes) {
        aborted = true;
        reject(new Error(`Upload exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB).`));
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      if (!aborted) {
        resolve(Buffer.concat(chunks));
      }
    });

    req.on("error", (err) => {
      if (!aborted) reject(err);
    });
  });
}

export async function parseMultipartRequest(
  req: Request,
  maxBytes: number = 12 * 1024 * 1024
): Promise<ParsedMultipartForm> {
  const contentType = String(req.headers["content-type"] || "");
  const boundaryMatch = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentType);
  if (!boundaryMatch) {
    throw new Error("Missing multipart/form-data boundary.");
  }
  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const raw = await readRawBody(req, maxBytes);

  const boundaryBuf = Buffer.from(`--${boundary}`, "latin1");
  const fields: Record<string, string> = {};
  const files: Record<string, ParsedMultipartFile> = {};

  let offset = raw.indexOf(boundaryBuf);
  while (offset !== -1) {
    const partStart = offset + boundaryBuf.length;
    if (raw.subarray(partStart, partStart + 2).toString("latin1") === "--") {
      break;
    }

    const afterBoundary =
      raw.subarray(partStart, partStart + 2).toString("latin1") === "\r\n"
        ? partStart + 2
        : raw[partStart] === 0x0a
          ? partStart + 1
          : partStart;

    const nextOffset = raw.indexOf(boundaryBuf, afterBoundary);
    if (nextOffset === -1) break;

    let partEnd = nextOffset;
    if (raw.subarray(partEnd - 2, partEnd).toString("latin1") === "\r\n") {
      partEnd -= 2;
    } else if (raw[partEnd - 1] === 0x0a) {
      partEnd -= 1;
    }

    const part = raw.subarray(afterBoundary, partEnd);
    const headerSepIdx = part.indexOf(Buffer.from("\r\n\r\n", "latin1"));
    const altSepIdx = headerSepIdx === -1 ? part.indexOf(Buffer.from("\n\n", "latin1")) : -1;
    const sepIdx = headerSepIdx !== -1 ? headerSepIdx : altSepIdx;
    const sepLen = headerSepIdx !== -1 ? 4 : 2;

    if (sepIdx !== -1) {
      const headerStr = part.subarray(0, sepIdx).toString("utf8");
      const bodyBuf = part.subarray(sepIdx + sepLen);
      const dispMatch = /content-disposition:\s*form-data;\s*([^;\r\n]+(?:;\s*[^;\r\n]+)*)/i.exec(headerStr);
      if (dispMatch) {
        const nameMatch = /name="([^"]+)"/i.exec(dispMatch[0]);
        const filenameMatch = /filename="([^"]*)"/i.exec(dispMatch[0]);
        const ctMatch = /content-type:\s*([^\r\n;]+)/i.exec(headerStr);
        const fieldName = nameMatch?.[1] || "";

        if (fieldName) {
          if (filenameMatch && filenameMatch[1]) {
            files[fieldName] = {
              fieldName,
              filename: filenameMatch[1],
              mimeType: (ctMatch?.[1] || "application/octet-stream").trim().toLowerCase(),
              buffer: bodyBuf,
            };
          } else {
            fields[fieldName] = bodyBuf.toString("utf8");
          }
        }
      }
    }

    offset = nextOffset;
  }

  return { fields, files };
}
