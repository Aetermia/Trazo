import { AccountOverview } from "@/features/routes";

// Reads the session or per-request data: blocking render (Next 16 cacheComponents).
export const instant = false;

export const metadata = { title: "Tu cuenta" };

export default function AccountPage() {
  return <AccountOverview />;
}
