import { createSsrClient } from "@/shared/lib/supabase-server";

export interface AdminRouteRow {
  slug: string;
  title: string;
  status: "draft" | "published" | "hidden";
  authorEmail: string | null;
  version: number;
}

export interface AdminReportRow {
  id: string;
  placeName: string;
  reason: string;
  comment: string | null;
  createdAt: string;
}

export interface AdminProfileRow {
  id: string;
  email: string | null;
  role: "user" | "creator" | "admin";
}

/** Every route regardless of status (admin read policy, migration 0008). */
export async function listAllRoutes(): Promise<AdminRouteRow[]> {
  const supabase = await createSsrClient();
  const { data } = await supabase
    .from("routes")
    .select("slug, title, status, version, author_id")
    .order("created_at", { ascending: false });

  const rows = data ?? [];
  if (rows.length === 0) return [];

  const { data: profiles } = await supabase.rpc("admin_profiles");
  const emailById = new Map((profiles ?? []).map((p) => [p.id, p.email]));

  return rows.map((row) => ({
    slug: row.slug,
    title: row.title,
    status: row.status as AdminRouteRow["status"],
    version: row.version,
    authorEmail: emailById.get(row.author_id) ?? null,
  }));
}

/** Open place reports, oldest first (admin read policy). */
export async function listOpenReports(): Promise<AdminReportRow[]> {
  const supabase = await createSsrClient();
  const { data } = await supabase
    .from("place_reports")
    .select("id, reason, comment, created_at, places(name)")
    .order("created_at", { ascending: true })
    .limit(100);

  return (data ?? []).map((row) => ({
    id: row.id,
    placeName: (row.places as { name: string } | null)?.name ?? "",
    reason: row.reason,
    comment: row.comment,
    createdAt: row.created_at,
  }));
}

/** All profiles with their role, for the role-assignment list. */
export async function listProfiles(): Promise<AdminProfileRow[]> {
  const supabase = await createSsrClient();
  const { data } = await supabase.rpc("admin_profiles");

  return (data ?? [])
    .map((row) => ({
      id: row.id,
      email: row.email,
      role: row.role as AdminProfileRow["role"],
    }))
    .sort((a, b) => (a.email ?? "").localeCompare(b.email ?? ""))
    .slice(0, 100);
}
