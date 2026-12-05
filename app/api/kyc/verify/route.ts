import { createHmac, randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";
import {
  calculateSharpness,
  classifyCnicSide,
  CnicVerificationError,
  cropPortrait,
  extractCnicFields,
  normalizeImage,
  recognizeSides,
} from "@/lib/kyc/cnic-ocr";
import type { CnicVerificationEvent, CnicVerificationResult } from "@/lib/kyc/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const bucket = "verification-docs";
const maxImageBytes = 10 * 1024 * 1024;
const maxPdfBytes = 15 * 1024 * 1024;
const defaultSharpnessThreshold = 80;
const encoder = new TextEncoder();

type UploadPayload =
  | { mode: "images"; frontPath?: string; backPath?: string }
  | { mode: "pdf"; pdfPath?: string };

type Progress = (event: CnicVerificationEvent) => void;

function createEventResponse(run: (send: Progress) => Promise<void>) {
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send: Progress = (event) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      try {
        await run(send);
      } catch (error) {
        const known = error instanceof CnicVerificationError;
        send({
          step: "failed",
          code: known ? error.code : "PROCESSING_FAILED",
          message: known ? error.message : "We could not verify these CNIC files. Please try again with clear images.",
        });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "Content-Type": "text/event-stream; charset=utf-8",
      "X-Accel-Buffering": "no",
    },
  });
}

function isOwnedStoragePath(path: unknown, userId: string): path is string {
  if (typeof path !== "string" || path.length > 500 || path.includes("\\")) return false;
  const segments = path.split("/");
  return segments.length === 2 && segments[0] === userId && Boolean(segments[1]) && !segments[1].includes("..");
}

function isPdf(buffer: Buffer) {
  return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}

function makeFingerprint(cnicNumber: string) {
  const secret = process.env.CNIC_FINGERPRINT_SECRET;
  if (!secret || secret.length < 32) throw new CnicVerificationError("PROCESSING_FAILED", "CNIC verification is not configured on the server yet.");
  return createHmac("sha256", secret).update(cnicNumber.replace(/\D/gu, "")).digest("hex");
}

async function downloadUpload(admin: ReturnType<typeof createSupabaseClient<Database>>, path: string, maxBytes: number) {
  const { data, error } = await admin.storage.from(bucket).download(path);
  if (error || !data) throw new CnicVerificationError("INVALID_FILE", "We could not read one of the uploaded CNIC files. Upload it again.");
  if (data.size <= 0 || data.size > maxBytes) throw new CnicVerificationError("INVALID_FILE", "One CNIC file exceeds the allowed size.");
  return Buffer.from(await data.arrayBuffer());
}

async function removeStorageFiles(admin: ReturnType<typeof createSupabaseClient<Database>>, paths: string[]) {
  const uniquePaths = [...new Set(paths.filter(Boolean))];
  if (uniquePaths.length) await admin.storage.from(bucket).remove(uniquePaths);
}

async function getImageBuffers(payload: UploadPayload, admin: ReturnType<typeof createSupabaseClient<Database>>) {
  if (payload.mode === "images") {
    if (!payload.frontPath) throw new CnicVerificationError("MISSING_SIDE", "The front side of your CNIC is missing. Upload the side with your photo and identity number.");
    if (!payload.backPath) throw new CnicVerificationError("MISSING_SIDE", "The back side of your CNIC is missing. Upload the side with your current and permanent addresses.");
    if (payload.frontPath === payload.backPath) throw new CnicVerificationError("INVALID_FILE", "Choose a different image file for each side of your CNIC.");
    const [front, back] = await Promise.all([
      downloadUpload(admin, payload.frontPath, maxImageBytes),
      downloadUpload(admin, payload.backPath, maxImageBytes),
    ]);
    if (isPdf(front) || isPdf(back)) throw new CnicVerificationError("INVALID_FILE", "Choose two images for front and back, or upload one two-page PDF.");
    return [front, back] as const;
  }

  if (!payload.pdfPath) throw new CnicVerificationError("MISSING_SIDE", "Upload a two-page PDF containing both sides of your CNIC.");
  const pdfBuffer = await downloadUpload(admin, payload.pdfPath, maxPdfBytes);
  if (!isPdf(pdfBuffer)) throw new CnicVerificationError("INVALID_FILE", "This file is not a readable PDF. Upload a two-page CNIC PDF or two images.");
  const { pdf } = await import("pdf-to-img");
  const document = await pdf(`data:application/pdf;base64,${pdfBuffer.toString("base64")}`, { scale: 300 / 72 });
  if (document.length < 2) throw new CnicVerificationError("MISSING_SIDE", "The back side is missing from the PDF. Add the CNIC page showing your current and permanent addresses as page 2.");
  if (document.length !== 2) throw new CnicVerificationError("INVALID_SIDES", "The PDF must contain exactly two pages: the front and back of one CNIC.");
  const [front, back] = await Promise.all([document.getPage(1), document.getPage(2)]);
  return [Buffer.from(front), Buffer.from(back)] as const;
}

function getOrientationFailure(frontSide: string, backSide: string): CnicVerificationError | null {
  if (frontSide === "front" && backSide === "back") return null;
  if (frontSide === "back" && backSide === "front") return null;
  if (frontSide === "front" && backSide === "front") {
    return new CnicVerificationError("INVALID_SIDES", "Two front sides were detected. Upload the back side showing the addresses.");
  }
  if (frontSide === "back" && backSide === "back") {
    return new CnicVerificationError("INVALID_SIDES", "Two back sides were detected. Upload the front side showing the photo and identity number.");
  }
  if (frontSide === "front" || backSide === "front") {
    return new CnicVerificationError("MISSING_SIDE", "The back side of the CNIC could not be found. Upload the side showing the addresses.");
  }
  if (frontSide === "back" || backSide === "back") {
    return new CnicVerificationError("MISSING_SIDE", "The front side of the CNIC could not be found. Upload the side showing the photo and identity number.");
  }
  return new CnicVerificationError("INVALID_SIDES", "These files do not look like the two sides of a Pakistani CNIC. Check the files and upload both sides.");
}

function normalizePayload(value: unknown, userId: string): UploadPayload {
  if (!value || typeof value !== "object") throw new CnicVerificationError("INVALID_FILE", "Choose a PDF or both CNIC images.");
  const input = value as Record<string, unknown>;
  if (input.mode === "images") {
    const frontPath = input.frontPath;
    const backPath = input.backPath;
    if (frontPath !== undefined && !isOwnedStoragePath(frontPath, userId)) throw new CnicVerificationError("INVALID_FILE", "The front image path is invalid.");
    if (backPath !== undefined && !isOwnedStoragePath(backPath, userId)) throw new CnicVerificationError("INVALID_FILE", "The back image path is invalid.");
    return { mode: "images", frontPath: frontPath as string | undefined, backPath: backPath as string | undefined };
  }
  if (input.mode === "pdf") {
    const pdfPath = input.pdfPath;
    if (pdfPath !== undefined && !isOwnedStoragePath(pdfPath, userId)) throw new CnicVerificationError("INVALID_FILE", "The PDF path is invalid.");
    return { mode: "pdf", pdfPath: pdfPath as string | undefined };
  }
  throw new CnicVerificationError("INVALID_FILE", "Choose one two-page PDF or two CNIC images.");
}

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });

  let userId: string;
  try {
    const userClient = await createServerClient();
    const { data: { user }, error } = await userClient.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Sign in again before verifying your CNIC." }, { status: 401 });
    userId = user.id;
  } catch {
    return NextResponse.json({ error: "CNIC verification is unavailable. Check the server configuration." }, { status: 503 });
  }

  const config = getSupabasePublicConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!config || !serviceRoleKey) return NextResponse.json({ error: "CNIC verification is unavailable. Check the server configuration." }, { status: 503 });

  const admin = createSupabaseClient<Database>(config.url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
  let payload: UploadPayload;
  let requestBody: unknown;
  try {
    requestBody = await request.json();
    payload = normalizePayload(requestBody, userId);
  } catch (error) {
    const known = error instanceof CnicVerificationError;
    const rawPaths = requestBody && typeof requestBody === "object" ? requestBody as Record<string, unknown> : {};
    const cleanupPaths = [rawPaths.frontPath, rawPaths.backPath, rawPaths.pdfPath]
      .filter((path): path is string => isOwnedStoragePath(path, userId));
    return createEventResponse(async (send) => {
      await removeStorageFiles(admin, cleanupPaths);
      send({
        step: "failed",
        code: known ? error.code : "INVALID_FILE",
        message: known ? error.message : "Choose one two-page PDF or two CNIC images.",
      });
    });
  }

  const rawPaths = payload.mode === "images"
    ? [payload.frontPath, payload.backPath].filter((path): path is string => Boolean(path))
    : [payload.pdfPath].filter((path): path is string => Boolean(path));

  return createEventResponse(async (send) => {
    const outputPaths: string[] = [];
    let keepOutputPaths = false;
    try {
      send({ step: "normalizing_files", state: "started" });
      const [rawFront, rawBack] = await getImageBuffers(payload, admin);
      const [first, second] = await Promise.all([normalizeImage(rawFront), normalizeImage(rawBack)]);
      send({ step: "normalizing_files", state: "completed" });

      send({ step: "checking_blur", state: "started" });
      const [firstSharpness, secondSharpness] = await Promise.all([
        calculateSharpness(first.grayscale),
        calculateSharpness(second.grayscale),
      ]);
      const thresholdValue = Number(process.env.CNIC_MIN_LAPLACIAN_VARIANCE ?? defaultSharpnessThreshold);
      const threshold = Number.isFinite(thresholdValue) && thresholdValue > 0 ? thresholdValue : defaultSharpnessThreshold;
      const firstSideLabel = payload.mode === "images" ? "Front image" : "First PDF page";
      const secondSideLabel = payload.mode === "images" ? "Back image" : "Second PDF page";
      const blurrySides: string[] = [];
      if (firstSharpness < threshold) blurrySides.push(firstSideLabel);
      if (secondSharpness < threshold) blurrySides.push(secondSideLabel);
      if (blurrySides.length) {
        const message = blurrySides.length === 2
          ? "Both CNIC images are too blurry. Retake both sides in bright, even light and keep the card in focus."
          : `${blurrySides[0]} of the CNIC is too blurry. Retake that side in bright, even light.`;
        throw new CnicVerificationError("BLURRY_IMAGE", message);
      }
      send({ step: "checking_blur", state: "completed" });

      send({ step: "verifying_both_sides", state: "started" });
      const recognized = await recognizeSides(first, second);
      const firstSide = classifyCnicSide(recognized.front.text, recognized.front.evidence);
      const secondSide = classifyCnicSide(recognized.back.text, recognized.back.evidence);
      const orientationFailure = getOrientationFailure(firstSide, secondSide);
      if (orientationFailure) throw orientationFailure;
      const front = firstSide === "front" ? recognized.front : recognized.back;
      const back = firstSide === "back" ? recognized.front : recognized.back;
      const fields = extractCnicFields(front.text, back.text);
      if (!fields.cnicNumber) throw new CnicVerificationError("CNIC_UNREADABLE", "We could not read the 13-digit identity number. Retake the front side with the full number in focus.");
      send({ step: "verifying_both_sides", state: "completed" });

      send({ step: "extracting_fields", state: "started" });
      const portraitBuffer = await cropPortrait(front.color);
      send({ step: "extracting_fields", state: "completed" });

      send({ step: "checking_uniqueness", state: "started" });
      const fingerprint = makeFingerprint(fields.cnicNumber);
      const { data: duplicate, error: duplicateError } = await admin.from("cnic_verifications")
        .select("profile_id")
        .eq("cnic_fingerprint", fingerprint)
        .maybeSingle();
      if (duplicateError) throw new CnicVerificationError("PROCESSING_FAILED", "We could not check whether this CNIC is already registered. Please retry.");
      if (duplicate && duplicate.profile_id !== userId) {
        throw new CnicVerificationError("DUPLICATE_CNIC", "An account with this CNIC already exists.");
      }
      send({ step: "checking_uniqueness", state: "completed" });

      const { data: previous, error: previousError } = await admin.from("cnic_verifications")
        .select("front_storage_path, back_storage_path, portrait_storage_path")
        .eq("profile_id", userId)
        .maybeSingle();
      if (previousError) throw new CnicVerificationError("PROCESSING_FAILED", "We could not load your previous private verification record. Please retry.");
      const newFrontPath = `${userId}/verified-${randomUUID()}-front.png`;
      const newBackPath = `${userId}/verified-${randomUUID()}-back.png`;
      const newPortraitPath = `${userId}/verified-${randomUUID()}-portrait.jpg`;
      outputPaths.push(newFrontPath, newBackPath, newPortraitPath);

      for (const [path, buffer, contentType] of [
        [newFrontPath, front.color, "image/png"],
        [newBackPath, back.color, "image/png"],
        [newPortraitPath, portraitBuffer, "image/jpeg"],
      ] as const) {
        const { error: storageError } = await admin.storage.from(bucket).upload(path, new Uint8Array(buffer), {
          contentType,
          cacheControl: "3600",
          upsert: false,
        });
        if (storageError) throw new CnicVerificationError("PROCESSING_FAILED", "We could not securely save the verified CNIC images. Please retry.");
      }

      const { data: signedPortrait, error: signedUrlError } = await admin.storage.from(bucket).createSignedUrl(newPortraitPath, 3600);
      if (signedUrlError || !signedPortrait?.signedUrl) throw new CnicVerificationError("PROCESSING_FAILED", "The CNIC was checked, but we could not load the private portrait. Please retry.");

      const { error: saveError } = await admin.rpc("complete_cnic_verification", {
        p_profile_id: userId,
        p_cnic_number: fields.cnicNumber,
        p_cnic_fingerprint: fingerprint,
        p_full_name: fields.fullName || null,
        p_father_name: fields.fatherName || null,
        p_date_of_birth: fields.dateOfBirth || null,
        p_gender: fields.gender || null,
        p_current_address: fields.currentAddress || null,
        p_permanent_address: fields.permanentAddress || null,
        p_front_storage_path: newFrontPath,
        p_back_storage_path: newBackPath,
        p_portrait_storage_path: newPortraitPath,
      });
      if (saveError?.code === "23505") throw new CnicVerificationError("DUPLICATE_CNIC", "An account with this CNIC already exists.");
      if (saveError) throw new CnicVerificationError("PROCESSING_FAILED", "We could not save the CNIC verification. Please retry.");

      keepOutputPaths = true;
      const result: CnicVerificationResult = {
        frontStoragePath: newFrontPath,
        backStoragePath: newBackPath,
        portraitStoragePath: newPortraitPath,
        portraitUrl: signedPortrait.signedUrl,
        fields,
      };
      await removeStorageFiles(admin, [
        ...rawPaths,
        ...(previous?.front_storage_path ? [previous.front_storage_path] : []),
        ...(previous?.back_storage_path ? [previous.back_storage_path] : []),
        ...(previous?.portrait_storage_path ? [previous.portrait_storage_path] : []),
      ]);
      send({ step: "completed", state: "completed", result });
    } catch (error) {
      if (!keepOutputPaths) await removeStorageFiles(admin, outputPaths);
      throw error;
    } finally {
      await removeStorageFiles(admin, rawPaths);
    }
  });
}
