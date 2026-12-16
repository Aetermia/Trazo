/**
 * Idempotent import of fetched OSM places into the local database (SPEC phase 2).
 * Upserts by osm_id. Run after fetch: node scripts/osm/import-places.mjs <city>
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pg from "pg";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CITY = process.argv[2] ?? "tandil";
const SOURCE = path.join(HERE, `places-${CITY}.json`);

// Local DB URL from `supabase status` (SPEC: service role / scripts only)
const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

async function main() {
  const payload = JSON.parse(readFileSync(SOURCE, "utf8"));
  const city = await query(`select id from cities where slug = $1`, [CITY]);
  if (!city.rows[0]) throw new Error(`City not found: ${CITY}. Insert it in supabase/seed.sql first.`);
  const cityId = city.rows[0].id;

  let inserted = 0;
  let updated = 0;
  for (const place of payload.places) {
    const result = await query(
      `insert into places (city_id, osm_id, name, lat, lng, osm_category, category_group, address, opening_hours, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9, now())
       on conflict (osm_id) do update set
         name = excluded.name,
         lat = excluded.lat,
         lng = excluded.lng,
         osm_category = excluded.osm_category,
         category_group = excluded.category_group,
         address = excluded.address,
         opening_hours = excluded.opening_hours,
         updated_at = now()
       where not places.manually_corrected
       returning (xmax = 0) as inserted`,
      [cityId, place.osmId, place.name, place.lat, place.lng, place.osmCategory, place.categoryGroup, place.address, place.openingHours],
    );
    if (result.rows[0].inserted) inserted += 1; else updated += 1;
  }

  const totals = await query(
    `select category_group, count(*) from places where city_id = $1 group by category_group order by 2 desc`,
    [cityId],
  );
  console.log(`Imported into ${CITY}: ${inserted} new, ${updated} updated.`);
  console.table(totals.rows);
}

function query(text, params) {
  const client = new pg.Client({ connectionString: DB_URL });
  return client.connect().then(() => client.query(text, params)).finally(() => client.end());
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
