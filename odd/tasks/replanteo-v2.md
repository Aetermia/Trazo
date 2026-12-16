# Replanteo v2 — producto nuevo sobre fases 0–9

## Specs

Citado del PDF "Trazo — idea replanteada y hoja de ruta" (Merlina, 15/12/2026):

- S1: "En el MVP solo publican las cuentas con rol de creador (el equipo e
  invitados). Un admin puede ocultar cualquier recorrido."
- S2: "Cualquiera puede recorrer y marcar paradas sin cuenta. El avance se
  guarda en el celular. Al terminar se pide la cuenta (Google o código por
  mail) para guardar el completado y valorar."
- S3: "La valoración es una sola por persona y recorrido: estrellas de 1 a 5
  y '¿lo recomendarías?'. En cada parada solo hay un 'me gustó' opcional."
  "El autor no puede valorar su propio recorrido." "El puntaje se muestra a
  partir de 5 personas distintas."
- S4: "Cada tramo indica si se hace a pie o en auto. Si la distancia supera
  1,5 km, se sugiere 'en auto'." Tramos: pie 75 m/min (Haversine × 1,3),
  auto 400 m/min. "Se muestra redondeada a 5 minutos, con el modo al lado."
- S5: "Si se edita un recorrido publicado, se guarda una versión nueva. Los
  completados y valoraciones anteriores quedan asociados a la versión."
- S6: "El sistema sugiere el tipo... El autor lo confirma o lo cambia antes
  de publicar."
- S7: offline liviano: "se guardan los datos del recorrido, pero no los tiles
  del mapa"; sincronización idempotente; aviso de versión nueva del SW.
- S8: reportes: máximo 5 por día, cola del admin, correcciones manuales no
  pisadas por el import.
- S9: imágenes para story (traza, título, duración), tarjeta de completado y
  eventos de analítica (iniciado, completado, compartido).
- S10: orden por defecto "destacados" (elegidos por el equipo).
- S11: login con Google o código OTP de 6 dígitos (sin enlace mágico).

## Tasks

- T1: `SPEC.md` v2 (S1–S11 consolidadas). — done
- T2 (S4, S5, S6, S8, S10): migración 0006 (enums, columnas, tablas
  `route_ratings`/`route_events`), `route_stats` v2, dominio de duración por
  modo y tipo sugerido, umbrales en config, import que respeta
  `manually_corrected`, tests de dominio. — done (commit 3146f0a)
- T3 (S2, S3, S11): auth OTP + Google, avance sin cuenta, valoración única al
  final, "me gustió" en dispositivo. — done (commit 121960d; login verificado
  contra cloud pendiente, D-021: sin GoTrue local)
- T5 (S10): explorador destacados + filtro modo. — done (commit bbecf67)
- T6 (S7): offline liviano sin tiles, aviso de versión nueva del SW. — done
  (tiles fuera del SW en 54fc1a2; barra de actualización en este commit)
- T7 (S9): imagen story + tarjeta de completado + eventos analítica. — done
  (story verificada en vivo; started/completed ya en T3, shared en este)
- T8: checks completos (lint/tsc/test/RLS/build), verificación en navegador,
  README/BITACORA/DECISIONS al día. — done (lint 0 errores, tsc limpio,
  25/25 dominio, RLS 22/22, build verde; páginas 200 en vivo: home,
  explorador, ficha, recorrer, story, sitemap; login/panel admin contra
  cloud en D-021)

## Log

- L1: "Ahí te pase un .pdf con ideas de cambio" → PDF con el replanteo; usuario
  aprobó: "Dale, hacelo, cambiá lo que hace falta que ves que es util".
- L2: decisiones grandes en docs/DECISIONS.md: D-022 (modelo de valoración
  única y migración), D-023 (roles y publicación restringida), D-024
  (offline liviano sin tiles), D-025 (versiones de recorrido).
