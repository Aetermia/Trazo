/**
 * Downloads Tandil places from OpenStreetMap via Overpass API (SPEC phase 2).
 * Writes a reviewable JSON: scripts/osm/places-tandil.json
 *
 * Run: node scripts/osm/fetch-tandil.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "places-tandil.json");

// Tandil bbox (src/shared/config, SPEC phase 2)
const BBOX = { south: -37.38, west: -59.28, north: -37.27, east: -59.05 };

// Same mapping as src/shared/config: OSM tag -> category_group
const GROUP_BY_TAG = {
  "leisure=park": "green", "leisure=garden": "green", "leisure=dog_park": "green",
  "leisure=playground": "green", "natural=wood": "green", "natural=scrub": "green",
  "landuse=forest": "green", "landuse=village_green": "green",
  "leisure=nature_reserve": "green", "natural=water": "green",
  "amenity=restaurant": "food", "amenity=cafe": "food", "amenity=fast_food": "food",
  "amenity=bar": "food", "amenity=pub": "food", "amenity=ice_cream": "food",
  "tourism=museum": "culture", "tourism=gallery": "culture", "tourism=artwork": "culture",
  "amenity=library": "culture", "amenity=theatre": "culture",
  "amenity=community_centre": "culture", "historic=memorial": "culture",
  "historic=monument": "culture", "historic=museum": "culture",
  "amenity=place_of_worship": "culture",
  "leisure=sports_centre": "sport", "leisure=stadium": "sport",
  "leisure=track": "sport", "leisure=pitch": "sport", "amenity=gym": "sport",
  "tourism=viewpoint": "viewpoint", "man_made=observation_tower": "viewpoint",
  "historic=castle": "heritage", "historic=ruins": "heritage",
  "historic=archaeological_site": "heritage", "historic=fort": "heritage",
  "historic=battlefield": "heritage", "historic=building": "heritage",
  "amenity=marketplace": "other", "shop=mall": "other", "tourism=attraction": "other",
  "tourism=information": "other", "amenity=tourism_info": "other",
  "tourism=zoo": "other", "leisure=resort": "other",
};

const QUERY = `
[out:json][timeout:60];
(
  nwr["leisure"~"park|garden|dog_park|playground|nature_reserve|sports_centre|stadium|track|pitch|resort"](${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east});
  nwr["natural"~"wood|scrub|water"](${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east});
  nwr["landuse"~"forest|village_green"](${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east});
  nwr["amenity"~"restaurant|cafe|fast_food|bar|pub|ice_cream|library|theatre|community_centre|place_of_worship|gym|marketplace|tourism_info"](${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east});
  nwr["tourism"~"museum|gallery|artwork|viewpoint|attraction|information|zoo"](${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east});
  nwr["historic"~"memorial|monument|museum|castle|ruins|archaeological_site|fort|battlefield|building"](${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east});
  nwr["man_made"="observation_tower"](${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east});
  nwr["shop"="mall"](${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east});
);
out center tags;
`;

function classify(tags) {
  for (const key of ["leisure", "amenity", "tourism", "historic", "natural", "landuse", "man_made", "shop"]) {
    if (tags[key] === undefined) continue;
    const tag = `${key}=${tags[key]}`;
    if (GROUP_BY_TAG[tag]) return { osmCategory: tag, categoryGroup: GROUP_BY_TAG[tag] };
  }
  return null;
}

function elementToPlace(element) {
  const tags = element.tags ?? {};
  if (!tags.name) return null; // unnamed places are discarded (SPEC phase 2)

  const category = classify(tags);
  if (!category) return null;

  const lat = element.lat ?? element.center?.lat;
  const lng = element.lon ?? element.center?.lng;
  if (lat === undefined || lng === undefined) return null;

  return {
    osmId: `${element.type}/${element.id}`,
    name: tags.name,
    lat,
    lng,
    osmCategory: category.osmCategory,
    categoryGroup: category.categoryGroup,
    address: tags["addr:street"]
      ? `${tags["addr:street"]} ${tags["addr:housenumber"] ?? ""}`.trim()
      : null,
    openingHours: tags.opening_hours ?? null,
  };
}

async function runOverpass(query) {
  // Primary endpoint banned this machine's shared IP; fall back to mirrors.
  const endpoints = [
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.osm.ch/api/interpreter",
  ];
  let lastError;
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "Trazo-OSM-import/1.0 (local development)" },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!response.ok) throw new Error(`${endpoint} -> ${response.status}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      console.warn(`Overpass endpoint failed: ${error.message}`);
    }
  }
  throw lastError;
}

async function main() {
  console.log("Querying Overpass API for Tandil places...");
  const payload = await runOverpass(QUERY);
  const seen = new Set();
  const places = [];
  for (const element of payload.elements) {
    const place = elementToPlace(element);
    if (place && !seen.has(place.osmId)) {
      seen.add(place.osmId);
      places.push(place);
    }
  }

  const byGroup = {};
  for (const place of places) {
    byGroup[place.categoryGroup] = (byGroup[place.categoryGroup] ?? 0) + 1;
  }

  mkdirSync(HERE, { recursive: true });
  writeFileSync(OUT, JSON.stringify({ fetchedAt: new Date().toISOString(), places }, null, 2) + "\n");

  console.log(`Saved ${places.length} places to ${OUT}`);
  console.log("Count per group:", JSON.stringify(byGroup, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
