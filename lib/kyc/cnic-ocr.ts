import "server-only";

import { createRequire } from "node:module";
import sharp from "sharp";
import { createWorker } from "tesseract.js";
import type { CnicFields, CnicVerificationCode } from "./types";

const require = createRequire(import.meta.url);
const englishData = require("@tesseract.js-data/eng") as { langPath: string; gzip: boolean };
const supportedFormats = new Set(["jpeg", "png", "webp", "tiff", "bmp"]);
const maxInputPixels = 40_000_000;

export class CnicVerificationError extends Error {
  code: CnicVerificationCode;
  details?: string;

  constructor(code: CnicVerificationCode, message: string, details?: string) {
    super(message);
    this.name = "CnicVerificationError";
    this.code = code;
    this.details = details;
  }
}

export type NormalizedSide = {
  color: Buffer;
  grayscale: Buffer;
  text: string;
  rotateRadians: number;
  width: number;
  height: number;
  sharpness: number;
};

export type SideClassification = "front" | "back" | "unknown";

export function normalizeDigits(value: string) {
  return value.replace(/[٠-٩۰-۹]/gu, (digit) => {
    const code = digit.codePointAt(0) ?? 0;
    const base = code >= 0x06f0 ? 0x06f0 : 0x0660;
    return String(code - base);
  });
}

export function extractCnicNumber(value: string): string | null {
  const text = normalizeDigits(value);
  const match = text.match(/(?<!\d)(\d{5})[\s-]*(\d{7})[\s-]*(\d)(?!\d)/u);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
}

export function classifyCnicSide(value: string): SideClassification {
  const text = normalizeDigits(value).toUpperCase().replace(/[^A-Z0-9\n]/gu, " ");
  const cnicNumber = extractCnicNumber(value);
  const frontMarkers = [
    /\bPAKISTAN\b/u,
    /NATIONAL\s+IDENTITY\s+CARD/u,
    /IDENTITY\s+NUMBER/u,
    /\bFATHER\b/u,
    /\bNAME\b/u,
  ].filter((marker) => marker.test(text)).length;
  const backMarkers = [
    /CURRENT\s+ADDRESS/u,
    /PERMANENT\s+ADDRESS/u,
    /REGISTRAR\s+GENERAL/u,
  ].filter((marker) => marker.test(text)).length;

  if (cnicNumber && frontMarkers >= 1) return "front";
  if (backMarkers >= 1) return "back";
  return "unknown";
}

function valueAfterLabel(text: string, label: RegExp): string {
  const lines = normalizeDigits(text).split(/\r?\n/u).map((line) => line.trim()).filter(Boolean);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!label.test(line)) continue;
    const value = line.replace(label, "").replace(/^\s*[:\-–—|]?\s*/u, "").trim();
    if (value.length > 1) return value.slice(0, 240);
    const next = lines[index + 1]?.trim() ?? "";
    if (next && !/^(?:name|father|gender|date|identity|current|permanent|address|registrar)\b/iu.test(next)) {
      return next.slice(0, 240);
    }
  }
  return "";
}

function addressAfterLabel(text: string, label: RegExp): string {
  const lines = normalizeDigits(text).split(/\r?\n/u).map((line) => line.trim()).filter(Boolean);
  const stop = /^(?:permanent|current)\s+address\b|^registrar\s+general\b|^identity\s+number\b/iu;
  const index = lines.findIndex((line) => label.test(line));
  if (index < 0) return "";
  const first = lines[index].replace(label, "").replace(/^\s*[:\-–—|]?\s*/u, "").trim();
  const collected = first ? [first] : [];
  for (let cursor = index + 1; cursor < lines.length && collected.length < 4; cursor += 1) {
    if (stop.test(lines[cursor])) break;
    collected.push(lines[cursor]);
  }
  return collected.join(", ").slice(0, 500);
}

export function extractCnicFields(frontText: string, backText: string): CnicFields {
  const date = normalizeDigits(frontText).match(/(?:DATE\s+OF\s+BIRTH|D\.?\s*O\.?\s*B\.?|BIRTH)\s*[:\-]?\s*(\d{1,2}[./-]\d{1,2}[./-]\d{4})/iu)?.[1] ?? "";
  const genderValue = normalizeDigits(frontText).match(/(?:GENDER|SEX)\s*[:\-]?\s*(FEMALE|MALE|F|M)\b/iu)?.[1] ?? "";
  const gender = /^f(?:emale)?$/iu.test(genderValue) ? "Female" : /^m(?:ale)?$/iu.test(genderValue) ? "Male" : "";

  return {
    cnicNumber: extractCnicNumber(frontText) ?? "",
    fullName: valueAfterLabel(frontText, /^\s*(?:full\s+)?name\b\s*/iu),
    fatherName: valueAfterLabel(frontText, /^\s*father(?:\s*\/\s*husband)?\s+name\b\s*/iu),
    dateOfBirth: date,
    gender,
    currentAddress: addressAfterLabel(backText, /current\s+address\b/iu),
    permanentAddress: addressAfterLabel(backText, /permanent\s+address\b/iu),
  };
}

function getBmpDimensions(input: Buffer) {
  if (input.length < 26) throw new CnicVerificationError("INVALID_FILE", "This file is not a readable CNIC image.");

  const dibHeaderSize = input.readUInt32LE(14);
  let width: number;
  let height: number;
  if (dibHeaderSize === 12) {
    width = input.readUInt16LE(18);
    height = input.readUInt16LE(20);
  } else if (dibHeaderSize >= 40 && input.length >= 26) {
    width = input.readInt32LE(18);
    height = input.readInt32LE(22);
  } else {
    throw new CnicVerificationError("INVALID_FILE", "This file is not a supported BMP image.");
  }

  const pixelOffset = input.readUInt32LE(10);
  const pixelCount = width * Math.abs(height);
  if (
    width <= 0 ||
    height === 0 ||
    !Number.isSafeInteger(pixelCount) ||
    pixelCount > maxInputPixels ||
    pixelOffset < 14 + dibHeaderSize ||
    pixelOffset >= input.length
  ) {
    throw new CnicVerificationError("INVALID_FILE", "This BMP image is empty, too large, or malformed.");
  }

  return { width, height: Math.abs(height) };
}

async function decodeBmpToPng(input: Buffer): Promise<Buffer> {
  const dimensions = getBmpDimensions(input);
  try {
    const { createCanvas, loadImage } = await import("@napi-rs/canvas");
    const image = await loadImage(input);
    if (image.width !== dimensions.width || image.height !== dimensions.height) {
      throw new CnicVerificationError("INVALID_FILE", "This BMP image could not be decoded.");
    }
    const canvas = createCanvas(image.width, image.height);
    canvas.getContext("2d").drawImage(image, 0, 0);
    return canvas.toBuffer("image/png");
  } catch (error) {
    if (error instanceof CnicVerificationError) throw error;
    throw new CnicVerificationError("INVALID_FILE", "This file is not a readable BMP image.");
  }
}

export async function normalizeImage(input: Buffer): Promise<Omit<NormalizedSide, "text" | "rotateRadians" | "sharpness">> {
  const imageInput = input.subarray(0, 2).toString("ascii") === "BM" ? await decodeBmpToPng(input) : input;
  let imageFormat: string | undefined;
  let imageWidth: number | undefined;
  let imageHeight: number | undefined;
  let imagePages: number | undefined;
  try {
    const metadata = await sharp(imageInput, { limitInputPixels: maxInputPixels, failOn: "error" }).metadata();
    imageFormat = metadata.format;
    imageWidth = metadata.width;
    imageHeight = metadata.height;
    imagePages = metadata.pages;
  } catch {
    throw new CnicVerificationError("INVALID_FILE", "This file is not a readable CNIC image.");
  }

  if (!imageFormat || !supportedFormats.has(imageFormat) || !imageWidth || !imageHeight || (imagePages ?? 1) > 1) {
    throw new CnicVerificationError("INVALID_FILE", "Use one JPG, PNG, WebP, TIFF, or BMP image for each side.");
  }

  const color = await sharp(imageInput, { limitInputPixels: maxInputPixels, failOn: "error" })
    .rotate()
    .resize({ width: 2600, height: 2600, fit: "inside", withoutEnlargement: true })
    .png({ compressionLevel: 6 })
    .withMetadata({ density: 300 })
    .toBuffer();
  const grayscale = await sharp(color).grayscale().png({ compressionLevel: 6 }).toBuffer();
  const dimensions = await sharp(color).metadata();
  if (!dimensions.width || !dimensions.height) throw new CnicVerificationError("INVALID_FILE", "This CNIC image could not be decoded.");

  return { color, grayscale, width: dimensions.width, height: dimensions.height };
}

export async function calculateSharpness(grayscale: Buffer): Promise<number> {
  const { data, info } = await sharp(grayscale)
    .resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.channels !== 1 || info.width < 4 || info.height < 4) return 0;

  let sum = 0;
  let squaredSum = 0;
  let count = 0;
  for (let y = 1; y < info.height - 1; y += 1) {
    for (let x = 1; x < info.width - 1; x += 1) {
      const index = y * info.width + x;
      const laplacian = 4 * data[index] - data[index - 1] - data[index + 1] - data[index - info.width] - data[index + info.width];
      sum += laplacian;
      squaredSum += laplacian * laplacian;
      count += 1;
    }
  }
  const mean = sum / count;
  return squaredSum / count - mean * mean;
}

export async function recognizeSides(
  front: { color: Buffer; grayscale: Buffer; width: number; height: number },
  back: { color: Buffer; grayscale: Buffer; width: number; height: number },
) {
  const worker = await createWorker("eng", undefined, {
    langPath: englishData.langPath,
    gzip: englishData.gzip,
    cacheMethod: "none",
  });
  try {
    const frontResult = await worker.recognize(front.grayscale, { rotateAuto: true });
    const backResult = await worker.recognize(back.grayscale, { rotateAuto: true });
    const correctedColor = async (side: { color: Buffer }, rotateRadians: number) => {
      const correctedAngle = -(rotateRadians || 0) * (180 / Math.PI);
      return Math.abs(correctedAngle) > 0.5
        ? await sharp(side.color).rotate(correctedAngle).png().toBuffer()
        : side.color;
    };
    const frontRotate = frontResult.data.rotateRadians ?? 0;
    const backRotate = backResult.data.rotateRadians ?? 0;
    return {
      front: {
        text: frontResult.data.text,
        color: await correctedColor(front, frontRotate),
        rotateRadians: frontRotate,
      },
      back: {
        text: backResult.data.text,
        color: await correctedColor(back, backRotate),
        rotateRadians: backRotate,
      },
    };
  } finally {
    await worker.terminate();
  }
}

export async function cropPortrait(frontColor: Buffer): Promise<Buffer> {
  const { width = 0, height = 0 } = await sharp(frontColor).metadata();
  if (width < 200 || height < 120) throw new CnicVerificationError("FIELDS_UNREADABLE", "The CNIC portrait could not be cropped. Upload a clearer front image.");
  return sharp(frontColor)
    .extract({
      left: Math.round(width * 0.04),
      top: Math.round(height * 0.17),
      width: Math.round(width * 0.33),
      height: Math.round(height * 0.66),
    })
    .resize({ width: 420, height: 560, fit: "cover" })
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
}
