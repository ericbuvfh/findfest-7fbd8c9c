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
  /** Force an output aspect ratio with cover-crop ("4:5" | "1:1" | "9:16" | "16:9"). */
  aspect?: "4:5" | "1:1" | "9:16" | "16:9";
}

/**
 * Resize + compress an image File to WebP. Falls back to the original file if
 * the browser can't decode it (e.g. HEIC) or the encoded result is larger.
 */
export async function compressImage(
  file: File,
  { maxDim = 1280, quality = 0.8, aspect }: CompressOptions = {}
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

    // Determine source crop (cover) for the requested aspect, if any.
    const aspectMap: Record<string, number> = {
      "4:5": 4 / 5,
      "1:1": 1,
      "9:16": 9 / 16,
      "16:9": 16 / 9,
    };
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (aspect && aspectMap[aspect]) {
      const target = aspectMap[aspect];
      const current = img.width / img.height;
      if (current > target) {
        sw = Math.round(img.height * target);
        sx = Math.round((img.width - sw) / 2);
      } else if (current < target) {
        sh = Math.round(img.width / target);
        sy = Math.round((img.height - sh) / 2);
      }
    }

    const ratio = Math.min(1, maxDim / Math.max(sw, sh));
    const w = Math.round(sw * ratio);
    const h = Math.round(sh * ratio);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality)
    );
    // When cropping, always prefer the resized output even if smaller-px file is larger bytes.
    if (!blob) return file;
    if (!aspect && blob.size >= file.size) return file;

    const newName = file.name.replace(/\.[^.]+$/, "") + ".webp";
    return new File([blob], newName, { type: "image/webp" });
  } catch {
    return file;
  }
}
