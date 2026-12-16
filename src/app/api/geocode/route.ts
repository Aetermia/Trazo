import { NextRequest } from "next/server";

interface NominatimHit {
  place_id: number;
  name?: string;
  address?: Record<string, string>;
}

/**
 * City-name suggestions for the home search, proxied through Nominatim
 * (OpenStreetMap) so we can set a proper User-Agent and cache responses
 * (their usage policy forbids heavy direct browser use).
 */
export async function GET(request: NextRequest): Promise<Response> {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 3) return Response.json({ results: [] });

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("featureType", "city");
  url.searchParams.set("accept-language", "es");
  url.searchParams.set("limit", "5");

  const response = await fetch(url, {
    headers: { "User-Agent": "Trazo/0.1 (walking-itineraries MVP)" },
    next: { revalidate: 86400 },
  });
  if (!response.ok) return Response.json({ results: [] }, { status: 502 });

  const hits = (await response.json()) as NominatimHit[];
  const results = hits
    .map((hit) => ({ id: hit.place_id, name: hit.name, label: placeLabel(hit) }))
    .filter((hit) => hit.name);
  return Response.json({ results });
}

/** "Mar del Plata, Buenos Aires, Argentina" style label from address parts. */
function placeLabel(hit: NominatimHit): string {
  const parts = hit.address ?? {};
  const locality = parts.city ?? parts.town ?? parts.village ?? parts.municipality ?? hit.name ?? "";
  return [locality, parts.state, parts.country].filter(Boolean).join(", ");
}
