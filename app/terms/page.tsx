import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "Terms for using Basera to search, save, publish, and enquire about rental homes.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <LegalPage intro="These terms describe the basic rules for using Basera’s rental-home marketplace and account features." title="Terms of use">
    <section><h2>Using Basera</h2><p>Use accurate account information, keep your sign-in credentials private, and use the service only for lawful housing enquiries and listings. You are responsible for actions taken through your account. Tell Basera if you believe someone else has accessed it.</p></section>
    <section><h2>Home listings</h2><p>Only publish a home you own or are authorized to list. Keep rent, location, availability, photos, and descriptions accurate and current. Do not publish another person’s private information, misleading photos, unlawful content, or material you do not have permission to use. Basera may hide or remove a listing that appears unsafe, unlawful, or misleading.</p></section>
    <section><h2>Rental decisions and contact</h2><p>Basera provides tools for people to find homes and contact listers. Listings and property information are supplied by users; Basera does not guarantee that a home is available, suitable, or as described. Renters and listers should verify details, inspect a home, agree on written rental terms, and make their own decisions before paying or moving in. Any rental arrangement is between the renter and lister.</p></section>
    <section><h2>Payments and plans</h2><p>Basera currently does not provide an in-app rent checkout or payment gateway. Do not treat a listing, package description, or message as proof that a payment to Basera is required. If Basera adds paid services, the price and terms will be shown before purchase.</p></section>
    <section><h2>Service availability and changes</h2><p>Basera may update or temporarily suspend parts of the service for maintenance, security, or operational reasons. The service is provided as available, and listing, messaging, or visit features may occasionally be unavailable. Basera may suspend accounts that repeatedly violate these terms or put other users at risk.</p></section>
    <section><h2>Content and permission to display it</h2><p>You keep ownership of the content you submit. You give Basera permission to store, format, and display it as needed to operate the features you use, including showing published listings to renters. You can remove or edit a listing through your account where that feature is available.</p></section>
  </LegalPage>;
}
