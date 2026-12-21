/**
 * Where to go after login. Only same-site paths are accepted ("/x", never
 * "//evil.com" or "https://…"): the value comes from the URL.
 */
export function safeNextPath(value: unknown, fallback = "/cuenta"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
