# PLAN-fase1-fg — Camada de primeiro plano (Copacabana)

## Objetivo
Última assinatura Metal Slug 4 faltante na fase 1: elementos **desenhados por cima
do jogador** (oclusão de primeiro plano), só em Copacabana. Fases 2-3 byte-idênticas.

## Dados
- Novo cache `bgCache.get('fg-copacabana')`: canvas 640x480 com tufos de capim-duna,
  borda de guarda-sol e pedra de molo em silhueta escura, repetição horizontal
  (W2 = 1280), gerado com `seeded(...)` igual às outras camadas.
- Sem alocação por frame: só `drawImage` + wrap por módulo.

## Ligações (componentes tocados)
1. `src/sprites.js`
   - `export function drawForeground(ctx, camX, theme, t)` — novo export.
   - early-return quando `theme !== 'copacabana'` (morro/sambodromo não desenham nada).
   - parallax 1.25 (`offF = (camX * 1.25) % W2`), dois `drawImage` para wrap.
   - balanço do capim: 3 tufos animados desenhados por cima do cache (sem re-cache).
2. `src/main.js`
   - Uma linha no fim da ordem de render (após as bandeiras de checkpoint):
     `drawForeground(ctx, camX, state.theme, state.t)` com import já existente do módulo.
   - Nada mais muda em main.js.

## Bordas tratadas
- Pause/morte: drawForeground chamado dentro do mesmo bloco de render do mundo,
  então some junto com o resto — sem estado novo.
- Zoom/shake: mesmo transform do mundo; sem estado.
- Fases 2-3: early-return por theme → saída byte-idêntica.
- Resolução 640x480 preservada (camada na grid interna).

## Verificação
- `node --check` nos dois arquivos.
- `verify-visual.mjs` (porta nova) → `ERRORS none` + shot fase1 comparado.
- `probe-perf.mjs` → FPS fase1 60; `probe-scale.mjs` → `int=true`.
- Shots de fase 2-3 para conferir regressão zero.

## Rollback
Um commit (`feat(art): foreground occlusion layer on Copacabana`) — reverter o commit
remove a camada; main.js volta a uma linha a menos.

## Fora de escopo (ponytail)
- Mais clutter em fase 1 (saturado em 14 passes).
- Oclusão em fase 2-3.
- Novos assets (100% procedural).