# QA round 1 — fixes del primer QA de la app

## Specs

- S1: si el guardado en cola falla por una parada que ya no existe (FK, código
  23503), el ítem se saca de la cola después de intentar guardar la valoración
  sola; si el fallo es temporal (red), el ítem queda en cola. Check: test unitario
  de la clasificación.
- S2: al restaurar el progreso de un recorrido, `marked` y `liked` se filtran
  contra los IDs de paradas actuales; IDs viejos no cuentan. Check: test unitario.
- S3: en la búsqueda con debounce, solo la última búsqueda puede escribir
  resultados; respuestas viejas que llegan tarde se descartan.
- S4: el evento "started" se registra una sola vez por dispositivo y versión de
  recorrido, no en cada recarga.
- S5: una sola `formatDistance` en el código, compartida.

## Tasks

- T1 (S1): clasificar fallo de cola en sync.ts + test — commit
- T2 (S2): validar progreso contra paradas actuales + test — commit
- T3 (S3+S4+S5): carrera de búsqueda, dedupe de "started", dedupe de formatDistance — commit

## Log

- L1: "Arrancá con 1,2,3,4 y 5" (QA round 1).
- Nota: espejo de Engram pendiente (herramientas mem_* no disponibles en esta sesión).
