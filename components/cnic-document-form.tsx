import { CnicVerificationUploader } from "@/components/cnic-verification-uploader";
import type { CnicVerificationResult } from "@/lib/kyc/types";

export function CnicDocumentForm({
  currentPath,
  initialVerification = null,
}: {
  currentPath: string | null;
  initialVerification?: CnicVerificationResult | null;
}) {
  return <section className="space-y-4">
    {currentPath && !initialVerification ? <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-900">A private CNIC image is on file, but it has not passed the two-side document checks. Upload both sides to receive the badge.</p> : null}
    <CnicVerificationUploader initialResult={initialVerification} />
  </section>;
}
