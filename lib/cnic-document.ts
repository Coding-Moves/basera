const acceptedCnicTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/tiff", "tiff"],
  ["image/tif", "tif"],
  ["image/bmp", "bmp"],
  ["image/x-ms-bmp", "bmp"],
  ["application/pdf", "pdf"],
]);

export const MAX_CNIC_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_CNIC_PDF_BYTES = 15 * 1024 * 1024;

export function getCnicFileError(file: File): string | null {
  const extension = acceptedCnicTypes.get(file.type);
  if (!extension) return "Choose a JPG, PNG, WebP, TIFF, BMP, or PDF CNIC file.";
  const maxBytes = extension === "pdf" ? MAX_CNIC_PDF_BYTES : MAX_CNIC_IMAGE_BYTES;
  if (file.size <= 0 || file.size > maxBytes) {
    return extension === "pdf"
      ? "The CNIC PDF must be smaller than 15 MB."
      : "Each CNIC image must be smaller than 10 MB.";
  }
  return null;
}

export function makeCnicStoragePath(userId: string, file: File): string {
  const extension = acceptedCnicTypes.get(file.type) ?? "jpg";
  return `${userId}/upload-${crypto.randomUUID()}.${extension}`;
}
