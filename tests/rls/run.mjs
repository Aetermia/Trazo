/**
 * RLS tests (SPEC section 11) against the local embedded Postgres (D-021).
 * Run with the database up: `node scripts/local-db.mjs up` then `pnpm test:rls`.
 *
 * No GoTrue/PostgREST: each scenario opens a connection as a non-superuser
 * role (anon / authenticated) with JWT claims set, so `auth.uid()` resolves
 * and RLS is actually enforced (the table owner would bypass it).
 *
 * Users come from supabase/seed.sql.
 */
import pg from "pg";

const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres@127.0.0.1:54322/postgres";

const USER_A = "a0000000-0000-0000-0000-00000000000a"; // creator: owns the seed routes
const USER_B = "e0000000-0000-0000-0000-00000000000e"; // admin
const USER_D = "d0000000-0000-0000-0000-00000000000d"; // plain user (no publish)
const DRAFT = "c0000000-0000-0000-0000-00000000000c";
const PUBLISHED = "b0000000-0000-0000-0000-00000000000b";

const results = [];
function check(name, pass, detail = "") {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : ` — ${detail}`}`);
}

async function session(role, userId) {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  await client.query(`set role ${role}`);
  if (userId) {
    const claims = JSON.stringify({ sub: userId, role: "authenticated" });
    await client.query(`set request.jwt.claims = '${claims}'`);
  }
  return client;
}

// Superuser session for test-data cleanup only (bypasses RLS by design).
async function adminSession() {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  return client;
}

async function rowsOf(client, sql, params = []) {
  const result = await client.query(sql, params);
  return result.rows;
}

async function main() {
  const anon = await session("anon");
  const userA = await session("authenticated", USER_A);
  const userB = await session("authenticated", USER_B);
  const userD = await session("authenticated", USER_D);
  const admin = await adminSession();

  try {
    // 1. Anonymous cannot read drafts
    {
      const data = await rowsOf(anon, "select id from routes where id = $1", [DRAFT]);
      check("anon cannot read drafts", data.length === 0, `got ${data.length} rows`);
    }

    // 2. Anonymous reads published routes
    {
      const data = await rowsOf(anon, "select id from routes where id = $1", [PUBLISHED]);
      check("anon reads published routes", data.length === 1);
    }

    // 3. Author reads own draft
    {
      const data = await rowsOf(userA, "select id from routes where id = $1", [DRAFT]);
      check("author reads own draft", data.length === 1);
    }

    // 4. A plain user cannot read A's draft (admins can: migration 0008)
    {
      const data = await rowsOf(userD, "select id from routes where id = $1", [DRAFT]);
      check("other user cannot read drafts of A", data.length === 0);
    }

    // 5. The admin may update (hide) any route; plain users cannot publish
    {
      const data = await rowsOf(
        userB,
        "update routes set status = 'hidden' where id = $1 returning id, status",
        [PUBLISHED],
      );
      check("admin can hide any route", data.length === 1 && data[0].status === "hidden");
      await userB.query("update routes set status = 'published' where id = $1", [PUBLISHED]);

      let threw = false;
      try {
        await rowsOf(
          userD,
          `insert into routes (city_id, author_id, slug, title) values ((select id from cities where slug = 'tandil'), $1, 'plain-try', 'Usuaria común no publica')`,
          [USER_D],
        );
      } catch {
        threw = true;
      }
      check("plain user cannot publish routes", threw, "insert unexpectedly succeeded");
    }

    // 6. User A can insert a route
    {
      const city = await rowsOf(userA, "select id from cities where slug = 'tandil'");
      const data = await rowsOf(
        userA,
        `insert into routes (city_id, author_id, slug, title, status)
         values ($1, $2, $3, 'Prueba RLS insert', 'draft') returning id`,
        [city[0].id, USER_A, `rls-test-${Date.now()}`],
      );
      check("author can insert own route", data.length === 1);
      if (data[0]) await userA.query("delete from routes where id = $1", [data[0].id]);
    }

    // 7. Anonymous cannot insert routes
    {
      let threw = false;
      try {
        await rowsOf(
          anon,
          `insert into routes (city_id, slug, title) values ('00000000-0000-0000-0000-00000000000f', 'anon-try', 'Anónimo no inserta')`,
        );
      } catch {
        threw = true;
      }
      check("anon cannot insert routes", threw, "insert unexpectedly succeeded");
    }

    // 8. Completions: B reads only their own rows
    {
      const data = await rowsOf(userB, "select user_id from stop_completions");
      const others = data.filter((row) => row.user_id !== USER_B);
      check("completions visible only to their owner", others.length === 0, `${others.length} foreign rows`);
    }

    // 9. Completions: A cannot read rows of B directly
    {
      const data = await rowsOf(userA, "select user_id from stop_completions where user_id = $1", [USER_B]);
      check("completions of B hidden from A", data.length === 0, `got ${data.length}`);
    }

    // 10. Completions: A cannot write with B's user_id
    {
      let threw = false;
      try {
        await rowsOf(userA, "insert into stop_completions (user_id, stop_id) values ($1, null)", [USER_B]);
      } catch {
        threw = true;
      }
      check("A cannot forge completions of B", threw, "insert unexpectedly succeeded");
    }

    // 11. place_reports: insert own, cannot read others
    {
      const placeId = "00000000-0000-0000-0000-000000000001";
      await admin.query(
        "delete from place_reports where user_id = $1 and created_at >= date_trunc('day', now())",
        [USER_B],
      );
      let insertOk = true;
      try {
        await rowsOf(
          userB,
          "insert into place_reports (place_id, user_id, reason) values ($1, $2, 'closed')",
          [placeId, USER_B],
        );
      } catch (error) {
        insertOk = false;
        check("B can insert own place report", false, error.message);
      }
      if (insertOk) check("B can insert own place report", true);
      const data = await rowsOf(userA, "select user_id from place_reports");
      // runner is not the only writer: count only B's reports, not A's own
      const foreign = data.filter((row) => row.user_id === USER_B);
      check("A cannot read reports of B", foreign.length === 0, `got ${foreign.length}`);
    }

    // 12. route_stats honors RLS: anon sees only published
    {
      const data = await rowsOf(anon, "select route_id, status from route_stats");
      const drafts = data.filter((row) => row.status !== "published");
      check("route_stats hides drafts from anon", drafts.length === 0, `${drafts.length} drafts visible`);
    }

    // 13. Hidden route stays readable by URL (SPEC v2: oculto ≠ borrador)
    {
      await userB.query("update routes set status = 'hidden' where id = $1", [PUBLISHED]);
      const data = await rowsOf(anon, "select id from routes where id = $1", [PUBLISHED]);
      await userB.query("update routes set status = 'published' where id = $1", [PUBLISHED]);
      check("hidden route readable by URL", data.length === 1);
    }

    // 14. Ratings: author cannot rate their own route; one per person
    {
      let selfThrew = false;
      try {
        await rowsOf(
          userA,
          `insert into route_ratings (route_id, user_id, route_version, rating) values ($1, $2, 1, 5)`,
          [PUBLISHED, USER_A],
        );
      } catch {
        selfThrew = true;
      }
      check("author cannot rate own route", selfThrew, "insert unexpectedly succeeded");

      await admin.query("delete from route_ratings where route_id = $1 and user_id = $2", [PUBLISHED, USER_D]);
      await admin.query("delete from stop_completions where user_id = $1", [USER_D]);
      let uncompletedThrew = false;
      try {
        await rowsOf(
          userD,
          `insert into route_ratings (route_id, user_id, route_version, rating) values ($1, $2, 1, 1)`,
          [PUBLISHED, USER_D],
        );
      } catch {
        uncompletedThrew = true;
      }
      check("cannot rate a route without completing it", uncompletedThrew, "insert unexpectedly succeeded");
      await rowsOf(
        userD,
        "insert into stop_completions (user_id, stop_id) select $1, id from route_stops where route_id = $2",
        [USER_D, PUBLISHED],
      );
      await rowsOf(
        userD,
        `insert into route_ratings (route_id, user_id, route_version, rating) values ($1, $2, 1, 4)`,
        [PUBLISHED, USER_D],
      );
      let dupThrew = false;
      try {
        await rowsOf(
          userD,
          `insert into route_ratings (route_id, user_id, route_version, rating) values ($1, $2, 1, 5)`,
          [PUBLISHED, USER_D],
        );
      } catch {
        dupThrew = true;
      }
      check("one rating per person and route", dupThrew, "duplicate insert unexpectedly succeeded");
    }

    // 15. Events: anyone inserts (anon included); only admin reads
    {
      const anonRows = await rowsOf(anon, "select route_id from route_events limit 1");
      check("anon cannot read route events", anonRows.length === 0, `got ${anonRows.length}`);

      let directThrew = false;
      try {
        await rowsOf(anon, "insert into route_events (route_id, event) values ($1, 'started')", [PUBLISHED]);
      } catch {
        directThrew = true;
      }
      check("nobody inserts route events directly", directThrew, "direct insert unexpectedly succeeded");

      await rowsOf(anon, "select public.log_route_event($1, 'started')", [PUBLISHED]);
      const data = await rowsOf(userB, "select route_id from route_events where route_id = $1", [PUBLISHED]);
      check("admin reads route events", data.length > 0, `got ${data.length}`);

      await admin.query("delete from route_events where user_id = $1", [USER_D]);
      for (let i = 0; i < 3; i++) {
        await rowsOf(userD, "select public.log_route_event($1, 'started')", [PUBLISHED]);
      }
      const own = await rowsOf(admin, "select id from route_events where user_id = $1", [USER_D]);
      check("events deduplicated per user and day", own.length === 1, `got ${own.length}`);
      await admin.query("delete from route_events where user_id = $1", [USER_D]);
    }

    // 15a. Public counters: visitors see rating counts (aggregates only)
    {
      const rows = await rowsOf(anon, "select rating_count from route_stats where route_id = $1", [PUBLISHED]);
      check("anon sees rating counts", Number(rows[0]?.rating_count) > 0, `got ${rows[0]?.rating_count}`);
      const raw = await rowsOf(anon, "select user_id from route_ratings");
      check("anon cannot read individual ratings", raw.length === 0, `got ${raw.length}`);
    }

    // 15c. Profiles: no self-promotion through delete + re-insert
    {
      let escalated = false;
      try {
        await userD.query("begin");
        await userD.query("delete from profiles where id = $1", [USER_D]);
        await userD.query("insert into profiles (id, display_name, role) values ($1, 'x x', 'admin')", [USER_D]);
        const rows = await rowsOf(userD, "select public.is_admin() as admin");
        escalated = rows[0]?.admin === true;
      } catch {
        escalated = false;
      } finally {
        await userD.query("rollback");
      }
      check("user cannot make themselves admin", !escalated, "escalation succeeded");
    }

    // 15d. Routes: authors cannot self-feature nor bring back a hidden route
    {
      let featureThrew = false;
      try {
        await rowsOf(userA, "update routes set is_featured = true where id = $1", [DRAFT]);
      } catch {
        featureThrew = true;
      }
      check("author cannot feature own route", featureThrew, "update unexpectedly succeeded");

      await admin.query("update routes set status = 'hidden' where id = $1", [PUBLISHED]);
      let unhideThrew = false;
      try {
        await rowsOf(userA, "update routes set status = 'published' where id = $1", [PUBLISHED]);
      } catch {
        unhideThrew = true;
      }
      await admin.query("update routes set status = 'published' where id = $1", [PUBLISHED]);
      check("author cannot unhide a hidden route", unhideThrew, "update unexpectedly succeeded");
    }

    // 15b. admin_profiles view: only admins see the email list
    {
      const adminRows = await rowsOf(userB, "select email, role from admin_profiles()");
      check("admin reads admin_profiles", adminRows.length > 0, `got ${adminRows.length}`);
      const plainRows = await rowsOf(userD, "select email from admin_profiles()");
      check("plain user sees no admin_profiles", plainRows.length === 0, `got ${plainRows.length}`);
    }

    // 16. Reports: maximum 5 per user per day
    {
      await admin.query(
        "delete from place_reports where user_id = $1 and created_at >= date_trunc('day', now())",
        [USER_D],
      );
      let accepted = 0;
      let limitThrew = false;
      for (let i = 0; i < 6; i++) {
        try {
          await rowsOf(
            userD,
            "insert into place_reports (place_id, user_id, reason) values ($1, $2, 'other')",
            ["00000000-0000-0000-0000-000000000001", USER_D],
          );
          accepted += 1;
        } catch (error) {
          if (String(error.message).includes("daily limit")) limitThrew = true;
          else throw error;
        }
      }
      check("only 5 reports per day", accepted === 5 && limitThrew, `${accepted} accepted`);
      await admin.query(
        "delete from place_reports where user_id = $1 and created_at >= date_trunc('day', now())",
        [USER_D],
      );
    }
  } finally {
    await anon.end();
    await userA.end();
    await userB.end();
    await userD.end();
    await admin.end();
  }

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} RLS checks passed`);
  process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
