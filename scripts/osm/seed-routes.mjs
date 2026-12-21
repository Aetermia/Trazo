/**
 * Seed content routes for Tandil (SPEC phase 2). Uses ONLY places imported
 * from OSM. Routes are marked as content drafts: a human author must review
 * order and times (SPEC section 14.5).
 *
 * Run: node scripts/osm/seed-routes.mjs
 */
import pg from "pg";

const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const AUTHOR_ID = "a0000000-0000-0000-0000-00000000000a";

// Route definitions by OSM id; stay minutes are placeholders for human review.
const ROUTES = [
  {
    slug: "espacios-verdes-de-tandil",
    title: "Espacios verdes de Tandil",
    description: "Plazas y parques del eje central de la ciudad, a pie y sin apuro.",
    stops: [
      { osmId: "node/8004548615", stay: 30 }, // Parque Encantado
      { osmId: "node/8112012164", stay: 20 }, // Jardín de la Paz
      { osmId: "node/8004548616", stay: 15 }, // Plazoleta Pinocho
      { osmId: "node/3724115712", stay: 45 }, // Parque Independencia
    ],
  },
  {
    slug: "museos-del-centro",
    title: "Museos del centro de Tandil",
    description: "Cuatro museos a distancia de caminata, con café en el medio.",
    stops: [
      { osmId: "node/1520157381", stay: 60 }, // Museo del Fuerte Independencia
      { osmId: "node/1548338438", stay: 50 }, // Museo de Ciencias Naturales
      { osmId: "node/4034041169", stay: 30 }, // Hotel Plaza Restaurante (café)
      { osmId: "node/1547862993", stay: 50 }, // Museo Municipal de Bellas Artes
    ],
  },
  {
    slug: "sierras-y-miradores",
    title: "Sierras y miradores",
    description: "Miradores y reserva natural del borde serrano, requiere vehículo entre paradas.",
    stops: [
      { osmId: "node/3027938709", stay: 90 }, // Reserva Natural Sierra del Tigre
      { osmId: "node/7018405941", stay: 45 }, // Mirador Cerro Centinela
      { osmId: "node/4027213080", stay: 60 }, // Cerro El Centinela
    ],
  },
];

async function main() {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();

  const city = await client.query(`select id from cities where slug = 'tandil'`);
  const cityId = city.rows[0].id;

  for (const route of ROUTES) {
    const osmIds = route.stops.map((stop) => stop.osmId);
    const places = await client.query(
      `select id, osm_id, lat, lng from places where osm_id = any($1)`,
      [osmIds],
    );
    if (places.rows.length !== osmIds.length) {
      console.warn(`Skipping ${route.slug}: ${osmIds.length - places.rows.length} stops missing in places`);
      continue;
    }

    const byOsmId = new Map(places.rows.map((row) => [row.osm_id, row]));
    let walkMinutes = 0;
    const coords = route.stops.map((stop) => byOsmId.get(stop.osmId));
    // Legs over 1.5 km are driven (SPEC v2 2.3), the same rule the editor suggests.
    const legModes = coords.map((to, i) => (i > 0 && distanceMeters(coords[i - 1], to) > 1500 ? "drive" : "walk"));
    for (let i = 0; i < coords.length - 1; i += 1) {
      walkMinutes += legMinutes(coords[i], coords[i + 1], legModes[i + 1]);
    }
    const mode = routeMode(legModes.slice(1));

    await client.query(
      `insert into routes (city_id, author_id, slug, title, description, status, walk_minutes_total, mode)
       values ($1,$2,$3,$4,$5,'draft',$6,$7)
       on conflict (city_id, slug) do update set
         title = excluded.title,
         description = excluded.description,
         walk_minutes_total = excluded.walk_minutes_total,
         mode = excluded.mode`,
      [cityId, AUTHOR_ID, route.slug, route.title, route.description, Math.round(walkMinutes), mode],
    );

    const routeRow = await client.query(
      `select id from routes where city_id = $1 and slug = $2`,
      [cityId, route.slug],
    );
    const routeId = routeRow.rows[0].id;

    await client.query(`delete from route_stops where route_id = $1`, [routeId]);
    for (const [index, stop] of route.stops.entries()) {
      await client.query(
        `insert into route_stops (route_id, place_id, position, stay_minutes, leg_mode)
         values ($1,$2,$3,$4,$5)`,
        [routeId, byOsmId.get(stop.osmId).id, index + 1, stop.stay, legModes[index]],
      );
    }
    console.log(`Seeded ${route.slug}: ${route.stops.length} stops, ${mode}, legs ~${Math.round(walkMinutes)} min`);
  }

  await client.end();
}

// Same math as the domain module (kept in sync; single-purpose script)
function distanceMeters(from, to) {
  const R = 6_371_000;
  const dLat = ((to.lat - from.lat) * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((from.lat * Math.PI) / 180) * Math.cos((to.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function legMinutes(from, to, mode) {
  return mode === "drive" ? distanceMeters(from, to) / 400 : (distanceMeters(from, to) * 1.3) / 75;
}

function routeMode(legModes) {
  const unique = new Set(legModes);
  if (unique.size === 1) return legModes[0];
  return unique.size === 0 ? "walk" : "mixed";
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
