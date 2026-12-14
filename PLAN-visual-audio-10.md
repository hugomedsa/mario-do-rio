# PLAN-10 — Migração da grade interna 480×272 → 640×480

## Objetivo
Internal resolution 640×480 (4:3), sprites/cenários com mais rects por
elemento e outlines de 1px finos. Mantém estética pixel integer-scaled
(ciclo 42): backing = 640×480 × k inteiro, CSS em px exatos.

## Impacto real (honesto)
- Só trocar VIEW_W/H **não** dá detalhe: mundo ficaria com céu vazio e
  sprites pequenos. Detalhe exige re-autoria por fase (fases abaixo).
- Física em px (gravity, JUMP_V, MAX_WALK/RUN) permanece; o mundo fica
  proporcionalmente maior na tela → speeds aparentes caem ~25%. Ajustar
  constantes ×1.25 na Fase 2 e medir com probe-run/perf.

## Data model
- `src/engine.js`: `VIEW_W = 640`, `VIEW_H = 480`, `TILE = 16` (inalterado).
- `src/levels.js`: chunks ganham `TOP_PAD = 13` linhas vazias no topo em
  runtime (Grid build soma offset; sem editar strings) → mundo = 30×16 = 480.
- `src/main.js`: `SPAWN_Y` recalculado (ground row + pad); câmera segue
  camX-only (mundo cabe verticalmente); `applyScale()` usa 640/480 e
  `MAX_K` recalculado (k=2 em 1920×1080 → 1280×960; k=1 em 1024×768).
- `src/sprites.js`: paletas/backdrops re-ancorados ( horizonte y=424 em vez
  de 216); `drawBackground` com camadas de céu 0..424.

## Change list (fases — 1 por ciclo)
1. **F1 engine+scale**: constantes, TOP_PAD, applyScale, spawn; verify:
   probe-scale 8242 (640×480 backing, int, sem overflow), verify-visual 8234.
2. **F2 física+checkpoints**: speeds ×1.25 medidos; probe-run 8239 +
   probe-checkpoint 8240 (cps recalculados, debug `fd/fxs/fys` removido aqui).
3. **F3 copacabana**: céu/mar/areia re-ancorados; sol/glitter/gaivotas/
   lanchas/golfinho/banhistas/caranguejo reposicionados; kitesurf span novo.
4. **F4 morro**: favela maior (hx/yd re-ancorados), varal, teleférico,
   garoa 40→90 streaks, relâmpago, aves, holofote helicóptero.
5. **F5 sambódromo**: arquibancada 3→6 fileiras, avenida, espelhinho maior,
   lasers, fogos, confete, estrelas 24→60, cordão de bandeirinhas reposicionado.
6. **F6 sprites detalhe**: player/enemies/boss com +30% rects (sombreamento
   1px), outlines agora 1px (hoje há traços de 2px); drawTile bitmask com
   bevel 1px.
7. **F7 áudio-visual sync**: nada novo; só regressão completa de probes.

## Edge cases
- Integer scaling: 640×480 k=1 cabe em 1024×768? (640<1024, 480<768 ✓);
  k=2 = 1280×960 > 1024×768 → k=1 nesse viewport; 1920×1080 → k=2 ✓.
- Mobile 360×640: downscale proporcional (max(1,·)) como hoje.
- probe-zoom faixas Y mudam todas (bandas re-ancoradas por fase).
- `W2 = VIEW_W * 2` e caches `bgCache` invalidados automaticamente (constantes).
- Touch pad (PLAN-9) continua independente da grade.

## Validation checklist
- [x] F1: probe-scale 8242 `int=true`, `overflow=false` em 3 viewports; verify-visual 8234.
- [x] F2: probe-run 8239 + probe-checkpoint 8240 verdes; FPS 60 (probe-perf 8235).
- [x] F3–F5: screenshot lido por fase + ERRORS none.
- [x] F6a itens 10x14 (probe-item 8248, item.png lido)
- [x] F6: zoom 6x edge.png lendo borda 1px no player + bisel 1px nos tiles (enemies usam o mesmo bake()).
- [x] Regressão completa no fim: 8234/8235/8236/8240/8242 (todos verdes, ERRORS none, FPS 60).
- [x] Commit por fase + push (13089bd..8450b22).
