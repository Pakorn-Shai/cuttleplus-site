import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { AllowedMediaType } from "./validation";

export interface StoredObject {
  provider: "local" | "s3" | "cloudinary";
  bucket: string;
  objectKey: string;
  publicUrl: string;
}

interface StorageAdapter {
  put(objectKey: string, body: Uint8Array, contentType: AllowedMediaType): Promise<StoredObject>;
  delete(objectKey: string): Promise<void>;
}

class LocalStorageAdapter implements StorageAdapter {
  private readonly root = path.join(process.cwd(), "public", "uploads");

  async put(objectKey: string, body: Uint8Array): Promise<StoredObject> {
    const target = path.join(this.root, objectKey);
    if (!target.startsWith(`${this.root}${path.sep}`)) throw new Error("INVALID_OBJECT_KEY");
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, body, { flag: "wx" });
    return { provider: "local", bucket: "public/uploads", objectKey, publicUrl: `/uploads/${objectKey}` };
  }

  async delete(objectKey: string) {
    const target = path.join(this.root, objectKey);
    if (!target.startsWith(`${this.root}${path.sep}`)) throw new Error("INVALID_OBJECT_KEY");
    try { await unlink(target); } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    }
  }
}

class S3StorageAdapter implements StorageAdapter {
  private readonly client: S3Client;

  constructor(private readonly config: { bucket: string; publicBaseUrl: string; endpoint?: string; region: string; accessKeyId: string; secretAccessKey: string }) {
    this.client = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      forcePathStyle: process.env.STORAGE_FORCE_PATH_STYLE === "true",
      credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
    });
  }

  async put(objectKey: string, body: Uint8Array, contentType: AllowedMediaType): Promise<StoredObject> {
    await this.client.send(new PutObjectCommand({ Bucket: this.config.bucket, Key: objectKey, Body: body, ContentType: contentType, CacheControl: "public, max-age=31536000, immutable" }));
    return { provider: "s3", bucket: this.config.bucket, objectKey, publicUrl: `${this.config.publicBaseUrl.replace(/\/$/, "")}/${objectKey}` };
  }

  async delete(objectKey: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.config.bucket, Key: objectKey }));
  }
}

class CloudinaryStorageAdapter implements StorageAdapter {
  constructor(private readonly config: { cloudName: string; apiKey: string; apiSecret: string; folder: string }) {}

  private sign(params: Record<string, string>): string {
    const sorted = Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join("&");
    return createHash("sha1").update(`${sorted}${this.config.apiSecret}`).digest("hex");
  }

  async put(objectKey: string, body: Uint8Array, contentType: AllowedMediaType): Promise<StoredObject> {
    const resourceType = contentType === "application/pdf" ? "raw" : "image";
    const publicId = `${this.config.folder}/${objectKey.replace(/\.[^.]+$/, "")}`;
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = this.sign({ public_id: publicId, timestamp });

    const form = new FormData();
    const copy = new Uint8Array(body);
    form.append("file", new Blob([copy], { type: contentType }), path.basename(objectKey));
    form.append("api_key", this.config.apiKey);
    form.append("timestamp", timestamp);
    form.append("public_id", publicId);
    form.append("signature", signature);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(this.config.cloudName)}/${resourceType}/upload`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      throw new Error(`CLOUDINARY_UPLOAD_FAILED:${response.status}`);
    }

    const payload = (await response.json()) as { secure_url?: string; public_id?: string };
    if (!payload.secure_url || !payload.public_id) {
      throw new Error("CLOUDINARY_INVALID_RESPONSE");
    }

    return {
      provider: "cloudinary",
      bucket: this.config.cloudName,
      objectKey: `${resourceType}:${payload.public_id}`,
      publicUrl: payload.secure_url,
    };
  }

  async delete(objectKey: string) {
    const [prefix, ...rest] = objectKey.split(":");
    const resourceType = prefix === "raw" || prefix === "image" ? prefix : "image";
    const publicId = rest.length > 0 ? rest.join(":") : objectKey;
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = this.sign({ public_id: publicId, timestamp });

    const form = new FormData();
    form.append("api_key", this.config.apiKey);
    form.append("timestamp", timestamp);
    form.append("public_id", publicId);
    form.append("signature", signature);

    await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(this.config.cloudName)}/${resourceType}/destroy`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(15_000),
    });
  }
}

function getCloudinaryConfig() {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME_FIXED || process.env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret, folder: process.env.CLOUDINARY_FOLDER?.trim() || "cuttleplus" };
}

export function getStorageAdapter(provider?: string): StorageAdapter {
  if (provider === "local") return new LocalStorageAdapter();

  const cloudinary = getCloudinaryConfig();
  if (provider === "cloudinary") {
    if (!cloudinary) throw new Error("STORAGE_NOT_CONFIGURED");
    return new CloudinaryStorageAdapter(cloudinary);
  }

  const bucket = process.env.STORAGE_BUCKET;
  const publicBaseUrl = process.env.STORAGE_PUBLIC_BASE_URL;
  const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID;
  const secretAccessKey = process.env.STORAGE_SECRET_ACCESS_KEY;
  if (bucket && publicBaseUrl && accessKeyId && secretAccessKey) {
    return new S3StorageAdapter({ bucket, publicBaseUrl, accessKeyId, secretAccessKey, endpoint: process.env.STORAGE_ENDPOINT, region: process.env.STORAGE_REGION ?? "auto" });
  }

  if (cloudinary) {
    return new CloudinaryStorageAdapter(cloudinary);
  }

  if (provider === "s3" || process.env.NODE_ENV === "production") throw new Error("STORAGE_NOT_CONFIGURED");
  return new LocalStorageAdapter();
}

export function createMediaObjectKey(mimeType: AllowedMediaType, now = new Date()) {
  const extension: Record<AllowedMediaType, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/svg+xml": "svg",
    "application/pdf": "pdf",
  };
  return `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${extension[mimeType]}`;
}
