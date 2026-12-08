# SPEC: Plataforma de recorridos urbanos (PWA)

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

## 1. Producto

Aplicación web instalable (PWA), pensada para celular, donde cualquier persona crea y recorre itinerarios curados de una ciudad o pueblo: un conjunto ordenado de lugares con tiempos recomendados.

Ejemplo canónico: "Espacios verdes de Tandil", 5 paradas, orden definido, duración aproximada.

Diferencial frente a Google Maps / Wikiloc / Komoot: recorridos urbanos curados, ordenados, con tiempos, con profundidad variable según el autor, y valoración solo de quien efectivamente lo recorrió.

Mercado inicial: Tandil, Buenos Aires, Argentina. Idioma de la interfaz: español rioplatense (voseo). Toda la arquitectura debe soportar múltiples ciudades desde el día uno.

## 2. Reglas de producto

1. **Recorrido:** título, ciudad, descripción, lista ordenada de paradas, estado (`draft` | `published`).
2. **Parada:** lugar, orden, minutos de permanencia (obligatorio), nota del autor (opcional). La profundidad la define el autor: una parada puede tener solo lugar y tiempo, o una nota extensa.
3. **Lugar:** entidad reutilizable entre recorridos. Proviene de OSM, con nombre, coordenadas, categoría, dirección y horario cuando existan.
4. **Tipo de recorrido:** derivado, no elegido a mano. Cada lugar mapea su categoría OSM a un grupo (`green`, `food`, `culture`, `sport`, `viewpoint`, `heritage`, `other`). Un recorrido es del tipo X si al menos el 70% de sus paradas pertenecen al grupo X. Si ninguno llega al 70%, el tipo es `mixed`. El umbral vive en una constante de configuración. La composición porcentual por grupo se calcula y se muestra en la ficha.
5. **Duración total:** suma de `stay_minutes` más tiempo de caminata estimado entre paradas (distancia Haversine × 1,3 de factor de desvío, a 75 m/min). Se muestra redondeada a 5 minutos y como aproximada (`≈ 2 h 30 min`).
6. **Valoración:** se otorga al completar una parada. Usuario autenticado marca la parada como visitada y opcionalmente la puntúa de 1 a 5. Una fila por usuario y parada. El puntaje del recorrido es el promedio de las valoraciones de sus paradas. Se muestra siempre junto con la cantidad de valoraciones. Un recorrido entra en rankings y en el orden por calificación solo con un mínimo de valoraciones (`MIN_RATINGS_FOR_RANKING`, valor inicial 5, en configuración). Debajo del mínimo se muestra la etiqueta "Nuevo".
7. **Recorrido completado:** un usuario completó un recorrido cuando marcó todas sus paradas. Se cuenta por recorrido (`completions_count`). Es la métrica principal de producto.
8. **Publicación:** un recorrido publicable tiene al menos 3 paradas, título de 5 a 80 caracteres y todas las paradas con minutos válidos. Solo el autor ve sus borradores.
9. **Búsqueda y filtros:** ciudad, tipo derivado, rango de duración, rango de cantidad de paradas, calificación mínima, orden (mejor calificados, más recientes, más completados, más cortos). Todo en query params de URL, validado con zod, renderizado en servidor y compartible.
10. **Reporte de lugar:** cualquier usuario autenticado puede reportar un lugar (`closed`, `moved`, `wrong_info`, `other`). Los reportes se almacenan y se muestran en un contador interno; no hay moderación automática en el MVP.
11. **Modo recorrer:** vista paso a paso, mapa a pantalla completa con panel inferior de paradas. Usable sin login. Marcar parada y puntuar requiere login, con aviso no bloqueante. La geolocalización solo sirve para mostrar distancia a la próxima parada; nunca para verificar visitas.

## 3. Stack (cerrado)

| Capa | Tecnología |
|---|---|
| Framework | Next.js (App Router), TypeScript en modo `strict` |
| Gestor de paquetes | pnpm |
| Estilos | Tailwind CSS con tema propio completo (sin paleta por defecto) y tokens en variables CSS |
| Primitivos accesibles | Radix UI (solo headless, estilizados desde cero) |
| Mapa | Leaflet con `react-leaflet`, tiles de MapTiler (estilo de baja saturación) |
| PWA | Serwist |
| Backend | Supabase (Postgres, Auth, Storage), cliente `@supabase/ssr` |
| Validación | zod en todos los bordes (formularios, query params, variables de entorno, respuestas externas) |
| Datos de lugares | OpenStreetMap vía Overpass API, importados por script |
| Tests | Vitest (unitarios), Playwright (e2e con viewport móvil), pruebas de RLS contra Supabase local |
| Calidad | ESLint, Prettier, `eslint-plugin-boundaries` (o `no-restricted-imports`) |
| CI | GitHub Actions: lint, typecheck, test, build |
| Deploy | Vercel (frontend), Supabase (datos) |

PostGIS no se usa en el MVP: latitud y longitud son columnas numéricas.

## 4. Arquitectura y estructura

Organización por funcionalidad (feature-based). La dependencia va en una sola dirección: `app → features → shared`. Una feature no importa archivos internos de otra; solo su `index.ts` público. Se prohíben dependencias circulares.

```
src/
  app/                       # Rutas Next.js. Solo composición: sin lógica de negocio.
    (public)/
      page.tsx               # Landing = listado real de recorridos de la ciudad
      [city]/page.tsx        # Explorar con filtros
      [city]/[slug]/page.tsx # Ficha del recorrido (SSR, indexable)
    (app)/
      recorrer/[slug]/       # Modo recorrer (cliente)
      crear/                 # Crear y editar recorrido
      cuenta/                # Perfil y mis recorridos
    sitemap.ts
    robots.ts
    manifest.ts
  features/
    routes/                  # recorridos: queries, actions, schemas, components, domain
    stops/
    places/
    ratings/
    auth/
    map/
    offline/
  shared/
    ui/                      # Componentes de presentación genéricos
    lib/                     # Clientes de Supabase, env, utilidades puras
    config/                  # Constantes: umbrales, límites, mapeo de categorías
    types/                   # Tipos generados de la base
supabase/
  migrations/
  seed/
scripts/
  osm/                       # Descarga y normalización de lugares
docs/
  DECISIONS.md
tests/
  e2e/
  rls/
```

Dentro de cada feature:

```
features/routes/
  components/    # UI de la feature
  hooks/         # Estado de cliente
  queries.ts     # Lecturas (servidor)
  actions.ts     # Escrituras (Server Actions, validadas con zod)
  schemas.ts     # Esquemas zod y tipos inferidos
  domain/        # Lógica pura: sin IO, sin React, 100% testeable
  index.ts       # API pública de la feature
```

Reglas de capas:

- `domain/` contiene lógica pura (cálculo de duración, derivación de tipo, validación de publicación, orden de paradas). No importa Supabase ni React.
- `queries.ts` y `actions.ts` son la única capa que habla con la base.
- Los componentes reciben datos por props y no consultan la base directamente, salvo Server Components que llaman a `queries.ts`.
- Los textos de interfaz viven en un módulo `copy` por feature, no esparcidos en JSX, para poder internacionalizar después sin reescribir.

## 5. Modelo de datos

Migraciones versionadas en `supabase/migrations`. Tipos TypeScript generados con `supabase gen types`.

```sql
create type route_status    as enum ('draft', 'published');
create type category_group  as enum ('green','food','culture','sport','viewpoint','heritage','other');
create type report_reason   as enum ('closed','moved','wrong_info','other');

create table cities (
  id         uuid primary key default gen_random_uuid(),
  slug       text unique not null,
  name       text not null,
  center_lat double precision not null,
  center_lng double precision not null
);

create table profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  created_at   timestamptz not null default now()
);

create table places (
  id             uuid primary key default gen_random_uuid(),
  city_id        uuid not null references cities(id),
  osm_id         text unique,                      -- 'node/123', 'way/456'
  name           text not null,
  lat            double precision not null check (lat between -90 and 90),
  lng            double precision not null check (lng between -180 and 180),
  osm_category   text not null,                    -- 'leisure=park'
  category_group category_group not null,
  address        text,
  opening_hours  text,
  is_active      boolean not null default true,
  updated_at     timestamptz not null default now()
);

create table routes (
  id           uuid primary key default gen_random_uuid(),
  city_id      uuid not null references cities(id),
  author_id    uuid not null references profiles(id),
  slug         text not null,
  title        text not null check (char_length(title) between 5 and 80),
  description  text check (char_length(description) <= 1500),
  status       route_status not null default 'draft',
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (city_id, slug)
);

create table route_stops (
  id           uuid primary key default gen_random_uuid(),
  route_id     uuid not null references routes(id) on delete cascade,
  place_id     uuid not null references places(id),
  position     int  not null check (position > 0),
  stay_minutes int  not null check (stay_minutes between 5 and 480),
  note         text check (char_length(note) <= 1000),
  unique (route_id, place_id),
  unique (route_id, position) deferrable initially deferred
);

create table stop_completions (
  user_id      uuid not null references profiles(id) on delete cascade,
  stop_id      uuid not null references route_stops(id) on delete cascade,
  rating       smallint check (rating between 1 and 5),
  completed_at timestamptz not null default now(),
  primary key (user_id, stop_id)
);

create table place_reports (
  id         uuid primary key default gen_random_uuid(),
  place_id   uuid not null references places(id) on delete cascade,
  user_id    uuid not null references profiles(id) on delete cascade,
  reason     report_reason not null,
  comment    text check (char_length(comment) <= 500),
  created_at timestamptz not null default now()
);
```

Índices obligatorios: `routes(city_id, status)`, `route_stops(route_id, position)`, `places(city_id, category_group)`, `stop_completions(stop_id)`.

Vista `route_stats` (con `security_invoker = true`): por recorrido calcula `stops_count`, `stay_minutes_total`, composición por `category_group`, `primary_type` (regla del 70%), `rating_avg`, `rating_count` y `completions_count`. Los filtros y el orden del listado consultan esta vista; no se recalculan en el cliente.

El tiempo de caminata total se calcula con la función pura de `domain/` al guardar el recorrido y se persiste en `routes.walk_minutes_total` (agregar la columna).

### Row Level Security (activada en todas las tablas)

- `cities`, `places`: lectura pública. Escritura solo con service role (scripts).
- `profiles`: lectura pública de `display_name`. Cada usuario edita solo su fila.
- `routes`: lectura pública si `status = 'published'`; el autor lee y edita todos los suyos; solo el autor inserta, actualiza y borra.
- `route_stops`: lectura pública si el recorrido está publicado; escritura solo del autor del recorrido.
- `stop_completions`: cada usuario lee, inserta, actualiza y borra solo las suyas. Los agregados públicos salen de `route_stats`, nunca de filas individuales.
- `place_reports`: inserción por usuario autenticado; lectura solo del propio usuario.

La clave `service_role` nunca llega al cliente ni a variables `NEXT_PUBLIC_*`. Solo se usa en scripts locales.

## 6. Reglas de código (Clean Code, obligatorias)

### Funciones

- Una función hace una sola cosa y su nombre la describe completa (`calculateWalkMinutes`, no `process`).
- Máximo 20 líneas por función como objetivo; 30 es el límite duro.
- Máximo 3 parámetros. Si necesita más, recibí un objeto tipado.
- Máximo 2 niveles de anidación. Usá retornos tempranos (guard clauses) en lugar de `else` anidados.
- Sin efectos secundarios ocultos. Las funciones de `domain/` son puras.
- Sin parámetros booleanos que cambian el comportamiento (`flag`). Separá en dos funciones.
- Sin ternarios anidados.
- Complejidad ciclomática máxima: 8.

### Archivos y módulos

- Máximo 200 líneas por archivo. Si crece, dividí por responsabilidad.
- Un componente por archivo. Componentes de presentación sin lógica de negocio.
- Nombres de archivos en `kebab-case`; componentes y tipos en `PascalCase`; funciones y variables en `camelCase`; constantes globales en `UPPER_SNAKE_CASE`.
- Exportaciones nombradas, excepto lo que Next.js exige como `default`.
- Cada feature expone su API pública solo por `index.ts`.

### Tipado y errores

- `strict: true`. Prohibido `any`; si no se conoce el tipo, usá `unknown` y estrechalo con zod.
- Todo dato que cruza un borde (formulario, URL, respuesta de red, variable de entorno) se valida con zod. Los tipos se infieren de los esquemas, no se duplican.
- Errores esperados (validación, no autorizado, no encontrado) se devuelven como valores tipados (`{ ok: false, error }`), no como excepciones. Las excepciones son para lo inesperado.
- Sin `catch` vacíos. Sin `console.log` en código final.

### Comentarios y estilo

- El código se explica solo con buenos nombres. Comentá únicamente el porqué de decisiones no obvias, nunca el qué.
- Sin código comentado ni dead code. Sin `TODO` sin dueño ni referencia.
- Sin números ni cadenas mágicas: van a `shared/config` con nombre.
- DRY por conocimiento, no por apariencia: no abstraigas hasta tener tres usos reales.

### Enforcement automático (configurar en la fase 0)

ESLint con, como mínimo: `max-lines-per-function` (30), `max-params` (3), `max-depth` (2), `complexity` (8), `max-lines` (200), `no-nested-ternary`, `@typescript-eslint/no-explicit-any`, `import/no-cycle`, reglas de límites entre capas y features. El CI falla ante cualquier violación.

## 7. Diseño visual (anti "AI slop")

El objetivo es que parezca hecha por una persona con criterio, no generada por plantilla.

### Dirección

Cartografía editorial local: papel cálido, tinta, un único color de acento, tipografía con carácter y trazos de mapa como identidad. La app tiene que sentirse como una guía de papel bien diseñada llevada al celular.

### Prohibido

- Gradientes decorativos, especialmente violeta/azul. Fondos con blur o glassmorphism. Sombras difusas grandes.
- Emojis como íconos o decoración.
- Hero centrado con tres tarjetas de características. Secciones "Por qué elegirnos". Contadores de métricas inventadas.
- Íconos dentro de círculos de color como relleno visual. Íconos que no aportan significado.
- Fotos de stock e ilustraciones genéricas de personas.
- Textos de relleno y superlativos: "Descubrí experiencias únicas", "La mejor plataforma", "Potenciá tu viaje".
- Bordes redondeados grandes y uniformes en todo, botones tipo píldora por defecto, estilos por defecto de shadcn/ui o de cualquier kit sin rediseñar.
- Marcador por defecto de Leaflet. Animaciones decorativas.
- Inter, Roboto o fuentes del sistema como identidad tipográfica.

### Sistema de diseño (tokens en variables CSS, definidos una sola vez)

- **Color:** fondo papel cálido, texto tinta casi negra, un acento terroso (ocre, óxido o verde musgo apagado, uno solo) para acción y marcadores. Escala neutra de 4 a 5 pasos, derivada del papel. Contraste mínimo AA en todo texto. Valores iniciales sugeridos, ajustables si se respetan las reglas: papel `#F4EFE6`, tinta `#1C1B18`, acento `#B4501E`.
- **Tipografía:** máximo 2 familias, cargadas con `next/font`. Una serif con personalidad para títulos (ej. Fraunces) y una sans legible para interfaz (ej. Instrument Sans). Números tabulares para tiempos y distancias. Escala tipográfica fija de 6 pasos.
- **Espaciado:** escala de 4 px. Sin valores arbitrarios fuera de la escala.
- **Forma:** radio pequeño y único (4 a 6 px). Bordes de 1 px en tinta de baja opacidad en lugar de sombras. Una sola elevación permitida, usada solo en el panel inferior del mapa.
- **Íconos:** un solo set de trazo uniforme, usados solo cuando comunican algo que el texto no.
- **Movimiento:** solo funcional (transición de panel, cambio de parada), máximo 200 ms, respetando `prefers-reduced-motion`.

### Identidad propia

- **Traza del recorrido:** componente `RouteTrace` que dibuja en SVG la polilínea del recorrido (coordenadas normalizadas) con puntos numerados. Reemplaza a las fotos en las tarjetas del listado. Es la imagen distintiva de la app.
- **Marcadores numerados:** `divIcon` con el número de parada, en tinta y acento, no pines genéricos.
- **Mapa:** estilo de MapTiler de baja saturación, para que los marcadores y la traza sean lo que resalta.
- **Landing:** muestra directamente los recorridos reales de Tandil, ordenados y filtrables. Sin sección de marketing previa.
- **Textos:** español rioplatense, concretos y breves, con datos reales ("5 paradas · ≈ 2 h 15 min · 4,6 (23)"). Estados vacíos con una acción clara, sin ilustraciones.

### Mobile-first

- Diseñar para 360 px de ancho primero. Desktop es una adaptación, no el objetivo.
- Áreas táctiles de al menos 44 × 44 px. Navegación principal accesible con el pulgar (barra inferior).
- En desktop, la ficha y el explorador funcionan completos. El modo recorrer muestra un aviso "Abrilo desde el celular" y deja usar la vista igualmente.

## 8. PWA y offline

- `manifest.ts` con nombre, íconos (192, 512, maskable), `display: standalone`, `theme_color` y `background_color` de los tokens.
- Service worker con Serwist. Estrategias: assets estáticos con cache-first; páginas y datos de recorridos con stale-while-revalidate.
- **Descargar para offline:** en la ficha, el botón guarda el recorrido (datos de paradas y lugares) en IndexedDB y precachea los tiles del área del recorrido (zoom 13 a 17, límite máximo de tiles por recorrido en configuración). Verificar que los términos de MapTiler permiten el cacheo. El modo recorrer funciona completo sin conexión con un recorrido descargado.
- Progreso de paradas marcadas sin conexión se encola y se sincroniza al volver la red.
- Instrucciones manuales de instalación para iOS ("Compartir → Agregar a inicio"), mostradas una sola vez y descartables. Prompt nativo de instalación en Android.
- No depender de notificaciones push.
- Tratar a iOS como el caso difícil: la PWA instalada y Safari tienen almacenamiento separado. El flujo de login se diseña y prueba instalado (ver sección 14).

## 9. SEO y descubrimiento

- Ficha de recorrido renderizada en servidor, con `generateMetadata` (título, descripción, Open Graph, canonical).
- Datos estructurados JSON-LD con `TouristTrip` e `itinerary` (lista de lugares).
- `sitemap.ts` dinámico con ciudades y recorridos publicados. `robots.ts`.
- URLs legibles: `/{ciudad}/{slug}`.
- Imagen Open Graph dinámica por recorrido con la `RouteTrace`.
- Los borradores y las rutas de `(app)` llevan `noindex`.

## 10. Seguridad

- RLS probado explícitamente (sección 11). Sin consultas que dependan de filtrar en el cliente para proteger datos.
- Variables de entorno validadas con zod al iniciar; la app falla al arrancar si falta alguna.
- Sin `dangerouslySetInnerHTML`. Las notas de autor se renderizan como texto plano con saltos de línea.
- Cabeceras de seguridad (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` con geolocalización solo para el propio origen) configuradas en `next.config`.
- Server Actions verifican sesión y propiedad del recurso antes de escribir, además de RLS (defensa en profundidad).
- Límite de tamaño y longitud en todos los campos de texto, coincidente con las constraints de la base.
- `service_role` solo en scripts locales fuera del bundle.

## 11. Testing

- **Unitarios (Vitest), obligatorios para todo `domain/`:** cálculo de distancia y duración, derivación de tipo (casos en 69%, 70%, 71% y mezcla), validación de publicación, reordenamiento de paradas, cálculo de umbral de ranking.
- **RLS (Supabase local):** con dos usuarios de prueba, verificar que A no puede leer borradores de B, editar recorridos de B, ver ni modificar completions de B; que un anónimo no escribe nada; que un publicado es legible por todos.
- **E2E (Playwright, viewport móvil):** explorar y filtrar; abrir ficha; crear recorrido y publicarlo; recorrer, marcar parada y puntuar; reportar lugar; instalación del manifest válido.
- No testear detalles de implementación ni librerías. Testear comportamiento.
- Cobertura objetivo: 90% en `domain/`; sin objetivo global numérico.

## 12. Plan por fases

Cada fase termina con criterios de salida verificables.

### Fase 0: Cimientos
- Inicializar Next.js + TypeScript estricto + Tailwind con tema propio vacío de defaults.
- Configurar ESLint con las reglas de la sección 6, Prettier, Vitest, Playwright, CI.
- Crear la estructura de carpetas de la sección 4 y la validación de entorno.
- Definir tokens de diseño y tipografías (sección 7). Componentes base mínimos: `Button`, `Field`, `Sheet`, `Tag`.
- **Salida:** `pnpm lint`, `typecheck`, `test`, `build` pasan en limpio; CI verde.

### Fase 1: Base de datos
- Migraciones de la sección 5, RLS, índices, vista `route_stats`.
- Supabase local con CLI. Tipos generados.
- Pruebas de RLS.
- **Salida:** pruebas de RLS pasan; la vista devuelve datos correctos con datos de prueba.

### Fase 2: Datos de Tandil
- Script `scripts/osm/` que consulta Overpass para Tandil, normaliza, mapea categorías OSM a `category_group` (mapeo en `shared/config`) y genera un JSON revisable.
- Script de importación idempotente (upsert por `osm_id`).
- Reporte de calidad: cantidad por grupo, lugares sin nombre descartados.
- 3 a 5 recorridos base de Tandil en `supabase/seed/`, armados solo con lugares importados. Marcarlos como borrador de contenido para revisión humana (ver sección 14): el orden y los tiempos reales los valida el autor.
- **Salida:** base local poblada; seed reproducible con un solo comando.

### Fase 3: Lectura pública
- Landing con listado de recorridos reales, explorador con filtros por URL, ficha de recorrido con mapa, composición por tipo, duración, calificación y cantidad de valoraciones.
- `RouteTrace`, tarjetas de listado, marcadores numerados.
- SEO de la sección 9.
- **Salida:** todo navegable sin login; filtros compartibles por URL; Lighthouse móvil sobre la ficha: rendimiento ≥ 90, SEO ≥ 95, accesibilidad ≥ 95.

### Fase 4: Autenticación
- Supabase Auth con enlace mágico y Google. Creación automática de `profiles`.
- Sesión con `@supabase/ssr` en servidor y cliente.
- **Salida:** login y logout funcionan; sesión persiste; rutas de `(app)` protegen lo que corresponde.

### Fase 5: Modo recorrer y valoraciones
- Vista paso a paso con mapa y panel inferior, distancia a la próxima parada con geolocalización opcional.
- Marcar parada como visitada y puntuarla (requiere login, aviso no bloqueante).
- Pantalla de recorrido completado.
- **Salida:** e2e del flujo completo; `route_stats` refleja valoraciones y completados.

### Fase 6: Crear y editar recorridos
- Selector de lugares sobre mapa y búsqueda por nombre dentro de la ciudad.
- Agregar, quitar y reordenar paradas (arrastrar y botones accesibles para teclado y toque).
- Tiempo por parada, nota opcional, vista previa de duración total y tipo derivado.
- Guardar borrador, publicar (con validación de la sección 2), despublicar, borrar.
- **Salida:** un usuario crea, publica y edita un recorrido; no puede tocar los de otros (probado).

### Fase 7: PWA y offline
- Manifest, service worker, instalación, descarga de recorrido para offline, cola de sincronización.
- **Salida:** auditoría PWA de Lighthouse aprobada; modo recorrer funcional en modo avión con un recorrido descargado.

### Fase 8: Calidad del contenido
- Reporte de lugares. Contador de reportes por lugar visible en la vista de autor.
- Estados vacíos, errores y carga con diseño propio (skeletons con la forma real del contenido).
- **Salida:** ningún estado queda sin diseñar.

### Fase 9: Endurecimiento y entrega
- Revisión de seguridad (sección 10), accesibilidad completa, presupuesto de rendimiento (sección 15).
- `README.md` con instalación, variables de entorno, comandos, arquitectura resumida y cómo agregar una ciudad.
- Configuración de deploy.
- **Salida:** definición de terminado global (sección 16) cumplida.

## 13. Fuera de alcance del MVP

Comentarios y reseñas de texto, perfiles sociales, seguidores, verificación de visitas por geolocalización, notificaciones push, apps nativas, monetización, publicidad, multi-idioma (solo se prepara el módulo `copy`), moderación automática, edición colaborativa, fotos subidas por usuarios, navegación giro a giro, importación desde Google Maps.

## 14. Requiere acción humana (el agente no puede hacerlo)

Documentar en el README cada punto y avanzar con lo que no dependa de ellos.

1. Crear el proyecto de Supabase y cargar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Crear la clave de MapTiler y cargar `NEXT_PUBLIC_MAPTILER_KEY`; confirmar en sus términos el cacheo offline de tiles.
3. Configurar el proveedor Google en Supabase Auth y las URLs de redirección.
4. Probar en un iPhone real y un Android real: instalación, login dentro de la PWA instalada, mapa, geolocalización y modo avión.
5. Revisar y corregir a mano los lugares importados de Tandil (cobertura de OSM incompleta en comercios) y validar orden y tiempos de los recorridos base.
6. Crear el proyecto en Vercel y el dominio.
7. Verificar los límites vigentes de los planes gratuitos de Supabase y Vercel; el plan gratuito de Supabase pausa proyectos inactivos.

Archivo `.env.example` con todas las variables, sin valores.

## 15. Presupuestos de rendimiento y accesibilidad

- Lighthouse móvil en ficha y explorador: rendimiento ≥ 90, accesibilidad ≥ 95, SEO ≥ 95. LCP < 2,5 s en conexión 4G simulada.
- Leaflet y sus estilos se cargan con importación dinámica (`ssr: false`) solo en las vistas con mapa. El listado y la landing no cargan el mapa.
- Imágenes y fuentes optimizadas con `next/image` y `next/font`. Sin fuentes bloqueantes.
- Sin librerías de utilidades pesadas: no `moment`, no `lodash` completo.
- Consultas con selección explícita de columnas. Sin `select *`. Paginación por cursor en el explorador.
- Accesibilidad: HTML semántico, foco visible, navegación completa por teclado, contraste AA, etiquetas en todos los controles, `prefers-reduced-motion`. El mapa siempre tiene una alternativa en lista con las mismas paradas.

## 16. Definición de terminado (global)

- Todas las fases cumplen su criterio de salida.
- Lint, typecheck, tests, build y CI en verde.
- Ninguna violación de las reglas de la sección 6 ni excepciones silenciadas (`eslint-disable`) sin justificación escrita al lado.
- RLS probado con usuarios distintos.
- Sin dependencias sin uso. Sin código muerto. Sin secretos en el repositorio.
- Flujo completo funcional de punta a punta: explorar → abrir ficha → descargar → recorrer → marcar y puntuar; y crear → publicar → editar.
- `README.md` y `docs/DECISIONS.md` actualizados.
- Revisión visual contra la sección 7: ningún elemento de la lista de prohibidos presente.
