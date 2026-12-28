import crypto from "crypto";
import { getSupabaseAdmin } from "@/lib/db/supabaseClient";

const BUCKET = "meal-snaps";

export async function uploadMealPhoto(input: {
  familyId: string;
  file: Blob;
  contentType: string;
  ext: string;
}): Promise<{photoPath : string}>{
    const db = getSupabaseAdmin();
    const photoPath = `${input.familyId}/${crypto.randomUUID()}.${input.ext}`;
    const bytes = Buffer.from(await input.file.arrayBuffer());

    const {error} = await db.storage.from(BUCKET).upload(photoPath, bytes, {contentType : input.contentType, upsert: false});
    if(error) throw error;
    return {photoPath};
}

export async function getSignedMealUrls(
  photoPaths: string[],
  expiresInSeconds = 3600
): Promise<Map<string, string>> {
  const urlMap = new Map<string, string>();
  if (photoPaths.length === 0) return urlMap;

  const db = getSupabaseAdmin();
  const { data, error } = await db.storage
    .from(BUCKET)
    .createSignedUrls(photoPaths, expiresInSeconds);

  if (error) throw error;
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) {
      urlMap.set(item.path, item.signedUrl);
    }
  }
  return urlMap;
}