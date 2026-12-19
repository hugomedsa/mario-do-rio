# Desixe (describ) — Mário do Rio in 3D

The game is a 2.5D side-scroller: a 3D space collapsed to an orthographic side camera
with simulated depth (Z) via parallax planes. No perspective, no rotation — a "cardboard
3D" stage in Metal Slug style.

## Camera (the viewpoint that defines the 3D reading)
- Orthographic side camera, fixed viewport 480×272 px (`src/engine.js:5-6` `VIEW_W/VIEW_H`),
  upscaled to the canvas (`src/main.js:24` `ctx.scale(RENDER_W/VIEW_W, ...)`).
- Follows the player's horizontal center, clamped to the level width
  (`src/engine.js:211-213` `cameraFor`), with lerp + lookahead (PLAN.md Fase 4) and
  screen-shake offsets on explosions.
- Gravity is -Y; the third axis (depth) is faked: every layer translates by
  `camX × factor` — smaller factor = farther away.

## Depth planes (Z), front to back
| plane | parallax | content | evidence |
|---|---|---|---|
| foreground FX | 1.0+ | confetti, vignette, muzzle flash, explosions, dust particles | `src/main.js` explosions/popups in world transform |
| gameplay plane (Z=0) | 1.0 | tile terrain, player, enemies, boss, bullets, items | `src/engine.js:4` `TILE = 16`; `src/levels.js:80/94/110` |
| midground props | 0.75 | beach/morro/sambódromo props seeded per cell | `src/sprites.js:826-827` `drawDeco`, `par = camX*0.75` |
| far silhouettes | 0.4 | hills + Pão de Açúcar, Cristo + bondinho, arquibancada | `src/sprites.js:1678` `off = camX*0.4` |
| sky/far | 0.15 | sky cache, drifting clouds, sea with boats crossing | `src/sprites.js:1675` `off2 = camX*0.15`, boats parallax (`:1831`) |

## Actors as billboards on the Z=0 plane
- Player: 12 px wide sprite billboard, pixel-map frames for idle/walk/jump/shoot
  (`src/player.js:4` `PLAYER_W = 12`); shoots along ±X, aim up/down tilts the bullet vector
  (`src/main.js:171` `vx = player.dir * 6.5`) — bullets travel in the XY plane, arcs via gravity.
- Enemies: patrol horizontally on the same plane (walk/attack/hurt frames); boss bicheiro
  40×52 anchored to its feet with HP bar (PLAN.md Fase 4).
- All 3D-ish staging (mar, boats, mulatas dancing, allegorical floats, confetti rain) is
  painted into the parallax backdrops per theme (`src/sprites.js:1227+`, `drawBackground`
  at `:1672`).

## The three "rooms" of the stage (themes, `src/levels.js:80/94/110`)
1. **Copacabana** — beach corridor: sand terrain, sea plane behind, futvôlei net + goalposts
   as midground, boats as slow-moving depth cues.
2. **Morro** — hill street: distant Cristo + funicular, New Year bonfire in the far layer,
   seeded lit windows.
3. **Sambódromo** — parade avenue: arquibancada with undulating crowd, animated samba
   dancers and float in midground, confetti falling in front.

Summary in one sentence: an orthographic 3D diorama — camera locked to one lateral axis,
five parallel painted planes sliding at 0.15/0.4/0.75/1.0 of camera speed, actors as
billboards on the solid plane, depth told only by relative motion.
