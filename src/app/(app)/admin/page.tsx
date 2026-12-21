import { redirect } from "next/navigation";
import { authGuard } from "@/shared/lib";
import { AdminSections, listAllRoutes, listOpenReports, listProfiles } from "@/features/admin";

// Reads the session or per-request data: blocking render (Next 16 cacheComponents).
export const instant = false;

export const metadata = { title: "Admin · Trazo" };

/** Admin console (SPEC v2 S1, S8): routes, report queue, roles. */
export default async function AdminPage() {
  const session = await authGuard();
  if (!session.ok) redirect("/ingresar");
  if (session.role !== "admin") redirect("/cuenta");

  const [routes, reports, profiles] = await Promise.all([
    listAllRoutes(),
    listOpenReports(),
    listProfiles(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Admin</h1>
      <AdminSections
        routes={routes}
        reports={reports}
        profiles={profiles}
        currentUserId={session.userId}
      />
    </main>
  );
}
