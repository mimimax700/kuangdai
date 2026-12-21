import { describe, expect, it } from "vitest";
import {
  classifyImage,
  compressionAttempts,
  formatBytes,
  scaledDimensions,
  shouldSkipCompression,
  IMAGE_TARGET_BYTES,
} from "./imageCompress";

describe("classifyImage", () => {
  it("recognizes common formats by type and extension", () => {
    expect(classifyImage({ name: "a.jpg", type: "image/jpeg" })).toBe("jpeg");
    expect(classifyImage({ name: "a.PNG", type: "" })).toBe("png");
    expect(classifyImage({ name: "a.webp", type: "image/webp" })).toBe("webp");
    expect(classifyImage({ name: "IMG_0001.HEIC", type: "" })).toBe("heic");
    expect(classifyImage({ name: "a.heif", type: "image/heif" })).toBe("heic");
    expect(classifyImage({ name: "a.gif", type: "image/gif" })).toBe("gif");
    expect(classifyImage({ name: "a.bmp", type: "image/bmp" })).toBe("unsupported");
    expect(classifyImage({ name: "a.pdf", type: "application/pdf" })).toBe("unsupported");
  });
});

describe("scaledDimensions", () => {
  it("scales the longest side to 1920 keeping aspect ratio", () => {
    expect(scaledDimensions(4032, 3024)).toEqual({ width: 1920, height: 1440 });
    expect(scaledDimensions(3024, 4032)).toEqual({ width: 1440, height: 1920 });
  });
  it("never upscales small images", () => {
    expect(scaledDimensions(800, 600)).toEqual({ width: 800, height: 600 });
    expect(scaledDimensions(1920, 1080)).toEqual({ width: 1920, height: 1080 });
  });
});

describe("shouldSkipCompression", () => {
  it("skips small compliant images", () => {
    expect(shouldSkipCompression("jpeg", 300 * 1024, 1600, 1200)).toBe(true);
    expect(shouldSkipCompression("webp", IMAGE_TARGET_BYTES, 1920, 1080)).toBe(true);
  });
  it("compresses oversized files even when dimensions fit", () => {
    expect(shouldSkipCompression("png", 5 * 1024 * 1024, 1200, 900)).toBe(false);
  });
  it("compresses oversized dimensions even when the file is small", () => {
    expect(shouldSkipCompression("jpeg", 200 * 1024, 6000, 4000)).toBe(false);
  });
  it("always converts HEIC and never skips GIF here", () => {
    expect(shouldSkipCompression("heic", 200 * 1024, 1200, 900)).toBe(false);
    expect(shouldSkipCompression("gif", 200 * 1024, 800, 600)).toBe(false);
  });
});

describe("compressionAttempts", () => {
  it("starts at 1920px / quality 0.82 and steps down quality then size", () => {
    const attempts = compressionAttempts(4032, 3024);
    expect(attempts[0]).toEqual({ width: 1920, height: 1440, quality: 0.82 });
    expect(attempts[1].quality).toBeLessThan(attempts[0].quality);
    expect(attempts[1].width).toBe(1920);
    const last = attempts[attempts.length - 1];
    expect(last.width).toBeLessThan(1920);
    expect(last.quality).toBe(0.46);
    // 尺寸单调不增，质量档位循环
    for (let i = 1; i < attempts.length; i += 1) {
      expect(attempts[i].width).toBeLessThanOrEqual(attempts[i - 1].width);
    }
  });
  it("keeps small images at native size in the first round", () => {
    expect(compressionAttempts(1000, 500)[0]).toEqual({ width: 1000, height: 500, quality: 0.82 });
  });
});

describe("formatBytes", () => {
  it("formats KB and MB for user feedback", () => {
    expect(formatBytes(480 * 1024)).toBe("480 KB");
    expect(formatBytes(Math.round(8.2 * 1024 * 1024))).toBe("8.2 MB");
  });
});
