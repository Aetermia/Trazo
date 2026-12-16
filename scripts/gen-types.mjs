/**
 * Generates src/shared/types/database.ts from the local Postgres schema
 * (D-021: the supabase CLI typegen needs the Docker stack).
 *
 *   node scripts/gen-types.mjs
 */
import pg from "pg";

const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres@127.0.0.1:54322/postgres";
const OUT = new URL("../src/shared/types/database.ts", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");

const client = new pg.Client({ connectionString: DB_URL });
await client.connect();

const sqlTypeToTs = (dataType, udtName) => {
  if (dataType === "USER-DEFINED") return `Database["public"]['Enums']["${udtName}"]`;
  switch (dataType) {
    case "boolean": return "boolean";
    case "bigint":
    case "smallint":
    case "integer":
    case "numeric":
    case "real":
    case "double precision": return "number";
    case "jsonb":
    case "json":
    case "ARRAY":
    case "text":
    case "uuid":
    case "date":
    case "time without time zone":
    case "timestamp with time zone":
    case "timestamp without time zone":
    default: return dataType === "ARRAY" ? "unknown" : "string";
  }
};

const enums = {};
for (const row of (await client.query(`
  select t.typname, e.enumlabel from pg_type t
  join pg_enum e on e.enumtypid = t.oid
  join pg_namespace n on n.oid = t.typnamespace
  where n.nspname = 'public'
  order by t.typname, e.enumsortorder
`)).rows) {
  (enums[row.typname] ??= []).push(row.enumlabel);
}

const tables = {};
const tableNames = (await client.query(`
  select table_name from information_schema.tables
  where table_schema = 'public' and table_type = 'BASE TABLE'
`)).rows.map((r) => r.table_name);

for (const name of tableNames) {
  const columns = (await client.query(`
    select column_name, data_type, udt_name, is_nullable, column_default, is_identity
    from information_schema.columns
    where table_schema = 'public' and table_name = $1
    order by ordinal_position
  `, [name])).rows;

  const entry = { Row: [], Insert: [], Update: [] };
  for (const col of columns) {
    const ts = sqlTypeToTs(col.data_type, col.udt_name, enums);
    const nullable = col.is_nullable === "YES" ? " | null" : "";
    entry.Row.push(`"${col.column_name}": ${ts}${nullable}`);
    const hasDefault =
      col.column_default !== null || col.is_nullable === "YES" || col.is_identity === "YES";
    entry.Insert.push(`"${col.column_name}"${hasDefault ? "?" : ""}: ${ts}${hasDefault ? nullable.replace("| null", "| null") : nullable}`);
    entry.Update.push(`"${col.column_name}"?: ${ts}${nullable}`);
  }
  tables[name] = entry;
}

const views = {};
const viewNames = (await client.query(`
  select table_name from information_schema.views where table_schema = 'public'
`)).rows.map((r) => r.table_name);

const tableColumns = {};
for (const name of tableNames) {
  tableColumns[name] = (await client.query(`
    select column_name, is_nullable from information_schema.columns
    where table_schema = 'public' and table_name = $1
  `, [name])).rows;
}

// View columns pass through the underlying columns; a column is nullable in
// the view only when every table that has a same-named column makes it
// nullable there (information_schema reports views as always-nullable).
function viewColumnIsNullable(columnName) {
  return Object.values(tableColumns)
    .filter((cols) => cols.some((tc) => tc.column_name === columnName))
    .every((cols) => cols.find((tc) => tc.column_name === columnName).is_nullable === "YES");
}

for (const name of viewNames) {
  const columns = (await client.query(`
    select column_name, data_type, udt_name, is_nullable
    from information_schema.columns
    where table_schema = 'public' and table_name = $1
    order by ordinal_position
  `, [name])).rows;
  views[name] = columns.map((col) => {
    const nullable = viewColumnIsNullable(col.column_name) || col.is_nullable !== "YES" && false;
    return `"${col.column_name}": ${sqlTypeToTs(col.data_type, col.udt_name)}${nullable ? " | null" : ""}`;
  }).join(",");
}

// char[] and regtype[] arrive as unparsed text from node-pg
function parsePgArray(text) {
  if (Array.isArray(text)) return text;
  if (!text || text === "{}") return null;
  return text
    .slice(1, -1)
    .match(/(?:[^,{]|\{[^}]*\})+/g)
    .map((item) => item.replace(/^"|"$/g, "").trim());
}

const fns = (await client.query(`
  select
    f.proname,
    f.proargnames,
    f.proargmodes::text,
    array(select unnest(f.proargtypes)::regtype::text)  as arg_types,
    array(select unnest(f.proallargtypes)::regtype::text) as all_arg_types,
    f.prorettype::regtype::text as ret_type
  from pg_proc f
  join pg_namespace n on n.oid = f.pronamespace
  where n.nspname = 'public'
    and not exists (
      select 1 from pg_depend d where d.objid = f.oid and d.deptype = 'e'
    )
`)).rows.map((fn) => ({
  ...fn,
  proargnames: parsePgArray(fn.proargnames),
  proargmodes: parsePgArray(fn.proargmodes),
  arg_types: parsePgArray(fn.arg_types),
  all_arg_types: parsePgArray(fn.all_arg_types),
}));

const fks = (await client.query(`
  select
    c.conname                                  as foreign_key_name,
    c.conrelid::regclass::text                 as table_name,
    a1.attname                                 as column_name,
    c.confrelid::regclass::text                as ref_table,
    a2.attname                                 as ref_column
  from pg_constraint c
  join pg_attribute a1 on a1.attrelid = c.conrelid and a1.attnum = any(c.conkey)
  join pg_attribute a2 on a2.attrelid = c.confrelid and a2.attnum = any(c.confkey)
  where c.contype = 'f' and c.connamespace = 'public'::regnamespace
`)).rows;

await client.end();

// For views (select * over one table), only the underlying table's own FKs
// apply: matching loose column names would create false embeds.
const viewUnderlyingTable = (columnNames) =>
  tableNames.find(
    (name) =>
      tables[name] &&
      tables[name].Row.every((r) => columnNames.has(r.match(/"([^"]+)":/)[1])),
  );

const relationshipsOf = (tableName, columnNames, viewOf) =>
  fks
    .filter((fk) => fk.table_name === tableName || (viewOf === fk.table_name && columnNames.has(fk.column_name)))
    .map(
      (fk) => `{
      foreignKeyName: "${fk.foreign_key_name}"
      columns: ["${fk.column_name}"]
isOneToOne: false
      referencedRelation: "${fk.ref_table}"
      referencedColumns: ["${fk.ref_column}"]
    }`,
    )
    .join(",");

const tableBlock = (name) => {
  const t = tables[name];
  return `"${name}": {
      Row: {
        ${t.Row.join(",")}
      }
      ComputedFields: never
      Insert: {
        ${t.Insert.join(",")}
      }
      Update: {
        ${t.Update.join(",")}
      }
      Relationships: [
      ${relationshipsOf(name, new Set(t.Row.map((r) => r.match(/"([^"]+)":/)[1])), null)}
      ]
    }`;
};

const enumEntries = Object.entries(enums)
  .map(([name, labels]) => `"${name}": ${labels.map((l) => `"${l}"`).join(" | ")}`)
  .join(",");
// regtype text needs a TS mapping: enums reference the generated union.
const pgTypeCache = {};
function pgTypeToTs(regtype) {
  if (!regtype) return "unknown";
  if (pgTypeCache[regtype]) return pgTypeCache[regtype];
  const primitives = {
    uuid: "string",
    text: "string",
    "character varying": "string",
    integer: "number",
    bigint: "number",
    "double precision": "number",
    numeric: "number",
    boolean: "boolean",
    "timestamp with time zone": "string",
    date: "string",
    jsonb: "Json",
    json: "Json",
  };
  const result = primitives[regtype] ?? `Database["public"]['Enums']["${regtype}"]`;
  pgTypeCache[regtype] = result;
  return result;
}

/** Args = non-TABLE params; RETURNS TABLE (mode 't') becomes the Row shape. */
function tsReturnType(fn) {
  if (fn.ret_type !== "record") return "undefined";
  const cols = fn.proargnames
    .map((name, index) => ({ name, mode: fn.proargmodes?.[index], type: fn.all_arg_types?.[index] }))
    .filter((col) => col.mode === "t")
    .map((col) => `${col.name || "column"}: ${pgTypeToTs(col.type)}`);
  return cols.length > 0 ? `{ ${cols.join("; ")} }[]` : "Record<string, unknown>[]";
}

function fnArgs(fn) {
  if (fn.proargmodes) {
    return fn.proargnames
      .map((name, index) => ({ name, mode: fn.proargmodes[index], type: fn.all_arg_types?.[index] }))
      .filter((arg) => arg.mode !== "t")
      .map((arg) => `${arg.name}: ${pgTypeToTs(arg.type)}`)
      .join("; ");
  }
  return (fn.proargnames ?? [])
    .map((name, index) => `${name || `arg${index}`}: ${pgTypeToTs(fn.arg_types?.[index])}`)
    .join("; ");
}

const functionEntries = fns
  .filter((fn) => !fn.ret_type.startsWith("SETOF"))
  .map((fn) => `"${fn.proname}": {
      Args: ${fnArgs(fn) ? `{ ${fnArgs(fn)} }` : "Record<never, never>"}
      Returns: ${tsReturnType(fn)}
    }`)
  .join(",");

const constantEntries = Object.entries(enums)
  .map(([name, labels]) => `"${name}": [${labels.map((l) => `"${l}"`).join(", ")}]`)
  .join(",");

const viewBlock = (name) => {
  const v = views[name];
  const columnNames = new Set([...v.matchAll(/"([^"]+)":/g)].map((m) => m[1]));
  return `"${name}": {
        Row: {
          ${v}
        }
        Relationships: [
        ${relationshipsOf(name, columnNames, viewUnderlyingTable(columnNames))}
        ]
      }`;
};

const output = `
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  "public": {
    Tables: {
      ${Object.keys(tables).map(tableBlock).join(",")}
    }
    Views: {
      ${Object.keys(views).map(viewBlock).join(",")}
    }
    Functions: {
      ${functionEntries}
    }
    Enums: {
      ${enumEntries}
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export const Constants = {
  "public": {
    Enums: {
      ${constantEntries}
    }
  }
} as const
`;

await import("node:fs").then((fs) => fs.writeFileSync(OUT, output.trimStart() + "\n"));
console.log(`database.ts generated: ${tableNames.length} tables, ${viewNames.length} views`);
