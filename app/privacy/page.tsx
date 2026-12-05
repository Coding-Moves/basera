import type { Metadata } from "next";
import { Footer } from "@/components/site/Footer";
import { Navbar } from "@/components/site/Navbar";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Basera collects, uses, stores, and protects account and CNIC verification information.",
  alternates: { canonical: "/privacy" },
};

const sections = [
  {
    title: "Information Basera handles",
    content: [
      "We handle account details such as your email address, profile name, and contact number, along with property listings, enquiries, and visit requests you submit.",
      "If you choose to complete the CNIC document check, we temporarily receive the front and back images or a two-page PDF. For a successful check, we retain normalized front and back images, a cropped portrait, the CNIC number, and OCR fields that may include your name, father’s name, date of birth, gender, and addresses. We also store a keyed fingerprint used to detect duplicate CNIC numbers. These details remain linked to your Basera account, even if you have not finished lister setup.",
      "Basera uses authentication cookies to keep you signed in and a browser cookie to avoid counting the same visitor repeatedly in a listing’s view total. The application does not include advertising trackers.",
    ],
  },
  {
    title: "Why and how CNIC information is used",
    content: [
      "Basera uses these details to check that both sides are present, the images are readable, the document resembles a Pakistani CNIC, and the number has not already been used for another Basera profile. The check supports lister onboarding and the CNIC document-check badge.",
      "OCR runs on the Basera application server using bundled Tesseract data. CNIC files are not sent to an external OCR or AI model API. Basera does not contact NADRA or perform biometric identity matching. The result is an automated document check, not an official identity confirmation.",
    ],
  },
  {
    title: "What is visible to other people",
    content: [
      "CNIC numbers, extracted CNIC fields, and CNIC images are kept in private database and storage records. The lister can see their own verification details, and authorized Basera administrators may access them for support and review.",
      "An approved public lister profile may show a CNIC document-check badge. It does not show the CNIC number, extracted CNIC fields, or CNIC images. Other public profile and listing details are visible as described in the product.",
    ],
  },
  {
    title: "Storage, service providers, and security",
    content: [
      "Basera uses Supabase for account, database, and private file storage, and Vercel to host and run the application. These providers process information as needed to deliver the service. Sign-in emails are sent through the configured email delivery service.",
      "Access controls, row-level database policies, private file storage, and server-only credentials restrict access to verification data. The CNIC number is stored in the verification record so it can be shown to its owner; the keyed fingerprint is used for duplicate checks and does not replace that stored number. No online service can guarantee absolute security.",
    ],
  },
  {
    title: "Retention and requests",
    content: [
      "The original uploaded file is removed from temporary storage after each verification attempt. After a successful check, the normalized CNIC sides, cropped portrait, and extracted verification record remain associated with your Basera account. Replacing a verified document removes the previous saved files after the replacement succeeds.",
      "Basera does not currently provide a self-service CNIC or account deletion flow or an automatic expiration period for saved verification records. Email contact@codingmoves.com to request access, correction, or deletion, or to ask a question about your information.",
    ],
  },
];

export default function PrivacyPage() {
  return <main className="min-h-screen bg-page text-ink">
    <Navbar />
    <div className="site-shell py-10 sm:py-16">
      <article className="mx-auto max-w-4xl rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-brand">Basera · Privacy</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Privacy Policy</h1>
        <p className="mt-3 text-sm text-muted">Last updated December 5, 2026</p>
        <p className="mt-6 max-w-3xl text-base leading-7 text-muted">
          This page explains how Basera handles information when you use the service, including the Pakistani CNIC document check for listers.
          You can browse without submitting a CNIC; completing the check is required to create or publish a lister profile.
        </p>
        <div className="mt-8 grid gap-7">
          {sections.map((section) => <section key={section.title}>
            <h2 className="text-xl font-bold">{section.title}</h2>
            <div className="mt-3 grid gap-3 text-sm leading-7 text-muted">
              {section.content.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
          </section>)}
        </div>
        <p className="mt-8 border-t border-line pt-5 text-sm leading-6 text-muted">
          Questions or privacy requests? <a className="font-semibold text-brand underline underline-offset-4" href="mailto:contact@codingmoves.com">contact@codingmoves.com</a>
        </p>
      </article>
    </div>
    <Footer />
  </main>;
}
