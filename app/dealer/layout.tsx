import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DealerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireRole("dealer");
  return children;
}
