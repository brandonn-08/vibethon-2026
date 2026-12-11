import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { put } from "@vercel/blob";

const imageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);

export class ImageUploadError extends Error {}

function blobToken() {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw new ImageUploadError("Configura Vercel Blob para subir imágenes.");
  return token;
}

export async function uploadImage(file: File, folder: string): Promise<string> {
  const token = blobToken();
  if (!imageTypes.has(file.type)) {
    throw new ImageUploadError("Usa una imagen JPG, PNG, WebP, AVIF o GIF.");
  }

  const name = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "-").slice(-120);
  const { url } = await put(`${folder}/${Date.now()}-${name || "imagen"}`, file, {
    token,
    access: "public",
    addRandomSuffix: true,
    contentType: file.type,
  });
  return url;
}

function imageSignature(url: string) {
  return createHmac("sha256", blobToken()).update(`image-upload:${url}`).digest("hex");
}

export function signImageUrl(url: string) {
  return `${url}|${imageSignature(url)}`;
}

export function verifyImageUrl(reference: string): string | null {
  const [url, signature, extra] = reference.split("|");
  if (!url || !signature || extra !== undefined || !/^[0-9a-f]{64}$/.test(signature)) return null;
  return timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(imageSignature(url), "hex"))
    ? url
    : null;
}
