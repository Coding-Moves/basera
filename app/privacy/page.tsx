import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "Learn what Basera collects, how home and account information is used, and how to request changes.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <LegalPage intro="This policy explains how Basera handles information when people search for rental homes, save listings, contact listers, arrange visits, or publish homes in Multan." title="Privacy policy">
    <section><h2>Information you provide</h2><p>When you create an account, Basera receives your email address and any name or phone number you add to your profile. If you list a home, the service also stores the listing details, photos, public profile introduction, and the exact address you submit for owner use. Lister onboarding may request a private identity document for verification. Renters can save homes and send visit or contact requests, including a phone number when they choose to share one.</p></section>
    <section><h2>What other people can see</h2><p>Published listings show the home details and photos selected for publication, the neighborhood, rent, and the approved lister’s public profile name and introduction. The exact street address and private identity documents are not shown on public pages. Contact information is shared as described in the action a renter chooses, such as sending a call request or booking a visit.</p></section>
    <section><h2>How information is used</h2><ul><li>To operate accounts, search, saved homes, listings, enquiries, and visit requests.</li><li>To show public listings and profiles and send the requests you choose to the relevant lister.</li><li>To protect the service, investigate reports, troubleshoot failures, and maintain the platform.</li></ul></section>
    <section><h2>Service providers and diagnostics</h2><p>Basera uses Supabase for account authentication, database records, file storage, and realtime updates, and Vercel to host the application. When a Sentry project is configured, Basera sends technical error, performance, and diagnostic log events. The SDK is configured to omit user context, cookies, request bodies, request headers, and URL query values. Error messages and stack traces are still sent for diagnosis and could contain information if application code includes it. Basera does not intentionally add profile details, listing text, private addresses, or identity-document contents to diagnostic log fields.</p></section>
    <section><h2>Retention and your choices</h2><p>You can update profile details and listing information through your account. Basera keeps account and activity records while they are needed to operate the service, maintain safety, and meet applicable obligations. A self-service account deletion flow is not currently available. To ask for access, correction, or deletion, contact the team using the address below. Some records may need to be retained to resolve disputes or comply with applicable obligations.</p></section>
    <section><h2>Cookies and security</h2><p>Authentication uses essential session cookies so the service can keep you signed in. Basera uses access controls and database policies to limit access to private account and listing information. No online service can guarantee absolute security, so avoid including unnecessary sensitive information in public listing text or photos.</p></section>
  </LegalPage>;
}
