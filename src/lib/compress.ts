/**
 * Client-side media compression helpers.
 * Images are resized + re-encoded to WebP via canvas before upload to keep
 * storage light and feeds fast. Videos are validated for size/duration only —
 * true transcoding requires a server-side ffmpeg worker.
 */

export interface CompressOptions {
  /** Max width/height in pixels (image will fit inside this box). */
  maxDim?: number;
  /** WebP quality 0–1. */
  quality?: number;
}

/**
 * Resize + compress an image File to WebP. Falls back to the original file if
 * the browser can't decode it (e.g. HEIC) or the encoded result is larger.
 */
export async function compressImage(
  file: File,
  { maxDim = 1280, quality = 0.8 }: CompressOptions = {}
): Promise<File> {
  if (!file.type.startsWith("image/")) return file;

  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = reject;
      r.readAsDataURL(file);
    });

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = dataUrl;
    });

    const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.round(img.width * ratio);
    const h = Math.round(img.height * ratio);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, w, h);

    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality)
    );
    if (!blob || blob.size >= file.size) return file;

    const newName = file.name.replace(/\.[^.]+$/, "") + ".webp";
    return new File([blob], newName, { type: "image/webp" });
  } catch {
    return file;
  }
}
