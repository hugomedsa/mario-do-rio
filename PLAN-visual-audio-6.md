# PLAN visual-audio 6 — som espacial + overlay estilizado (3 fases)

User reafirmou 6x = green light. Gaps restantes: SFX 100% centralizados
(soam iguais nos dois lados da tela) e overlays (gameover/win/pausa/clear)
com texto cru sem identidade visual.

## Áudio (audio.js)
- `tone(bus, when, seg, pan = 0)` e `noise(..., pan = 0)`: quando `pan != 0`,
  insere `StereoPanner` entre o gain e o bus (criado por disparo — SFX são
  eventos, não hot path; nós desconectam no onended).
- `Sfx.play(name, pan = 0)` repassa o pan a todos os segmentos.
- `musicBus` intocado (sequenciador chama tone/noise sem pan → 0).

## main.js
- `panAt(x)`: clamp ±0.8 da posição x na tela; aplicado a SFX de origem em
  inimigo: stomp (bala), hit (bala), explode (boss/morte), stomp (pisão).
- `drawOverlay`: 2 faixas diagonais temáticas (amarela/vermelha, alpha 0.12,
  rotate -0.05) atrás do título + sombra deslocada 2px no título.

## sprites.js (copacabana animado)
- 3 sombras de nuvem (elipses alpha 0.07) deslizando sobre a areia (y≈204),
  velocidades 6/8/10 px/s — vida no plano da praia sem custo perceptível.

## Verificação
- node --check (3 arquivos); scp; verify-visual ERRORS none; probe-perf
  60fps; probe-audio `missing:[]` (pan é opcional, chamadas antigas 1-arg
  seguem válidas); shot fase1 (sombras na areia) + fim (overlay).
- Commit único.