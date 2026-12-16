import type { CategoryGroup, LegMode } from "@/shared/types";

/**
 * Suggested route type: the group most stops belong to; a tie yields no
 * suggestion ("mixed" until the author confirms) — SPEC v2 section 2.4.
 */

/** Ratings below this count do not rank; the route shows the "Nuevo" label (SPEC section 2.7). */
export const MIN_RATINGS_FOR_RANKING = 5;

/** Walk speed in meters per minute for legs marked walk (SPEC v2 section 2.5). */
export const WALK_SPEED_M_PER_MIN = 75;

/** Urban driving speed in meters per minute for legs marked drive (SPEC v2 section 2.5). */
export const DRIVE_SPEED_M_PER_MIN = 400;

/** Detour factor applied to straight-line walk distance between stops (SPEC v2 section 2.5). */
export const WALK_DETOUR_FACTOR = 1.3;

/** Legs longer than this suggest "drive" in the editor (SPEC v2 section 2.3). */
export const DRIVE_SUGGESTION_THRESHOLD_M = 1500;

/** Publication requirements (SPEC section 2.8). */
export const MIN_STOPS_TO_PUBLISH = 3;
export const TITLE_MIN_LENGTH = 5;
export const TITLE_MAX_LENGTH = 80;

/** Maximum stay minutes per stop, mirrored in the DB check constraint. */
export const STAY_MINUTES_MIN = 5;
export const STAY_MINUTES_MAX = 480;

/** Maximum place reports per user per day, mirrored in the DB trigger (v2 S8). */
export const MAX_REPORTS_PER_DAY = 5;

/** Leg modes available in the editor, for UI iteration (SPEC v2 section 2.3). */
export const LEG_MODES: LegMode[] = ["walk", "drive"];

/** Overpass query used to import places (SPEC phase 2). */
export const TANDIL_CITY = {
  slug: "tandil",
  name: "Tandil",
  centerLat: -37.3217,
  centerLng: -59.1386,
  bbox: {
    south: -37.38,
    west: -59.28,
    north: -37.27,
    east: -59.05,
  },
} as const;

/** OSM tag to category_group mapping (SPEC phase 2). Extends per city later. */export const OSM_CATEGORY_GROUPS: Record<string, CategoryGroup> = {
  // green
  "leisure=park": "green",
  "leisure=garden": "green",
  "leisure=dog_park": "green",
  "leisure=playground": "green",
  "natural=wood": "green",
  "natural=scrub": "green",
  "landuse=forest": "green",
  "landuse=village_green": "green",
  "leisure=nature_reserve": "green",
  "natural=water": "green",
  // food
  "amenity=restaurant": "food",
  "amenity=cafe": "food",
  "amenity=fast_food": "food",
  "amenity=bar": "food",
  "amenity=pub": "food",
  "amenity=ice_cream": "food",
  // culture
  "tourism=museum": "culture",
  "tourism=gallery": "culture",
  "tourism=artwork": "culture",
  "amenity=library": "culture",
  "amenity=theatre": "culture",
  "amenity=community_centre": "culture",
  "historic=memorial": "culture",
  "historic=monument": "culture",
  "historic=museum": "culture",
  "amenity=place_of_worship": "culture",
  // sport
  "leisure=sports_centre": "sport",
  "leisure=stadium": "sport",
  "leisure=track": "sport",
  "leisure=pitch": "sport",
  "amenity=gym": "sport",
  // viewpoint
  "tourism=viewpoint": "viewpoint",
  "man_made=observation_tower": "viewpoint",
  // heritage
  "historic=castle": "heritage",
  "historic=ruins": "heritage",
  "historic=archaeological_site": "heritage",
  "historic=fort": "heritage",
  "historic=battlefield": "heritage",
  "historic=building": "heritage",
  // other
  "amenity=marketplace": "other",
  "shop=mall": "other",
  "tourism=attraction": "other",
  "tourism=information": "other",
  "amenity=tourism_info": "other",
  "tourism=zoo": "other",
  "leisure=resort": "other",
};

/** Offline tile precache limits (SPEC section 8): zoom 13 to 17 per route. */
export const OFFLINE_TILE_ZOOM_MIN = 13;
export const OFFLINE_TILE_ZOOM_MAX = 17;
export const OFFLINE_MAX_TILES_PER_ROUTE = 150;
