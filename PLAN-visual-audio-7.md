# PLAN visual-audio 7 — últimos detalhes vivos (3 fases)

User reafirmou 7x = green light. Restam detalhes de "vida" nos objetos e
no boss; nada estrutural.

## sprites.js
- `drawItem`: caipirinha ganha glint branco (1px no canto) quando
  sin(t*3 + it.x) > 0.85; power ganha anel pulsante (strokeRect alpha
  0.25 + sin) ao redor — diferencia os dois itens sem novos frames.
- `drawBoss`: fumaça do charuto — 3 puffes (2x2) subindo com alpha
  decrescente, posição derivada de (t*8 + k*6) % 16; zero alocação.

## main.js
- `drawHUD`: faixa de acento de 2px sob a barra preta na cor do tema
  (copacabana #4a9fff, morro #f0a060, sambodromo #c86a9a) — amarra o HUD
  à identidade de cada fase.

## Verificação
- node --check; scp; verify-visual ERRORS none; probe-perf 60fps;
  probe-audio ok; shot fase1 (glint) + boss (fase3 fim? bicheiro aparece
  na fase3? se não, shot da fase3 atual basta).
- Commit único.