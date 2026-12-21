// 后台图片自动压缩：大图在浏览器本地缩放 + 转 WebP 后再上传，
// 使传输体积适合网站展示；小图原样上传，避免无谓重编码。

export const IMAGE_MAX_DIMENSION = 1920;
export const IMAGE_TARGET_BYTES = 600 * 1024;
export const IMAGE_INPUT_MAX_BYTES = 25 * 1024 * 1024;
export const GIF_MAX_BYTES = 4 * 1024 * 1024;

export type ImageKind = "jpeg" | "png" | "webp" | "heic" | "gif" | "unsupported";

export function classifyImage(file: { name: string; type: string }): ImageKind {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (type === "image/jpeg" || /\.jpe?g$/.test(name)) return "jpeg";
  if (type === "image/png" || name.endsWith(".png")) return "png";
  if (type === "image/webp" || name.endsWith(".webp")) return "webp";
  if (type === "image/heic" || type === "image/heif" || /\.hei[cf]$/.test(name)) return "heic";
  if (type === "image/gif" || name.endsWith(".gif")) return "gif";
  return "unsupported";
}

export function scaledDimensions(width: number, height: number, maxDimension = IMAGE_MAX_DIMENSION) {
  const longest = Math.max(width, height);
  if (longest <= maxDimension) return { width, height };
  const ratio = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

/** 已经够小且尺寸合规的 JPG/PNG/WebP 原样上传；HEIC 必须转码，超尺寸必须缩放。 */
export function shouldSkipCompression(kind: ImageKind, size: number, width: number, height: number) {
  if (kind !== "jpeg" && kind !== "png" && kind !== "webp") return false;
  return size <= IMAGE_TARGET_BYTES && Math.max(width, height) <= IMAGE_MAX_DIMENSION;
}

export type CompressionAttempt = { width: number; height: number; quality: number };

/** 质量迭代计划：先在目标尺寸内降质量，仍超体积再逐步缩小尺寸重试。 */
export function compressionAttempts(width: number, height: number): CompressionAttempt[] {
  const base = scaledDimensions(width, height);
  const attempts: CompressionAttempt[] = [];
  for (const scale of [1, 0.75, 0.56]) {
    for (const quality of [0.82, 0.7, 0.58, 0.46]) {
      attempts.push({
        width: Math.max(1, Math.round(base.width * scale)),
        height: Math.max(1, Math.round(base.height * scale)),
        quality,
      });
    }
  }
  return attempts;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type CompressedImage = {
  blob: Blob;
  extension: string;
  contentType: string;
  originalSize: number;
  finalSize: number;
  compressed: boolean;
  width: number;
  height: number;
};

type DecodedImage = { source: CanvasImageSource; width: number; height: number; close: () => void };

async function decodeImage(file: File): Promise<DecodedImage> {
  // createImageBitmap 带 imageOrientation 可正确处理手机照片的 EXIF 方向；
  // 画到 canvas 后 EXIF（含定位）自然不保留。
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // 部分浏览器不支持该选项或 HEIC 解码，落到 <img> 解码再试一次。
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("这张图片无法读取（可能是 HEIC 格式不被当前浏览器支持），请先转成 JPG 再上传");
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function encodeAttempt(decoded: DecodedImage, attempt: CompressionAttempt): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = attempt.width;
  canvas.height = attempt.height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(decoded.source, 0, 0, attempt.width, attempt.height);
  const webp = await canvasToBlob(canvas, "image/webp", attempt.quality);
  if (webp && webp.type === "image/webp") return webp;
  // 个别旧浏览器不支持 WebP 编码：白底转 JPEG 兜底（透明区域变白）。
  context.globalCompositeOperation = "destination-over";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, attempt.width, attempt.height);
  return canvasToBlob(canvas, "image/jpeg", attempt.quality);
}

/**
 * 压缩一张图片。失败时抛错，绝不把原图大文件直接放行上传。
 * GIF 动图不压缩、原样上传（受 4 MB 上限约束），避免压成静态图。
 */
export async function compressImageFile(file: File): Promise<CompressedImage> {
  const kind = classifyImage(file);
  if (kind === "unsupported") {
    throw new Error("请上传 JPG、PNG、WebP、HEIC 或 GIF 图片");
  }
  if (kind === "gif") {
    if (file.size > GIF_MAX_BYTES) {
      throw new Error(`GIF 动图不做压缩，单张不能超过 ${formatBytes(GIF_MAX_BYTES)}，请换一张小一点的`);
    }
    return {
      blob: file, extension: "gif", contentType: "image/gif",
      originalSize: file.size, finalSize: file.size, compressed: false, width: 0, height: 0,
    };
  }
  if (file.size > IMAGE_INPUT_MAX_BYTES) {
    throw new Error(`单张图片不能超过 ${formatBytes(IMAGE_INPUT_MAX_BYTES)}，请先缩小后再上传`);
  }

  const decoded = await decodeImage(file);
  try {
    if (shouldSkipCompression(kind, file.size, decoded.width, decoded.height)) {
      const extension = kind === "jpeg" ? "jpg" : kind;
      return {
        blob: file, extension, contentType: file.type || `image/${kind}`,
        originalSize: file.size, finalSize: file.size, compressed: false,
        width: decoded.width, height: decoded.height,
      };
    }

    let best: { blob: Blob; attempt: CompressionAttempt } | null = null;
    for (const attempt of compressionAttempts(decoded.width, decoded.height)) {
      const blob = await encodeAttempt(decoded, attempt);
      if (!blob) continue;
      if (!best || blob.size < best.blob.size) best = { blob, attempt };
      if (blob.size <= IMAGE_TARGET_BYTES) break;
    }
    if (!best) {
      throw new Error("图片压缩失败，请换一张图片再试");
    }
    const isWebp = best.blob.type === "image/webp";
    return {
      blob: best.blob,
      extension: isWebp ? "webp" : "jpg",
      contentType: isWebp ? "image/webp" : "image/jpeg",
      originalSize: file.size,
      finalSize: best.blob.size,
      compressed: true,
      width: best.attempt.width,
      height: best.attempt.height,
    };
  } finally {
    decoded.close();
  }
}
