# PLAN — FASE 6: EXPANSÃO DE CONTEÚDO (3 → 6 FASES)

Pré-requisito cumprido: 3 fases atuais validadas (imagem FASE 4, áudio FASE 5).
Esta fase adiciona conteúdo; nenhuma mudança em componentes já verificados além dos pontos listados.

## 1. Dados (src/levels.js)

Três levels novos, mesmo contrato (`id`, `name`, `theme`, `chunks`, `enemies` via `toEnemies`):

- **FASE 4 — "GUARDA-CHUVAS DO PORTO"** (`theme: 'porto'`, novo tema):
  10 chunks; plataformas de contêiner (`B`), guindaste como cenário, piso de doca.
  Inimigos: `pivete` (garrafa), `bola`, `motoqueiro` (intro do veículo).
- **FASE 5 — "MEIO DO MORRO"** (`theme: 'morro'`, reaproveita cenário):
  12 chunks, subida mais longa com `pipa` (voador) introduzido aqui.
  Inimigos: `arrastao`, `pipa`, `pivete`.
- **FASE 6 — "FINAL DO DESFILE"** (`theme: 'sambodromo'`, reaproveita cenário):
  12 chunks difíceis + segundo `bicheiro` (boss repetido mais rápido: spit 90→70).
  Inimigos: `motoqueiro`, `bola`, `bicheiro`.

Regra: cada chunk continua `17 linhas × 16 colunas`; `joinChunks` valida (erro já existe).

## 2. Tema novo (src/sprites.js)

- `TT.porto`: areia→concreto (`top #9aa3ad`, `hi #c2cbd4`, `body #7c8791`, `lo #5d666f`, `spec #4a525b`).
- `SKY.porto`: `['#101a3a', '#31406e']` (noite).
- `getBG`: bloco `if (theme === 'porto')`: estrelas (seeded), lua cheia, silhueta de guindastes
  (retângulos + cabo gancho), contêineres ao fundo em 3 cores.
- Nada muda em copacabana/morro/sambodromo.

## 3. Áudio (src/audio.js + main.js)

- Nova track `fase4` (forró/xote: bpm 116, zabumba em 0/8, triângulo no hat, sanfona = lead em
  terças) e `fase6` (variação do `fase3` com bpm 104). `fase5` reusa `fase2`.
- `main.js updateMusic`: mapa `['fase1','fase2','fase3','fase4','fase5','fase6']` por `levelIndex`;
  regra do boss inalterada.

## 4. Entradas (src/engine.js)

- Bindings novos: `Digit4/5/6` → `lvl4/lvl5/lvl6` (atalhos de depuração, já existem 1/2/3).

## 5. Validação (executável, obrigatória)

- `node --check src/*.js`.
- `verify-fase6.mjs`: para cada tecla 1..6: carregar fase, andar 1.5s, atirar 3x, pular;
  screenshot `shots/v6-fase{N}.png`; coletar erros de console; FPS~ em cada fase (>50).
- Probe de pixel do tema porto: céu noturno `< (40,60,110)` em y=40; concreto em y=220.
- Audio: `verify-audio.mjs` extendido: teclas 4/5/6 → `state.music` ∈ {fase4, fase2, fase6}.
- Inspeção visual dos 6 screenshots antes de marcar pronta.

## 6. Fora de escopo

- Novos tipos de inimigo, novos bosses, física nova, HUD novo.