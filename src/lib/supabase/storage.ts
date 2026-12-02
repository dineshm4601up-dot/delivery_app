import "server-only";
import { createClient } from "@/lib/supabase/server";

export const CAPTURE_BUCKETS = {
  deliveryPhotos: "delivery-photos",
  signatures: "signatures",
} as const;

export type CaptureBucket = (typeof CAPTURE_BUCKETS)[keyof typeof CAPTURE_BUCKETS];

function extensionFor(file: File): string {
  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  return "jpg";
}

/** Uploads a proof-of-delivery capture under the uploading agent's own auth.uid() path prefix (required by the bucket's storage policy). */
export async function uploadCapture(
  bucket: CaptureBucket,
  agentId: string,
  deliveryAttemptId: string,
  file: File
): Promise<{ path: string } | { error: string }> {
  const supabase = await createClient();
  const path = `${agentId}/${deliveryAttemptId}-${Date.now()}.${extensionFor(file)}`;

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });

  if (error) return { error: error.message };
  return { path };
}

export async function getSignedCaptureUrl(bucket: CaptureBucket, path: string, expiresInSeconds = 3600): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresInSeconds);
  if (error || !data) return null;
  return data.signedUrl;
}
