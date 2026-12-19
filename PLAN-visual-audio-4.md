# PLAN visual-audio 4 — midground + motion feel (3 fases)

User reafirmou 4x = green light. Escopo:

## Visual
- sprites.js: `drawDeco(ctx, camX, theme, t)` — camada midground (parallax 0.75)
  entre fundo e tiles; props seeded por célula de 96px, baseline y=216:
  - copacabana: carrinho de baciana (toldo listrado), poste de luz, banco
  - morro: vendedor com cesta, tablado de basquete, hidrante
  - sambodromo: stack de caixa de som (cone pulsa com t), surdo, bandeirinha
  Zero alocação por frame; desenho puro.
- sprites.js drawEnemy: squash & stretch barato via transform:
  - bola: scaleY por |vy|, scaleX inverso
  - motoqueiro: lean = sin(frame*0.3)*0.06 + inclinação pela velocidade
  - arrastao/pivete: lean 0.08*dir quando vx alto

## Áudio
- audio.js SOUNDS: 'screech' (noise bandpass 1200->300, 0.22s, peak 0.05)
- enemies.js motoqueiro: dispara 'screech' 1x ao entrar em modo perseguição
  (e.screeched flag; world.sfx já existe).

## Verificação
- node --check (sprites, audio, enemies, main); scp; verify-visual ERRORS none;
  probe-perf 60fps; probe-audio ok; shots 3 fases comparar.
- Commit único.