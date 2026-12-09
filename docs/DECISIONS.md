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
- **Decisión:** el JSON-LD se inyecta con `dangerouslySetInnerHTML` tras escapar `<` a secuencias `<` en el payload serializado.
- **Alternativa descartada:** prohibir la inyección de golpe.
- **Motivo:** el spec prohíbe `dangerouslySetInnerHTML` para contenido de usuarios; el JSON-LD es el patrón estándar de SEO y con el escape todo `<` derivado de títulos o notas no puede cerrar el tag. La superficie queda controlada.

### D-018 Tiles de OSM como placeholder local
- **Decisión:** el mapa usa MapTiler cuando existe una clave real; con el placeholder local usa tiles estándar de OSM.
- **Alternativa descartada:** no renderizar mapa sin clave.
- **Motivo:** el flujo local tiene que ser probabile hoy (pedido explícito del usuario); el cambio a MapTiler es una línea condicional sobre la clave y el spec exige confirmar los términos de cacheo de MapTiler antes de depender del servicio (sección 14.2).
