# PLAN — Fase 7: Fidelidade Metal Slug IV

## Objetivo
Elevar resolução + qualidade gráfica ao nível **Metal Slug IV** (Neo Geo, 2002):
sprites grandes/detalhados com sombreamento, cenários com parallax/iluminação rich,
efeitos dramáticos, render nítido.

## Diagnóstico (estado atual, verificado)
- **Render**: canvas 1280×720 (`RENDER_W/H`), `ctx.scale(2.667, 2.65)`. Jogo roda em
  480×272 (`VIEW_W/H`) e é upscaleado ~2.67x com `imageSmoothingEnabled=false`
  (pixelado, nítido). **Resolução já é HD** — o gap de "qualidade" é detalhe/fidelidade,
  não blur.
- **Sprites jogador**: ~12×14 px (small) / ~12×20 px (big), pouca sombreamento →
  pequenos e "flat" vs. MS4 (~40 px, muito detalhado). Hitbox: `PLAYER_W=12`,
  `SMALL_H=14`, `BIG_H=24` (`player.js`).
- **Fase 1 (i===0)** usa 3D (`scene3d.js`): caixas flat, sem sombras/iluminação rich.
  Demais fases usam 2D procedural (`sprites.js`).
- **Fundos 2D** já têm parallax (Copacabana/morro/sambodromo) — bom base, enriquecível.
- **Efeitos** presentes: explosões (10 frames), muzzle, vignette, shake, hitstop, popups.

## Mudanças (arquivos)

### 1. `src/sprites.js` — sprites de personagem (MAIOR ganho)
- Redesenhar pixel-maps de jogador e inimigos com **2x densidade de pixel +
  sombreamento** (highlight/shadow/rim-light), contorno estilo MS.
- Sprites ~2x maiores na tela (ancorados nos pés, sobrepondo o hitbox).
  **Hitbox inalterado (12×14/24) → sem mudança de balanceamento.**
- Enriquecer frames de explosão/muzzle (mais camadas, flash, fumaça).

### 2. `src/sprites.js` — fundos/iluminação
- Gradientes richer, iluminação atmosférica, mais profundidade parallax,
  clutter de foreground/midground ( já existe base; refinar luz/atmosfera).

### 3. `src/main.js` — resolução/effects
- Renderizar 2D em **offscreen 2x (960×544, `ctx.scale(2,2)`)** → resolução interna
  2x, compositado no canvas 1280×720. Mais nítido + permite detalhe fino.
- Screen flash/lighting em impactos; vignette improved.

### 4. (opcional) `src/scene3d.js` — Fase 1 em 3D
- Materiais/iluminação/sombras richer, **ou** trocar Fase 1 para o caminho 2D
  de alta fidelidade (mais consistente com as outras fases).

## QA
- `serve.ps1` (python http.server :8234) + `verify-fase2.mjs` (Playwright)
  → screenshot + zero console errors.
- `design-in-browser` para confirmar ausência de erros de console.

## Riscos
- Rebaking sprites 2x pode mudar alinhamento/feet-anchor → verificar colisão visual.
- Offscreen buffer 2x: custo de fill-rate → medir performance.

## Decisão pendente (perguntar ao user)
1. Prioridade: fidelidade (sprites/cenários/efeitos) e/ou bump de resolução interna?
2. A Fase 1 em 3D entra no escopo (rich 3D ou troca para 2D)?