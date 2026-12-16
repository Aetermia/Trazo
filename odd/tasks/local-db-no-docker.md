# Local DB sin Docker (post-MVP infra change)

## Specs
- S1: "no vamos a usar docker, para lo que es db de prueba local armá algo
  sencillo para la prueba y listo." — la base de datos de prueba local debe
  correr sin contenedores.
- S2: "Armemos solo algo local para la prueba, despues vemos lo de supabase."
  — Auth/PostgREST quedan fuera del alcance local por ahora.
- S3: "Antes de seguir armá un .txt de la idea del proyecto, el stack, scope,
  etc." — hecho: `IDEA-PROYECTO.txt`.

## Tasks
- T1 (S3): `IDEA-PROYECTO.txt` — done.
- T2 (S1): `scripts/local-db.mjs` + stub de `auth` + roles; binarios via
  `embedded-postgres` — done.
- T3 (S1/S2): `tests/rls/run.mjs` reescrito a `pg` directo — done, 13/13.
- T4 (S1): gateway PostgREST standalone para lecturas públicas — done.
- T5 (S1): docs (D-021, README, BITACORA) y commit — done.

## Log
- L1: pedido original (ver abajo).
- L2: hallazgo: el "bug de streaming de /tandil" era un artefacto de las tabs
  de preview en segundo plano (el reveal de React usa rAF, que no corre sin
  visibilidad). No se cambió código de la app; solo el SW a network-first.
- L1: "Cambio de planes, no vamos a usar docker, para lo que es db de prueba
  local armá algo sencillo para la prueba y listo. Queres terminar lo que
  queda?" / "Armemos solo algo local para la prueba, despues vemos lo de
  supabase. Antes de seguir armá un .txt de la idea del proyecto, el stack,
  scope, etc."
