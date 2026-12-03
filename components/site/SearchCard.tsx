import { HomeSearchForm } from "@/components/home-search-form";

export function SearchCard({ areas }: { areas: { name: string; slug: string }[] }) {
  return <div className="landing-search-card mx-auto w-full max-w-[1240px]" id="rental-search">
    <HomeSearchForm areas={areas} />
  </div>;
}
