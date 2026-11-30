import { getSupabaseClient } from "./supabase";

const BUCKET = "design-references";

/**
 * Unggah foto referensi desain ke Supabase Storage (bucket public `design-references`).
 * Mengembalikan public URL jika Supabase aktif, atau fallback nama file bila mode lokal.
 */
export async function uploadDesignReference(file: File): Promise<string> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return file.name;
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const safeExt = ["jpg", "jpeg", "png", "webp"].includes(ext) ? ext : "jpg";
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || "image/jpeg",
  });

  if (error) {
    console.error("[supabase storage] upload error:", error);
    return file.name;
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
