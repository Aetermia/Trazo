## Fase 3

### D-015 Lecturas públicas sin cliente con cookies
- **Decisión:** `createPublicSupabaseClient()` (cliente anónimo de `supabase-js`, sin cookies ni sesión) alimenta las páginas públicas; el cliente `@supabase/ssr` con cookies queda para rutas autenticadas.
- **Alternativa descartada:** usar `createSsrClient` en todo.
- **Motivo:** con `cacheComponents` activo en Next 16, `cookies()` vuelve bloqueante el prerender y el build falla. Las páginas públicas no necesitan sesión: separar el cliente resuelve de raíz y deja el cliente con sesión exactamente donde se usa.

### D-016 `export const instant = false` en las páginas públicas
- **Decisión:** las tres páginas de `(public)` declaran ruta bloqueante.
- **Alternativa descartada:** `"use cache"` por sección o Suspense boundaries.
- **Motivo:** todo el contenido de la página viene de la base: no hay nada que valga la pena pre-renderizar estáticamente con placeholders; el bloqueo es la opción honesta y más simple aún cuando los datos cambian por publicación.

### D-017 JSON-LD con escaping en vez de prohibir inyección
- **Decisión:** el JSON-LD se inyecta con `dangerouslySetInnerHTML` tras escapar todo `<` literal del payload serializado.
- **Alternativa descartada:** prohibir la inyección de golpe.
- **Motivo:** el spec prohíbe `dangerouslySetInnerHTML` para contenido de usuarios; el JSON-LD es el patrón estándar de SEO y con el escape todo `<` derivado de títulos o notas no puede cerrar el tag. La superficie queda controlada.

### D-018 Tiles de OSM como placeholder local
- **Decisión:** el mapa usa MapTiler cuando existe una clave real; con el placeholder local usa tiles estándar de OSM.
- **Alternativa descartada:** no renderizar mapa sin clave.
- **Motivo:** el flujo local tiene que ser probable hoy (pedido explícito del usuario); el cambio a MapTiler es una línea condicional sobre la clave y el spec exige confirmar los términos de cacheo de MapTiler antes de depender del servicio (sección 14.2).

## D-019 — Service worker hecho a mano en lugar de Serwist

**Fecha:** fase 7. **Decisión:** `public/sw.js` vanilla con las estrategias del SPEC
(cache-first en estáticos y tiles, stale-while-revalidate en navegaciones) en lugar
de `@serwist/next`.

**Por qué:** `@serwist/next` es un plugin de webpack y este proyecto compila con
Turbopack (Next 16); la integración no es compatible. Las estrategias y el
manifiesto quedan idénticos a lo que pide la sección 8.

**Consecuencias:** mantenemos ~70 líneas de propio en `sw.js`; al pisar Serwist
perdimos precache generado, que acá no hacía falta (las páginas se cachean SWR
al visitarlas y los tiles se descargan bajo demanda).

## D-020 — Paginación del explorador: página offset explícita en lugar de cursor

**Fecha:** fase 9. **Decisión:** `?pagina=N` con `range()` (offset) + enlace
"Ver más recorridos" cuando hay más resultados que `PAGE_SIZE` (20).

**Por qué:** el orden del explorador se elige entre cuatro columnas
(`rating_avg`, `published_at`, `completions_count`, `stay_minutes_total`), todas
mutables y con empates frecuentes: un keyset por cursor estable exigiría
desempatar por `id` en cada orden y rompería el orden visible. El catálogo es
curado por ciudad (decenas, no miles), con lo cual el costo teórico del offset
es irrelevante para el MVP. Si un tipo de contenido crece, migrar a keyset es
local a `listPublishedRoutes`.

## D-021 — Entorno local sin Docker: Postgres embebido + PostgREST standalone

**Fecha:** post-fase 9. **Decisión:** reemplazar el stack local de Supabase CLI
(sobre Docker) por: (1) Postgres embebido con binarios reales
(`embedded-postgres`, data dir `.local-db/`, puerto 54322) con stub del schema
`auth` (tabla `users`, `auth.uid()`/`auth.role()` leyendo
`request.jwt.claims`) y roles `anon`/`authenticated` para que RLS se aplique de
verdad; (2) PostgREST standalone en 54323 detrás de un gateway Node mínimo en
54321 que reenvía `/rest/v1/*` sin cabeceras de autenticación (todo anónimo).

**Por qué:** el usuario decidió abandonar Docker para la db de prueba local.
Los tests de RLS dejaron de depender de GoTrue: `tests/rls/run.mjs` abre
conexiones `pg` directas con `set role` y claims JWT simulados (13/13 checks).
Las páginas públicas siguen funcionando por el gateway.

**Consecuencias:** los flujos con sesión (login mágico, marcar/puntuar,
crear/publicar) no se emulan local y se prueban contra Supabase de producción
(punto 1 de la sección 14 del README). Dependencias nuevas fuera del SPEC 3:
`embedded-postgres` + `@embedded-postgres/windows-x64` (devDependencies,
binarios de la db de prueba). Mailpit queda sin uso en local.

## D-022 — Valoración única por persona y recorrido (S3)

**Qué:** una tabla `route_ratings` (upsert user_id+route_id) reemplaza el
rating por parada de stop_completions; puntaje visible desde 5 valoraciones;
"me gustó" por parada queda solo en el dispositivo.
**Por qué:** el PDF replantea la valoración como algo simple al final.
**Consecuencias:** migración 0006; el dominio muestra `null` en empates de
tipo (plurality).

## D-023 — Publicación solo para creator/admin (S1)

**Qué:** profiles.role (user/creator/admin); `can_publish_routes()` en RLS,
los actions verifican el rol y `/admin` asigna roles con `set_user_role()`.
**Por qué:** en el MVP publican solo el equipo e invitados.
**Consecuencias:** los emails del listado de perfiles salen de
`admin_profiles()` (security definer) porque RLS no aplica a vistas y
auth.users no está expuesto por PostgREST.

## D-024 — Offline liviano sin tiles (S7)

**Qué:** se guarda el contenido del recorrido (paradas, notas) pero no los
tiles; el completado sin sesión se encola en IndexedDB con upserts
idempotentes.
**Por qué:** los tiles pesan más que todo lo demás y el mapa en offline es
prescindible para el MVP.

## D-025 — Versiones de recorrido al editar publicado (S5)

**Qué:** si `saveDraftRoute` actualiza una ruta `published`, sube `version`;
completados y valoraciones quedan asociados a la versión que los generó.
**Por qué:** editar sin version invalidaría los puntajes acumulados.
**Consecuencias:** a nivel app (no trigger) porque el único camino de edición
es el action.
