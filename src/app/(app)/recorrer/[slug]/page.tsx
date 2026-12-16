import { notFound } from "next/navigation";
import { getWalkthroughRoute, Walkthrough } from "@/features/routes";
import { authGuard } from "@/shared/lib";

export const metadata = { title: "Recorrer", robots: { index: false } };

export default async function WalkthroughPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [result, session] = await Promise.all([
    getWalkthroughRoute(slug),
    authGuard(),
  ]);
  if (!result.ok) notFound();

  return <Walkthrough route={result.route} isLoggedIn={session.ok} />;
}
