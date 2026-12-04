const acceptedCnicTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

export const MAX_CNIC_FILE_BYTES = 5 * 1024 * 1024;

export function getCnicFileError(file: File): string | null {
  if (!acceptedCnicTypes.has(file.type)) return "Choose a JPG, PNG, or WebP image of your CNIC.";
  if (file.size <= 0 || file.size > MAX_CNIC_FILE_BYTES) return "The CNIC image must be smaller than 5 MB.";
  return null;
}

export function makeCnicStoragePath(userId: string, file: File): string {
  const extension = acceptedCnicTypes.get(file.type) ?? "jpg";
  return `${userId}/cnic-${crypto.randomUUID()}.${extension}`;
}
