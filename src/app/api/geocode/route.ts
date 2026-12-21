import { NextRequest } from "next/server";

interface NominatimHit {
  place_id: number;
  name?: string;
  address?: Record<string, string>;
}

interface PlaceResult {
  id: number;
  name: string;
  label: string;
}

/**
 * City-name suggestions for the home search, proxied through Nominatim
 * (OpenStreetMap) so we can set a proper User-Agent and cache responses
 * (their usage policy forbids heavy direct browser use).
 *
 * Two queries run in parallel: one scoped to Argentina (our audience first)
 * and one global. The merged list shows Argentina hits first, then the rest.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 3 || query.length > 80) return Response.json({ results: [] });

  const [localHits, worldHits] = await Promise.all([
    searchNominatim(query, "&countrycodes=ar"),
    searchNominatim(query),
  ]);
  const results = mergeResults(localHits, worldHits);
  return Response.json({ results });
}

async function searchNominatim(query: string, extra = ""): Promise<NominatimHit[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("featureType", "city");
  url.searchParams.set("accept-language", "es");
  url.searchParams.set("limit", "8");
  for (const [key, value] of new URLSearchParams(extra)) url.searchParams.set(key, value);

  // Nominatim down or unreachable: no suggestions, never a 500 for the visitor.
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "Trazo/0.1 (walking-itineraries MVP)" },
      next: { revalidate: 86400 },
    });
    if (!response.ok) return [];
    return (await response.json()) as NominatimHit[];
  } catch {
    return [];
  }
}

/** Argentina hits first, deduplicated by label, max 5. */
function mergeResults(localHits: NominatimHit[], worldHits: NominatimHit[]): PlaceResult[] {
  const seen = new Set<string>();
  const results: PlaceResult[] = [];
  for (const hit of [...localHits, ...worldHits]) {
    const result = toPlaceResult(hit);
    if (!result || seen.has(result.label)) continue;
    seen.add(result.label);
    results.push(result);
  }
  return results.slice(0, 5);
}

function toPlaceResult(hit: NominatimHit): PlaceResult | null {
  if (!hit.name) return null;
  return { id: hit.place_id, name: hit.name, label: placeLabel(hit) };
}

/** "Mar del Plata, Buenos Aires, Argentina" style label from address parts. */
function placeLabel(hit: NominatimHit): string {
  const parts = hit.address ?? {};
  const locality = parts.city ?? parts.town ?? parts.village ?? parts.municipality ?? hit.name ?? "";
  return [locality, parts.state, parts.country].filter(Boolean).join(", ");
}
