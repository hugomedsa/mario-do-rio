# Mário do Rio

Platformer pixel-art procedural em canvas puro (sem assets, sem build, sem rede).
Três fases: **Copacabana**, **Morro do Cantagalo**, **Sambódromo**.
Jogável em `https://hugomedsa.github.io/mario-do-rio/`.

## Rodar local

```sh
python3 -m http.server 8090 --bind 127.0.0.1
# abra http://127.0.0.1:8090/index.html
```

## Controles

| Tecla | Ação |
| --- | --- |
| ← / → | andar |
| Espaço / Z / J | pular |
| Shift | correr |
| X / K | atirar |
| P / Esc | pausa |
| M | som |
| Enter | iniciar · 1-3 escolher fase |

## Arquitetura

| Arquivo | Papel |
| --- | --- |
| `src/engine.js` | constantes de view/tile, partículas, classe `Input`, `Grid` |
| `src/levels.js` | chunks de mapa das 3 fases (strings) |
| `src/sprites.js` | `drawBackground`, `drawTile`, `drawDeco`, `drawPlayer`, `drawEnemy`, `drawBoss`, `drawExplosion` — tudo procedural |
| `src/player.js` | física do jogador |
| `src/enemies.js` | IA dos inimigos |
| `src/audio.js` | `Sfx` (cadeias pentatônicas, duck, stereo) e `Music` (trilhas A/B, ambiência por tema, reverb procedural) |
| `src/main.js` | loop de timestep fixo, máquina de cenas, checkpoints, CONTINUE arcade, escala inteira (integer scaling) |
| `index.html` | canvas + CSS (letterbox, `image-rendering: pixelated`) |

## Verificação (probes Playwright)

Cada probe sobe seu próprio servidor estático e fala com `window.__mdr`:

`verify-visual` 8234 · `probe-perf` 8235 · `probe-audio` 8236 · `banner-shot` 8237 ·
`probe-boss` 8238 · `probe-run` 8239 · `probe-checkpoint` 8240 · `probe-zoom` 8241 ·
`probe-scale` 8242 · `probe-swim` 8243 · `probe-continue` 8245

Rodam no desktop via `ssh t-desktop` com `MDR_EXE` apontando para o
`chrome-headless-shell`; saída padrão: `ERRORS none` + métricas do probe.

## Fase 1 (Copacabana) — nível de detalhe MS4

30 commits de arte em `src/` elevaram a fase 1 ao nível de detalhe do Metal Slug 4
(caminhos de parallax 0.15/0.4/0.55/0.75/1.0, ~25 atores animados, tráfego,
fogo/fumaça, água viva). Inventário completo e matriz de verificação em
`PLAN-fase1-ms4.md`. A oclusão de foreground (`PLAN-fase1-fg.md`) segue
pendente de aprovação. Fases 2 e 3 não foram alteradas.

## Regras do repo

- Mudança multi-componente exige `PLAN-*.md` aprovado antes de editar.
- Um ciclo = um commit convencional + push imediato.
- Nada aloca por frame no hot path; caches memoizados por tema.
- Sem novos assets: 100% procedural.
