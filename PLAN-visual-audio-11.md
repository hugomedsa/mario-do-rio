# PLAN-11 — Clean code / compartimentação ("ponytail")

## Objetivo
Reduzir proliferação: duplicações medidas, split de `src/main.js` (~1050 linhas)
e boilerplate dos probes. Sem mudar comportamento público
(`__mdr`, `Sfx`, `Music`, `LEVELS`, nomes de SFX, cenas).

## Duplicações medidas (alvos reais)
- Paleta por tema `{ copacabana: '#4a9fff', morro: '#f0a060', sambodromo: '#c86a9a' }`
  repetida em `src/main.js:679` e `:934`.
- Bloco de servidor estático http idêntico em ~10 probes (`probe-zoom.mjs:18-27`
  é o canônico).
- Boilerplate launch/listeners de erros repetido em cada probe.
- `drawTile`/backdrops: paletas hoisted já existem em `sprites.js` — main.js
  não deve repetir cores.

## Change list (fases — 1 por ciclo, commit+psh por fase)
1. **P1 lib de probe**: `verify/lib/probe-lib.mjs` exportando
   `serve(ROOT, PORT)`, `launch()`, `trackErrors(page)`; migrar
   `verify-visual`, `probe-zoom`, `probe-continue`, `probe-scale` para importar
   (outros probes migram em P1b se o diff comportar).
2. **P2 constantes**: `src/main.js` ganha `const THEME_ACCENT = {...}` único;
   substituir os dois sítios. Zero comportamento novo.
3. **P3 split UI**: `src/ui.js` com `drawHUD`, `drawOverlay`, `drawTitle`,
   `drawOverlayContinue` recebendo `(ctx, state…, t)`; main.js importa.
   Sem tocar `src/sprites.js`.
4. **P4 split cenas** — RE-SCOPE pendente de aprovação: o estado de cenas
   (~30 `let` de módulo) é compartilhado entre os ramos update/render; extrair
   é reescrita, não movimentação. Opção A: manter a máquina em main.js e fechar
   o PLAN-11 após P5. Opção B: após `/compact`, extrair `updatePlaying` +
   dispatch de cenas para `src/scenes.js` via factory `createScenes()` (mudanças
   mecânicas nos call sites + regressão completa).
5. **P5 docs**: README curto com mapa de módulos (não é README existente?
   criar só se ausente — verificar).

## Edge cases
- ESM imports circulares: ui.js/scenes.js não importam main.js (só recebem args).
- Hooks `__mdr` continuam apontando para o mesmo estado (estado fica em main.js
  ou em `src/state.js` se P4 exigir).
- Probes migram um por vez; regressão completa antes do commit de cada fase.
- `node --check` em todo arquivo tocado.

## Validation checklist
- [x] P1: verify-visual 8234 + probe-continue 8245 verdes após migração.
- [x] P2: grep mostra 1 ocorrência da paleta; verify-visual verde.
- [x] P3: banner-shot 8237 + probe-checkpoint 8240 verdes com src/ui.js (7f5a217).
- [ ] P4: decisão pendente (A: fechar plano / B: extrair após /compact).
- [ ] Regressão final: 8234/8235/8236/8240/8242/8245.
- [ ] LOC: main.js < 700 — só se P4-B for aprovado.
