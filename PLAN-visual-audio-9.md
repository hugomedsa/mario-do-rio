# PLAN-9 — Botões de toque + tela CONTINUE com contador

## Objetivo
1. Jogar no celular sem teclado: overlay de botões DOM (esq/dir/pular/tiro/correr).
2. Arcade-style: ao perder a última vida, tela CONTINUE? com contagem 9→0;
   confirmar antes do zero volta ao **último checkpoint** (cpIndex do ciclo 30);
   expirar → gameover.

## Data model
- `input` (`src/engine.js:246`, classe `Input(window)`): ganha `setVirtual(name, on)`
  que liga/desliga teclas virtuais (`left,right,jump,shoot,run`) no mesmo mapa
  de `held/press`. `endFrame()` já limpa `press` — virtuais só mexem em `held`
  e empurram `press` uma vez no pointerdown.
- Overlay DOM (`index.html`): `<div id="pad">` com 5 `<button>`:
  ◀ ▶ (esq), ▲ (pular), ● (atirar), R (correr). Só visível com
  `@media (pointer: coarse)` ou classe `.touch` adicionada via JS quando
  `ontouchstart` existe. `touch-action: none`, targets ≥ 48×48 px,
  `:focus-visible` com acento (`--accent` do tema).
- Bridge: `pointerdown/pointerup/pointercancel/pointerleave` em cada button →
  `input.setVirtual(name, bool)`; `preventDefault` para não dar scroll/zoom.
- Scene `'continue'` em `src/main.js`:
  - Entra quando `lives` chega a 0 **e** `continues < 2` (contador de continues
    arcade: 2 por run; mostrar ✕✕ no HUD? não — só na tela).
  - `contT` = 9s; tick 1/s; dígito grande central + texto "CONTINUE?" e
    "ENTER/TOQUE = CONTINUAR · ESPERA = FIM".
  - Confirmar (Enter/Space/touch no canvas ou botão do pad vazio? usar
    pointerdown no canvas durante scene `continue`): `lives = LIVES`,
    respawn no último checkpoint via path existente do ciclo 30, `state='playing'`.
  - `contT <= 0` → `state='gameover'` (path existente).
  - `continues` reseta em `startGame()`.
- `__mdr.state`: adicionar `cont` (segundos restantes, -1 fora da scene) e
  `continues`. **Manter** `fd/fxs/fys` por enquanto (decisão pendente: limpar
  em ciclo separado).

## Edge cases
- pointerup fora do botão (drag do dedo) → `setVirtual(name,false)` via
  `pointercancel/pointerleave/lostpointercapture`.
- Dois botões ao mesmo tempo (esq+dir) → ambos `held`, física já neutraliza.
- Pausa durante `continue` não aplica; `continue` ignora `pause`.
- Touch device sem teclado: confirmar CONTINUE via toque no canvas (listener
  existente de `pointerdown` ganha branch por scene).
- Resize/rotate: pad usa `position: fixed; bottom; env(safe-area-inset-bottom)`;
  canvas integer scaling (ciclo 42) não muda.
- Desktop com mouse: pad invisível (`pointer: fine`) — teclado segue funcionando.
- Mute/HUD inalterados.

## Change list
1. `src/engine.js`: `setVirtual` na classe `Input` (+ doc curto).
2. `index.html`: `<div id="pad">` + CSS (tokens `--accent`, `--surface`),
   `@media (pointer: coarse)` + classe `.touch`.
3. `src/main.js`: bridge pointer→setVirtual; scene `continue` (update + draw);
   lives→continue em vez de gameover direto; reset `continues` em `startGame`;
   pointerdown no canvas confirma CONTINUE; `__mdr.state.cont/continues`.
4. `probe-touch.mjs` (porta **8244**): contexto `hasTouch: true`; tapa ◀ e
   verifica `player.x` diminui; tapa ▲ e verifica `player.y` sobe; tela
   CONTINUE forçada por 3 mortes lentas (segurar → contra inimigo) OU hook
   temporário removido antes do commit; screenshot do pad; `ERRORS none`.
5. `verify-visual.mjs` 8234 + `probe-checkpoint.mjs` 8240 (checkpoint ainda ok).

## Validation checklist
- [ ] `node --check` nos 3 arquivos.
- [ ] probe-touch: movement + jump via tap, `ERRORS none`, screenshot do pad lido.
- [ ] CONTINUE: scene entra com contador decrementando; Enter volta ao
      checkpoint (player.x ≈ cps[cpIndex]); expira → gameover.
- [ ] probe-checkpoint 8240 continua verde.
- [ ] verify-visual 8234 `ERRORS none`.
- [ ] probe-scale 8242 sem overflow em 360×640 com pad visível.
- [ ] Commit único + push.
