/**
 * Local Postgres without Docker (embedded-postgres binaries, D-021).
 * Replaces the `supabase start` stack for local testing: real Postgres with
 * the same port (54322), an `auth` schema stub so migrations and seed apply
 * unchanged, and RLS exercised through non-superuser roles.
 *
 * Commands:
 *   node scripts/local-db.mjs up      start (init + migrate + seed + import OSM if available)
 *   node scripts/local-db.mjs down    stop the cluster
 *   node scripts/local-db.mjs status  readiness check
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { Client } from "pg";

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1"));
const ROOT = path.resolve(HERE, "..");
const DATA_DIR = path.join(ROOT, ".local-db", "data");
const LOG_FILE = path.join(ROOT, ".local-db", "postgres.log");
const PORT = 54322;
const DB_URL = `postgresql://postgres@127.0.0.1:${PORT}/postgres`;

const require = createRequire(import.meta.url);
// Postgres binaries for this machine (Windows, Linux or macOS; x64 or arm64).
const PLATFORM_PACKAGE = {
  win32: "windows",
  linux: "linux",
  darwin: "darwin",
}[process.platform];
// The platform package is an optional dependency of embedded-postgres: resolve
// it from there (only the Windows one is also a direct devDependency).
const requireFromEmbedded = createRequire(require.resolve("embedded-postgres"));
const PKG_DIR = path.dirname(requireFromEmbedded.resolve(`@embedded-postgres/${PLATFORM_PACKAGE}-${process.arch}`));
const BIN = path.join(PKG_DIR, "..", "native", "bin");
const EXE = process.platform === "win32" ? ".exe" : "";

function run(bin, args) {
  return execFileSync(path.join(BIN, bin + EXE), args, { stdio: "pipe" }).toString();
}

// pg_ctl start launches postgres as its own child: stdio must be ignored so no
// pipe handle is inherited, or the caller blocks until the server exits.
function runDetached(bin, args) {
  const result = spawnSync(path.join(BIN, bin + EXE), args, { stdio: "ignore", shell: false });
  if (result.error) throw result.error;
}

async function connect() {
  const client = new Client({ connectionString: DB_URL });
  await client.connect();
  return client;
}

async function isReady() {
  try {
    const client = await connect();
    await client.end();
    return true;
  } catch {
    return false;
  }
}

async function waitForReady(attempts = 30) {
  for (let i = 0; i < attempts; i++) {
    if (await isReady()) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("local postgres did not become ready");
}

const AUTH_STUB = `
create schema if not exists auth;
create table if not exists auth.users (
  instance_id text,
  id uuid primary key,
  aud text,
  "role" text,
  email text,
  encrypted_password text,
  email_confirmed_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  raw_app_meta_data jsonb,
  raw_user_meta_data jsonb,
  confirmation_token text,
  recovery_token text,
  email_change text,
  email_change_token_new text,
  email_change_token_current text,
  phone_change_token text,
  phone_change text,
  phone text,
  phone_confirmed_at timestamptz,
  is_sso_user boolean not null default false
);
create extension if not exists pgcrypto;
-- Local stand-ins for Supabase helpers: read the JWT claims the test runner sets.
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true)::json ->> 'sub', '')::uuid
$$;
create or replace function auth.role() returns text language sql stable as $$
  select coalesce(current_setting('request.jwt.claims', true)::json ->> 'role', 'anon')
$$;
-- Non-superuser roles so RLS is actually enforced in tests (owner would bypass it).
do $$
begin
  if not exists (select from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end $$;
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
`;

async function applySql(client, sql) {
  await client.query(sql);
}

async function applyMigrations(client) {
  await client.query("create table if not exists _localdb_migrations (name text primary key, applied_at timestamptz not null default now())");
  const { rows } = await client.query("select name from _localdb_migrations");
  const applied = new Set(rows.map((row) => row.name));
  const files = readdirSync(path.join(ROOT, "supabase", "migrations")).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = readFileSync(path.join(ROOT, "supabase", "migrations", file), "utf8");
    await applySql(client, sql);
    await client.query("insert into _localdb_migrations (name) values ($1)", [file]);
    console.log(`migration applied: ${file}`);
  }
}

async function applySeed(client) {
  const { rows } = await client.query("select exists (select from _localdb_migrations where name = 'seed.sql') as done");
  if (rows[0].done) return;
  const sql = readFileSync(path.join(ROOT, "supabase", "seed.sql"), "utf8");
  await applySql(client, sql);
  await client.query("insert into _localdb_migrations (name) values ('seed.sql')");
  console.log("seed applied");
}

async function importPlaces() {
  const placesFile = path.join(ROOT, "scripts", "osm", "places-tandil.json");
  if (!existsSync(placesFile)) {
    console.log("no OSM places file found, skipping import");
    return;
  }
  const env = { ...process.env, SUPABASE_DB_URL: DB_URL };
  console.log(execFileSync(process.execPath, [path.join(ROOT, "scripts", "osm", "import-places.mjs"), "tandil"], { env, stdio: "pipe" }).toString().trim());
  console.log(execFileSync(process.execPath, [path.join(ROOT, "scripts", "osm", "seed-routes.mjs")], { env, stdio: "pipe" }).toString().trim());
}

async function up() {
  const initialized = existsSync(path.join(DATA_DIR, "PG_VERSION"));
  if (!initialized) {
    mkdirSync(DATA_DIR, { recursive: true });
    run("initdb", ["-D", DATA_DIR, "-U", "postgres", "-A", "trust", "--encoding=UTF8"]);
    console.log("cluster initialised");
  }
  if (!(await isReady())) {
    runDetached("pg_ctl", ["-D", DATA_DIR, `-o`, `-p ${PORT} -h 127.0.0.1`, "-l", LOG_FILE, "start", "-w", "-t", "60"]);
    await waitForReady();
    console.log("postgres started on port", PORT);
  } else {
    console.log("postgres already running on port", PORT);
  }
  const client = await connect();
  try {
    await applySql(client, AUTH_STUB);
    await applyMigrations(client);
    await applySeed(client);
  } finally {
    await client.end();
  }
  await importPlaces();
  console.log(`local db ready: ${DB_URL}`);
}

function down() {
  run("pg_ctl", ["-D", DATA_DIR, "stop", "-m", "fast"]);
  console.log("postgres stopped");
}

const command = process.argv[2];
if (command === "up") await up();
else if (command === "down") down();
else if (command === "status") console.log(await isReady() ? "running" : "stopped");
else {
  console.error("usage: node scripts/local-db.mjs <up|down|status>");
  process.exit(1);
}
