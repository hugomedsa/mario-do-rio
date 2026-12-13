# PLAN visual-audio 2 — densidade de detalhe (fases 1-3)

Base: screenshots atuais (`~/.cache/mdr/shots/`) vs referência Metal Slug
(`Screenshot_20261213-163230.png`). Gap: cena legível mas rala — telhados
nus, sem fios, 1 carro alegórico, público estático, ambiente sem vida.

## Escopo (só 3 fases; API pública intacta)
Sem novos assets, sem rede, sem mudanças de mapa/controles.
Componentes: `src/sprites.js`, `src/audio.js` (2 arquivos → plano obrigatório).

### 1. Copacabana (cache `getBG('copacabana')` + `drawBackground`)
- Telhados com clutter cacheado: caixa d'água, aparelho de AC, antena,
  mancha de infiltração (rects seeded, 1-2 por prédio).
- Poste + fios de força entre prédios (catenary rasteira: 3 segmentos).
- Janela: 10% dos andares "escuros" (banda horizontal半), variação de tom
  por fachada já existe → aumentar contraste lateral (face esq mais clara).
- Quiosque de praia na areia (cache): base + toldo listrado + balcão.
- Animated (drawBackground): espuma da praia em 2 linhas senoides
  (phase = t), 2 gaivotas (V bicolor, flap = sin(t*8)), brilho do sol ok.

### 2. Morro do Cantagalo (cache)
- Favela em 2 camadas na vertente (atual = 1): camada distante mais escura
  e menor, camada próxima com janelas acesas maiores.
- Poste + fios subindo a vertente (mesma função de fios do item 1).
- Base do morro: faixa de neblina/luz urbana (gradient cacheado).

### 3. Sambódromo (cache + animated)
- 2º carro alegórico (cache base: estrutura + plumas) com luzes piscando
  (animated, phase deslocada); parallax um pouco mais lento que o 1º.
- Público: 3 "ondas" (bandas de pontos que varrem y por coluna, animated
  barato: offset = sin(t*1.5 + x*0.02)); glow sticks: 12 pontos coloridos
  oscilando horizontal.
- Confete atual mantido.

### 4. Áudio (`src/audio.js`, tudo em try/catch, picos ≤ 0.05)
- Ambience ganha "vida" agendada (setTimeout leve dentro do nó de ambience,
  sem alocação por frame):
  - copacabana: gaivota a cada 6-10s (2 chirps FM: sine 1200→900, dur 0.18).
  - sambodromo: cheer a cada 8-12s (noise bandpass 700 Q1, swell 1.2s,
    peak 0.03).
  - morro: radio ao fundo a cada 10-14s (3 tons quadrados curto, peak 0.02).
- `setAmbience(null)` cancela timers (clearTimeout) — contrato atual mantido.

## Edge cases / invariantes
- Caches memoizados por tema (bgCache) — nada aloca por frame.
- Fios/espuma gaivota: coordenadas em espaço de tela, sem tocar grid.
- Timbres: seagull/cheer/radio usam helpers `tone`/`noise` existentes.
- `drawExplosion`, `drawTile`, `Sfx.play`, `Music`, `LEVELS`, `__mdr` intactos.

## Verificação (obrigatória antes de commit)
1. `node --check` nos 2 arquivos.
2. Playwright headless via SSH `t-desktop` (chrome-headless-shell-1259):
   - `verify-visual.mjs` → shots title/fase1-3/win, `ERRORS none`, scene win.
   - `probe-perf.mjs` → 60fps fase1 e fase3.
   - `probe-audio.mjs` → ids + ambience + trilhas ok.
3. Comparar shots com referência; iterar se ralo.
4. Commit convencional único.

## Riscos
- Mais rects no cache = ok (1x por tema). Animated barato: <40 rects/frame.
- Timbres de ambience podem vazar após stop → clearTimeout + guard `amb`.