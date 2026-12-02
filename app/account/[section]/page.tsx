import { notFound } from "next/navigation";
import { AccountSection } from "@/components/account-section";
export default async function Page({
  params, searchParams,
}: {
  searchParams: Promise<{ fromAdmin?: string | string[] }>;
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!["devices", "referrals", "security"].includes(section)) notFound();
  const { fromAdmin } = await searchParams;
  const returnPath = typeof fromAdmin === "string" && /^\/admin(?:\/[a-zA-Z0-9-]+)*$/.test(fromAdmin) ? fromAdmin : undefined;
  return <AccountSection section={section} fromAdmin={returnPath} />;
}
