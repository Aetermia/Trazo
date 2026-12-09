import { notFound } from "next/navigation";
import { getWalkthroughRoute, Walkthrough } from "@/features/routes";

export const metadata = { title: "Recorrer", robots: { index: false } };

export default async function WalkthroughPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await getWalkthroughRoute(slug);
  if (!result.ok) notFound();

  return <Walkthrough route={result.route} />;
}
