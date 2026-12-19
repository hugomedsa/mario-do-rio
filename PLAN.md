# PLAN — Mário do Rio: estilo Metal Slug III + carioca

Meta: run-&-gun no estilo Metal Slug (atirar pra frente/cima/baixo, inimigos com HP,
explosões, boss), 3 fases, tudo com flavor Rio (memes, jeitinho, arrastão, samba,
carnaval, futebol, futvôlei, pontos turísticos).

## Fases de implementação (1 fase por sessão)

### Fase 1 — Tiro (core Metal Slug)
- `src/engine.js`: KEYMAP novo — `KeyX`/`KeyK` = `shoot` (sai de `run`; `run` fica só
  Shift). Nada de ammo infinito problemático: pistola "pinga" ilimitada, mas máx.
  3 projéteis na tela + cadência (10 frames).
- `src/player.js`: `shootCooldown`, `aim` (cima com `up`+shoot, baixo no ar com `down`).
- `src/main.js`: array `bullets`, update+colisão com grid (some em `#BX?` e fora da
  tela), hit em inimigo → `enemy.hurt(world)` (novo callback), dano no bicheiro conta.
- `src/enemies.js`: campo `hp` já existe; adicionar `hurt(world)` genérico (kill ou
  reduz hp com `hurtTimer`); bicheiro hp 3→6.
- `src/sprites.js`: `drawBullet` — projétil amarelo pequeno ("rolha/pinga"), rastro.

### Fase 2 — Inimigos + memes + drops
- Arrastão: ao morrer solta item roubado (celular "tá pago") = +200 pontos, meme flutuante.
- Pivete: arremessa garrafa pet a cada ~2s quando jogador perto (projétil inimigo simples,
  causa dano normal).
- Motoqueiro: buzinão (sfx) ao aparecer.
- Boss bicheiro: cospe pinga de champanhe (projétil), padrão mais agressivo por HP perdido.
- `src/main.js`: `popups` (texto flutuante) — frases meme aleatórias em eventos
  ("SACADE!", "TÁ PAGO", "PIX?", "CARACA!", "TÁ OGUM!").
- `src/audio.js`: sfx novos — `shoot`, `explode`, `busa` (motoqueiro).

### Fase 3 — Feel Metal Slug + cenário Rio
- Screen shake: explosão de boss/morte (offset de câmera em `render`).
- Explosões maiores (burst duplo + anel).
- Score popup "+100" ao matar (reusar popups da Fase 2).
- `src/sprites.js` backdrop:
  - copacabana: rede de futvôlei + traves de fut (primeiro plano do parallax),
    Pão de Açúcar além dos morros, mulatas dançando no bandY (sprites simples).
  - morro: mais Cristo + bondinho; fogueira de reveillon ao fundo.
  - sambodromo: carro alegórico + dançarinas de samba animadas na arquibancada,
    chuva de confete já existe → intensificar.
- `src/levels.js`: sem mudança de layout; ajustar subtitle dos 3 níveis p/ flavor.
- `index.html`: dica de teclas (X atira) + marca.

## Modelo de dados
- bullet: `{x,y,w:4,h:3,vx,vy,from:'player'}`; some ao tocar tile sólido, tela, ou alvo.
- enemy injetado projétil via `world.spawn(bullet)` já existente — reusar.
- popup: `{x,y,text,life}`.
- Invariantes: bullet não atravessa `#BX?`; hit único por bullet; popups expiram.

## Edge cases
- Shoot sem dir definido → usar último `dir`. Aim acima exige `up` segurado; no ar,
  `down`+shoot atira pra baixo.
- Bullet criado dentro de tile (encostado na parede) → nasce deslocado 2px à frente.
- Inimigo morto ainda no ar com bullet pendurado → filtrar bullets de inimigos mortos.
- Mudo (M) não afeta lógica, só som. Pausa congela bullets (update só em `playing`).

## Validação (por fase)
1. `node --check src/*.js` (sintaxe).
2. Skill design-in-browser: carregar `index.html` (servidor local), jogar via script
   Playwright: atirar, matar inimigo, tomar dano, morrer; exigir zero erros de console.
3. Checar 3 fases: teleportar `levelIndex` não existe — validar fase 1 e 3 via win/clear
   ou teste manual guiado pelo script.

## Passos
- [x] Fase 1 → validar → /compact
- [x] Fase 2 → validar → /compact
- [x] Fase 3 → validar → /compact
# FASE 4 — IMAGEM (passe Metal Slug)

## Data model

- `sprites.js`: engine de pixel-map.
  - Frame = array de strings; char = chave de paleta; `.` = transparente.
  - `bake(rows, pal)` → canvas offscreen, cache `Map` por nome+índice (sem aleatoriedade por frame; animação = índice de frame).
  - Jogador paramétrico: bloco `HEAD` + variantes de torso (idle/walk1-4/jump/fall/shoot/shootUp/shootDown/death) + variantes de pernas (stand/walk1-4/tuck). Versão `big` = torso mais alto montado do mesmo material. Outline preto + 3 tons por região (pele, camisa, bermuda).
  - Inimigos: pixel-map próprio com 2-4 frames cada (walk, attack, hurt). Boss `bicheiro` desenhado 40×52 ancorado aos pés (hitbox continua 20×26) + barra de HP.
- `main.js`: estado novo `hitstop` (frames de congelamento), `explosions[]` (frames animados em space do mundo), emissão de poeira/dust nos eventos do jogador.

## Mudanças

1. Reescrever `sprites.js`: arte do jogador/inimigos/itens/tiles com outline e sombreamento; cache de frames; API exportada mantida (`drawPlayer`, `drawEnemy`, `drawItem`, `drawTile`, `drawBackground`, `drawBullet`) + novas (`drawExplosion`).
2. Tiles com topo automático: `#` ganha faixa de topo temática (areia/grama/madeira) + corpo texturizado; `B ? X - ^ C G` mantidos.
3. Backdrops: +1 camada de parallax por tema; mar animado (copacabana), janelas acesas seeded (morro), público ondulando (sambódromo).
4. `main.js`: hitstop (3f morte de inimigo, 2f hit de boss); muzzle flash + cápsula ejetada; dust ao pousar/correr; explosão animada multi-frame no evento `explode`; câmera com lerp + lookahead na direção; vinheta sutil; barra de HP do boss; confete no clear.
5. `index.html`: sem mudança (CSS `pixelated` já correto).

## Edge cases

- Cache de frame nunca depende de `t` nem de `Math.random` (cenário estável).
- Flip horizontal via `ctx.scale(-1,1)` em torno do centro do sprite; `imageSmoothingEnabled = false` já global.
- Hitstop congela só a simulação (step), não o áudio nem o render.
- Explosões desenhadas dentro do transform de câmera; removidas após último frame.
- HP bar do boss só quando boss vivo e on-screen; clamp dentro da view.

## Verificação (executável)

- `node --check src/*.js`.
- Playwright remoto: 0 erros de console; screenshots por fase + quadros de walk/jump/shoot; inspeção visual (personagem legível, não blob).
- FPS: contador rAF ≥ 55 em 2s de gameplay.

# FASE 5 — ÁUDIO (BGM + punch)

## Data model

- `audio.js`: cadeia `master → compressor → destination`; buses `sfxBus` e `musicBus`.
- Música = sequenciador com lookahead: `Music.play(id)` / `Music.stop()`; timer 25ms, agenda 0.12s à frente, avança por compasso (loop sem emenda).
- Tracks como dados: `{ bpm, drums[16], bass[], lead[], chord[] }` com índices de nota/Hz. Tracks: `title`, `fase1` (pagode/samba), `fase2` (bandinha/brega), `fase3` (samba-enredo), `boss` (variante menor do enredo).
- Vozes: kick/surdo (sine drop), snare (noise+tono), hat/shaker (noise hp), bass (triangle+lp), lead (square detune), chord (saw stack+lp). Picos por voz ≤ 0.08 (regra do arquivo mantida).
- SFX: nomes existentes mantidos (`start jump coin stomp shoot hurt power boss explode busa clear gameover win`); `explode` vira noise+sine drop; `coin` arpejo; novos `hit`, `land` opcionais.

## Mudanças

1. Reescrever `audio.js` mantendo API `Sfx` (`init/play/setMuted/muted`) + export `Music`.
2. `main.js`: title→`title`; loadLevel→track da fase; boss (bicheiro) perto pela primeira vez→`boss`; clear→jingle + próxima track; win/gameover→jingle + stop.
3. Expor `window.__mdr = { Sfx, Music }` para teste.

## Edge cases

- Autoplay: `Music.play` só após `Sfx.init()` (unlock existente); se ctx suspenso, nada é agendado até resume.
- Mudo: gain do master 0 (sequenciador continua, barato e simples).
- Aba oculta: rAF para mas o scheduler não; em `visibilitychange` hidden → `ctx.suspend()`, visible → `resume()`.
- Patterns loopam por contador de compasso, não por cadeia de setTimeout.

## Verificação (executável)

- Playwright: após Enter, `window.__mdr.Music.current === 'fase1'`; tecla 2 troca para `fase2`; 0 erros de console.
- Sem clipping: `OfflineAudioContext` na página renderiza 2s de cada track; assert RMS > 0 e peak ≤ 1.0.
- `node --check src/*.js`.

## Ordem de execução

1. FASE 4 completa → verificação → screenshots inspecionados.
2. FASE 5 completa → verificação.
Uma fase por sessão; não marcar fase pronta sem checagem executável.
## STATUS (validação executiva)

- FASE 4 (imagem): CONCLUÍDA. Evidências: probe de pixel (sand #e8d4a0 servido/renderizado),
  FPS~ 61, console limpo, frame de explosão capturado (`v4-expl-hit.png`: score 100,
  explosions=1, hitstop=2), fix de beirada em enemies.js (inimigos não caem mais em buracos),
  explosão 2x (96px).
- FASE 5 (áudio): CONCLUÍDA. Evidências: `verify-audio.mjs` → MUSIC title/fase1/fase2/fase3
  + bossPlay 'boss' + mute ok; SIGNAL offline rms 0.0026 > 0, peak 0.055 <= 1.0; AUDIO-OK;
  verify-fase4 ainda verde (FPS~ 61, BROWSER-OK).

## MVP1 — CONCLUÍDO (3 fases completas)

- Playthrough completo provado: `audit2.mjs` → FASE1 clear, FASE2 clear, FASE3 clear (boss
  on-screen com música 'boss'), FINAL scene 'win' (score 3900, lives 3) → PLAYTHROUGH-OK.
- Imagem: temas copacabana/morro/sambodromo com parallax 0.4, granulado de areia + guarda-sóis
  (copacabana), cordão de bandeirinhas (sambodromo), explosões 2x, hitstop, vinheta, muzzle flash;
  screenshots v5-a-* inspecionados (clear1, f3-boss, win).
- Áudio: 5 tracks + 15 SFX, mixer compressor, RMS/peak offline verificados (AUDIO-OK).
- Performance: FPS~ 61 em todas as rodadas; console limpo.
- FASE 6 (mais fases) FICA PARA PÓS-MVP1: plano em PLAN-fase6.md, aguarda aprovação.

---

# PLANO ATUAL — FASE 1 EM 3D (Three.js) · ✅ CONCLUÍDO

Detalhe completo: `.artifacts/plan/fase1-3d/plan.md`. Resumo (Opção A — mínima completa):

- **Goal**: fase 1 (Copacabana) renderiza em 3D real (geometria, luz, câmera em perspectiva).
  Simulação/física/jogabilidade NÃO mudam. Fases 2-3 seguem 2D.
- **Stack**: three 0.187.0 já instalado; import map no `index.html` (sem bundler);
  renderer WebGL em canvas offscreen, composto via `ctx.drawImage` no `main.js`.
- **Arquivos**: NOVO `src/scene3d.js` (~250 linhas); edits mínimos em `index.html` e `src/main.js`
  (hook no `loadLevel`/`render` + 2 chamadas `setTile` nos pontos de `grid.set`);
  NOVO `verify-fase1-3d.mjs` (Playwright: 0 erros console, screenshots fase 1 3D / fase 2 2D, FPS>50).
- **Rollback**: apagar scene3d.js + reverter edits.

## Status (execução)
- Opção A aprovada pelo usuário; fase executada e verificada.
- `node verify-fase1-3d.mjs` → `FASE1-3D-OK`: fase 1 `mode3d=true`, fase 2 `false`,
  rebuild 1→2→1 ok, FPS~61, 0 erros console, hooks `setTile` provados
  (bump `?`→`X` e moeda `C`→`.` via `tileAt`).
- Artefatos: `.artifacts/plan/fase1-3d/{plan,execute,qa}.md`; screenshots em `shots/v3d-*.png`.
- Próximo passo sugerido: `/compact` antes de qualquer outra fase.
