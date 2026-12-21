/**
 * Local gateway without Docker (D-021): emulates the Supabase API surface on
 * port 54321 for anonymous requests by proxying /rest/v1/* to a standalone
 * PostgREST process. Auth endpoints are not emulated: session flows (login,
 * marking stops) are tested against Supabase cloud (SPEC section 14).
 *
 *   node scripts/local-gateway.mjs start|stop
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const PORT = 54321;
const POSTGREST_PORT = 54323;
const DB_URI = "postgresql://postgres@127.0.0.1:54322/postgres";
const POSTGREST = path.join(ROOT, ".local-db", "postgrest", process.platform === "win32" ? "postgrest.exe" : "postgrest");
const STATE_DIR = path.join(ROOT, ".local-db", "run");
const PID_FILE = path.join(STATE_DIR, "gateway.pid");
const PGRST_PID_FILE = path.join(STATE_DIR, "postgrest.pid");

function readPid(file) {
  return existsSync(file) ? Number(readFileSync(file, "utf8")) : null;
}

function serve() {
  if (readPid(PGRST_PID_FILE)) return console.log("gateway already running");
  mkdirSync(STATE_DIR, { recursive: true });

  const pgrst = spawn(POSTGREST, [], {
    env: {
      ...process.env,
      PGRST_DB_URI: DB_URI,
      PGRST_DB_SCHEMA: "public",
      PGRST_DB_ANON_ROLE: "anon",
      PGRST_SERVER_PORT: String(POSTGREST_PORT),
      PGRST_SERVER_HOST: "127.0.0.1",
      PGRST_LOG_LEVEL: "warn",
    },
    detached: true,
    stdio: "ignore",
  });
  pgrst.unref();
  writeFileSync(PGRST_PID_FILE, String(pgrst.pid));

  const server = http.createServer((req, res) => {
    if (req.url?.startsWith("/rest/v1/")) {
      proxyToPostgrest(req, res);
      return;
    }
    res.writeHead(req.url?.startsWith("/auth/v1/") ? 501 : 404, { "content-type": "application/json" });
    res.end(JSON.stringify({ message: "not emulated locally (D-021): auth/session flows run against Supabase cloud" }));
  });
  server.listen(PORT, "127.0.0.1", () => console.log(`gateway listening on http://127.0.0.1:${PORT}`));
  writeFileSync(PID_FILE, String(process.pid));
}

// Detach the server so it survives the calling shell (same trick as pg_ctl).
function start() {
  if (readPid(PID_FILE)) {
    console.log("gateway already running");
    return;
  }
  mkdirSync(STATE_DIR, { recursive: true });
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), "serve"], {
    detached: true,
    stdio: "ignore",
  });
  child.unref();
  writeFileSync(PID_FILE, String(child.pid));
  console.log(`gateway started on http://127.0.0.1:${PORT} (pid ${child.pid})`);
}

// Strip auth headers so PostgREST always uses its configured anon role.
function cleanedHeaders(headers) {
  const cleaned = { ...headers, host: `127.0.0.1:${POSTGREST_PORT}` };
  delete cleaned.authorization;
  delete cleaned.apikey;
  delete cleaned.cookie;
  return cleaned;
}

function proxyToPostgrest(req, res) {
  const upstream = http.request(
    {
      host: "127.0.0.1",
      port: POSTGREST_PORT,
      path: req.url.replace("/rest/v1", "") || "/",
      method: req.method,
      headers: cleanedHeaders(req.headers),
    },
    (up) => {
      res.writeHead(up.statusCode ?? 502, up.headers);
      up.pipe(res);
    },
  );
  upstream.on("error", () => {
    res.writeHead(502, { "content-type": "application/json" });
    res.end(JSON.stringify({ message: "postgrest unreachable; run node scripts/local-db.mjs up" }));
  });
  req.pipe(upstream);
}

function stop() {
  for (const file of [PID_FILE, PGRST_PID_FILE]) {
    const pid = readPid(file);
    if (!pid) continue;
    if (pid !== process.pid) killProcess(pid);
    rmSync(file);
  }
  console.log("gateway stopped");
}

function killProcess(pid) {
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(pid), "/f", "/t"], { stdio: "ignore" });
    return;
  }
  try {
    process.kill(pid, "SIGTERM");
  } catch {
    // already gone
  }
}

const command = process.argv[2] ?? "start";
if (command === "start") start();
else if (command === "serve") serve();
else if (command === "stop") stop();
else console.error("usage: node scripts/local-gateway.mjs <start|stop>");
