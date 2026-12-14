# PLAN-fase1-ms4 — Inventário dos passes de detalhe (Copacabana)

Fase 1 (Copacabana) elevada ao padrão de densidade Metal Slug 4 em **27 commits**
(`4cc03df` → `eae271b`), todos gateados por `theme === 'copacabana'` (exceto o
grading, ver abaixo — byte-idêntico nas demais fases por construção).
Fases 2-3 (Morro do Cantagalo, Sambódromo) byte-idênticas. Resolução interna
640x480 confirmada por `probe-scale` (`int=true` em 1024x768 e 1920x1080).

## Camadas e conteúdo

### Céu (cache `bgCache.sky`, estático + animados baratos)
- Sol com raios rotativos (8, `lineWidth` restaurado a 1), cirros, 5 nuvens.
- Ilhinho à direita (arcos 560/602) e ilhinho à esquerda (52/74) — horizonte balanceado.
- Morros com stipple de árvores; fila distante de prédios hazy; silhuetas de morros.

### Fachadas / orla (cache `feat`, parallax 0.15/0.4)
- Prédios brancos cariocas: janelas, **balcões wave-line**, murais pintados (25%),
  clutter de telhado (caixa d'água/AC/antena), fios de força entre telhados.
- Reflexos fatiados dos prédios no mar (ondulação 1px).
- Trânsito animado na orla (4 carros, 2 direções, parallax 0.55); barril em chamas
  com coluna de fumaça, reflexo tremulante na areia e gaivota empoleirada;
  jorros de espuma cíclicos na arrebentação; postes de luz + canteiros de flor; quiosque com multidão
  (vendedor + 2 clientes); rede de vôlei com jogadores; palmheiros com coroa de cocos
  e sombra de contato; guarda-sóis listrados; toalhas; boardwalk; bola de praia;
  quiosque com babados alternados na borda do toldo; torre de guarda-vidas no
  lado esquerdo (marco da vista de spawn).

### Mar (cache + animados)
- Faixas de onda estáticas, shimmer, sheen molhado animado, espuma 2 linhas senoides,
  pontos de espuma piscantes, sombra sob a crista da onda.
- Barcos: 2 veleiros, cargueiro com wake, jet ski; boias bobbing; cacistas de kitesurf.
- Frota de pesca ancorada no horizonte (7 cascos + mastro + cabine opcional,
  `seeded(77)`, parallax 0.4 do cache `feat`).
- Pescadores na beira-mar (3, mundo 1.0 + wrap): vara, linha e boia oscilando.
- Grade da orla (parallax 0.55) separando avenida do mar.

### Areia / solo (cache `bgCache` + `drawTile` seeded)
- Granulado, conchinhas, starfish, pegadas, ondulação do vento, rachaduras da calçada
  portuguesa (rama `cr < 0.84`), castelos de areia (`cr < 0.88`), capim-duna,
  capim sway, criança com pipa, cão correndo, caranguejos, banhistas com sombra.

### Per-frame (apenas copacabana, sem alocação)
- Parapente, bando em V de gaivotas (5), gaivotas planadoras + empoleirada,
  helicóptero de praia, jato com contrail, rajadas de vento, pedestrians (0.55),
  ciclista (0.55), rally de vôlei, frondes sway, brilho do sol na água.
- Mergulho da gaivota na arrebentação (ciclo 6s: entra fora da tela, mergulho com
  ease quadrático, splash de gotas sobre o azul do mar — não sobre a espuma branca,
  recuperação e saída): `5af90fe` + correção de visibilidade `0113eb5`.
- Vivacidade do plano do mar: sublinhado escuro na gaivota de mergulho para ler
  sobre as fachadas (`2a798f6`), bob defasado nas gotas do splash (`a84cb87`),
  esteira curta nos veleiros igualando o cargueiro (`73820df`).

### Grading por tema (`main.js`, `f919b10`)
- `getGrading(theme)` com cache Map: copacabana recebe stops costeiros
  (topo azul-frio, base areia-quente); os demais temas reproduzem os stops
  originais verbatim — saída byte-idêntica por construção.

## Orçamento de perf (verificado)
- `probe-perf`: **FPS fase1 60**, FPS fase3 60 (portas 8270-8272, 8306).
- Todo detalhe estático fica em canvas cacheado por tema; per-frame só `drawImage`
  e loops pequenos com `rnd` determinístico; `globalAlpha` restaurado.
- `bgMeta` Map só é escrito em copacabana (palms/netX); morro/sambodromo nem leem.

## Correções de parallax (ticks 46-48)
- Barril em chamas + reflexo + gaivota empoleirada: mundo 1.0 com guard off-screen
  (`b819490`); jorros de espuma: plano do mar 0.4 com wrap (`b819490`).
- Atores do plano do mar (banhistas, kitesurf, boias, cargueiro, veleiros, jet ski):
  parallax 0.4 com wrap via helper `wrapX(v, span, off)` (`b402e53`).
- Caranguejos e cão: mundo 1.0 com wrap (`5573361`).
- Resultado: cada ator vive num plano consistente (céu fixo / mar 0.4 / orla 0.55 /
  areia 1.0 / props de fundo 0.4); nada gruda na tela durante o pan da câmera.

## Verificação
- `verify-visual` em portas 8254-8322 → `ERRORS none` em todas;
  matriz completa (run/checkpoint/scale/zoom/swim/boss/audio/banner/continue)
  re-verificada em 8308-8316 no HEAD `5573361` — 11/11 probes verdes;
  `probe-perf` 8306 → `FPS fase1 60`, `FPS fase3 60`.
- Shots: `shots-ms4/fase1.png` … `fase1o.png` (spawn view) + `fase1-clear.png`
  (vista de meio-nível) + `fase2.png` (morro intacto) + crops 1:1
  (`crop-beach/city/sky/horizon/sea/sand/waterline/barrel.png`).
- Jogador ausente nos shots = comportamento pré-existente do probe (warp de câmera),
  não regressão: `probe-run`/`probe-perf` jogam de verdade.

## Pendente (aprovação)
- `PLAN-fase1-fg.md` (commit `b238b91`): camada de oclusão de primeiro plano
  (parallax 1.25, `drawForeground` + 1 linha em `main.js`). Última assinatura MS4.

## Rollback
Cada pass é um commit convencional isolado; reverter qualquer um deles remove
apenas aquele detalhe. Nenhum estado global novo fora de `bgCache`/`bgMeta`.