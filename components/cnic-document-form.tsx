"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getCnicFileError, makeCnicStoragePath } from "@/lib/cnic-document";
import { createClient } from "@/lib/supabase/client";

export function CnicDocumentForm({ currentPath }: { currentPath: string | null }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveDocument(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!file) return setError("Choose a clear image of your CNIC.");
    const fileError = getCnicFileError(file);
    if (fileError) return setError(fileError);

    setBusy(true);
    const supabase = createClient();
    let newPath: string | null = null;
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) return setError("Your session has expired. Sign in again and retry.");

      newPath = makeCnicStoragePath(user.id, file);
      const { error: uploadError } = await supabase.storage.from("verification-docs").upload(newPath, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) return setError("We could not upload the CNIC photo. Check the image and try again.");

      const { error: saveError } = await supabase.rpc("save_my_lister_verification_document", {
        p_verification_document_path: newPath,
      });
      if (saveError) {
        await supabase.storage.from("verification-docs").remove([newPath]);
        newPath = null;
        return setError(saveError.message.includes("Complete your name")
          ? "Complete your full name, phone, public profile name, and introduction first, then add the CNIC photo."
          : "We could not save the private CNIC photo. Check your profile and try again.");
      }

      let cleanupNotice = "";
      if (currentPath && currentPath !== newPath) {
        const { error: cleanupError } = await supabase.storage.from("verification-docs").remove([currentPath]);
        if (cleanupError) cleanupNotice = " The previous private image could not be cleared; please retry later.";
      }
      newPath = null;
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setMessage(`Your CNIC photo is saved privately.${cleanupNotice}`);
      router.refresh();
    } catch {
      if (newPath) await supabase.storage.from("verification-docs").remove([newPath]);
      setError("We could not save the CNIC photo. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="rounded-2xl border border-line bg-page p-4" onSubmit={saveDocument}>
    <div className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-brand"><ShieldCheck aria-hidden="true" size={19} /></span>
      <div className="min-w-0">
        <h3 className="font-bold">CNIC photo <span className="text-danger">Required</span></h3>
        <p className="mt-1 text-sm leading-6 text-muted">{currentPath ? "A private CNIC image is on file. Replace it if it is blurry or out of date." : "Add a clear CNIC image to finish your property profile."} Only you and authorized Basera admins can view it.</p>
      </div>
    </div>
    <label className="mt-4 block text-sm font-semibold" htmlFor="profile-cnic-upload">{currentPath ? "Choose replacement image" : "Upload CNIC image"}
      <input accept="image/jpeg,image/png,image/webp" className="form-input mt-2" id="profile-cnic-upload" onChange={(event) => setFile(event.target.files?.[0] ?? null)} ref={fileInput} type="file" />
    </label>
    <p className="mt-2 text-xs text-muted">JPG, PNG, or WebP · maximum 5 MB · private upload</p>
    {error ? <p aria-live="polite" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{error}</p> : null}
    {message ? <p aria-live="polite" className="mt-3 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-brand-dark" role="status">{message}</p> : null}
    <button className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60" disabled={busy || !file} type="submit">{busy ? "Saving privately…" : currentPath ? "Replace CNIC photo" : "Save CNIC photo"}</button>
  </form>;
}
