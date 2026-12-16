# SPEC: Plataforma de recorridos urbanos (PWA) — v2

## 0. Protocolo de trabajo del agente

Leé este documento completo antes de escribir código. Es la fuente de verdad.

- Trabajá por fases (sección 12). No avances a la siguiente sin cumplir los criterios de salida de la actual.
- Al cerrar cada fase corré `pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Todo debe pasar.
- No inventes datos. Los lugares salen de OpenStreetMap. Si falta un dato, dejá el campo nulo; no lo completes de memoria.
- No agregues dependencias fuera de la sección 3 sin registrar el motivo en `docs/DECISIONS.md`.
- Ante ambigüedad, elegí la opción más simple que cumpla el documento y registrala en `docs/DECISIONS.md` (decisión, alternativa descartada, motivo).
- No implementes nada de la sección 13 (fuera de alcance).
- Escribí solo el código necesario. Sin funcionalidades especulativas, sin abstracciones "por si acaso", sin código muerto.
- Lo que requiere acción humana está en la sección 14. Si una tarea depende de eso, dejala documentada y continuá con lo que no dependa.

### Historial de versiones del SPEC

- **v1 (original):** creación abierta, valoración por parada, login por enlace
  mágico, offline con tiles, tipo 100% derivado. Fases 0–9 implementadas.
- **v2 (actual):** replanteo del 15/12/2026. Publican solo creadores, avance
  sin cuenta, valoración única por recorrido, modo por tramo, roles
  creador/admin, versiones de recorrido, offline liviano, imágenes para
  compartir y analítica. Las fases 10–13 cubren los cambios.

## 1. Producto

Aplicación web instalable (PWA), pensada para celular, donde un equipo editorial
crea y publica itinerarios curados de una ciudad o pueblo: un conjunto ordenado
de lugares con tiempos recomendados y la forma de hacerlos (a pie, en auto o
mixto). "Trazo" es nombre de trabajo; el definitivo se elige fuera del código.

Ejemplo canónico: "Espacios verdes de Tandil", 4 paradas, orden definido, unas
2 horas a pie.

Diferencial frente a Google Maps / Wikiloc / Komoot: recorridos urbanos curados
a mano, ordenados, con tiempos realistas y notas del autor, pensados para
compartirse en redes.

Mercado inicial: Tandil, Buenos Aires, Argentina. Idioma de la interfaz:
español rioplatense (voseo). Toda la arquitectura soporta múltiples ciudades
desde el día uno (`/{ciudad}/{recorrido}`).

## 2. Reglas de producto

1. **Recorrido:** título (5 a 80 caracteres), ciudad, descripción, lista
   ordenada de paradas, modo (`walk` | `drive` | `mixed`), estado
   (`draft` | `published` | `hidden`), número de versión y marca de
   destacado. Publicable con 3 paradas o más. En el MVP solo publican cuentas
   con rol de creador; un admin puede ocultar cualquier recorrido.
2. **Versiones:** editar un recorrido publicado crea una versión nueva. Los
   completados y valoraciones quedan asociados a la versión que la persona
   hizo.
3. **Parada:** lugar reutilizable de OSM, orden, minutos de permanencia
   (obligatorio) y nota opcional del autor. Cada tramo de acceso indica si se
   hace a pie o en auto; si la distancia supera 1,5 km, el editor sugiere
   "en auto".
4. **Tipo de recorrido:** el sistema lo sugiere según la categoría de la
   mayoría de las paradas (grupos `green`, `food`, `culture`, `sport`,
   `viewpoint`, `heritage`, `other`; sin mayoría clara es `mixed`). El autor lo
   confirma o lo cambia antes de publicar. Si un lugar tiene dos categorías,
   cuenta la principal de OSM.
5. **Duración:** suma de minutos de permanencia y tramos. Tramos a pie:
   Haversine × 1,3 a 75 m/min. Tramos en auto: velocidad urbana fija de
   400 m/min. Se muestra redondeada a 5 minutos con el modo al lado
   ("≈ 2 h a pie").
6. **Avance sin cuenta:** cualquiera recorre y marca paradas sin cuenta; el
   avance se guarda en el celular (localStorage/IndexedDB). Al terminar, se
   pide la cuenta (Google o código de 6 dígitos por mail) para guardar el
   completado y valorar.
7. **Valoración:** una sola por persona y recorrido: estrellas 1 a 5 y
   "¿lo recomendarías?". En cada parada solo hay un "me gustó" opcional,
   guardado en el dispositivo. El autor no puede valorar su propio recorrido.
   El puntaje se muestra a partir de 5 personas distintas; antes dice "Nuevo".
8. **Métricas principales:** recorridos iniciados y completados (eventos
   propios), más compartidos.
9. **Reportes de lugares:** usuarios con cuenta reportan lugares cerrados o
   con datos erróneos, máximo 5 por día. Los reportes llegan a una cola del
   admin. Las correcciones manuales de lugares se marcan para que un nuevo
   import de OSM no las pise.
10. **Búsqueda y filtros:** ciudad, tipo, modo, rango de duración, rango de
    paradas; orden por defecto "destacados" (elegidos por el equipo), y luego
    más recientes. Todo en query params, validado con zod, renderizado en
    servidor y compartible.
11. **Compartir:** cada recorrido genera una imagen para story (traza SVG,
    título y duración) y la imagen OG del link. Al completar se genera una
    tarjeta "Completé este recorrido" con el link.
12. **Modo recorrer:** vista paso a paso, mapa a pantalla completa con panel
    inferior de paradas. Sin login. La geolocalización solo sirve para mostrar
    distancia a la próxima parada; nunca para verificar visitas.

## 3. Stack (cerrado)

| Capa | Tecnología |
|---|---|
| Framework | Next.js (App Router), TypeScript en modo `strict`, pnpm |
| Estilos | Tailwind CSS 4 con tema propio (papel, tinta, ocre); Fraunces + Instrument Sans |
| Mapa | Leaflet + `react-leaflet`, tiles MapTiler. Sin precacheo de tiles en el MVP; atribución visible de OSM y MapTiler; clave restringida al dominio |
| PWA | Manifest + service worker propio (D-019). Versionado de caché y aviso de "hay una versión nueva" |
| Backend | Supabase (Postgres + RLS, Auth, PostgREST) vía `@supabase/ssr`. Login con Google y código OTP de 6 dígitos (sin enlace mágico); SMTP propio (Resend o Brevo) |
| Validación | zod en todos los bordes (formularios, query params, variables de entorno, respuestas externas) |
| Datos de lugares | OpenStreetMap vía Overpass API, importados por script. El import no pisa correcciones manuales |
| Tests | Vitest (unitarios), pruebas de RLS (claims simulados en local + proyecto cloud) |
| Calidad | ESLint con límites duros, Prettier, `no-restricted-imports` |
| Analítica | Eventos propios (iniciado, completado, compartido) en tabla de Supabase |
| Deploy | Vercel + Supabase (región São Paulo), dominio propio |

PostGIS no se usa en el MVP: latitud y longitud son columnas numéricas.

## 4. Arquitectura y estructura

Organización por funcionalidad (feature-based). La dependencia va en una sola
dirección: `app → features → shared`. Una feature no importa archivos internos
de otra; solo su `index.ts` público. Se prohíben dependencias circulares.

```
src/
  app/
    (public)/               # landing, explorador, ficha, imágenes share
    (app)/                  # recorrer, crear, cuenta, admin
  features/
    routes/ stops/ places/ ratings/ auth/ map/ offline/ sharing/ admin/
  shared/                   # ui, lib, config, types
supabase/                   # migrations, seed
scripts/                    # osm, local-db, local-gateway
tests/                      # rls, e2e
```

Dentro de cada feature: `components/`, `hooks/`, `queries.ts`, `actions.ts`,
`schemas.ts`, `domain/` (lógica pura, sin IO ni React) e `index.ts` (API
pública). Máximo 200 líneas por archivo; máximo 30 por función.

- `domain/` no importa Supabase ni React. 100% testeable.
- `queries.ts` y `actions.ts` son la única capa que habla con la base.
- Los componentes reciben datos por props; los Server Components llaman a `queries.ts`.
- Los textos de interfaz viven en un módulo `copy` por feature.

## 5. Modelo de datos

Migraciones versionadas en `supabase/migrations`. Tipos en
`src/shared/types/database.ts` (generados contra Supabase real).

```sql
create type route_status   as enum ('draft', 'published', 'hidden');
create type route_mode     as enum ('walk', 'drive', 'mixed');
create type leg_mode       as enum ('walk', 'drive');
create type user_role      as enum ('user', 'creator', 'admin');
create type category_group as enum ('green','food','culture','sport','viewpoint','heritage','other');
create type report_reason  as enum ('closed','moved','wrong_info','other');
create type route_event    as enum ('started','completed','shared');

create table cities (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  center_lat double precision not null,
  center_lng double precision not null
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  role user_role not null default 'user',
  created_at timestamptz not null default now()
);

create table places (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references cities(id),
  osm_id text unique,
  name text not null,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  osm_category text not null,
  category_group category_group not null,
  address text,
  opening_hours text,
  is_active boolean not null default true,
  manually_corrected boolean not null default false,  -- el import de OSM no pisa
  updated_at timestamptz not null default now()
);

create table routes (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references cities(id),
  author_id uuid not null references profiles(id),
  slug text not null,
  title text not null check (char_length(title) between 5 and 80),
  description text check (char_length(description) <= 1500),
  status route_status not null default 'draft',
  mode route_mode not null default 'walk',
  version int not null default 1,
  is_featured boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (city_id, slug)
);

create table route_stops (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references routes(id) on delete cascade,
  place_id uuid not null references places(id),
  position int not null check (position > 0),
  stay_minutes int not null check (stay_minutes between 5 and 480),
  leg_mode leg_mode not null default 'walk',  -- modo para LLEGAR a esta parada
  note text check (char_length(note) <= 1000),
  unique (route_id, place_id),
  unique (route_id, position) deferrable initially deferred
);

-- Valoración única por persona y recorrido (v2).
create table route_ratings (
  route_id uuid not null references routes(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  route_version int not null,
  rating smallint not null check (rating between 1 and 5),
  would_recommend boolean,
  created_at timestamptz not null default now(),
  primary key (route_id, user_id)
);

-- Completado de paradas sin valoración; el "me gustó" vive en el dispositivo.
create table stop_completions (
  user_id uuid not null references profiles(id) on delete cascade,
  stop_id uuid not null references route_stops(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, stop_id)
);

create table place_reports (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references places(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  reason report_reason not null,
  comment text check (char_length(comment) <= 500),
  created_at timestamptz not null default now()
);

create table route_events (
  id bigint generated always as identity primary key,
  route_id uuid not null references routes(id) on delete cascade,
  user_id uuid references profiles(id) on delete set null,  -- null: anónimo
  event route_event not null,
  created_at timestamptz not null default now()
);
```

Índices obligatorios: `routes(city_id, status)`, `route_stops(route_id,
position)`, `places(city_id, category_group)`, `stop_completions(stop_id)`,
`route_events(route_id, event)`.

Vista `route_stats` (con `security_invoker = true`): por recorrido calcula
`stops_count`, `stay_minutes_total`, `walk_minutes_total`, composición por
`category_group`, `primary_type` (mayoría de paradas), `mode`, `rating_avg`,
`rating_count` (personas distintas desde `route_ratings`) y
`completions_count`. Los filtros y el orden del listado consultan esta vista.

### Row Level Security (activada en todas las tablas)

- `cities`, `places`: lectura pública. Escritura solo con service role (scripts).
- `profiles`: lectura pública de `display_name` y `role`. Cada usuario edita solo su fila.
- `routes`: lectura pública si `status = 'published'` o `'hidden'` (oculto se
  sigue viendo por URL directa pero sin indexar ni listar); el autor lee y
  edita los suyos; insertar/actualizar/borrar solo roles `creator` o `admin`;
  ocultar también `admin`.
- `route_stops`: lectura pública si el recorrido no es draft; escritura solo del autor.
- `route_ratings`: cada usuario lee las suyas; inserta solo si no es el autor y
  una fila por recorrido. Los agregados públicos salen de `route_stats`.
- `stop_completions`: cada usuario solo las suyas; insertar exige sesión.
- `place_reports`: inserción por usuario autenticado (máx. 5/día con trigger);
  lectura solo del propio usuario y del admin (cola).
- `route_events`: inserción por cualquiera (anónimo incluido) vía Server
  Action; lectura solo admin.

La clave `service_role` nunca llega al cliente ni a variables `NEXT_PUBLIC_*`.
Solo se usa en scripts locales.

## 6. Reglas de código (Clean Code, obligatorias)

### Funciones

- Una función hace una sola cosa y su nombre la describe completa.
- Máximo 20 líneas por función como objetivo; 30 es el límite duro.
- Máximo 3 parámetros; si necesita más, objeto tipado.
- Máximo 2 niveles de anidación; guard clauses en lugar de `else` anidados.
- Sin efectos secundarios ocultos; `domain/` es puro.
- Sin parámetros booleanos que cambian el comportamiento.
- Sin ternarios anidados. Complejidad ciclomática máxima: 8.

### Archivos y módulos

- Máximo 200 líneas por archivo. Un componente por archivo.
- Nombres: archivos `kebab-case`; componentes y tipos `PascalCase`; funciones
  y variables `camelCase`; constantes globales `UPPER_SNAKE_CASE`.
- Exportaciones nombradas, salvo lo que Next.js exige como `default`.
- Cada feature expone su API pública solo por `index.ts`.

### Tipado y errores

- `strict: true`. Prohibido `any`; `unknown` + zod.
- Todo dato que cruza un borde se valida con zod; los tipos se infieren.
- Errores esperados como valores tipados (`{ ok: false, error }`).
- Sin `catch` vacíos. Sin `console.log` en código final.

### Comentarios y estilo

- Comentar solo el porqué de decisiones no obvias, nunca el qué.
- Sin código comentado ni dead code. Sin TODO sin dueño.
- Sin números ni cadenas mágicas: van a `shared/config`.
- DRY por conocimiento, no por apariencia.

### Enforcement automático

ESLint: `max-lines-per-function` (30), `max-params` (3), `max-depth` (2),
`complexity` (8), `max-lines` (200), `no-nested-ternary`,
`@typescript-eslint/no-explicit-any`, `import/no-cycle`, límites entre capas y
features. El CI falla ante cualquier violación.

## 7. Diseño visual (anti "AI slop")

Cartografía editorial local: papel cálido, tinta, un único color de acento,
tipografía con carácter y trazos de mapa como identidad. Debe sentirse como una
guía de papel bien diseñada llevada al celular.

### Prohibido

- Gradientes decorativos (especialmente violeta/azul), blur, glassmorphism, sombras difusas grandes.
- Emojis como íconos o decoración.
- Hero centrado con tres tarjetas, secciones "Por qué elegirnos", métricas inventadas.
- Íconos decorativos que no aportan significado. Fotos de stock.
- Textos de relleno y superlativos.
- Bordes muy redondeados uniformes, botones píldora por defecto, kits sin rediseñar.
- Marcador por defecto de Leaflet. Animaciones decorativas.
- Inter, Roboto o fuentes del sistema como identidad.

### Sistema de diseño (tokens en variables CSS)

- **Color:** papel `#F4EFE6`, tinta `#1C1B18`, acento ocre `#B4501E` (uno solo
  para acción y marcadores). Escala neutra de 4 a 5 pasos. Contraste AA.
- **Tipografía:** Fraunces (títulos) + Instrument Sans (interfaz) con
  `next/font`. Números tabulares para tiempos y distancias. Escala de 6 pasos.
- **Espaciado:** escala de 4 px.
- **Forma:** radio pequeño único (4 a 6 px), bordes de 1 px en tinta baja
  opacidad. Una sola elevación: el panel inferior del mapa.
- **Íconos:** un solo set de trazo uniforme, solo si comunican.
- **Movimiento:** solo funcional, máximo 200 ms, `prefers-reduced-motion`.

### Identidad propia

- **Traza del recorrido:** `RouteTrace` en SVG con puntos numerados; es la
  imagen distintiva de la app y la base de las imágenes para compartir.
- **Marcadores numerados:** `divIcon` en tinta y acento.
- **Mapa:** estilo MapTiler de baja saturación; atribución visible OSM/MapTiler.
- **Landing:** recorridos reales directamente, sin marketing previo.
- **Textos:** español rioplatense, concretos y breves, con datos reales.
  Estados vacíos con una acción clara.

### Mobile-first

- Diseñar para 360 px de ancho primero. Áreas táctiles de al menos 44 × 44 px.
- Navegación principal accesible con el pulgar (barra inferior).
- En desktop todo funciona; el modo recorrer muestra "Abrilo desde el celular".

## 8. PWA y offline

- `manifest.ts` con nombre, íconos (192, 512, maskable), `display: standalone`,
  `theme_color` y `background_color` de los tokens.
- Service worker propio (D-019). Estrategias: estáticos cache-first;
  navegaciones network-first con fallback offline; versionado de caché y aviso
  de "hay una versión nueva" al detectar un SW actualizado.
- **Offline liviano:** descargar guarda los datos del recorrido (paradas y
  lugares) en IndexedDB. Sin precacheo de tiles en el MVP: con conexión el mapa
  carga normal; sin conexión se ve la traza y la lista de paradas.
- Progreso de paradas marcadas sin conexión se guarda en el dispositivo y se
  sincroniza al volver la red, de forma idempotente: descarta marcas de
  paradas que ya no existen o de versiones viejas.
- Instrucciones de instalación para iOS y prompt nativo en Android.
- No depender de notificaciones push. iOS es el caso difícil (ver sección 14).

## 9. SEO y descubrimiento

- Ficha de recorrido en servidor con `generateMetadata` (título, descripción,
  Open Graph, canonical).
- JSON-LD `TouristTrip` con `itinerary`. `sitemap.ts` dinámico. `robots.ts`.
- URLs legibles `/{ciudad}/{slug}`.
- Imagen Open Graph dinámica por recorrido con la `RouteTrace`.
- Imagen para story (1080×1920) por recorrido: traza, título y duración.
- Borradores y rutas de `(app)` con `noindex`. Recorridos ocultos: indexables
  no, disponibles por URL sí.

## 10. Seguridad

- RLS probada explícitamente. Sin protección por filtrado en el cliente.
- Variables de entorno validadas con zod al iniciar.
- Sin `dangerouslySetInnerHTML` salvo JSON-LD con escape.
- Cabeceras de seguridad (CSP, `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy`) en `next.config`.
- Server Actions verifican sesión, rol y propiedad antes de escribir, además
  de RLS (defensa en profundidad).
- Límite de tamaño y longitud en todos los campos.
- `service_role` solo en scripts locales fuera del bundle.

## 11. Testing

- **Unitarios (Vitest) para todo `domain/`:** distancia y duración (a pie y en
  auto, caso de sugerencia 1,5 km), derivación de tipo sugerido, validación de
  publicación, reordenamiento, umbral de ranking, idempotencia de sincro.
- **RLS:** con roles `anon`/`authenticated` y claims JWT simulados en local;
  el mismo runner corre contra el proyecto cloud. Casos: anónimo no escribe ni
  lee borradores; B no lee ni edita lo de A; autor no valora su propio
  recorrido; una valoración por persona; admin oculta; límite de reportes.
- **E2E (Playwright, viewport móvil):** explorar, ficha, recorrer sin cuenta,
  login al final, valorar, reportar, manifest válido.
- Testear comportamiento, no implementación. Cobertura objetivo: 90% en `domain/`.

## 12. Plan por fases

### Fases 0–9 (v1, completadas)

Cimientos, base de datos con RLS, datos de Tandil, lectura pública, auth,
modo recorrer, editor, PWA offline, calidad de contenido, endurecimiento.
Ver `docs/BITACORA.md` para la evidencia de cada una.

### Fase 10: datos y reglas del replanteo

- Migración: enums nuevos (`route_status` con `hidden`, `route_mode`,
  `leg_mode`, `user_role`, `route_event`), columnas (`mode`, `version`,
  `is_featured`, `leg_mode`, `manually_corrected`), tablas `route_ratings` y
  `route_events`, migración de valoraciones existentes por parada.
- `route_stats` v2 (valoración única, modo, started/completados) e índices.
- Dominio: duración por modo con tramos, sugerencia de auto desde 1,5 km,
  tipo sugerido por mayoría, umbrales en config.
- Import de OSM que respeta `manually_corrected`.
- **Salida:** migración aplicada en local; tests de dominio nuevos en verde;
  RLS 13+ checks en verde.

### Fase 11: auth nueva y valoración única

- Login con Google y código OTP de 6 dígitos (sin enlace mágico).
- Avance sin cuenta guardado en el dispositivo; login al final del recorrido.
- Valoración única por recorrido en la pantalla de completado; "me gustió" por
  parada en el dispositivo; autor no puede valorarse.
- **Salida:** flujo completo sin cuenta hasta el final; valoración persistida;
  RLS actualizada en verde.

### Fase 12: roles, versiones y moderación

- Roles `creator`/`admin`; solo creadores publican; botón ocultar del admin.
- Cola de reportes en el panel de admin y alta de creadores.
- Versiones de recorrido: editar publicado crea versión nueva; completados y
  valoraciones anclados a versión; sincro offline idempotente.
- Explorador con orden "destacados" y filtro por modo.
- **Salida:** un creador publica, un admin oculta y ve la cola; editar un
  publicado genera versión nueva sin perder valoraciones.

### Fase 13: compartir, analítica y entrega

- Imagen para story por recorrido y tarjeta "Completé este recorrido".
- Eventos de analítica (iniciado, completado, compartido).
- Aviso de versión nueva del service worker; offline liviano sin tiles.
- README y `docs/DECISIONS.md` al día; deploy de prueba en Vercel.
- **Salida:** definición de terminado global (sección 16) cumplida.

## 13. Fuera de alcance del MVP

Creación abierta a cualquier usuario, tiles offline, verificación de visitas
por GPS, comentarios de texto, perfiles sociales y seguidores, notificaciones
push, apps nativas, monetización, varios idiomas, fotos de usuarios, navegación
giro a giro, importación desde Google Maps, audio por parada.

## 14. Requiere acción humana (el agente no puede hacerlo)

1. **Nombre definitivo:** verificar y reservar dominio, usuario de Instagram y
   marca en el INPI el mismo día.
2. **Organización de GitHub** con los socios, `main` protegida y tareas como issues.
3. **Proyecto de Supabase cloud** (región São Paulo) con las variables
   `NEXT_PUBLIC_SUPABASE_*`.
4. **SMTP propio** (Resend o Brevo) para el código de 6 dígitos, y el
   proveedor de Google en Supabase Auth con las URLs de redirección.
5. **Clave de MapTiler** restringida al dominio y confirmación de términos.
6. **Pruebas en dispositivos reales:** instalación, login en la PWA instalada,
   mapa, geolocalización y modo avión en iPhone y Android.
7. **Contenido semilla:** 10 a 15 recorridos de Tandil recorridos de verdad por
   el equipo, con notas propias.
8. **Vercel** con dominio propio y variables de entorno de producción.
9. **Instagram:** bio con link, 6 a 9 posteos listos y lista de cuentas locales.
10. **Límites de los planes gratuitos** de Supabase y Vercel; ping anti-pausa.

## 15. Presupuestos de rendimiento y accesibilidad

- Lighthouse móvil en ficha y explorador: rendimiento ≥ 90, accesibilidad ≥ 95,
  SEO ≥ 95. LCP < 2,5 s en 4G simulada.
- Leaflet con importación dinámica (`ssr: false`) solo en vistas con mapa.
- Fuentes con `next/font`; sin utilidades pesadas (`moment`, `lodash`).
- Consultas con selección explícita de columnas; paginación por offset (D-020).
- Accesibilidad: HTML semántico, foco visible, teclado, contraste AA, etiquetas,
  `prefers-reduced-motion`. El mapa siempre tiene alternativa en lista.

## 16. Definición de terminado (global)

- Todas las fases cumplen su criterio de salida.
- Lint, typecheck, tests, build y CI en verde.
- Ninguna violación de la sección 6 ni `eslint-disable` sin justificación.
- RLS probada con roles distintos; los flujos con sesión probados contra
  Supabase real.
- Sin dependencias sin uso, sin código muerto, sin secretos en el repo.
- Flujo completo funcional: explorar → ficha → recorrer sin cuenta → login al
  final → valorar → compartir; y crear (creador) → publicar → editar (versión
  nueva) → ocultar (admin).
- `README.md` y `docs/DECISIONS.md` actualizados.
- Revisión visual contra la sección 7: nada de la lista de prohibidos.
