# Bitácora de construcción de Trazo

Cómo se construyó el proyecto, paso por paso, con el porqué de cada decisión
grande. Complementa `docs/DECISIONS.md` (que registra solo la decisión: acá va
el relato, con contexto y tropiezos incluidos).

La fuente de verdad del producto es `SPEC.md`. Esta bitácora documenta el
proceso del agente.

---

## Sesión 1 — Setup y fases 0 a 3

### Punto de partida

Carpeta con un único archivo: `SPEC.md` (28 KB), spec completo del producto
escrito antes de escribir una sola línea de código. Decisión de entrada:
**tratar al spec como fuente de verdad inviolable** y trabajar por sus fases
0-9 con criterios de salida verificables.

### Entorno inicial (lo que se encontró)

Verificación previa a cualquier instalación:

| Herramienta | Estado inicial |
|---|---|
| Node 24 | presente |
| npm 11 | presente |
| pnpm | ausente (el shim de corepack falló con EPERM sobre `E:\Node`) |
| Docker | ausente |
| Supabase CLI | ausente |
| Git | presente |

Dos caminos para pnpm: `corepack enable pnpm` (falló por permisos de escritura
en la carpeta de Node en `E:\Node`) y `npm i -g pnpm` (funcionó, porque el
prefijo global de npm estaba en `%APPDATA%\npm`). Decisión: instalar vía npm.

**Requisito clave del usuario:** la app tenía que quedar "armada y completa
para probar localmente". Eso obligaba a una base de datos real local →
Docker Desktop era obligatorio. El usuario lo instaló (Per-user + WSL 2).
Quedó en `C:\Users\Ezequ\AppData\Local\Programs\DockerDesktop`, **fuera del
PATH de Git Bash**: desde entonces, cada comando de shell antepone esa ruta
al PATH manualmente. Lección: el instalador per-user no exporta PATH para
shells ya existentes ni para entornos no interactivos.

### Fase 0: cimientos

Orden real de trabajo:

1. `git init` en la raíz (el repo es la carpeta entera, SPEC incluido).
2. `supabase init` (se ejecutó desde la raíz; la config clásica, no el stack
   experimental de la CLI 3.5, por estabilidad — ver D-006).
3. Scaffold de Next.js con `create-next-app` en carpeta temporal y luego
   movimiento del contenido a la raíz: la carpeta ya tenía SPEC.md y
   `supabase/`, y `create-next-app` exige un directorio casi vacío.
4. Dependencias: `@supabase/ssr`, `@supabase/supabase-js`, `zod`, `leaflet`,
   `react-leaflet`, y en dev: vitest, playwright, `pg`, `@types/leaflet`.
   Ninguna dependencia fuera del spec sin registrar (`eslint-plugin-boundaries`
   terminó **quitándose**, ver D-002).
5. ESLint con las 4 reglas duras del spec (funciones ≤30 líneas, ≤3 params,
   complejidad ≤8, archivos ≤200) más límites de capas.
6. Tokens de diseño (papel `#F4EFE6`, tinta `#1C1B18`, acento `#B4501E`),
   Fraunces + Instrument Sans vía `next/font`, escala de 4 px, radio 5 px.
7. Dominio puro con tests: duración (Haversine ×1,3 a 75 m/min), tipo derivado
   por umbral 70%, publicabilidad, umbral de ranking. 20 tests.
8. Componentes base: `Button`, `Field` (con render-prop para el `id`
   accesible), `Tag`, `Sheet` (bottom sheet, cota con Escape).
9. Playwright configurado con un solo viewport móvil (Pixel 5): el spec pide
   e2e móvil y multi-navegador es presupuesto de CI innecesario (D-001).
10. CI en GitHub Actions: lint → typecheck → test → build.
11. README + `docs/DECISIONS.md`.

**Trompis de la fase 0** (todos con test rojo de por medio, como manda el spec):

- Los valores esperados del test de caminata usaban 1000 m para un Δlat de
  0,0091°; Haversine da 1011,87 m. Error del test, no del código.
- El caso "69% del umbral" del spec se escribió con 9/10 (que es 90%). Se
  reemplazó por 9/13 (69,2%), el caso más chico que queda por debajo del
  umbral, y se agregó un caso 80% arriba del umbral.
- `LayoutProps</>` no existe en Next 16 sin typed routes: tipado explícito.
- `eslint-plugin-boundaries` (versión nueva) deprecó la API documentada y
  produjo falsos positivos inmediatos; se resolvió con `no-restricted-imports`
  con patrones (el spec permite ambas). Idiom: los patrones prohiben
  `@/features/*/*` (importar más profundo que el barrel) — el barrel `@/features/x`
  queda permitido sin necesidad de negaciones.

**Salida de fase:** lint, typecheck, 20 tests, build: todo verde.

### Fase 1: base de datos

1. Cuatro migraciones: esquema (7 tablas, enums, índices), vista
   `route_stats` con `security_invoker = true`, RLS completa, trigger de
   perfiles al registrarse un usuario.
2. La vista `route_stats` concentró los tres conceptos del spec que son
   fáciles de hacer mal:
   - **Tipo derivado**: porcentaje de paradas por grupo; el grupo dominante
     solo si ≥ 70%. `mixed` **no existe en el enum de la base** (es un valor
     de dominio, no de almacenamiento) → la vista devuelve `primary_type`
     nulo cuando nadie llega al 70%, y el dominio lo traduce a `mixed` (D-008).
   - **Completado**: un usuario completó un recorrido cuando marcó TODAS sus
     paradas. Primer borrador de la vista contaba cualquier completion; se
     corrigió con un `having count(*) = (select count(*) …)`.
   - **Valoraciones**: promedio y conteo salen de `stop_completions.rating`
     (no de todas las filas: `count(rating)`).
3. RLS (SPEC 5): todas las tablas con `enable row level security`; público
   lee lo publicado; el autor hace todo con lo suyo; `stop_completions`
   estrictamente por usuario; reportes con insert propio y lectura propia.
4. Seed: usuarios de prueba en `auth.users` (con tokens string vacíos y
   `phone` nulo: GoTrue escanea esas columnas y las exige no-nulas), ciudad
   Tandil, 7 lugares, un recorrido publicado y un borrador.
5. **13 verificaciones RLS automatizadas** (`tests/rls/run.mjs`) que se
   autentican como usuarios reales vía GoTrue local: anónimo no lee borradores
   ni inserta nada; B no lee ni edita nada de A; A no puede forjar completions
   de B; `route_stats` oculta borradores del anónimo. 13/13 pasando.
6. Tipos TS generados con `supabase gen types` a
   `src/shared/types/database.ts` (exento de las reglas de tamaño: es código
   generado).

**Salida de fase:** RLS probado; la vista devuelve datos correctos.

### Fase 2: datos de Tandil

1. Script `scripts/osm/fetch-tandil.mjs`: consulta Overpass con el bbox de
   Tandil, descarta lugares sin nombre, clasifica con el mismo mapeo
   tag→grupo que `shared/config` (una sola fuente de verdad en la app; el
   script lo duplica porque corre con Node plano).
2. **Trompi serio: overpass-api.de tiene esta IP permanentemente baneada**
   (es una IP compartida de salida). Se probaron mirrors: kumi.systems tenía
   su base rota ("No such file or directory"), osm.ch servía datos vacíos,
   y **maps.mail.ru funcionó con datos frescos**. El script ahora prueba
   endpoints en orden con `User-Agent` propio (D-011). Resultado: 365
   lugares reales (food 175, culture 126, other 50, resto minoritario).
3. Importador idempotente `import-places.mjs`: `upsert` por `osm_id`,
   columna `xmax = 0` para distinguir insert de update. Verificado: segunda
   corrida → 0 nuevos, 365 actualizados.
4. `seed-routes.mjs`: 3 recorridos base (espacios verdes, museos del centro,
   sierras y miradores) armados **solo con lugares importados**, insertados
   como **borradores** con minutos estimados: la curaduría humana es un
   requisito explícito del spec (sección 14.5) y el agente no publica
   contenido por su cuenta (D-013).
5. El script duplica la fórmula de caminata en 6 líneas en vez de compilar
   el módulo TS de dominio: los scripts corren con `node` directo y agregar
   tsx/ts-node al stack cuesta más de lo que ahorra (D-012). La fórmula
   canónica queda en `domain/`, testeada.

**Salida de fase:** base poblada, seed reproducible con un comando
(`supabase db reset` + los dos scripts).

### Fase 3: lectura pública (en curso durante esta sesión)

1. Capa de datos: `queries.ts` con resultado tipado `{ ok, ... } | { ok: false, error }`
   (errores esperados como valores, SPEC 6); filtros de búsqueda construidos
   programáticamente a partir de las condiciones de zod.
2. Componentes de feature: `RouteTrace` (SVG con la polilínea normalizada y
   puntos numerados: es la identidad visual del producto, SPEC 7),
   `RouteCard`, `RouteList` con estados vacíos reales, `RouteComposition`
   (porcentajes por grupo), `StopList` (lista numerada con notas del autor).
3. Páginas: landing `(public)/page.tsx`, explorador `(public)/[city]/page.tsx`
   con filtros por query param validados con zod (`tipo`, `min-min`, `orden`,
   …), y ficha `(public)/[city]/[slug]/page.tsx` con composición, paradas y
   CTA fijo "Recorrer esta traza".
4. **Trompi arquitectónico con Next 16 y `cacheComponents: true`**: las
   páginas públicas usaban el cliente SSR de Supabase, que lee `cookies()`.
   Eso volvía bloqueante el prerender y el build fallaba. Solución de
   raíz: las páginas públicas no necesitan sesión, así que
   `createPublicSupabaseClient()` (cliente anónimo sin cookies) alimenta las
   lecturas públicas, y las páginas declaran `export const instant = false`
   (ruta bloqueante permitida: todo su contenido viene de la base de todos
   modos). El cliente con cookies queda reservado para las rutas
   autenticadas de la fase 4.
5. La vista `route_stats` no exponía `description`: se corrigió la migración,
   `db reset` y regeneración de tipos (y ese reset también borró la data de
   los scripts de OSM, que se reimporta en segundos por ser idempotente).

**Verificado con click-through manual:** landing lista el recorrido
publicado; la ficha muestra título, métricas (`tnum`), trazo SVG,
composición (Verde 60% / Gastronomía 20% / Cultura 20%), las 5 paradas con
minutos y "Recorrer esta traza" apuntando a `/recorrer/…`. Pendiente en la
fase: mapa con marcadores numerados, SEO (metadata, JSON-LD, sitemap), y el
hecho de que las tarjetas del listado aún no dibujan su `RouteTrace` (necesita
las coordenadas de las paradas del listado).

La fase 3 cerró completa (commit `2b8e94c`). Lo que se agregó sobre el primer
borrador:

- **Trazas en el listado**: `listPublishedRoutes` hace una segunda consulta
  con las coordenadas de las paradas (`route_stops → places`) para los ids
  devueltos y las inyecta en cada tarjeta; el `RouteTrace` SVG reemplaza a
  las fotos (identity motif del spec).
- **Mapa real en la ficha**: `features/map/route-map.tsx` con Leaflet cargado
  por `import("leaflet")` dentro de `useEffect` (client-only sin
  `next/dynamic`: Next 16 prohíbe `ssr:false` en Server Components),
  marcadores `divIcon` numerados en tinta/acento, polilínea punteada acento,
  `fitBounds` del recorrido, `scrollWheelZoom` desactivado y el mapa con
  `role="img"` + etiqueta que remite a la lista (alternativa accesible del
  spec 15). Tiles: MapTiler si hay clave real, OSM estándar como placeholder
  local documentado.
- **SEO**: `generateMetadata` (título, canonical, OG) y JSON-LD `TouristTrip`
  con el itinerario; el JSON se sanitiza escapando `<` a `<` para poder
  inyectarlo en `<script>` sin `dangerouslySetInnerHTML` con contenido no
  controlado (decisión nueva, ver abajo). `sitemap.ts` dinámico (ciudades +
  publicados con `lastmod`), `robots.txt` con disallow de `(app)`, y
  `noindex` a nivel layout del grupo `(app)`.
- **Verificado en navegador**: la ficha se abrió en el explorador del
  entorno: mapa con 4 marcadores numerados sobre Tandil, traza SVG,
  composición "Verde 50% / Otros 25% / Cultura 25%", lista de paradas con
  tiempos y CTA fijo. `robots.txt` y `sitemap.xml` responden.

### Pendientes declarados de la fase 3 (no silenciados)

- Imagen Open Graph dinámica con traza por recorrido (queda para la fase 9:
  necesito generación de imagen en runtime y es cosmética para testing
  local).
- Lighthouse móvil sobre la ficha (criterio de salida de fase): necesita
  ejecución con Lighthouse real; lo registro como verificación pendiente.
- Composición "Otros 25%": el recorrido sembrado mezcla un lugar "other"
  (parque sin categoría green en OSM); queda así hasta la curaduría humana
  (sección 14.5).

### Fase 4: autenticación

Implementación y verificación en vivo, todo dentro de esta sesión:

1. **Middleware de sesión** (`src/middleware.ts`): refresca cookies con
   `@supabase/ssr` y protege `/cuenta` y `/crear` redirigiendo a `/ingresar`
   con `next=` para volver después del login.
2. **Login por enlace mágico**: Server Action `requestMagicLink` valida el
   email con zod y llama a `signInWithOtp`; la página `/ingresar` muestra el
   formulario y el estado "Revisá tu correo" con la nota de Mailpit.
   Google OAuth queda documentado como acción humana (sección 14.3).
3. **Callback**: `/auth/callback/route.ts` canjea `code` por sesión.

**Trompi real del flujo en vivo**: la primera prueba completa falló no por
código sino por **host**: el navegador entraba por `127.0.0.1:3000` y el
callback redirigía a `localhost:3000`. Para las cookies son hosts distintos,
así que la sesión quedaba en un host y el middleware la buscaba en el otro.
Fix: el callback redirige con `request.nextUrl.origin` (mismo host del
request). Regla operativa: usar SIEMPRE `http://127.0.0.1:3000` en local.

**Verificado con click-through en el explorador del entorno**:
- formulario → mail en Mailpit (1 mensaje "Your sign-in link")
- perfil creado automáticamente por el trigger (`Anon59da` para
  `nuevo@test.local`)
- click en el enlace → `/cuenta` mostrando "Sesión activa con
  nuevo@test.local"
- pestaña de perfil `incognito` → `/cuenta` redirige a
  `/ingresar?next=%2Fcuenta` (middleware funciona)
- botón "Cerrar sesión" → vuelve a `/` y la sesión queda cerrada

Cualquier mail de prueba genera un usuario nuevo automáticamente por el
trigger de la fase 1: no hay registro manual.

### Fase 8: calidad del contenido

- **Reportes de lugares** (SPEC 2.10): formulario en el panel de la parada del
  modo recorrer — motivo (como opciones seleccionables), detalle opcional,
  envío con aviso de login si no hay sesión. `reportPlace` (creado en fase 5)
  ahora tiene superficie.
- **Contador para el autor**: la vista de edición muestra "N reporte(s)" por
  parada cuyo lugar acumula reportes. Como RLS de `place_reports` solo deja
  leer los propios, el contador sale de la vista definer
  `place_report_counts` (migración 0005), que expone SOLO agregados.
- **Estados con diseño**: `loading.tsx` para `/[ciudad]` (cards esqueléticas
  con la forma real) y la ficha (header, mapa, lista de paradas);
  `Skeleton` genérico en `shared/ui`; "sin resultados" en la búsqueda de
  lugares del editor; vacíos de cuenta y editor ya existentes en fases 5-6.

**Verificado en vivo**: reporte enviado desde recorrer con motivo + detalle
(persistido en DB), contador del autor refleja "1 reporte" en el editor.

Trompi del día: el check 11 del runner de RLS daba falso negativo porque el
runner no es el único escritor (mi prueba en vivo había dejado un reporte del
usuario A). Corregido el check para mirar los reportes de B en particular.
Lección: al probar RLS con datos vivos, filtrá por el usuario bajo exacto, no
por "la tabla está vacía" — y documentá que el runner no es idempotente.

### Fase 7: PWA y offline

- **Manifest** (`app/manifest.ts`): standalone, colores de los tokens, íconos
  192/512 + maskable generados con un script propio (`scripts/make-icons.mjs`,
  pngjs: papel cálido + trazo tinta + punto acento).
- **Service worker** en `public/sw.js` (decisión D-019: hecho a mano porque
  `@serwist/next` es plugin de webpack y este build es Turbopack): estáticos
  y tiles cache-first, navegaciones stale-while-revalidate, fallback 503.
- **Descargar para offline** (botón en la ficha): IndexedDB guarda el registro
  del recorrido y el navegador precachea los tiles del bbox del recorrido
  (zooms 13–17, tope de 150 tiles/route en `shared/config`) pidiéndolos
  fetch — las pasa el SW y quedan en `trazo-v1-tiles`. También calienta la
  página de recorrer (stale-while-revalidate) para que sirva sin red.
- **Cola de sincronización**: marcar/puntuar sin conexión encola en IDB y se
  sincroniza al volver la red (evento `online` + al arrancar) vía cliente
  browser de Supabase; RLS valida la sesión del lado servidor igual.
- **Instalación**: iOS muestra instrucciones manuales una sola vez
  (descartable en localStorage); Android/Chromium usan `beforeinstallprompt`.

**Verificado en vivo**: SW registrado y activado; tras descargar un recorrido,
14 tiles en caché + página de recorrer en caché de páginas; registro en IDB
persiste y el botón pasa a "Guardado para offline ✓". La prueba de modo avión
real queda para el dispositivo físico (sección 14), como el resto de PWA.

Trompi del día: la suit de dominio en vitest empezó a fallar porque
`duration.ts` importaba `distanceMeters` desde el barrel de `shared/lib`, y el
barrel re-exporta `authGuard` (que evalúa `env` al importar). Dominio a importar
directo de `shared/lib/geo`: pureza restaurada, y el barrel quedó solo con lo
server-side.

### Fase 6: crear y editar recorridos

- Editor `/crear` (formularios): título, descripción, búsqueda de lugares
  (tabla `places` cargada de OSM), lista de paradas ordenable con minutos
  (5 a 480) y nota del autor. Guarda como borrador con `saveDraftRoute`
  (Server Action: authGuard + zod + upsert + reemplazo de stops).
- Edición `/crear/[slug]` loads the owner's draft via `loadOwnDraft`;
  RLS hides other users' drafts (verified anon gets 307 → /ingresar).
- `/cuenta` now lists the user's routes with status badge, aggregate stats
  (from route_stats), and publish / unpublish / delete actions. Publish
  re-validates SPEC 2.8 server-side: a 2-stop draft is refused with a
  message, a 3-stop route publishes and appears publicly at /tandil.
- Verified live: create route via UI search ("cafe", "plaza"), reorder,
  save draft, refused publish message, add 3rd stop, publish, public
  listing + detail page render, delete/unpublish available.

Trompi del día: zod v4 `.uuid()` is strict RFC (version nibble), and the
seeded places use zero-prefixed ids — the action validated fine for real
uuid lookup results but rejected `00000000-...-0001`. Switched the schema
to `.guid()` (loose 8-4-4-4-12) with a comment explaining why. Also:
clicking two buttons in the same automation batch saved the stale state —
React state updates land on the next render, so guard the save against
double-clicks (pending flag) rather than trusting event order.

Known cosmetic issue: /cuenta logs a non-fatal "unstable value Date.now()"
prerender warning in prod from supabase's session loader; page renders
dynamically as intended. Pending polish.

### Fase 5: modo recorrer y valoraciones

La pieza más interactiva del MVP, con dos trompis arquitectónicos:

1. **El barrel de `shared/lib` cruzaba capas accidentalmente.** El hook de
   geolocalización importaba `distanceMeters` desde `@/shared/lib` (el
   barrel), y el barrel a su vez re-exportaba `auth-guard` → `supabase-server`
   → `next/headers`. Resultado: el build fallaba con "next/headers en un
   Client Component". Solución de raíz: dividir el archivo de clientes de
   Supabase en tres módulos explícitos (`supabase-server`, `supabase-public`,
   `supabase-browser`: solo el primero toca `next/headers`) y hacer que los
   módulos cliente importen geo directo. Lección: un barrel con TODO es un
   acoplamiento encubierto entre server y client.

2. **Colisión de nombres**: escribí un hook sobre `queries.ts` y pisé las
   consultas del servidor. Restauradas desde git y el hook vive en
   `hooks/use-walkthrough.ts`. Lección: nombres por responsabilidad, no por
   conveniencia.

La implementación:

- `useWalkthrough`: máquina de estados (walking/completed) que avanza
  automáticamente al marcar la parada actual.
- `useGeolocation`: `watchPosition` opcional; solo muestra la distancia a la
  próxima parada (nunca verifica visitas, SPEC 2.11).
- `Walkthrough`: mapa a pantalla completa + panel inferior con la parada
  actual; "Marcar como visitada" y "Puntuar" (1-5) llaman al Server Action
  `completeStop` (upsert por usuario+parada), que verifica sesión primero
  (defensa en profundidad + RLS).
- Sin login: aviso no bloqueante "Para marcar y puntuar ingresá acá".
- Todas marcadas: pantalla "¡Recorrido completado!".

**Verificado end-to-end en el explorador (con y sin sesión)**:
- anónimo: hint de login aparece, sin marcas
- sesión activa: 4 marcas + 1 puntuación de 5 → DB: `rating_count 2,
  rating_avg 5.00, completions_count 1` (2 valoraciones porque había una del
  seed), avance automático 1→2→3→4, pantalla de completado, y `route_stats`
  refleja los agregados al instante.

También quedó en su propio archivo `stop-queries.ts` la parte de consultas de
paradas/trazas (queries.ts había superado las 200 líneas del spec).

---

## Sesión 2 — fases 5 a 9, y el entorno local sin Docker

### Fases 5 a 9 (resumen)

- **Fase 5** (`b8fbf13`): modo recorrer completo; verificado con y sin sesión.
- **Fase 6** (`9cff298`): editor de recorridos con búsqueda de lugares,
  publicación y cuenta. Publicación rechazada con < 3 paradas, mensaje visible.
- **Fase 7** (`c4e21ea`): PWA offline — service worker propio (D-019),
  descarga de recorridos a IndexedDB, precache de tiles, cola de sincro.
- **Fase 8**: reportes de lugares (contador de autor vía vista definer
  `place_report_counts`), skeletons de carga, estados vacíos.
- **Fase 9** (`3494673`): cabeceras de seguridad (CSP), OG image dinámica,
  paginación del explorador, `prefers-reduced-motion`, README.

### El falso bug de streaming de `/tandil`

Tras la fase 9, `/tandil` y la ficha parecían quedar en el skeleton para
siempre: el contenido streamado vivía en un `<div hidden id="S:0">` y el
template `<template id="B:0">` nunca se reemplazaba. Se investigó CSP, el
cacheo del service worker y la paginación; nada era.

La causa real: el reveal de React streaming (`$RV`) se agenda con
`requestAnimationFrame`, que **no corre en pestañas de fondo**. Las pestañas
de preview automatizadas del entorno están siempre ocultas, así que el reveal
nunca se ejecutaba ahí. Forzando `$RV($RB)` el contenido se aplica al instante
y en orden correcto: la app nunca estuvo rota para un usuario real (en una
pestaña visible el rAF corre normal, y al volver a una pestaña de fondo el
reveal se ejecuta al activarla).

Igual quedó una mejora real del service worker: el stale-while-revalidate de
navegaciones podía servir de caché un documento streamado a medio generar
si una navegación anterior se abortó en el momento justo. Pasó a
network-first con fallback a caché offline (versión `trazo-v2`).

### Entorno local sin Docker (D-021)

Cambio de planes del usuario: nada de Docker para la db de prueba. Quedó:

- `scripts/local-db.mjs` (`pnpm db:up`): Postgres embebido con binarios reales
  (`embedded-postgres`) en `.local-db/`, puerto 54322. Aplica migraciones y
  seed una sola vez (registro en `_localdb_migrations`) e importa los 365
  lugares de OSM. Stub del schema `auth` (tabla `users`, `auth.uid()` leyendo
  `request.jwt.claims`) y roles `anon`/`authenticated` para que RLS se aplique
  de verdad en las pruebas.
- `tests/rls/run.mjs` reescrito: conexiones `pg` directas con `set role` y
  claims JWT simulados; ya no depende de GoTrue ni PostgREST. 13/13 checks.
- `scripts/local-gateway.mjs` (`pnpm db:gw`): PostgREST standalone (exe único,
  `.local-db/postgrest/`) + gateway Node en 54321 que reenvía `/rest/v1/*`
  sin cabeceras de auth. Las páginas públicas funcionan igual que con el
  stack de Supabase.
- Quedan para el proyecto cloud de Supabase: login, marcar/puntuar y
  crear/publicar (no se emulan local).

Tropiezos del camino (para el futuro yo): `pg_ctl start` colgado si el nodo
hereda los pipes (usar `stdio: "ignore"`), y el gateway muere si lo lanza un
shell que no se despega (daemonizar con `spawn detached` + `unref`).

Verificación del entorno nuevo: `pnpm db:up` + `pnpm db:gw` + explorador y
ficha renderizando datos reales; RLS 13/13.

---

## Cómo correr este proyecto hoy

```bash
pnpm install
pnpm db:up                # postgres local sin docker: migraciones + seed + OSM
pnpm db:gw                # gateway 54321 para las lecturas de la app
pnpm dev                  # http://localhost:3000
pnpm test                 # unitarios de dominio
pnpm test:rls             # 13 verificaciones de RLS
```

## 2026-12-16 — SPEC v2: T3 (walkthrough sin cuenta + valoración única) y T4 (roles/admin)

T3 (commit 121960d): marcar paradas y "me gustó" viven solo en el celular
(localStorage con versión de recorrido; un edit del recorrido reinicia el
avance). Login con código de 6 dígitos (verifyOtp) o Google. Valoración única
al final del recorrido (route_ratings, una fila por persona; el autor queda
afuera por RLS). Offline: si no hay sesión o red, el completado se encola en
IndexedDB y se sincroniza idempotente. `pnpm db:types` genera database.ts
desde el Postgres local sin Docker, incluidas relaciones de vistas y funciones
(pg_proc con RETURNS TABLE como Row).

T4 (este commit): roles creator/admin en profiles; publicar exige rol
(authGuard devuelve el rol, los actions rechazan con "forbidden" y la UI
oculta el botón). Panel `/admin` para admins: ocultar/restaurar rutas
(published ↔ hidden), cola de reportes (resolver = borrar) y asignación de
roles vía función definer `set_user_role`. Migración 0008: políticas de
lectura admin (rutas en cualquier estado), `admin_profiles()` como función
security definer (RLS no aplica a vistas; los emails viven en auth.users),
y versionado: editar un recorrido publicado sube `version` (S5).

Verificado en vivo: walkthrough marca, avanza y retoma tras recargar;
`/admin` anónimo redirige a `/ingresar`; lint/tsc/test 29/RLS 22/build verde.
Pendiente para T8: probar login y panel admin contra Supabase cloud (no hay
GoTrue local, D-021).

## Fix de mapa gris y recuadro sobre el zoom (post-T4)

El mapa salía gris: el SW interceptaba los requests de tiles (cache-first) y
ese fetch fallaba; sin caché previa no había ni un tile. El "recuadro" era la
tarjeta de título del walkthrough (top-left) pisando los controles de zoom de
Leaflet (también top-left).

Arreglos: el SW ya no intercepta tiles (D-024: offline sin tiles, el mapa usa
el caché HTTP del navegador), versión del SW sube a `trazo-v3` para purgar
cachés viejas; el zoom va a top-right; la descarga offline deja de precachear
tiles (se elimina tile-precache, queda contenido + registro en IndexedDB).
Verificado en vivo con SW limpio: 18/18 tiles cargados y controles sin
solaparse.

Fix 2: el walkthrough dejaba un bloque vacío entre el mapa (400px fijos) y el
panel inferior fijo. Ahora el mapa llena el alto disponible (`h-dvh` flex:
mapa `flex-1` absoluto, panel en el flujo) y no hay espacio muerto.

## T5 — Explorador: destacados + filtro de modo (SPEC v2 S10)

`listPublishedRoutes` ordena `is_featured` desc primero y después el orden
elegido; filtro `?modo=walk|drive|mixed` en el esquema de params y chips de
enlaces (sin JS) en `/tandil`. Verificado en vivo: la ruta destacada sale
primera, `modo=walk` filtra y `modo=drive` muestra el estado vacío. Seed marca
"Espacios verdes" como destacada.

## T6 + T7 — Aviso de actualización del SW y story/compartir (SPEC v2)

T6: `useServiceWorker` detecta la instalación de una versión nueva mientras
otra controla la página y `AppChrome` muestra la barra "Hay una versión nueva
de Trazo" con botón Actualizar (SKIP_WAITING + reload). Los tiles ya no pasan
por el SW (commit 54fc1a2).

T7: story 1080×1920 en `/[city]/[slug]/story` (trazo + título + duración,
compartida con la OG vía `tracePathOf`); tarjeta de completado tras guardar
valoración (o sin cuenta, con resumen y compartir); botón Compartir usa
navigator.share con fallback al portapapeles y registra el evento `shared`.
Verificado en vivo: /story responde PNG 85037 bytes; OG 200 con la URL del
meta tag.

## 2026-12-16 — Cierre del replanteo v2 (SPEC v2 completa)

Estado final: lint sin errores, tsc limpio, 25/25 tests de dominio, RLS 22/22,
build de producción verde. Verificado en vivo con `next start`: home,
explorador (destacados primero + chips de modo), ficha con OG, recorrer
(mapa llenando la pantalla, marcado que persiste y retoma), story 1080×1920,
sitemap y guard de /admin (anónimo → /ingresar).

Pendiente solo lo que exige el mundo real (README "Requiere acción humana"):
proyecto Supabase de producción + Google OAuth + OTP real (D-021), MapTiler
opcional, pruebas en dispositivos físicos, Vercel.

## 2026-12-16 — Home nueva: logo + buscador + cerca tuyo (pedido directo)

La entrada es la pantalla del boceto: logo TRAZO (PNG en public/, mezclado
con el fondo beige vía mix-blend-multiply), buscador "¿Dónde querés buscar?"
(ciudades + recorridos publicados, debounce 250 ms, resultados como enlaces)
y "¿O querés que busquemos cerca tuyo?" (geolocalización → lugares en radio
de ~3 km ordenados por distancia). Listado de Tandil queda un tap más abajo.
Assets de referencia en docs/refs/. Verificado en vivo: búsqueda "espacios"
devuelve el recorrido; server corriendo en :3000.

Iteración de la home (pedido del usuario): logo re-dibujado como SVG
(`TrazoLogo`: un solo texto con tspans, A y Z en el acento naranja, traza
puntera detrás de las letras que termina en una X sobre la O), más grande
(h-24), y fondo satelital de Tandil borroso que deriva lento
(`.satellite-backdrop`, 4 tiles de Esri World Imagery en public/satellite/,
blur 18px, animación 36s alternada, respeta prefers-reduced-motion).

Iteración home v3 (pedidos del usuario): logo re-calco de la referencia
(letras escalonadas, A y Z grandes en naranja, traza punteada desde un pin
de origen tinta con elipse en el piso, dos nodos huecos, y pin de destino
naranja con X — dibujada detrás de las letras). Fondo satelital eliminado
("saca el blur de fondo"). "Buscar cerca de mí" ya no lista locales:
`nearbyRoutes(lat,lng)` trae recorridos publicados (route_stats,
featured primero, máx 20) + paradas con coordenadas y ordena cada
recorrido por la distancia a su parada más cercana; la pregunta quedó
como hipervínculo subrayado sin botón.

Ajuste del logo (pedido del usuario): letras de tamaño casi uniforme
(A y Z apenas más grandes, 78 vs 68), logo más grande (h-36) y traza
puntera re-encauzada por debajo del wordmark para que se vea completa:
pin de origen bajo la R, dos nodos huecos y curva final hasta el pin
naranja con X arriba de la O.

Buscador con sugerencias de ciudades (pedido del usuario): autocompletado
tipo buscador de ciudad vía Nominatim (OpenStreetMap, gratis, sin API key)
proxyeado por `/api/geocode` (route handler que agrega User-Agent y cachea
24h por su política de uso). Al escribir ≥2 caracteres se consultan en
paralelo ciudades locales, recorridos publicados y sugerencias del
geocoder ("Mar del Plata, Buenos Aires, Argentina"). Si la sugerencia
coincide con una ciudad cubierta → navega a su página; si no, panel
"Todavía no hay recorridos en X" con CTA "Armá el primero" a /crear.
Pendiente para producción: atribución OSM visible en la UI.

Prioridad Argentina en el geocoder: Nominatim no sesga bien por viewbox
en queries cortas ("mar" devolvía Francia/Portugal/China), así que
`/api/geocode` ahora lanza dos consultas en paralelo (countrycodes=ar +
global), deduplica por place_id y devuelve máx 5 con Argentina primero.

Jerarquía de la home invertida (pedido del usuario, foco turista):
primero el botón principal "Ver qué hay cerca mío" (píldora naranja con
geolocalización + lista de recorridos cercanos) y debajo el secundario
"¿Querés buscar en otro lado?", un hipervínculo que despliega el
buscador (autofocus, placeholder "¿En qué ciudad estás?"). Dedupe de
sugerencias por etiqueta (Nominatim devuelve el mismo lugar con distinto
place_id como nodo y como relación). El build quedó corrupto en el medio
(restos de next dev en .next): resuelto con rm -rf .next + rebuild.

Radio de bordes reducido (pedido del usuario: "nada tan redondeado,
tampoco cuadrado"): todos los contenedores pill (input de búsqueda,
botones principales, CTA "Armá el primero", badge de ciudad) y hojas
inferiores (rounded-t-md → rounded-t-sm) pasan al token --radius (5px).
Los puntos numerados de paradas quedan circulares (marcadores, no
contenedores).

Investigación del reporte "al terminar la traza queda el mapa en plano y
nada más": el panel de cierre existe y funciona (verificado end-to-end en
preview, incluido reabrir el recorrido ya completado). El síntoma coincide
con el service worker v2 viejo interceptando tiles en el navegador del
usuario. Endurecido: SW sube a v4 (limpia caches viejas al activar) y el
registro ahora usa updateViaCache: "none" para que las actualizaciones del
worker nunca salgan del cache HTTP del navegador.

Bug real encontrado y arreglado (el "mapa plano" del usuario): RouteMap
tenía el efecto montado sobre la identidad del array de paradas, y los
llamadores pasan arrays nuevos en cada render (mapStops(route) inline).
Con el GPS del teléfono emitiendo posiciones cada 1-2s, cada render
destruía el mapa de Leaflet y volvía a pedir tiles → parpadeo a gris y
rate-limit de tile.openstreetmap.org que dejaba el mapa en plano. Fix:
el efecto depende de una firma de contenido (JSON.stringify(stops)), no
de la identidad; solo reconstruye si cambia el recorrido real.

Errores del navegador del usuario (dos frentes): (1) "eval() is not
supported" — corría next dev y la CSP solo permitía script-src self +
unsafe-inline; ahora unsafe-eval se agrega solo fuera de producción.
(2) "Map container is already initialized" — carrera del buildMap en
remounts rápidos; Leaflet no expone registro público, así que el mapa
queda trackeado en el propio contenedor (__trazoMap) y buildMap remueve
el anterior antes de crear el nuevo. Limpio .next/dev (artefacto de dev
que rompía tsc).

Modo debug del walkthrough (?debug=1): chip temporal con fase, paradas
marcadas y estado de geolocalización; los errores de JS no capturados
escriben el título de la pestaña (TRAZO-ERR: ...) para reportar sin
consola. En el camino: refactor de RouteMap (hooks separados, builders
de Leaflet a build-map.ts) para cumplir los límites de lint; el build
anterior había quedado cojo porque el grep se comía el fallo del type
check posterior a la compilación.

Bug del panel de cierre identificado con el modo debug y confirmado
visualmente: fase llegaba a "completado" pero el panel (position fixed)
quedaba pintado DETRÁS de los panes de Leaflet (z-index 200-700 en el
mismo contexto de apilamiento; el panel tenía z automático). Lo mismo
tapaba la tarjeta de título del walkthrough. Fix: z-[1000] en el panel
de cierre y en el header del walkthrough. El chip de debug sigue
disponible con ?debug=1 hasta confirmar del otro lado.

QA round 1 (fixes 1-5 del reporte): cola offline ya no se traba para
siempre — fallo FK (parada inexistente) guarda la valoración sola y
descarta el ítem; fallo temporal reintenta. Progreso del dispositivo
se valida contra los IDs de paradas actuales al restaurar. La búsqueda
con debounce descarta respuestas viejas (generación). El evento
"started" se registra una sola vez por dispositivo y versión.
formatDistance unificada en shared/lib/geo. Doc: odd/tasks/qa-round1.md
(espejo Engram pendiente, mem_* no disponible).

Logo como archivo SVG (pedido del usuario): public/trazo-logo.svg,
redibujado para coincidir con la última referencia (A y Z grandes en el
acento, traza punterta que barre por debajo y sube entre A y Z hasta un
círculo naranja con X arriba a la derecha, pin de origen pequeño abajo a
la izquierda). El componente TrazoLogo se eliminó; la home usa
<img src="/trazo-logo.svg">. Los textos usan Arial Black con fallback;
para fidelidad absoluta en cualquier dispositivo habría que vectorizar
las letras a paths.

Logo final del usuario: movió LOGO.svg (letras vectorizadas a paths, sin
dependencia de fuentes) a public/logo.svg y reemplaza a la versión mía;
la home lo referencia y trazo-logo.svg quedó eliminado. Fondo del archivo
#f5f2e6 sobre el papel #F4EFE6: sin costura visible.
Logo transparente desde el export del usuario: prueba.js (export
SVG→React con 242 paths, 14 vacíos y fondo horneado) se limpió vía
script (se descartan paths vacíos y rellenos crema) y la versión
transparente quedó como public/logo.svg (la home la usa sin cambios);
el archivo original se preservó en docs/refs/logo-react-export.jsx
como material fuente.
