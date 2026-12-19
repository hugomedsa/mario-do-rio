# PLAN-visual-audio-8 — integer scaling + letterbox (nitidez pixel-perfect)

## Problema
- `src/main.js:24` `ctx.scale(1280/480, 720/272)` = (2.6667, 2.6471): escala interna
  NÃO-inteira e NÃO-uniforme (mundo 480x272 esticado para 16:9 errado).
- `index.html` CSS `width: min(94vw, 1280px, calc(74vh * 1.7778))` + `aspect-ratio: 16/9`
  aplica uma TERCEIRA escala fracionária sobre o backing 1280x720.
- Com `image-rendering: pixelated`, escala fracionária = linhas de pixel perdidas /
  tremulação (shimmer) ao mover. Meta: 1 px de mundo = 1 px de tela, sempre.

## Modelo de dados
- Sem estado persistente. Constante nova: `MAX_K = 4`.
- `k` (escala inteira de tela) derivado a cada resize:
  `k = clamp(floor(min(availW/480, availH/272)), 1, MAX_K)`
  onde `availW = innerWidth - 24` (padding do body), `availH = innerHeight * 0.86`
  (reserva para marca/dica).
- Invariantes: `canvas.width === 480 * k`, `canvas.height === 272 * k`,
  `canvas.style.width === (480*k)+'px'`, transform do ctx = `setTransform(k,0,0,k,0,0)`.

## Casos de borda
- Tela minúscula → `floor` = 0 → `max(1, …)`.
- Ultra-wide → `MAX_K` trava em 4 (backing 1920x1088 máx).
- Resize durante o jogo → canvas limpa ao mudar width/height; re-render no frame
  seguinte já corrige; sem alocação por frame além do resize.
- `devicePixelRatio` ignorado de propósito (pixel art intencional).
- Grading/vinheta (`main.js:73,107`): criados em espaço de mundo; passar a ser
  desenhados sob `setTransform(k,…)` — verificar que não dependem de RENDER_W/H.

## Lista de mudanças
1. `src/main.js`:
   - remover `RENDER_W/RENDER_H` fixos; adicionar `applyScale()` que define
     `canvas.width/height`, `style.width/height` e `ctx.setTransform(k,0,0,k,0,0)`.
   - chamar `applyScale()` no boot e num listener `resize` (throttle por rAF).
   - substituir `ctx.scale(RENDER_W/VIEW_W, RENDER_H/VIEW_H)` pelo transform de `k`.
2. `index.html`:
   - CSS do canvas: remover `width/aspect-ratio/height` fixos (JS manda);
     manter `image-rendering: pixelated`, borda, sombra;
     `:root` ganha token `--stage-bg` para o letterbox (pi-design: tokens semânticos).
   - body continua flex-center = letterbox natural (barras escuras do fundo).
3. Probe novo `probe-scale.mjs` (porta 8242): em 3 viewports (360x640, 1024x768,
   1920x1080) asserting via evaluate: `canvas.width % 480 === 0`,
   `parseFloat(style.width) % 480 === 0`, sem overflow horizontal, ERRORS none.

## Checklist de validação
- `node --check src/main.js`.
- scp → desktop → `node probe-scale.mjs 8242` → 3 viewports ok, ERRORS none.
- `node verify-visual.mjs 8234` → ERRORS none (screenshots por fase continuam válidos).
- `node probe-perf.mjs 8235` → FPS ≥ 60 (headless cai a k=1, mais leve que 720p).
- Shot manual: canvas ocupa múltiplo exato de 480 px de largura.

## Fora de escopo
- Controles de toque (input, não imagem) — ciclo futuro.
- Mudanças de arte/áudio.
