import crypto from "node:crypto";
import fs from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { ScanStatus, StorageDriver } from "@prisma/client";

export type UploadValidationCategory =
  | "PARTNER_DOCUMENT"
  | "PARTNER_PHOTO"
  | "COMPLIANCE_PACK"
  | "PROPERTY_MEDIA";

// =============================================================================
// VALIDATION RULES (File Type, Size, Count, Magic-Byte Verification)
// =============================================================================

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per file
export const MAX_DOCUMENT_FILES = 5;
export const MAX_PHOTO_FILES = 8;
export const MAX_TOTAL_UPLOAD_FILES = 10;

export const ALLOWED_MIME_EXTENSIONS: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

function detectMimeFromMagicBytes(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // PDF: %PDF-
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export function validateUploadFile(
  fileName: string,
  declaredMime: string,
  buffer: Buffer,
  category: UploadValidationCategory
): { ok: true; verifiedMime: string; safeName: string } | { ok: false; error: string } {
  const safeName = path
    .basename(fileName || "upload")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 120);

  if (buffer.length === 0) {
    return { ok: false, error: `${safeName} is empty.` };
  }
  if (buffer.length > MAX_UPLOAD_SIZE_BYTES) {
    return {
      ok: false,
      error: `${safeName} exceeds the 10 MB per-file limit.`,
    };
  }

  const ext = path.extname(safeName).toLowerCase();
  const detectedMime = detectMimeFromMagicBytes(buffer);
  if (!detectedMime) {
    return {
      ok: false,
      error: `${safeName} has an unsupported or unrecognized binary signature. Only PDF, JPG, PNG, and WEBP are allowed.`,
    };
  }

  const allowedExts = ALLOWED_MIME_EXTENSIONS[detectedMime] ?? [];
  if (!allowedExts.includes(ext)) {
    return {
      ok: false,
      error: `${safeName} extension (${ext || "none"}) does not match file content (${detectedMime}).`,
    };
  }

  if (
    (category === "PARTNER_PHOTO" || category === "PROPERTY_MEDIA") &&
    detectedMime === "application/pdf"
  ) {
    return {
      ok: false,
      error: `${safeName}: property photos must be JPG, PNG, or WEBP images.`,
    };
  }

  if (declaredMime && declaredMime !== "application/octet-stream" && declaredMime !== detectedMime) {
    // Allow image/jpg alias for image/jpeg
    if (!(declaredMime === "image/jpg" && detectedMime === "image/jpeg")) {
      return {
        ok: false,
        error: `${safeName} declared MIME (${declaredMime}) does not match actual content (${detectedMime}).`,
      };
    }
  }

  return { ok: true, verifiedMime: detectedMime, safeName };
}

// =============================================================================
// PLUGGABLE MALWARE SCANNER
// =============================================================================

export interface MalwareScanResult {
  status: ScanStatus;
  engine: string;
  details: string;
}

const EICAR_SIGNATURE =
  "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";

function runHeuristicScan(buffer: Buffer, mimeType: string): MalwareScanResult {
  const sampleAscii = buffer.subarray(0, Math.min(buffer.length, 512 * 1024)).toString("latin1");

  if (sampleAscii.includes(EICAR_SIGNATURE)) {
    return {
      status: "INFECTED",
      engine: "heuristic-v1",
      details: "EICAR test malware signature detected.",
    };
  }

  // Reject PE/ELF executables masquerading inside payload headers
  if (buffer.subarray(0, 2).toString("ascii") === "MZ" || buffer.subarray(0, 4).toString("hex") === "7f454c46") {
    return {
      status: "INFECTED",
      engine: "heuristic-v1",
      details: "Executable binary header detected.",
    };
  }

  // Reject embedded active script tags in raster images
  if (mimeType.startsWith("image/") && /<script[\s>]/i.test(sampleAscii)) {
    return {
      status: "INFECTED",
      engine: "heuristic-v1",
      details: "Suspicious embedded script tag detected in image payload.",
    };
  }

  // Reject PDFs containing automatic launch/JavaScript actions
  if (mimeType === "application/pdf" && /\/(JavaScript|JS|Launch)\b/.test(sampleAscii)) {
    return {
      status: "INFECTED",
      engine: "heuristic-v1",
      details: "Active JavaScript or Launch action detected in PDF.",
    };
  }

  return {
    status: "CLEAN",
    engine: "heuristic-v1",
    details: "Magic-byte & active-payload heuristic checks passed (external AV daemon optional).",
  };
}

async function scanWithClamAvTcp(buffer: Buffer): Promise<MalwareScanResult> {
  const host = process.env.CLAMAV_HOST || "127.0.0.1";
  const port = Number(process.env.CLAMAV_PORT || 3310);

  return new Promise((resolve) => {
    const socket = new net.Socket();
    let response = "";
    let settled = false;

    const finish = (res: MalwareScanResult) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(res);
    };

    socket.setTimeout(10_000);
    socket.on("timeout", () =>
      finish({ status: "FAILED", engine: "clamav_tcp", details: "ClamAV socket timeout" })
    );
    socket.on("error", (err) =>
      finish({ status: "FAILED", engine: "clamav_tcp", details: `ClamAV error: ${err.message}` })
    );

    socket.connect(port, host, () => {
      socket.write("zINSTREAM\0");
      const chunkSize = 32 * 1024;
      for (let offset = 0; offset < buffer.length; offset += chunkSize) {
        const chunk = buffer.subarray(offset, offset + chunkSize);
        const lenBuf = Buffer.alloc(4);
        lenBuf.writeUInt32BE(chunk.length, 0);
        socket.write(lenBuf);
        socket.write(chunk);
      }
      const zeroBuf = Buffer.alloc(4);
      zeroBuf.writeUInt32BE(0, 0);
      socket.write(zeroBuf);
    });

    socket.on("data", (data) => {
      response += data.toString("utf8");
    });

    socket.on("end", () => {
      const clean = response.replace(/\0/g, "").trim();
      if (clean.endsWith("OK")) {
        finish({ status: "CLEAN", engine: "clamav_tcp", details: clean });
      } else if (clean.includes("FOUND")) {
        finish({ status: "INFECTED", engine: "clamav_tcp", details: clean });
      } else {
        finish({ status: "FAILED", engine: "clamav_tcp", details: clean || "Unknown ClamAV reply" });
      }
    });
  });
}

async function scanWithHttpWebhook(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
  sha256: string
): Promise<MalwareScanResult> {
  const url = process.env.MALWARE_WEBHOOK_URL?.trim();
  if (!url) {
    return {
      status: "FAILED",
      engine: "http_webhook",
      details: "MALWARE_WEBHOOK_URL is not configured.",
    };
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.MALWARE_WEBHOOK_TOKEN
          ? { Authorization: `Bearer ${process.env.MALWARE_WEBHOOK_TOKEN}` }
          : {}),
      },
      body: JSON.stringify({
        fileName,
        mimeType,
        sha256,
        sizeBytes: buffer.length,
        contentBase64: buffer.toString("base64"),
      }),
    });

    const data = (await res.json()) as { status?: string; details?: string };
    if (!res.ok) {
      return {
        status: "FAILED",
        engine: "http_webhook",
        details: data.details || `HTTP ${res.status}`,
      };
    }

    const status = data.status?.toUpperCase();
    if (status === "CLEAN" || status === "INFECTED") {
      return {
        status,
        engine: "http_webhook",
        details: data.details || status,
      };
    }

    return {
      status: "FAILED",
      engine: "http_webhook",
      details: `Unexpected scanner status: ${String(data.status)}`,
    };
  } catch (err) {
    return {
      status: "FAILED",
      engine: "http_webhook",
      details: err instanceof Error ? err.message : "Webhook scan failed",
    };
  }
}

export async function scanFileBuffer(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
  sha256: string
): Promise<MalwareScanResult> {
  const heuristic = runHeuristicScan(buffer, mimeType);
  if (heuristic.status === "INFECTED") {
    return heuristic;
  }

  const driver = (process.env.MALWARE_SCAN_DRIVER || "heuristic_only").toLowerCase();
  if (driver === "clamav_tcp") {
    return scanWithClamAvTcp(buffer);
  }
  if (driver === "http_webhook") {
    return scanWithHttpWebhook(buffer, fileName, mimeType, sha256);
  }
  return heuristic;
}

// =============================================================================
// PRIVATE STORAGE (S3/R2 Private Bucket or Non-Public Local Disk)
// =============================================================================

function getS3Client(): S3Client | null {
  const bucket = process.env.S3_BUCKET?.trim();
  const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim();

  if (!bucket || !accessKeyId || !secretAccessKey) return null;

  return new S3Client({
    region: process.env.S3_REGION || "ap-south-1",
    ...(process.env.S3_ENDPOINT ? { endpoint: process.env.S3_ENDPOINT } : {}),
    forcePathStyle: Boolean(process.env.S3_ENDPOINT),
    credentials: { accessKeyId, secretAccessKey },
  });
}

function getLocalPrivateRoot(): string {
  const dir = process.env.PRIVATE_LOCAL_STORAGE_DIR || ".private-uploads";
  return path.isAbsolute(dir) ? dir : path.join(process.cwd(), dir);
}

export async function storePrivateObject(params: {
  buffer: Buffer;
  safeName: string;
  mimeType: string;
  folder: string;
}): Promise<{
  storageDriver: StorageDriver;
  storageKey: string;
  sha256: string;
}> {
  const sha256 = crypto.createHash("sha256").update(params.buffer).digest("hex");
  const uniqueId = crypto.randomUUID();
  const storageKey = `${params.folder}/${uniqueId}-${params.safeName}`;

  const requestedDriver = (process.env.PRIVATE_STORAGE_DRIVER || "local_private").toLowerCase();
  const s3Client = requestedDriver === "s3" ? getS3Client() : null;

  if (s3Client && process.env.S3_BUCKET) {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: storageKey,
        Body: params.buffer,
        ContentType: params.mimeType,
        // Never set public-read ACL; bucket remains strictly private
        Metadata: {
          sha256,
          originalName: params.safeName,
        },
      })
    );
    return {
      storageDriver: "S3_PRIVATE",
      storageKey,
      sha256,
    };
  }

  // Fallback: private filesystem folder completely outside `public/`
  const root = getLocalPrivateRoot();
  const targetPath = path.resolve(root, storageKey);
  if (!targetPath.startsWith(path.resolve(root))) {
    throw new Error("Invalid storage path traversal detected.");
  }

  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, params.buffer);

  return {
    storageDriver: "LOCAL_PRIVATE",
    storageKey,
    sha256,
  };
}

export async function getPrivateObjectReadStreamOrUrl(params: {
  storageDriver: StorageDriver;
  storageKey: string;
  originalName: string;
  mimeType: string;
}): Promise<
  | { type: "signed_url"; url: string }
  | { type: "buffer"; buffer: Buffer; mimeType: string; originalName: string }
> {
  if (params.storageDriver === "S3_PRIVATE") {
    const s3Client = getS3Client();
    const bucket = process.env.S3_BUCKET?.trim();
    if (!s3Client || !bucket) {
      throw new Error("S3 private bucket is not configured for this environment.");
    }
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: params.storageKey,
      ResponseContentDisposition: `inline; filename="${params.originalName.replace(/"/g, "")}"`,
      ResponseContentType: params.mimeType,
    });
    // Short-lived 60-second signed URL generated ONLY after admin authentication
    const url = await getSignedUrl(s3Client, command, { expiresIn: 60 });
    return { type: "signed_url", url };
  }

  const root = getLocalPrivateRoot();
  const targetPath = path.resolve(root, params.storageKey);
  if (!targetPath.startsWith(path.resolve(root))) {
    throw new Error("Invalid private file key.");
  }

  const buffer = await fs.readFile(targetPath);
  return {
    type: "buffer",
    buffer,
    mimeType: params.mimeType,
    originalName: params.originalName,
  };
}
