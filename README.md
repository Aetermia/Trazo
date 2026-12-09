# Trazo

PWA de recorridos urbanos curados: itinerarios ordenados de una ciudad con
tiempos por parada, armados por la gente que la recorre. Primer mercado:
Tandil, Buenos Aires, Argentina.

La fuente de verdad del producto es `SPEC.md` en la raíz. Este README cubre
instalación, comandos y las tareas que requieren acción humana (SPEC sección 14).

## Requisitos

- Node 24 y pnpm 12 (`corepack enable pnpm` si falta)
- Docker Desktop corriendo (el stack local de Supabase corre sobre Docker)
- Supabase CLI: `supabase` en el PATH, o binario en
  `%LOCALAPPDATA%\Programs\supabase-cli\supabase.exe`

## Instalación

```bash
pnpm install
cp .env.example .env.local
```

`.env.local` necesita tres variables:

1. `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`: con Supabase
   local, tomalas de `supabase status` después de `supabase start`. Ya vienen
   escritas si el setup local generó el archivo por vos.
2. `NEXT_PUBLIC_MAPTILER_KEY`: cuenta gratuita en [maptiler.com](https://www.maptiler.com),
   sección Keys. Sin esta clave el mapa cae a tiles OSM (funciona igual).
3. `NEXT_PUBLIC_SITE_URL`: URL pública absoluta para canonical y Open Graph.
   En local alcanza el default.

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm dev` | App en http://localhost:3000 |
| `pnpm lint` / `pnpm typecheck` | ESLint (reglas del SPEC 6) y TS strict |
| `pnpm test` | Unitarios de `domain/` (Vitest) |
| `pnpm test:e2e` | Playwright en viewport móvil (necesita `pnpm dev` arriba) |
| `supabase start` | Stack local: DB 54322, API 54321, Studio 54323, Mailpit 54324 |
| `pnpm db:reset` | Reaplica migraciones + seed |
| `pnpm db:types` | Regenera tipos TS de la base |

Los enlaces mágicos de login en local NO llegan por mail: aparecen en Mailpit,
http://127.0.0.1:54324.

## Requiere acción humana (SPEC sección 14)

Estas tareas no puede hacerlas un agente ni el setup local; el resto del
proyecto funciona sin ellas:

1. **Proyecto de Supabase de producción**: crearlo en supabase.com y reemplazar
   las dos variables `NEXT_PUBLIC_SUPABASE_*` por las del proyecto real.
2. **Clave de MapTiler** real, y confirmar en sus términos que el cacheo
   offline de tiles está permitido (lo requiere la función de descarga).
3. **Proveedores de Auth**: configurar Google OAuth y las URLs de redirección
   en el dashboard de Supabase. En local el login por enlace mágico funciona
   con Mailpit.
4. **Pruebas en dispositivos reales**: instalación de la PWA, login dentro de
   la app instalada, mapa, geolocalización y modo avión en un iPhone y un
   Android reales.
5. **Curaduría de contenido**: los lugares importados de OSM y los recorridos
   base de Tandil necesitan revisión humana (cobertura de OSM incompleta en
   comercios; el orden y los tiempos los valida el autor).
6. **Vercel**: crear el proyecto y el dominio, y configurar las variables
   `NEXT_PUBLIC_SUPABASE_*`, `NEXT_PUBLIC_MAPTILER_KEY` y
   `NEXT_PUBLIC_SITE_URL` del proyecto apuntando a Supabase de producción.
7. **Límites de los planes gratuitos**: Supabase pausa proyectos inactivos;
   verificar los límites vigentes de Supabase y Vercel antes de lanzar.

## Arquitectura (resumen)

- `src/app`: rutas Next.js, solo composición. Dependencia única
  `app → features → shared`, features solo se hablan por su `index.ts`.
- `src/features/<feature>/domain`: lógica pura, sin IO ni React, 100% testeada.
- `supabase/migrations`: esquema y RLS versionados. RLS en todas las tablas,
  probada en `tests/rls/`.
- `docs/DECISIONS.md`: toda decisión ante ambigüedad del spec, con motivo.
- `SPEC.md`: reglas de producto, diseño y fases. Léelo antes de aportar código.

## Agregar una ciudad

1. Agregar la ciudad (slug, nombre, centro, bbox) a `src/shared/config`.
2. Extender el mapeo de categorías OSM si la ciudad trae categorías nuevas.
3. Correr el script de importación con esa ciudad y revisar el JSON generado.
4. Crear los recorridos base como borradores y validarlos a mano.
