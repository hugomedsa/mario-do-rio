# PLAN visual-audio 3 — polish final (3 fases)

Escopo mínimo (regra multi-componente). User reafirmou o pedido 3x = green light.

## Visual (src/sprites.js, cache copacabana)
- Reflexos dos prédios no mar: após fill do mar, desenhar rects invertidos
  (espelhados pela linha do horizonte y=150) com alpha 0.12 + ondulação de 1px
  em faixas. Barato: só cache.

## Áudio (src/audio.js)
- Send de delay no sfxBus: sfxBus -> delay(0.11s, fb 0.22, wet 0.16) -> master.
  Dá profundidade sem sujar musicBus. Nós criados no ensure(); sem estado por frame.

## Fora de escopo
- Personagens, mapas, controles, HUD, música (já bons).

## Verificação
- node --check; scp; verify-visual (ERRORS none, scene win); probe-perf 60fps;
  probe-audio ok; shot fase1 comparar reflexos.
- Commit único.