/**
 * RLS tests (SPEC section 11) against the local Supabase stack.
 * Run with the stack up: `supabase start` then `pnpm test:rls`.
 *
 * Users are seeded in supabase/seed.sql with known passwords.
 */
import { createClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const USER_A = "a0000000-0000-0000-0000-00000000000a"; // author of the seed routes
const USER_B = "e0000000-0000-0000-0000-00000000000e"; // another user
const DRAFT = "c0000000-0000-0000-0000-00000000000c";
const PUBLISHED = "b0000000-0000-0000-0000-00000000000b";

const results = [];
function check(name, pass, detail = "") {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : ` — ${detail}`}`);
}

async function signIn(email, password) {
  const client = createClient(URL, ANON);
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`sign in ${email}: ${error.message}`);
  return client;
}

function asAnon() {
  return createClient(URL, ANON);
}

async function main() {
  if (!ANON) {
    console.error("NEXT_PUBLIC_SUPABASE_ANON_KEY missing: run supabase start and copy .env values.");
    process.exit(1);
  }

  const anon = asAnon();
  const userA = await signIn("autor@test.local", "password123");
  const userB = await signIn("otro@test.local", "password123");

  // 1. Anonymous cannot read drafts
  {
    const { data } = await anon.from("routes").select("id").eq("id", DRAFT);
    check("anon cannot read drafts", data.length === 0, `got ${data.length} rows`);
  }

  // 2. Anonymous reads published routes
  {
    const { data } = await anon.from("routes").select("id").eq("id", PUBLISHED);
    check("anon reads published routes", data.length === 1);
  }

  // 3. Author reads own draft
  {
    const { data } = await userA.from("routes").select("id").eq("id", DRAFT);
    check("author reads own draft", data.length === 1);
  }

  // 4. User B cannot read A's draft
  {
    const { data } = await userB.from("routes").select("id").eq("id", DRAFT);
    check("other user cannot read drafts of A", data.length === 0);
  }

  // 5. User B cannot update A's route
  {
    const { data, error } = await userB
      .from("routes")
      .update({ title: "Hacked" })
      .eq("id", PUBLISHED)
      .select("id");
    check("other user cannot update routes of A", data.length === 0 && !error, error?.message ?? "");
  }

  // 6. User A can insert a route
  {
    const { data, error } = await userA
      .from("routes")
      .insert({
        city_id: (await userA.from("cities").select("id").eq("slug", "tandil").single()).data.id,
        author_id: USER_A,
        slug: `rls-test-${Date.now()}`,
        title: "Prueba RLS insert",
        status: "draft",
      })
      .select("id");
    check("author can insert own route", !error && data.length === 1, error?.message ?? "");
    if (data?.[0]) await userA.from("routes").delete().eq("id", data[0].id);
  }

  // 7. Anonymous cannot insert routes
  {
    const { error } = await anon.from("routes").insert({
      city_id: "00000000-0000-0000-0000-00000000000f",
      slug: "anon-try",
      title: "Anónimo no inserta",
    });
    check("anon cannot insert routes", !!error, "insert unexpectedly succeeded");
  }

  // 8. Completions: B reads only their own rows
  {
    const { data } = await userB.from("stop_completions").select("user_id");
    const others = data.filter((row) => row.user_id !== USER_B);
    check("completions visible only to their owner", others.length === 0, `${others.length} foreign rows`);
  }

  // 9. Completions: A cannot read rows of B directly
  {
    const { data } = await userA
      .from("stop_completions")
      .select("user_id")
      .eq("user_id", USER_B);
    check("completions of B hidden from A", data.length === 0, `got ${data.length}`);
  }

  // 10. Completions: A cannot write with B's user_id
  {
    const { error } = await userA
      .from("stop_completions")
      .insert({ user_id: USER_B, stop_id: null });
    check("A cannot forge completions of B", !!error, "insert unexpectedly succeeded");
  }

  // 11. place_reports: insert own, cannot read others
  {
    const placeId = "00000000-0000-0000-0000-000000000001";
    const { error } = await userB
      .from("place_reports")
      .insert({ place_id: placeId, user_id: USER_B, reason: "closed" });
    check("B can insert own place report", !error, error?.message ?? "");
    const { data } = await userA.from("place_reports").select("user_id");
    // runner is not the only writer: count only B's reports, not A's own
    const foreign = (data ?? []).filter((row) => row.user_id === USER_B);
    check("A cannot read reports of B", foreign.length === 0, `got ${foreign.length}`);
  }

  // 12. route_stats honors RLS: anon sees only published
  {
    const { data } = await anon.from("route_stats").select("route_id, status");
    const drafts = data.filter((row) => row.status !== "published");
    check("route_stats hides drafts from anon", drafts.length === 0, `${drafts.length} drafts visible`);
  }

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} RLS checks passed`);
  process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
