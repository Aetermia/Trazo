# Decisiones registradas

Toda decisión ante ambigüedad del spec se registra acá: decisión, alternativa
descartada, motivo (SPEC sección 0).

## Fase 0

### D-001 Playwright solo con Chromium móvil
- **Decisión:** `playwright.config.ts` usa un único proyecto (`Pixel 5`, Chromium).
- **Alternativa descartada:** matrix multi-navegador.
- **Motivo:** el spec pide viewport móvil para e2e; multi-navegador es presupuesto de CI que el MVP no necesita.

### D-002 Reglas de límites entre capas con `no-restricted-imports`
- **Decisión:** enforcement de `app → features → shared` con patrones de `no-restricted-imports` (barrels por feature) en vez de `eslint-plugin-boundaries`.
- **Alternativa descartada:** `eslint-plugin-boundaries`.
- **Motivo:** la versión instalada deprecó la API usada por la documentación común y produjo falsos positivos inmediatos; `no-restricted-imports` es estándar de ESLint, cero dependencias extra y cubre exactamente las prohibiciones del spec (el spec permite ambas).

### D-003 `env` validado fuera del barrel de `shared/lib`
- **Decisión:** `shared/lib/index.ts` no re-exporta `env.ts`; los consumidores importan `@/shared/lib/env` directo (única excepción a la regla de barrels).
- **Alternativa descartada:** exportar todo por el barrel.
- **Motivo:** el barrel evalúa el módulo completo al importarlo; si `env` estuviera dentro, cualquier import del barrel (incluido código puro de `domain/` en tests) lanzaría por variables faltantes.

### D-004 Excepción de tamaño de función para archivos de test
- **Decisión:** `max-lines-per-function` desactivado solo en `*.test.*`.
- **Alternativa descartada:** aplicar el límite a los `describe`.
- **Motivo:** el límite apunta a funciones de código; los `describe` de Vitest son suites de comportamiento y la regla ruido en tests.

### D-005 Next.js 16 + React 19
- **Decisión:** scaffold con Next.js 16.5.1 (App Router) y React 19.
- **Alternativa descartada:** fijar Next 15.
- **Motivo:** versión estable vigente del scaffolding oficial; el spec pide App Router y TS strict, que Next 16 cumple.

### D-006 Supabase CLI 3.5 con stack clásico
- **Decisión:** `supabase init` con la config clásica (no el stack experimental), puertos fijos 54321-54324.
- **Alternativa descartada:** `SUPABASE_EXPERIMENTAL_STACK=1`.
- **Motivo:** el stack experimental pide remover puertos fijos y cambia el flujo; el clásico es el camino documentado y estable para un solo proyecto local.

### D-007 `supabase start` corriendo en la raíz del repo
- **Decisión:** la config de Supabase vive en `<repo>/supabase/` a la par del app Next.js (monorepo simple, un solo `package.json`).
- **Alternativa descartada:** subcarpeta separada `app/`.
- **Motivo:** el spec define esa estructura (`supabase/`, `src/`, `scripts/`, `docs/`) y la CLI local así lo espera.

## Fase 1

### D-008 `primary_type` nulo en la vista significa `mixed`
- **Decisión:** `route_stats.primary_type` devuelve `null` cuando ningún grupo alcanza el 70%.
- **Alternativa descartada:** agregar `mixed` al enum `category_group` de la base.
- **Motivo:** el enum alimenta columnas FK de `places.category_group` donde `mixed` no es válido; `null` evita ensuciar el enum y la capa de dominio (`deriveRouteType`) ya traduce nulo a `mixed`.

### D-009 Seed con usuarios reales en `auth.users`
- **Decisión:** los usuarios de prueba de RLS se insertan directo en `auth.users` con tokens vacíos (`''`) y `phone` nulo, password con `crypt`.
- **Alternativa descartada:** crear usuarios vía API de Auth antes de correr los tests.
- **Motivo:** `db reset` + seed debe reproducir el estado en un solo comando (SPEC fase 2), y los tokens string de GoTrue no admiten nulos.

### D-010 Composición por grupo calculada en la capa de queries
- **Decisión:** la vista `route_stats` expone `primary_type` y contadores; la composición porcentual por grupo para la ficha se calcula en `queries.ts` con una consulta propia.
- **Alternativa descartada:** columnas JSON de composición en la vista.
- **Motivo:** Postgres 17 + PostgREST devuelven JSON incómodo de tipar con los tipos generados; una consulta con `group by` es directa y tipada.

### D-011 Overpass con mirrors y el baneo de overpass-api.de
- **Decisión:** `fetch-tandil.mjs` recorre una lista de endpoints (mail.ru mirror primero, luego overpass-api.de y osm.ch) con `User-Agent` propio.
- **Alternativa descartada:** solo overpass-api.de.
- **Motivo:** la IP compartida de esta máquina está baneada permanentemente por overpass-api.de; los mirrors de la misma red de Overpass sirven datos ODbL idénticos. El repo registra el orden y cualquier endpoint sirve.

## Fase 2

### D-012 Script de seed de recorridos duplica la fórmula de caminata
- **Decisión:** `seed-routes.mjs` (Node puro, sin TS) repite la fórmula Haversine × 1,3 / 75 en 6 líneas propias.
- **Alternativa descartada:** compilar el módulo `domain/` TS para el script.
- **Motivo:** los scripts corren con `node` directo sin pipeline de build; duplicar 6 líneas documentadas es más simple que agregar tsx/ts-node al stack. La fórmula canónica es la de `domain/` y está testeada.

### D-013 Recorridos base de Tandil como borradores
- **Decisión:** los 3 recorridos base se insertan con `status='draft'` y minutos de permanencia estimados.
- **Alternativa descartada:** publicarlos directo.
- **Motivo:** SPEC fase 2 y sección 14.5: el orden y los tiempos reales los valida un autor humano; el agente no publica contenido curado.

### D-014 Seed y fetch con `node` plano + `pg` cliente
- **Decisión:** scripts de OSM con Node ESM y `pg` en vez de supabase-js.
- **Alternativa descartada:** `supabase-js` con service role.
- **Motivo:** importaciones idempotentes con `on conflict` SQL directo; sin JWT que rotar ni API URL que configurar, la DB URL local es estable.
