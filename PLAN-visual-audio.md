# PLAN — Upgrade gráfico + áudio (base: print Metal Slug)

## Objetivo
Elevar qualidade gráfica e sonora das 3 fases (Copacabana, Morro do Cantagalo, Sambódromo)
usando como referência o print `Screenshot_20261213-163230.png`: cenário urbano detalhado
(camadas de fundo, ruínas/entulho, veículos, explosões grandes e laranja), paleta quente
de guerra/pôr-do-sol, e áudio mais rico. Manter 3 fases, nomes/API públicos e hooks
`window.__mdr` intactos.

## Dados / estado atual
- `src/sprites.js`: pixel-art procedural baked (player, inimigos, tiles, 6 frames de
  explosão pequenos, backdrops por tema com 2 camadas cacheadas).
- `src/audio.js`: WebAudio sintetizado; SFX blips simples; música = sequencer 4 compassos,
  vozes kick/snare/hat/bass/lead/chord, pico ≤ 0.08.
- `src/main.js`: loop, hitstop, shake, muzzle, partículas, vignette.
- Fases e mapas em `src/levels.js` (não mudam).

## Mudanças proposed

### Gráfico (sprites.js + main.js)
1. **Backdrops 3–4 camadas por tema** (parallax): céu gradiente + sol/lua, skyline/
   morro distante, camada média detalhada (prédios/favela com janelas acesas, arquibancada
   do sambódromo, coqueiros + Cristo/Corcovado silhueta),近 foreground com entulho/grades.
   Elementos animados: nuvens, pássaros, helióptero/helicóptero cruzando fundo (fase 2),
   luzes piscando, confete (fase 3).
2. **Tiles mais detalhados**: areia com ondulação e brilho (fase 1), concreto rachado
   com reboco e tinta descascada + vedações de casa de morro (fase 2), tábuas/tapete do
   sambódromo com glitter (fase 3); bordas iluminadas, variação seeded por tile.
3. **Explosões estilo Metal Slug**: frames maiores (8–10), núcleo branco→laranja→vermelho,
   anel de choque, fumaça subindo, escombros; boss = explosão encadeada maior + flash de
   tela breve.
4. **FX ambientes**: faíscas/ember caindo em fases urbanas, poeira no ar, god rays sutil
   no título; grading de cor quente via overlay cacheado (fora do loop de GC).
5. **Sprites**: outline mais grosso + sombra de contato no player/inimigos; muzzle flash
   maior; projétil com rastro.

### Áudio (audio.js)
1. **Música**: trilhas de 8 compassos com variação (A/B), voz de percussão extra
   (pandeiro/tambor imitado com noise filtrado), baixo com octave jump, lead com delay
   simples (2 taps), acordes rítmicos em vez de só no tempo 0. Picos mantidos ≤ 0.1
   (compressor já limita).
2. **SFX**: explode em camadas (sub sine 60→30Hz + noise burst lowpass + crackle), shoot
   com crack de noise, coin com sparkle de 3 tons, hurt mais grave, boss roar.
3. **Ambiência por fase**: waves (noise lowpass com LFO) na fase 1, vento/cidade na 2,
   murmúrio de plateia (noise bandpass modulado) na 3 — nós baratos, ganho ≤ 0.03.

## Bordas / invariantes
- Sem novos assets/rede; tudo procedural (contrato atual do repo).
- Nomes públicos preservados: `drawBackground`, `drawTile`, `drawExplosion(x,y,frame)`,
  `Sfx`, `Music`, `LEVELS`. Chamadores em main.js não quebram.
- Caches de backdrop: memo por tema, sem recriar por frame; nada aloca por frame no
  hot path.
- Áudio: tudo em try/catch (contrato atual); nós desconectam ao terminar.
- Fases/mapas/controles inalterados.

## Passos
1. sprites.js: explosões novas + tiles detalhados + backdrops reescritos (3 temas).
2. main.js: flash de tela, explosão encadeada do boss, ember ambiental, rastro de bala.
3. audio.js: trilhas 8 compassos, SFX em camadas, ambiência.
4. Verificação: `design-in-browser` (Playwright) — screenshot por fase + title, zero
   console errors, `window.__mdr.state` ok; comparar com print e iterar.
5. Commit único com mensagem convencional.

## Risco
- Backdrops detalhados podem pesar: caches por tema + camadas pré-renderizadas (mesma
  estratégia atual, só mais rica). Alvo 60fps em 720p.