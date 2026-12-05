"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, BadgeCheck, Check, FileText, ImagePlus, LoaderCircle, ShieldCheck, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getCnicFileError, makeCnicStoragePath } from "@/lib/cnic-document";
import type { CnicVerificationCode, CnicVerificationEvent, CnicVerificationResult, CnicVerificationStep } from "@/lib/kyc/types";

/* eslint-disable @next/next/no-img-element -- CNIC portraits use short-lived private URLs and must not pass through an image proxy. */

const steps: { id: CnicVerificationStep; label: string }[] = [
  { id: "uploading", label: "Uploading CNIC files" },
  { id: "normalizing_files", label: "Preparing images" },
  { id: "checking_blur", label: "Checking image clarity" },
  { id: "verifying_both_sides", label: "Checking front and back" },
  { id: "extracting_fields", label: "Reading CNIC details" },
  { id: "checking_uniqueness", label: "Checking for an existing CNIC" },
  { id: "completed", label: "Document checks complete" },
];

const errorInstructions: Record<CnicVerificationCode, string> = {
  MISSING_SIDE: "Upload both sides of the CNIC. For a PDF, include both sides as separate pages.",
  BLURRY_IMAGE: "Retake the requested side in bright, even light. Keep the full CNIC inside the frame and in focus.",
  INVALID_SIDES: "Upload the front with the photo and identity number, plus the back with the address details.",
  DUPLICATE_CNIC: "An account with this CNIC already exists. Sign in to that account or contact Basera support if you think this is a mistake.",
  CNIC_UNREADABLE: "Retake the front side so all 13 digits are sharp and visible.",
  INVALID_FILE: "Choose a clear PDF or supported image file and upload it again.",
  FIELDS_UNREADABLE: "We could not read the CNIC portrait or details. Retake both sides in good light.",
  PROCESSING_FAILED: "We could not complete the check. Check your connection and try again.",
};

type VerificationError = { code: CnicVerificationCode; message: string };

function errorFromEvent(event: CnicVerificationEvent): VerificationError {
  const code = event.code ?? "PROCESSING_FAILED";
  return { code, message: event.message ?? errorInstructions[code] };
}

function failedStepFor(code: CnicVerificationCode, fallback: CnicVerificationStep | null): CnicVerificationStep {
  if (code === "MISSING_SIDE" || code === "INVALID_SIDES") return "verifying_both_sides";
  if (code === "BLURRY_IMAGE") return "checking_blur";
  if (code === "DUPLICATE_CNIC") return "checking_uniqueness";
  if (code === "CNIC_UNREADABLE" || code === "FIELDS_UNREADABLE") return "extracting_fields";
  if (code === "INVALID_FILE") return "uploading";
  return fallback ?? "normalizing_files";
}

async function readEvents(response: Response, onEvent: (event: CnicVerificationEvent) => void) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("The verification progress stream is unavailable.");
  const decoder = new TextDecoder();
  let pending = "";
  while (true) {
    const { done, value } = await reader.read();
    pending += decoder.decode(value, { stream: !done });
    const blocks = pending.split("\n\n");
    pending = blocks.pop() ?? "";
    for (const block of blocks) {
      const line = block.split("\n").find((entry) => entry.startsWith("data: "));
      if (!line) continue;
      onEvent(JSON.parse(line.slice(6)) as CnicVerificationEvent);
    }
    if (done) break;
  }
}

function VerifiedDetails({ result }: { result: CnicVerificationResult }) {
  const entries = [
    ["CNIC number", result.fields.cnicNumber],
    ["Name", result.fields.fullName],
    ["Father name", result.fields.fatherName],
    ["Date of birth", result.fields.dateOfBirth],
    ["Gender", result.fields.gender],
    ["Current address", result.fields.currentAddress],
    ["Permanent address", result.fields.permanentAddress],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));

  return <div className="mt-5 overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50">
    <div className="flex items-center gap-3 border-b border-emerald-200 px-4 py-3">
      <span className="grid size-9 place-items-center rounded-full bg-emerald-600 text-white"><BadgeCheck aria-hidden="true" size={20} /></span>
      <div><p className="font-bold text-emerald-950">CNIC document checks passed</p><p className="text-xs text-emerald-800">The number is unique in Basera and both sides passed the image checks.</p></div>
    </div>
    <div className="grid gap-4 p-4 sm:grid-cols-[112px_minmax(0,1fr)]">
      <img alt="Private portrait cropped from the CNIC" className="aspect-[4/5] w-28 rounded-xl object-cover shadow-sm" src={result.portraitUrl} />
      <dl className="grid content-start gap-x-4 gap-y-2 sm:grid-cols-2">
        {entries.map(([label, value]) => <div className="min-w-0" key={label}>
          <dt className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">{label}</dt>
          <dd className="mt-0.5 break-words text-sm font-semibold text-emerald-950">{value}</dd>
        </div>)}
      </dl>
    </div>
    <p className="px-4 pb-4 text-xs leading-5 text-emerald-800">Automated document checks do not contact NADRA or perform biometric identity matching. Your CNIC images and extracted details remain private.</p>
  </div>;
}

export function CnicVerificationUploader({
  initialResult = null,
  onVerified,
}: {
  initialResult?: CnicVerificationResult | null;
  onVerified?: (result: CnicVerificationResult) => void;
}) {
  const router = useRouter();
  const firstInput = useRef<HTMLInputElement>(null);
  const backInput = useRef<HTMLInputElement>(null);
  const pdfInput = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"images" | "pdf">("images");
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [activeStep, setActiveStep] = useState<CnicVerificationStep | null>(null);
  const [failedStep, setFailedStep] = useState<CnicVerificationStep | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Set<CnicVerificationStep>>(new Set());
  const [result, setResult] = useState<CnicVerificationResult | null>(initialResult);
  const [failure, setFailure] = useState<VerificationError | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [inlineError, setInlineError] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);

  function selectMode(nextMode: "images" | "pdf") {
    if (busy) return;
    setMode(nextMode);
    setInlineError("");
    setFailure(null);
    setFailedStep(null);
  }

  function selectFile(side: "front" | "back" | "pdf", file: File | null) {
    setInlineError("");
    setFailure(null);
    setFailedStep(null);
    if (!file) {
      if (side === "front") setFrontFile(null);
      if (side === "back") setBackFile(null);
      if (side === "pdf") setPdfFile(null);
      return;
    }
    const fileError = getCnicFileError(file);
    if (fileError) {
      setInlineError(fileError);
      return;
    }
    if (side === "front") setFrontFile(file);
    if (side === "back") setBackFile(file);
    if (side === "pdf") setPdfFile(file);
  }

  function updateProgress(event: CnicVerificationEvent) {
    if (event.step === "failed") {
      const nextFailure = errorFromEvent(event);
      setFailure(nextFailure);
      setActiveStep("failed");
      setFailedStep(failedStepFor(nextFailure.code, activeStep));
      setInlineError(nextFailure.message);
      setDialogOpen(true);
      return;
    }
    if (event.state === "started") {
      setActiveStep(event.step);
      const activeIndex = steps.findIndex((step) => step.id === event.step);
      setCompletedSteps((previous) => {
        const next = new Set(previous);
        for (const step of steps.slice(0, activeIndex)) next.add(step.id);
        return next;
      });
    }
    if (event.state === "completed") {
      setCompletedSteps((previous) => new Set(previous).add(event.step));
      if (event.result) {
        setResult(event.result);
        setActiveStep("completed");
        setFailure(null);
        setInlineError("");
        setDialogOpen(true);
        onVerified?.(event.result);
        router.refresh();
      }
    }
  }

  async function verify() {
    setInlineError("");
    setFailure(null);
    setDialogOpen(false);
    setCompletedSteps(new Set());
    setFailedStep(null);

    if (mode === "images" && !frontFile) {
      const error = { code: "MISSING_SIDE" as const, message: "The front side of your CNIC is missing. Upload the side with your photo and identity number." };
      setFailure(error);
      setInlineError(error.message);
      setActiveStep("failed");
      setFailedStep("verifying_both_sides");
      setDialogOpen(true);
      return;
    }
    if (mode === "images" && !backFile) {
      const error = { code: "MISSING_SIDE" as const, message: "The back side of your CNIC is missing. Upload the side showing your current and permanent addresses." };
      setFailure(error);
      setInlineError(error.message);
      setActiveStep("failed");
      setFailedStep("verifying_both_sides");
      setDialogOpen(true);
      return;
    }
    if (mode === "pdf" && !pdfFile) {
      const error = { code: "MISSING_SIDE" as const, message: "Upload one PDF with the front and back of your CNIC on two pages." };
      setFailure(error);
      setInlineError(error.message);
      setActiveStep("failed");
      setFailedStep("verifying_both_sides");
      setDialogOpen(true);
      return;
    }

    const files = mode === "images" ? [frontFile!, backFile!] : [pdfFile!];
    const invalidFile = files.find((file) => getCnicFileError(file));
    if (invalidFile) {
      const fileError = getCnicFileError(invalidFile) ?? "Choose a supported CNIC file.";
      setInlineError(fileError);
      return;
    }

    if (!privacyConsent) {
      setInlineError("Read the Privacy Policy and confirm consent before uploading your CNIC.");
      return;
    }

    setBusy(true);
    setActiveStep("uploading");
    const supabase = createClient();
    const uploadedPaths: string[] = [];
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Your session has expired. Sign in again and retry.");
      const uploadResults = await Promise.allSettled(files.map(async (file) => {
        const path = makeCnicStoragePath(user.id, file);
        uploadedPaths.push(path);
        const { error: uploadError } = await supabase.storage.from("verification-docs").upload(path, file, {
          cacheControl: "0",
          contentType: file.type,
          upsert: false,
        });
        if (uploadError) throw new Error("We could not upload the CNIC file. Check its format and try again.");
        return path;
      }));
      const failedUpload = uploadResults.find((result): result is PromiseRejectedResult => result.status === "rejected");
      if (failedUpload) throw failedUpload.reason;
      const paths = uploadResults.map((result) => (result as PromiseFulfilledResult<string>).value);
      setCompletedSteps(new Set(["uploading"]));

      const payload = mode === "images"
        ? { mode, frontPath: paths[0], backPath: paths[1] }
        : { mode, pdfPath: paths[0] };
      const response = await fetch("/api/kyc/verify", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error ?? "CNIC verification is unavailable. Please retry.");
      }
      let receivedResult = false;
      let receivedFailure = false;
      await readEvents(response, (event) => {
        updateProgress(event);
        if (event.step === "failed") receivedFailure = true;
        if (event.step === "completed" && event.result) receivedResult = true;
      });
      if (!receivedResult && !receivedFailure) {
        setInlineError("The verification stream ended before it returned a result. Please retry.");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "We could not verify these files. Please try again.";
      const nextFailure = { code: "PROCESSING_FAILED" as const, message };
      setFailure(nextFailure);
      setInlineError(message);
      setFailedStep(failedStepFor(nextFailure.code, activeStep));
      setActiveStep("failed");
      setDialogOpen(true);
      await supabase.storage.from("verification-docs").remove(uploadedPaths);
    } finally {
      setBusy(false);
    }
  }

  function focusUploader() {
    setDialogOpen(false);
    setFailure(null);
    setActiveStep(null);
    setCompletedSteps(new Set());
    setFailedStep(null);
    setInlineError("");
    window.setTimeout(() => {
      const input = mode === "pdf" ? pdfInput.current : firstInput.current;
      input?.scrollIntoView({ behavior: "smooth", block: "center" });
      input?.focus();
    }, 0);
  }

  return <div className="rounded-2xl border border-line bg-page p-4 sm:p-5">
    <div className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-brand"><ShieldCheck aria-hidden="true" size={19} /></span>
      <div>
        <h3 className="font-bold">CNIC document check <span className="text-danger">Required</span></h3>
        <p className="mt-1 text-sm leading-6 text-muted">Upload both sides or a two-page PDF. Basera checks image clarity, CNIC text and whether the number is already registered.</p>
      </div>
    </div>

    <div className="mt-4 inline-flex rounded-xl bg-white p-1" role="group" aria-label="CNIC upload type">
      <button aria-pressed={mode === "images"} className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition ${mode === "images" ? "bg-brand text-white" : "text-muted hover:text-ink"}`} disabled={busy} onClick={() => selectMode("images")} type="button">Two images</button>
      <button aria-pressed={mode === "pdf"} className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition ${mode === "pdf" ? "bg-brand text-white" : "text-muted hover:text-ink"}`} disabled={busy} onClick={() => selectMode("pdf")} type="button">Two-page PDF</button>
    </div>

    {mode === "images" ? <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="flex min-h-28 cursor-pointer flex-col justify-center rounded-xl border border-dashed border-line bg-white px-4 py-3 transition hover:border-brand/50" htmlFor="cnic-front-file" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); selectFile("front", event.dataTransfer.files?.[0] ?? null); }}>
        <span className="flex items-center gap-2 text-sm font-bold"><ImagePlus aria-hidden="true" className="text-brand" size={18} /> Front side</span>
        <span className="mt-1 truncate text-xs text-muted">{frontFile?.name ?? "Photo and identity number · max 10 MB"}</span>
        <input accept="image/jpeg,image/png,image/webp,image/tiff,image/bmp" className="sr-only" disabled={busy} id="cnic-front-file" onChange={(event) => selectFile("front", event.target.files?.[0] ?? null)} ref={firstInput} type="file" />
      </label>
      <label className="flex min-h-28 cursor-pointer flex-col justify-center rounded-xl border border-dashed border-line bg-white px-4 py-3 transition hover:border-brand/50" htmlFor="cnic-back-file" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); selectFile("back", event.dataTransfer.files?.[0] ?? null); }}>
        <span className="flex items-center gap-2 text-sm font-bold"><ImagePlus aria-hidden="true" className="text-brand" size={18} /> Back side</span>
        <span className="mt-1 truncate text-xs text-muted">{backFile?.name ?? "Address details · max 10 MB"}</span>
        <input accept="image/jpeg,image/png,image/webp,image/tiff,image/bmp" className="sr-only" disabled={busy} id="cnic-back-file" onChange={(event) => selectFile("back", event.target.files?.[0] ?? null)} ref={backInput} type="file" />
      </label>
    </div> : <label className="mt-4 flex min-h-28 cursor-pointer flex-col justify-center rounded-xl border border-dashed border-line bg-white px-4 py-3 transition hover:border-brand/50" htmlFor="cnic-pdf-file" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); selectFile("pdf", event.dataTransfer.files?.[0] ?? null); }}>
      <span className="flex items-center gap-2 text-sm font-bold"><FileText aria-hidden="true" className="text-brand" size={18} /> CNIC PDF</span>
      <span className="mt-1 truncate text-xs text-muted">{pdfFile?.name ?? "Both sides on two pages · max 15 MB"}</span>
      <input accept="application/pdf,.pdf" className="sr-only" disabled={busy} id="cnic-pdf-file" onChange={(event) => selectFile("pdf", event.target.files?.[0] ?? null)} ref={pdfInput} type="file" />
    </label>}

    <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-muted"><ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-brand" size={15} /> CNIC images and extracted details stay private. Automated document checks do not contact NADRA or perform biometric matching.</p>
    {inlineError ? <p aria-live="polite" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{inlineError}</p> : null}

    <div className="mt-4 rounded-xl border border-line bg-white p-3">
      <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-ink">
        <input checked={privacyConsent} className="mt-1 size-4 accent-brand" disabled={busy} onChange={(event) => setPrivacyConsent(event.target.checked)} type="checkbox" />
        <span>I agree to Basera processing my CNIC images and extracted details for this document check and duplicate check.</span>
      </label>
      <p className="ml-7 mt-1 text-xs leading-5 text-muted">Read the <Link className="font-semibold text-brand underline underline-offset-2" href="/privacy">Privacy Policy</Link> before uploading.</p>
    </div>

    <button className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60" disabled={busy} onClick={() => void verify()} type="button">
      {busy ? <><LoaderCircle aria-hidden="true" className="animate-spin" size={17} /> Checking CNIC…</> : <><Upload aria-hidden="true" size={17} /> {result ? "Verify replacement CNIC" : "Upload and verify CNIC"}</>}
    </button>

    <div className="mt-5 rounded-xl border border-line bg-white p-3" aria-live="polite">
      <ol className="grid gap-2 sm:grid-cols-2">
        {steps.map((step) => {
          const active = activeStep === step.id && busy;
          const complete = completedSteps.has(step.id) || (step.id === "completed" && Boolean(result));
          const failed = failedStep === step.id && Boolean(failure) && !complete;
          return <li className={`flex items-center gap-2 text-xs ${active ? "font-bold text-brand-dark" : complete ? "font-semibold text-emerald-800" : failed ? "font-semibold text-red-700" : "text-muted"}`} key={step.id}>
            <span className={`grid size-5 shrink-0 place-items-center rounded-full ${active ? "bg-brand-light text-brand" : complete ? "bg-emerald-100 text-emerald-700" : failed ? "bg-red-100 text-red-700" : "bg-page text-muted"}`}>
              {active ? <LoaderCircle aria-hidden="true" className="animate-spin" size={13} /> : complete ? <Check aria-hidden="true" size={13} /> : failed ? <AlertTriangle aria-hidden="true" size={12} /> : <span className="size-1.5 rounded-full bg-current" />}
            </span>
            {step.label}
          </li>;
        })}
      </ol>
    </div>

    {result ? <VerifiedDetails result={result} /> : null}

    {dialogOpen && failure ? <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4" role="presentation">
      <section aria-labelledby="cnic-warning-title" aria-modal="true" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" role="dialog">
        <span className="grid size-12 place-items-center rounded-full bg-red-100 text-red-700"><AlertTriangle aria-hidden="true" size={25} /></span>
        <h3 className="mt-4 text-xl font-extrabold text-ink" id="cnic-warning-title">CNIC needs attention</h3>
        <p className="mt-2 text-sm leading-6 text-muted">{failure.message}</p>
        <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm leading-5 text-red-900">{errorInstructions[failure.code]}</p>
        <button className="mt-5 min-h-11 w-full rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-brand-dark" onClick={focusUploader} type="button">Re-upload / Fix</button>
      </section>
    </div> : null}

    {dialogOpen && result && !failure ? <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4" role="presentation">
      <section aria-labelledby="cnic-success-title" aria-modal="true" className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl" role="dialog">
        <span className="mx-auto grid size-16 animate-[kyc-check-pop_380ms_cubic-bezier(.2,.8,.2,1)] place-items-center rounded-full bg-emerald-100 text-emerald-700"><BadgeCheck aria-hidden="true" size={36} /></span>
        <h3 className="mt-4 text-xl font-extrabold text-ink" id="cnic-success-title">CNIC checks passed</h3>
        <p className="mt-2 text-sm leading-6 text-muted">Both sides are readable, the CNIC number is unique in Basera, and your document badge is ready.</p>
        <button className="mt-5 min-h-11 w-full rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-brand-dark" onClick={() => setDialogOpen(false)} type="button">Continue</button>
      </section>
    </div> : null}
  </div>;
}
