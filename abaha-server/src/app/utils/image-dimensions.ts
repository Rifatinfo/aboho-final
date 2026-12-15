import type { AllowedImageMime } from "../constants/upload.constants.js";

export interface ImageDimensions {
  width: number;
  height: number;
}

const u16be = (b: Buffer, o: number) => b.readUInt16BE(o);
const u16le = (b: Buffer, o: number) => b.readUInt16LE(o);
const u24le = (b: Buffer, o: number) => b[o]! | (b[o + 1]! << 8) | (b[o + 2]! << 16);

function png(b: Buffer): ImageDimensions | null {
  // IHDR is always the first chunk: width/height at bytes 16..24.
  if (b.length < 24) return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

function gif(b: Buffer): ImageDimensions | null {
  if (b.length < 10) return null;
  return { width: u16le(b, 6), height: u16le(b, 8) };
}

function jpeg(b: Buffer): ImageDimensions | null {
  // Walk the segments until a Start Of Frame marker (C0–CF except C4, C8, CC).
  let offset = 2;
  while (offset + 9 < b.length) {
    if (b[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = b[offset + 1]!;
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const length = u16be(b, offset + 2);
    const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) return { height: u16be(b, offset + 5), width: u16be(b, offset + 7) };
    offset += 2 + length;
  }
  return null;
}

function webp(b: Buffer): ImageDimensions | null {
  if (b.length < 30) return null;
  const chunk = b.toString("latin1", 12, 16);
  if (chunk === "VP8 ") return { width: u16le(b, 26) & 0x3fff, height: u16le(b, 28) & 0x3fff };
  if (chunk === "VP8L") {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8X") return { width: u24le(b, 24) + 1, height: u24le(b, 27) + 1 };
  return null;
}

function avif(b: Buffer): ImageDimensions | null {
  // The 'ispe' box holds the image spatial extents.
  const index = b.indexOf("ispe", 0, "latin1");
  if (index < 0 || index + 16 > b.length) return null;
  return { width: b.readUInt32BE(index + 8), height: b.readUInt32BE(index + 12) };
}

/** Reads width/height from the image header. Returns null when it can't. */
export function readImageDimensions(buffer: Buffer, mime: AllowedImageMime): ImageDimensions | null {
  try {
    const result =
      mime === "image/png"
        ? png(buffer)
        : mime === "image/gif"
          ? gif(buffer)
          : mime === "image/jpeg"
            ? jpeg(buffer)
            : mime === "image/webp"
              ? webp(buffer)
              : avif(buffer);
    if (!result || result.width <= 0 || result.height <= 0 || result.width > 100_000 || result.height > 100_000) {
      return null;
    }
    return result;
  } catch {
    return null;
  }
}
