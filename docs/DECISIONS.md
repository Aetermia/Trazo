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
