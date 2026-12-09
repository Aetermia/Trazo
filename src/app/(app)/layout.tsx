import type { Metadata } from "next";
import type { ReactNode } from "react";

// Authenticated pages read cookies: blocking render is required here.
export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
