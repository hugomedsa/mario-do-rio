// Pixel-art procedural com outline automático (passo Metal Slug).
// Frames viram canvas offscreen uma vez (cache); nada aleatório por frame.
// Chars dos pixel-maps: '.' transparente; demais = chave da paleta.
import { TILE, VIEW_W, VIEW_H, seeded } from './engine.js';

const OUTLINE = '#141018';

// Bake: rows (strings) + paleta -> canvas. outline=true adiciona borda escura
// automática em pixels transparentes vizinhos de opacos (estilo MS).
function bake(rows, pal, outline = true) {
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const pad = outline ? 1 : 0;
  const c = document.createElement('canvas');
  c.width = w + pad * 2;
  c.height = h + pad * 2;
  const g = c.getContext('2d');
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = pal[row[x]];
      if (col) {
        g.fillStyle = col;
        g.fillRect(x + pad, y + pad, 1, 1);
      }
    }
  });
  if (outline) {
    const img = g.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    const solid = (x, y) =>
      x >= 0 && y >= 0 && x < c.width && y < c.height && d[(y * c.width + x) * 4 + 3] !== 0;
    g.fillStyle = OUTLINE;
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        if (solid(x, y)) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
          g.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  return c;
}

// ---------- paletas ----------

const PPAL = {
  o: '#141018',
  h: '#4a2c17', H: '#6b3f22',   // cabelo
  s: '#f2c49b', S: '#d99a6c',   // pele
  e: '#1c1c24',                  // olho
  y: '#ffd23f', Y: '#e0a91d',   // camisa amarela
  b: '#2f6fd0', B: '#1d4a94',   // bermuda azul
  w: '#f4f4f4', k: '#2a2a32',   // tênis
  g: '#b8c0c8', G: '#6a727c',   // pistola
};

const HEAD = [
  '...hhhhhh...',
  '..hhhhhhhh..',
  '..hssssssH..',
  '..seessesS..',
  '..ssssssss..',
  '...sSSSSs...',
];

// torsos pequenos (4 linhas) por pose; braços inclusos
const TORSO_S = {
  idle: [
    '.syYyyyyYys.',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
  ],
  walk1: [
    '.syYyyyyYys.',
    's.yYYYYYy.ss',
    '..yYYYYYyy..',
  ],
  walk2: [
    '..yYyyyyyYs.',
    '.syYYYYYYys.',
    '..yYYYYYy...',
  ],
  walk3: [
    '.syYyyyyYys.',
    '.ssyYYYYYy.s',
    '..yYYYYYyy..',
  ],
  walk4: [
    '..yYyyyyyYs.',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
  ],
  jump: [
    'syYyyyyYy...',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
  ],
  fall: [
    '...yYyyyyYys',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
  ],
  shoot: [
    '.syYyyyyYygg',
    '.syYYYYYYGy.',
    '..yYYYYYyy..',
  ],
  shootUp: [
    '.syYyyyyYy.g',
    '.syYYYYYYy.g',
    '..yYYYYYyy..',
  ],
  shootDown: [
    '.syYyyyyYys.',
    '.syYYYYYYy.g',
    '..yYYYYYy.g.',
  ],
  death: [
    's.yYyyyyYy.s',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
  ],
};

// pernas pequenas (5 linhas)
const LEGS_S = {
  stand: [
    '..bbbbbbb...',
    '..bbB..Bbb..',
    '..bb....bb..',
    '..ss....ss..',
    '.www....www.',
  ],
  walk1: [
    '..bbbbbbb...',
    '..bbB..Bbb..',
    '.bb......bb.',
    '.ss......ss.',
    'www......www',
  ],
  walk2: [
    '..bbbbbbb...',
    '..bbBbbBb...',
    '...bbbb.....',
    '...ssss.....',
    '..wwwww.....',
  ],
  walk3: [
    '..bbbbbbb...',
    '..bbB..Bbb..',
    '..bb....bb..',
    '..ss......ss',
    '.www....www.',
  ],
  walk4: [
    '..bbbbbbb...',
    '..bbBbbBb...',
    '.....bbbb...',
    '.....ssss...',
    '.....wwwww..',
  ],
  tuck: [
    '..bbbbbbb...',
    '..bbB..Bbb..',
    '..ss....ss..',
    '.www....ww..',
  ],
};

// torsos grandes (6 linhas)
const TORSO_B = {
  idle: [
    '.syYyyyyYys.',
    '.syYyyyyYys.',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
    '..yYYYYYyy..',
  ],
  walk1: [
    '.syYyyyyYys.',
    's.yYyyyyYy.s',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
    '..yYYYYYyy..',
  ],
  walk2: [
    '..yYyyyyyYs.',
    '.syYyyyyYys.',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
    '..yYYYYYy...',
  ],
  walk3: [
    '.syYyyyyYys.',
    '.ssyYyyyyYys',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
    '..yYYYYYyy..',
  ],
  walk4: [
    '..yYyyyyyYs.',
    '.syYyyyyYys.',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
    '..yYYYYYyy..',
  ],
  jump: [
    'syYyyyyYy...',
    '.syYyyyyYys.',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
    '..yYYYYYyy..',
  ],
  fall: [
    '...yYyyyyYys',
    '.syYyyyyYys.',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
    '..yYYYYYyy..',
  ],
  shoot: [
    '.syYyyyyYygg',
    '.syYyyyyYGy.',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
    '..yYYYYYyy..',
  ],
  shootUp: [
    '.syYyyyyYy.g',
    '.syYyyyyYy.g',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
    '..yYYYYYyy..',
  ],
  shootDown: [
    '.syYyyyyYys.',
    '.syYyyyyYys.',
    '.syYYYYYYy.g',
    '..yYYYYYy.g.',
    '..yYYYYYyy..',
  ],
  death: [
    's.yYyyyyYy.s',
    '.syYyyyyYys.',
    '.syYYYYYYys.',
    '..yYYYYYyy..',
    '..yYYYYYyy..',
  ],
};

// pernas grandes (7 linhas)
const LEGS_B = {
  stand: [
    '..bbbbbbb...',
    '..bbbbbbb...',
    '..bbB..Bbb..',
    '..bb....bb..',
    '..bb....bb..',
    '..ss....ss..',
    '.www....www.',
  ],
  walk1: [
    '..bbbbbbb...',
    '..bbbbbbb...',
    '..bbB..Bbb..',
    '.bb......bb.',
    '.bb......bb.',
    '.ss......ss.',
    'www......www',
  ],
  walk2: [
    '..bbbbbbb...',
    '..bbbbbbb...',
    '..bbBbbBb...',
    '...bbbb.....',
    '...bbbb.....',
    '...ssss.....',
    '..wwwww.....',
  ],
  walk3: [
    '..bbbbbbb...',
    '..bbbbbbb...',
    '..bbB..Bbb..',
    '..bb....bb..',
    '..bb......bb',
    '..ss......ss',
    '.www....www.',
  ],
  walk4: [
    '..bbbbbbb...',
    '..bbbbbbb...',
    '..bbBbbBb...',
    '.....bbbb...',
    '.....bbbb...',
    '.....ssss...',
    '.....wwwww..',
  ],
  tuck: [
    '..bbbbbbb...',
    '..bbbbbbb...',
    '..bbB..Bbb..',
    '..bb....bb..',
    '..ss....ss..',
    '.www....ww..',
  ],
};

function assemble(head, torso, legs) {
  return bake([...head, ...torso, ...legs], PPAL);
}

// sets montados uma única vez
const SET_SMALL = {};
const SET_BIG = {};
for (const pose of Object.keys(TORSO_S)) {
  SET_SMALL[pose] = assemble(HEAD, TORSO_S[pose], LEGS_S[pose === 'jump' ? 'tuck' : 'stand']);
}
for (const pose of Object.keys(TORSO_B)) {
  SET_BIG[pose] = assemble(HEAD, TORSO_B[pose], LEGS_B[pose === 'jump' ? 'tuck' : 'stand']);
}
// walk usa ciclo próprio de pernas
for (let i = 1; i <= 4; i++) {
  SET_SMALL['w' + i] = assemble(HEAD, TORSO_S['walk' + i], LEGS_S['walk' + i]);
  SET_BIG['w' + i] = assemble(HEAD, TORSO_B['walk' + i], LEGS_B['walk' + i]);
}

// ---------- itens ----------

const IPAL = {
  g: '#b8c0c8', l: '#8fe070', L: '#4faf3f', c: '#fff6c8', w: '#f4f4f4',
  m: '#4a9fff', M: '#2a5fb8', k: '#2a2a32', s: '#e84a2a', y: '#ffd23f',
  n: '#0a1a3a',
};

const SPR_ITEM = {
  // caipirinha 10x14: copo calhado com caipirosca, limao, pedras e canudo
  caipirinha: bake([
    '.....s....',
    '.....s....',
    '..llls....',
    '.wggggg...',
    '.wglLlg...',
    '.wgLlcg...',
    '.wglLlg...',
    '.wglLcg...',
    '.wgLlg....',
    '..wglg....',
    '..wggg....',
    '..wggg....',
    '.wwwwww...',
    '.wggggw...',
  ], IPAL),
  // celular 10x14: corpo, tela acesa com apps e botao home
  celular: bake([
    '..kkkkkk..',
    '..knnnnk..',
    '..knmmnk..',
    '..kncmck..',
    '..knmmnk..',
    '..knmcnk..',
    '..knnnnk..',
    '..kkkkkk..',
    '..kmmmmk..',
    '..kmyymk..',
    '..kmmmmk..',
    '..kkkkkk..',
    '..........',
    '..........',
  ], IPAL),
};

// ---------- explosão (10 frames procedurais, estilo Metal Slug) ----------
// Camadas: anel de choque expansivo, lobos de fogo branco→amarelo→laranja→
// vermelho, fumaça subindo nos frames finais e escombros escuros.

const EXPL_FRAMES = [];
for (let k = 0; k < 10; k++) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const rnd = seeded(k * 977 + 13);
  const cx = 32;
  const cy = 32;
  const grow = k / 9;
  const R = 9 + grow * 18;
  // anel de choque: cresce e apaga
  if (k < 6) {
    g.globalAlpha = 0.55 - k * 0.08;
    g.strokeStyle = '#fff6c8';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, R + 4 + k * 3.5, 0, Math.PI * 2);
    g.stroke();
    g.globalAlpha = 1;
  }
  // fumaça cinza subindo (segunda metade), atrás do fogo residual
  if (k >= 4) {
    const s = k - 3;
    g.globalAlpha = Math.max(0.08, 0.5 - s * 0.06);
    g.fillStyle = '#6a6068';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rnd() * 2;
      g.beginPath();
      g.arc(cx + Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.35 - s * 2.5, R * 0.4, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  // fireball: camadas externa→interna com lobos seeded (silhueta irregular)
  const layers = ['#e84a2a', '#ff7a3d', '#ffd23f', '#fff6c8'];
  const shrink = k >= 7 ? 1 - (k - 6) * 0.16 : 1;
  for (let L = 0; L < 4; L++) {
    const lr = R * (1 - L * 0.24) * shrink;
    if (lr <= 1) continue;
    g.fillStyle = layers[L];
    g.beginPath();
    g.arc(cx, cy, lr * 0.55, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + L * 0.7 + rnd() * 0.9;
      const d = lr * (0.45 + rnd() * 0.3);
      g.beginPath();
      g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85, lr * (0.35 + rnd() * 0.2), 0, Math.PI * 2);
      g.fill();
    }
  }
  // escombros escuros voando para fora
  g.fillStyle = '#3a3038';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rnd() * 1.5;
    const d = R + 4 + grow * 10 + rnd() * 6;
    g.fillRect(cx + Math.cos(a) * d - 1, cy + Math.sin(a) * d - 1 + grow * 4, 2, 2);
  }
  // flash branco de impacto no primeiro frame
  if (k === 0) {
    g.globalAlpha = 0.85;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(cx, cy, R * 0.9, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }
  EXPL_FRAMES.push(c);
}

const MUZZLE = bake([
  '.y.',
  'yyy',
  '.y.',
], { y: '#fff6c8' }, false);

// ---------- API de desenho ----------

// desenha frame centralizado em (cx, feetY), flip se dir=-1
function blit(ctx, img, cx, feetY, flip, sx = 1, sy = 1) {
  const w = img.width;
  const h = img.height;
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(feetY));
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -Math.floor(w / 2), -h + 1);
  ctx.restore();
}

const TRAIL_N = 4;
const trail = Array.from({ length: TRAIL_N }, () => ({ x: 0, y: 0, f: false, on: false }));
let trailI = 0;
let trailTick = 0;

export function drawPlayer(ctx, p, t) {
  if (p.invuln > 0 && Math.floor(t * 20) % 2 === 0) return; // blink
  const set = p.big ? SET_BIG : SET_SMALL;
  let pose;
  if (p.dead) pose = set.death;
  else if (p.aimT > 0) pose = p.aim === 'up' ? set.shootUp : p.aim === 'down' ? set.shootDown : set.shoot;
  else if (!p.onGround) pose = p.vy < 0 ? set.jump : set.fall;
  else if (Math.abs(p.vx) > 0.3) {
    const ph = Math.floor(p.frame / 6) % 4;
    pose = set['w' + (ph + 1)];
  } else {
    pose = Math.floor(t * 2) % 2 === 0 ? set.idle : set.w2;
  }
  let sx = 1, sy = 1;
  if (!p.dead && !p.onGround) {
    if (p.vy < -1) { sx = 0.92; sy = 1.08; } else if (p.vy > 3) { sx = 1.06; sy = 0.94; }
  }
  // afterimage estilo Metal Slug: ring buffer de 4 poses (zero alloc por frame)
  if (!p.dead && Math.abs(p.vx) > 2.4) {
    trailTick++;
    if (trailTick % 3 === 0) {
      const s = trail[trailI];
      s.x = p.x + p.w / 2; s.y = p.y + p.h; s.f = p.dir < 0; s.on = true;
      trailI = (trailI + 1) % TRAIL_N;
    }
    ctx.globalAlpha = 0.10;
    for (let i = 0; i < TRAIL_N; i++) {
      const s = trail[i];
      if (s.on) blit(ctx, pose, s.x, s.y, s.f);
    }
    ctx.globalAlpha = 1;
  }
  blit(ctx, pose, p.x + p.w / 2, p.y + p.h, p.dir < 0, sx, sy);
}

export function drawItem(ctx, it, t) {
  const img = SPR_ITEM[it.kind] || SPR_ITEM.caipirinha;
  const ix = Math.round(it.x + (it.w - img.width) / 2);
  const iy = Math.round(it.y + it.h - img.height) + (it.kind === 'caipirinha' ? Math.round(Math.sin(t * 4)) : 0);
  ctx.drawImage(img, ix, iy);
  if (it.kind === 'caipirinha') {
    // glint ocasional no canto do copo
    if (Math.sin(t * 3 + it.x * 0.7) > 0.85) {
      ctx.fillStyle = '#fff6c8';
      ctx.fillRect(ix + 4, iy + 1, 1, 1);
    }
  } else {
    // anel pulsante no power-up
    const a = 0.18 + Math.abs(Math.sin(t * 4)) * 0.14;
    ctx.strokeStyle = `rgba(255,246,200,${a.toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(ix - 2.5, iy - 2.5, img.width + 4, img.height + 4);
  }
}

export function drawBullet(ctx, b) {
  if (b.from === 'player') {
    // pinga: tracer branco com cauda amarelo-gradiente (rastro de projétil)
    const bx = Math.round(b.x);
    const by = Math.round(b.y);
    const d = b.vx > 0 ? -1 : 1;
    ctx.fillStyle = 'rgba(255,210,63,0.35)';
    ctx.fillRect(bx + d * 6, by + 1, 6, 1);
    ctx.fillStyle = 'rgba(255,210,63,0.65)';
    ctx.fillRect(bx + d * 3, by + 1, 3, 1);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(bx + (b.vx > 0 ? -1 : b.w - 1), by, 2, b.h);
    ctx.fillStyle = '#fff6c8';
    ctx.fillRect(bx + (b.vx > 0 ? b.w - 2 : 0), by, 2, b.h);
  } else if (b.kind === 'garrafa') {
    ctx.fillStyle = '#4faf3f';
    ctx.fillRect(Math.round(b.x), Math.round(b.y), 4, 5);
    ctx.fillStyle = '#8fe070';
    ctx.fillRect(Math.round(b.x) + 1, Math.round(b.y), 1, 5);
  } else {
    // rolha
    ctx.fillStyle = '#c8a06a';
    ctx.fillRect(Math.round(b.x), Math.round(b.y), 4, 4);
    ctx.fillStyle = '#8a6a3f';
    ctx.fillRect(Math.round(b.x), Math.round(b.y) + 3, 4, 1);
  }
}

export function drawExplosion(ctx, x, y, frame, scale = 2) {
  const img = EXPL_FRAMES[Math.max(0, Math.min(EXPL_FRAMES.length - 1, frame))];
  // upscale pixelado (sem smoothing) para impacto estilo Metal Slug
  const s = 64 * scale;
  ctx.drawImage(img, Math.round(x - s / 2), Math.round(y - s / 2), s, s);
}

export function drawMuzzle(ctx, x, y, dir) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (dir < 0) ctx.scale(-1, 1);
  ctx.drawImage(MUZZLE, 0, -1);
  ctx.restore();
}
// ---------- inimigos ----------

const EPAL = {
  s: '#f2c49b', S: '#d99a6c', e: '#1c1c24',
  r: '#e84a2a', R: '#b83218',      // camisa vermelha (arrastao)
  g: '#3fa04a', G: '#2a7a34',      // camisa verde (pivete)
  b: '#2a2a32', B: '#1a1a22',      // escuro
  w: '#f4f4f4', k: '#2a2a32',
  m: '#8a8a92', M: '#5a5a62',
  y: '#ffd23f', Y: '#e0a91d',
  p: '#c86a9a', P: '#a04a78',
  o: '#8a5a30',                    // moto/couro
};

const SPR_ENEMY = {
  bola: [
    bake([
      '...wwww...',
      '..wwwwww..',
      '.wwbwwbww.',
      'wwbwwwwbww',
      'wwwwwwwwww',
      '.wwbwwbww.',
      '..wwwwww..',
      '...wwww...',
    ], EPAL),
    bake([
      '...wwww...',
      '..wbwwbw..',
      '.wwwwwwww.',
      'wbwwwwwwbw',
      'wwwwbbwwww',
      '.wwwwwwww.',
      '..wbwwbw..',
      '...wwww...',
    ], EPAL),
  ],
  arrastao: [
    bake([
      '..RRRRRR..',
      '..ssssss..',
      '..seesses.',
      '..ssSSss..',
      '.rrrrrrrr.',
      '.srrrrrrs.',
      '.s.rrrr.s.',
      '...bbbb...',
      '...bbbb...',
      '..bb..bb..',
      '..ss..ss..',
      '.ww....ww.',
    ], EPAL),
    bake([
      '..RRRRRR..',
      '..ssssss..',
      '..seesses.',
      '..ssSSss..',
      '.rrrrrrrr.',
      'ss.rrrr.ss',
      '...rrrr...',
      '...bbbb...',
      '...bbbb...',
      '..bb...bb.',
      '.ss.....ss',
      'ww.......w',
    ], EPAL),
  ],
  pivete: [
    bake([
      '..gggggg..',
      '..ssssss..',
      '..seesses.',
      '..ssSSss..',
      '.GGggggGG.',
      '.GggggggG.',
      '.G.gggg.G.',
      '...bbbb...',
      '...bbbb...',
      '..bb..bb..',
      '..ss..ss..',
      '.ww....ww.',
    ], EPAL),
    bake([
      '..gggggg..',
      '..ssssss..',
      '..seesses.',
      '..ssSSss..',
      '.GGggggGGg',
      '.GggggggG.',
      '.G.gggg.G.',
      '...bbbb...',
      '...bbbb...',
      '..bb..bb..',
      '..ss..ss..',
      '.ww....ww.',
    ], EPAL),
  ],
  pipa: [
    bake([
      '......y......',
      '.....yry.....',
      '....yrpoy....',
      '...yrpppoy...',
      '....yrpoy....',
      '.....ypy.....',
      '......y......',
      '......p......',
      '.....p.......',
      '......p......',
    ], EPAL),
    bake([
      '......y......',
      '.....yry.....',
      '....yrpoy....',
      '...yrpppoy...',
      '....yrpoy....',
      '.....ypy.....',
      '......y......',
      '......p......',
      '.......p.....',
      '......p......',
    ], EPAL),
  ],
  motoqueiro: [
    bake([
      '.......ss.......',
      '......seess.....',
      '......ssss......',
      '.....bbbbbb.....',
      '....bbbbbbbb....',
      '.mm.mmmmmmm..oo.',
      'mMMMMMMMMMMmMMMM',
      'mMMkkkkkkkMMkMMk',
      '.kk.....kk.kk.k.',
    ], EPAL),
    bake([
      '.......ss.......',
      '......seess.....',
      '......ssss......',
      '.....bbbbbb.....',
      '....bbbbbbbb....',
      '.oo.mmmmmmm..mm.',
      'MMMMMMMMMMMMMmmM',
      'kMMkkkkkkkMMkMMk',
      '.k.....kk..kk...',
    ], EPAL),
  ],
};

// Boss procedural (40x52, pés ancorados): terno branco, óculos escuro,
// charuto, garrafa de champanhe. Frames: bob idle + passo.
function drawBoss(ctx, e, t) {
  const cx = Math.round(e.x + e.w / 2);
  const feet = Math.round(e.y + e.h);
  const hurt = e.hurtTimer > 0;
  if (hurt && Math.floor(t * 24) % 2 === 0) return;
  const step = Math.floor(e.frame / 12) % 2;
  const bob = step;
  ctx.save();
  ctx.translate(cx, feet);
  if (e.dir < 0) ctx.scale(-1, 1);
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  // pernas
  R(-8, -14 + bob, 6, 14 - bob, '#f0f0f0');
  R(2, -14, 6, 14, '#e2e2e2');
  R(6, -14, 2, 14, '#c8c8c8'); // sombra da perna direita (volume)
  R(-9, -3, 8, 3, '#2a2a32');
  R(1, -3, 8, 3, '#2a2a32');
  // torso terno
  R(-11, -34 + bob, 22, 21, '#f4f4f4');
  R(-11, -34 + bob, 4, 21, '#dcdcdc');
  R(9, -34 + bob, 2, 21, '#dcdcdc'); // sombra do ombro direito
  R(-6, -35 + bob, 12, 1, '#c88a5c'); // sombra do queixo
  R(-3, -34 + bob, 2, 21, '#1a1a22'); // gravata
  R(-2, -32 + bob, 4, 8, '#ffd23f'); // distintivo? nao: lenço
  // braço com garrafa (aponta pro player)
  R(9, -32 + bob, 8, 4, '#f4f4f4');
  R(15, -36 + bob, 5, 10, '#2a7a34');
  R(16, -40 + bob, 3, 5, '#2a7a34');
  R(16, -41 + bob, 3, 2, '#ffd23f');
  // cabeça
  R(-7, -48 + bob, 14, 14, '#d99a6c');
  R(4, -44 + bob, 3, 10, '#c88a5c'); // sombra lateral da cabeça
  R(-7, -48 + bob, 14, 4, '#3a2a1a'); // cabelo
  R(-7, -43 + bob, 14, 3, '#1a1a22'); // óculos
  R(-4, -37 + bob, 8, 2, '#5a3a2a'); // bigode
  R(4, -35 + bob, 4, 2, '#e84a2a'); // charuto
  // corrente de ouro
  R(-6, -33 + bob, 12, 2, '#ffd23f');
  ctx.restore();
  // fumaça do charuto: 3 puffes subindo com alpha decrescente
  for (let k = 0; k < 3; k++) {
    const ph = ((t * 8 + k * 6) % 16) / 16;
    ctx.globalAlpha = (1 - ph) * 0.35;
    ctx.fillStyle = '#c8c8d0';
    ctx.fillRect(cx + (e.dir < 0 ? -8 : 7) + Math.round(Math.sin(t * 2 + k) * 2), feet - 36 - Math.round(ph * 14), 2, 2);
  }
  ctx.globalAlpha = 1;
  // barra de HP
  const bw = 36;
  const bx = Math.round(cx - bw / 2);
  const by = feet - 58;
  ctx.fillStyle = '#141018';
  ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
  ctx.fillStyle = '#5a1a1a';
  ctx.fillRect(bx, by, bw, 3);
  ctx.fillStyle = '#e84a2a';
  ctx.fillRect(bx, by, Math.round((bw * e.hp) / 6), 3);
}

export function drawEnemy(ctx, e, t) {
  if (e.type === 'bicheiro') {
    drawBoss(ctx, e, t);
    return;
  }
  const frames = SPR_ENEMY[e.type];
  if (!frames) return;
  let img = frames[0];
  if (e.state === 'dead') {
    // tomba e desce (estilo MS)
    ctx.save();
    ctx.translate(Math.round(e.x + e.w / 2), Math.round(e.y + e.h));
    ctx.globalAlpha = Math.max(0, 1 - e.deadTimer / 22);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(frames[0], -Math.floor(frames[0].width / 2), -frames[0].height + 1);
    ctx.restore();
    return;
  }
  if (e.type === 'bola') img = frames[Math.floor(e.frame / 8) % 2];
  else if (e.type === 'arrastao' || e.type === 'pivete') img = frames[Math.floor(e.frame / 10) % 2];
  else if (e.type === 'pipa') img = frames[Math.floor(e.frame / 15) % 2];
  else if (e.type === 'motoqueiro') img = frames[Math.floor(e.frame / 4) % 2];
  // squash & stretch + lean (transform barato, sem alocação por frame)
  let sx = 1, sy = 1, rot = 0;
  if (e.type === 'bola' && e.onGround) {
    const ph = Math.abs(Math.sin(e.frame * 0.18));
    sy = 0.86 + ph * 0.14;
    sx = 2 - sy;
  }
  if (e.type === 'motoqueiro') rot = Math.sin(e.frame * 0.3) * 0.05 + (e.dir > 0 ? -0.04 : 0.04);
  if (e.type === 'arrastao' || e.type === 'pivete') rot = e.dir * Math.min(0.1, Math.abs(e.vx) * 0.05);
  const fcx = Math.round(e.x + e.w / 2), fcy = Math.round(e.y + e.h + 1);
  if (sx !== 1 || sy !== 1 || rot !== 0) {
    ctx.save();
    ctx.translate(fcx, fcy);
    if (rot) ctx.rotate(rot);
    ctx.scale(sx, sy);
    ctx.translate(-fcx, -fcy);
    blit(ctx, img, fcx, fcy, e.dir < 0);
    ctx.restore();
  } else {
    blit(ctx, img, fcx, fcy, e.dir < 0);
  }
}

// ---------- camada midground (parallax 0.75, props seeded por célula) ----------
export function drawDeco(ctx, camX, theme, t) {
  const par = Math.round(camX * 0.75);
  const cell = 96;
  const i0 = Math.floor(par / cell) - 1;
  const i1 = Math.floor((par + VIEW_W) / cell) + 1;
  const base = 440;
  const seed0 = theme === 'copacabana' ? 11 : theme === 'morro' ? 22 : 33;
  for (let i = i0; i <= i1; i++) {
    const rnd = seeded((i * 2654435761 + seed0) >>> 0);
    if (rnd() < (theme === 'copacabana' ? 0.16 : 0.3)) continue;
    const x = i * cell - par + Math.floor(rnd() * 48);
    const kind = Math.floor(rnd() * (theme === 'copacabana' ? 7 : 3));
    const v = rnd();
    if (theme === 'copacabana') {
      if (kind === 0) {
        // carrinho de baciana: balcão listrado + guarda-sol
        ctx.fillStyle = '#8a6a40';
        ctx.fillRect(x, base - 10, 22, 10);
        ctx.fillStyle = '#f4f4f4';
        ctx.fillRect(x + 1, base - 8, 20, 5);
        ctx.fillStyle = '#e84a2a';
        for (let s = 0; s < 20; s += 5) ctx.fillRect(x + 1 + s, base - 8, 2, 5);
        ctx.fillStyle = '#2a3038';
        ctx.fillRect(x + 11, base - 30, 1, 20);
        ctx.fillStyle = v < 0.5 ? '#e84a2a' : '#4a9fff';
        ctx.fillRect(x + 3, base - 34, 17, 4);
        ctx.fillStyle = '#f4f4f4';
        ctx.fillRect(x + 7, base - 34, 3, 4);
      } else if (kind === 1) {
        // poste de luz com cabeça acesa
        ctx.fillStyle = '#2a3038';
        ctx.fillRect(x, base - 30, 2, 30);
        ctx.fillRect(x, base - 30, 8, 2);
        ctx.fillStyle = '#ffe9a8';
        ctx.fillRect(x + 6, base - 28, 3, 2);
      } else if (kind === 2) {
        // banco de praça
        ctx.fillStyle = '#8a5a30';
        ctx.fillRect(x, base - 6, 18, 2);
        ctx.fillRect(x, base - 12, 18, 2);
        ctx.fillStyle = '#4a3018';
        ctx.fillRect(x + 1, base - 4, 2, 4);
        ctx.fillRect(x + 15, base - 4, 2, 4);
      }
      if (v > 0.78) {
        // cachorro na areia: cauda abanando, mancha marrom
        const ddx = x + 34;
        ctx.fillStyle = '#f4f4f4';
        ctx.fillRect(ddx, base - 5, 7, 3);
        ctx.fillRect(ddx + 6, base - 8, 3, 3);
        ctx.fillRect(ddx + 6, base - 9, 1, 1);
        ctx.fillRect(ddx + 1, base - 2, 1, 2);
        ctx.fillRect(ddx + 5, base - 2, 1, 2);
        const wag = Math.sin(t * 7 + i) > 0 ? 1 : 0;
        ctx.fillRect(ddx - 2, base - 6 - wag, 2, 1);
        ctx.fillStyle = '#8a5a30';
        ctx.fillRect(ddx + 2, base - 5, 2, 2);
      }
      if (kind === 3) {
        // par de espreguiçadeiras com toalha colorida na areia
        ctx.fillStyle = '#d8d2c4';
        ctx.fillRect(x, base - 4, 10, 2);
        ctx.fillRect(x, base - 8, 3, 4);
        ctx.fillStyle = '#e84a2a';
        ctx.fillRect(x + 1, base - 7, 2, 3);
        ctx.fillRect(x + 14, base - 4, 10, 2);
        ctx.fillRect(x + 14, base - 8, 3, 4);
        ctx.fillStyle = '#4a9fff';
        ctx.fillRect(x + 15, base - 7, 2, 3);
        ctx.fillStyle = '#8a6a40';
        ctx.fillRect(x + 1, base - 2, 1, 2);
        ctx.fillRect(x + 8, base - 2, 1, 2);
        ctx.fillRect(x + 15, base - 2, 1, 2);
        ctx.fillRect(x + 22, base - 2, 1, 2);
      } else if (kind === 4) {
        // boia salva-vidas em poste: anel branco/vermelho
        ctx.fillStyle = '#2a3038';
        ctx.fillRect(x + 3, base - 14, 1, 14);
        ctx.fillStyle = '#f4f4f4';
        ctx.fillRect(x, base - 14, 7, 7);
        ctx.fillStyle = '#e84a2a';
        ctx.fillRect(x, base - 14, 2, 2);
        ctx.fillRect(x + 5, base - 14, 2, 2);
        ctx.fillRect(x, base - 9, 2, 2);
        ctx.fillRect(x + 5, base - 9, 2, 2);
        ctx.fillStyle = '#d8d2c4';
        ctx.fillRect(x + 2, base - 12, 3, 3);
      } else if (kind === 5) {
        // churrasqueira de praia: carrinho + fumaça subindo (smoke estilo MS4)
        ctx.fillStyle = '#3a3f4a';
        ctx.fillRect(x, base - 6, 9, 4);
        ctx.fillStyle = '#5a606a';
        ctx.fillRect(x, base - 7, 9, 1);
        ctx.fillStyle = '#1a1a22';
        ctx.fillRect(x + 1, base - 2, 1, 2);
        ctx.fillRect(x + 7, base - 2, 1, 2);
        ctx.fillStyle = '#8a8a8a';
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.45 + i / 3) % 1;
          ctx.globalAlpha = (1 - p) * 0.35;
          const sz = 2 + Math.round(p * 2);
          ctx.fillRect(x + 3 + Math.round(Math.sin(p * 6 + i) * 2), base - 8 - Math.round(p * 16), sz, sz);
        }
        ctx.globalAlpha = 1;
      } else if (kind === 6) {
        // lixo ecológico + placa sanduíche de quiosque
        ctx.fillStyle = '#3f6f4f';
        ctx.fillRect(x, base - 7, 6, 7);
        ctx.fillStyle = '#2a4a34';
        ctx.fillRect(x - 1, base - 8, 8, 1);
        ctx.fillStyle = '#ffd23f';
        ctx.fillRect(x + 1, base - 5, 4, 2);
        ctx.fillStyle = '#8a5a34';
        ctx.fillRect(x + 9, base - 8, 5, 8);
        ctx.fillStyle = '#f4f4f4';
        ctx.fillRect(x + 10, base - 6, 3, 4);
      }
      if (v > 0.5 && v < 0.62) {
        // gato silhueta na calçada: cauda chicoteando
        const ccx = x + 52;
        ctx.fillStyle = '#2a2a34';
        ctx.fillRect(ccx, base - 4, 6, 2);
        ctx.fillRect(ccx + 5, base - 6, 2, 2);
        ctx.fillRect(ccx + 6, base - 7, 1, 1);
        ctx.fillRect(ccx + 1, base - 2, 1, 2);
        ctx.fillRect(ccx + 4, base - 2, 1, 2);
        const flick = Math.sin(t * 3 + i * 2) > 0.5 ? 1 : 0;
        ctx.fillRect(ccx - 1, base - 4 - flick, 1, 3);
      }
    } else if (theme === 'morro') {
      if (kind === 0) {
        // vendedor com cesta de frutas
        ctx.fillStyle = '#c07a4a';
        ctx.fillRect(x, base - 9, 12, 9);
        ctx.fillStyle = '#e0b080';
        ctx.fillRect(x + 2, base - 12, 8, 3);
        ctx.fillStyle = '#8a6a40';
        ctx.fillRect(x + 14, base - 7, 8, 7);
        ctx.fillStyle = '#ffd23f';
        ctx.fillRect(x + 15, base - 6, 6, 2);
      } else if (kind === 1) {
        // tablado de basquete de concreto
        ctx.fillStyle = '#2a3038';
        ctx.fillRect(x + 6, base - 26, 2, 26);
        ctx.fillStyle = '#f4f4f4';
        ctx.fillRect(x, base - 30, 10, 7);
        ctx.fillStyle = '#e84a2a';
        ctx.fillRect(x + 3, base - 24, 5, 1);
      } else {
        // hidrante
        ctx.fillStyle = '#c03a2a';
        ctx.fillRect(x + 2, base - 8, 4, 8);
        ctx.fillRect(x, base - 6, 8, 2);
        ctx.fillStyle = '#8a2a1a';
        ctx.fillRect(x + 2, base - 9, 4, 1);
      }
    } else {
      if (kind === 0) {
        // stack de caixa de som; cones pulsam com a batida
        const pulse = 1 + Math.sin(t * 5 + i) * 0.18;
        ctx.fillStyle = '#1a1a22';
        ctx.fillRect(x, base - 22, 14, 22);
        ctx.fillStyle = '#3a3a4a';
        ctx.fillRect(x + 2, base - 20, 10, 8);
        ctx.fillRect(x + 2, base - 10, 10, 8);
        ctx.fillStyle = '#8fe070';
        const r = Math.max(1, Math.round(2 * pulse));
        ctx.beginPath();
        ctx.arc(x + 7, base - 16, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + 7, base - 6, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 1) {
        // surdo no ombro
        ctx.fillStyle = '#8a2a1a';
        ctx.fillRect(x, base - 10, 12, 10);
        ctx.fillStyle = '#f4f4f4';
        ctx.fillRect(x, base - 11, 12, 2);
        ctx.fillStyle = '#ffd23f';
        ctx.fillRect(x + 12 + Math.round(Math.sin(t * 4 + i) * 2), base - 8, 4, 1);
      } else {
        // bandeirinha na ponta de lança
        ctx.fillStyle = '#2a3038';
        ctx.fillRect(x, base - 24, 1, 24);
        const wv = Math.round(Math.sin(t * 3 + i) * 1.5);
        ctx.fillStyle = v < 0.5 ? '#8fe070' : '#ffd23f';
        ctx.fillRect(x + 1, base - 24 + wv, 8, 5);
      }
    }
  }
}

// ---------- tiles ----------

const TT = {
  copacabana: { top: '#e8d4a0', hi: '#f7e7bc', body: '#d4b978', lo: '#b89858', spec: '#a8884a' },
  morro: { top: '#c07a42', hi: '#d89058', body: '#8a5a30', lo: '#6a4020', spec: '#5a3618' },
  sambodromo: { top: '#7a6a8c', hi: '#9a8aa8', body: '#4e4060', lo: '#3a2e4a', spec: '#2a2038' },
};

// edges: bitmask de faces expostas (1=cima 2=esq 3=dir 4=baixo) — sem vizinho
// só então o tile desenha borda luminosa/sombra; interior vira massa sólida.
const GRAFFITI = ['#e84a2a', '#4a9fff', '#8fe070', '#ffd23f'];
const SWIM_SKIN = ['#c86a3a', '#8a5a30', '#e0a068'];
const SWIM_CAP = '#ffd23f';
export function drawTile(ctx, ch, x, y, theme, t, edges = 15) {
  const th = TT[theme] || TT.copacabana;
  if (ch === '#') {
    const rnd = seeded((x * 73 + y * 131 + 7) >>> 0);
    ctx.fillStyle = th.body;
    ctx.fillRect(x, y, TILE, TILE);
    // granulado interno (textura de solo estilo Metal Slug)
    ctx.fillStyle = th.lo;
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(x + 1 + Math.floor(rnd() * 13), y + 4 + Math.floor(rnd() * 10), 2, 1);
    }
    ctx.fillStyle = th.spec;
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(x + 1 + Math.floor(rnd() * 14), y + 5 + Math.floor(rnd() * 9), 1, 1);
    }
    // bisel fino: sombra de 1px na base e na direita (leitura de volume, bordas finas)
    ctx.fillStyle = th.lo;
    ctx.fillRect(x, y + TILE - 1, TILE, 1);
    ctx.fillRect(x + TILE - 1, y + 3, 1, TILE - 3);
    if (edges & 1) {
      // topo exposto: faixa clara com brilho e pedrinhas
      ctx.fillStyle = th.top;
      ctx.fillRect(x, y, TILE, 3);
      ctx.fillStyle = th.hi;
      ctx.fillRect(x, y, TILE, 1);
      ctx.fillStyle = th.spec;
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(x + Math.floor(rnd() * 14), y + 1 + Math.floor(rnd() * 2), 1, 1);
      }
      // Sambódromo = avenida asfaltada: faixa branca tracejada no topo
      if (theme === 'sambodromo') {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(x + 4, y + 1, 3, 1);
        ctx.fillRect(x + 11, y + 1, 3, 1);
        // brilho molhado da avenida: luz fria deslizando no ritmo da festa
        ctx.fillStyle = 'rgba(170,140,255,0.10)';
        for (let s = 0; s < TILE; s += 4) {
          const sy = y + 3 + Math.round(Math.sin((x + s) * 0.08 - t * 2) * 1.5);
          ctx.fillRect(x + s, sy, 3, 1);
        }
      }
      if (theme === 'copacabana') {
        // calçada portuguesa ondulada: fase vem do x mundial p/ continuidade
        ctx.fillStyle = 'rgba(30,34,44,0.45)';
        for (let s = 0; s < TILE; s += 2) {
          ctx.fillRect(x + s, y + 4 + Math.round(Math.sin((x + s) * 0.12) * 1.5), 2, 1);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        for (let s = 0; s < TILE; s += 2) {
          ctx.fillRect(x + s, y + 6 + Math.round(Math.sin((x + s) * 0.12 + 3.14) * 1.5), 2, 1);
        }
        // micro-clutter da areia: conchilha, estrela-do-mar, pegadas, faixa molhada
        const cr = rnd();
        if (cr < 0.10) {
          // capim-duna balançando ao vento (animado por tile)
          const gx0 = x + 3 + Math.floor(rnd() * 10);
          ctx.fillStyle = '#8fae60';
          for (let b = 0; b < 3; b++) {
            const sw = Math.round(Math.sin(t * 2.2 + gx0 * 0.35 + b) * 1.5);
            ctx.fillRect(gx0 + b, y - 3, 1, 3);
            ctx.fillRect(gx0 + b + sw, y - 4, 1, 1);
          }
        } else if (cr < 0.28) {
          const sx0 = x + 2 + Math.floor(rnd() * 11);
          const sy0 = y + 1 + Math.floor(rnd() * 2);
          ctx.fillStyle = '#fff2cc';
          ctx.fillRect(sx0, sy0, 2, 1);
          ctx.fillStyle = 'rgba(140,110,60,0.4)';
          ctx.fillRect(sx0, sy0 + 1, 2, 1);
        } else if (cr < 0.38) {
          const sx0 = x + 4 + Math.floor(rnd() * 8);
          const sy0 = y + 1 + Math.floor(rnd() * 2);
          ctx.fillStyle = '#e8703a';
          ctx.fillRect(sx0, sy0, 3, 1);
          ctx.fillRect(sx0 + 1, sy0 - 1, 1, 3);
        } else if (cr < 0.62) {
          const sx0 = x + 2 + Math.floor(rnd() * 8);
          const sy0 = y + 1 + Math.floor(rnd() * 2);
          ctx.fillStyle = 'rgba(140,110,60,0.30)';
          ctx.fillRect(sx0, sy0, 1, 2);
          ctx.fillRect(sx0 + 3, sy0 + 1, 1, 2);
        } else if (cr < 0.78) {
          ctx.fillStyle = 'rgba(150,115,65,0.22)';
          ctx.fillRect(x + Math.floor(rnd() * 6), y, 6 + Math.floor(rnd() * 8), 1);
        } else if (cr < 0.84) {
          // rachadura na calçada portuguesa
          const kx0 = x + 3 + Math.floor(rnd() * 9);
          ctx.fillStyle = 'rgba(20,24,32,0.35)';
          ctx.fillRect(kx0, y + 2, 1, 2);
          ctx.fillRect(kx0 + 1, y + 4, 1, 2);
          ctx.fillRect(kx0, y + 6, 1, 2);
          ctx.fillRect(kx0 + 2, y + 5, 1, 1);
        } else if (cr < 0.88) {
          // castelo de areia com balde
          const sx0 = x + 3 + Math.floor(rnd() * 8);
          const sy0 = y + 1;
          ctx.fillStyle = '#f7e7bc';
          ctx.fillRect(sx0, sy0, 3, 2);
          ctx.fillRect(sx0 + 1, sy0 - 1, 1, 1);
          ctx.fillStyle = 'rgba(140,110,60,0.4)';
          ctx.fillRect(sx0, sy0 + 2, 3, 1);
          ctx.fillStyle = '#e84a2a';
          ctx.fillRect(sx0 + 5, sy0 + 1, 2, 2);
        }
      }
      if (theme === 'morro') {
        // brilho molhado da garoa: linha fria no topo + escorrido descendo
        ctx.fillStyle = 'rgba(190,215,255,0.16)';
        ctx.fillRect(x, y, TILE, 1);
        ctx.fillStyle = 'rgba(220,240,255,0.10)';
        ctx.fillRect(x + 2, y + 1, 5, 1);
        // relâmpago: o chão molhado espelha o flash como uma linha fria
        if (t % 13 < 0.12) {
          ctx.fillStyle = 'rgba(230,242,255,0.45)';
          ctx.fillRect(x, y, TILE, 1);
        }
        const dr = Math.floor((t * 24 + x * 0.7) % 16);
        ctx.fillStyle = 'rgba(200,225,255,0.22)';
        ctx.fillRect(x + 3 + (dr % 10), y + 3 + Math.min(10, dr >> 2), 1, 2);
        // as luzes quentes do morro se espelham no chão molhado
        ctx.fillStyle = 'rgba(255,210,63,0.10)';
        for (let i = 0; i < 2; i++) {
          ctx.fillRect(x + 1 + Math.floor(rnd() * 14), y + 3, 1, 3 + Math.floor(rnd() * 4));
        }
      }
    }
    if (theme === 'morro' && rnd() > 0.82) {
      // grafite da vertente: marca colorida com escorrido
      ctx.fillStyle = GRAFFITI[Math.floor(rnd() * 4)];
      const gx = x + 3 + Math.floor(rnd() * 9);
      const gy = y + 5 + Math.floor(rnd() * 6);
      ctx.fillRect(gx, gy, 2, 2);
      ctx.fillRect(gx + 1, gy + 2, 1, 2);
    }
    if (edges & 2) {
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(x, y, 1, TILE);
    }
    if (edges & 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(x + TILE - 1, y, 1, TILE);
    }
    if (edges & 8) {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(x, y + TILE - 2, TILE, 2);
    }
    // rachadura ocasional descendo do topo
    if (rnd() < 0.3) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      const cx0 = x + 3 + Math.floor(rnd() * 9);
      ctx.fillRect(cx0, y + 3, 1, 5);
      ctx.fillRect(cx0 + 1, y + 8, 1, 4);
    }
    return;
  }
  if (ch === 'B') {
    const rnd = seeded((x * 41 + y * 97 + 3) >>> 0);
    ctx.fillStyle = '#c06a3a';
    ctx.fillRect(x, y, TILE, TILE);
    // tijolos com tom variado e junta clara no topo de cada fiada
    ctx.fillStyle = '#8a4222';
    ctx.fillRect(x, y + 5, TILE, 1);
    ctx.fillRect(x, y + 10, TILE, 1);
    ctx.fillRect(x, y + 15, TILE, 1);
    ctx.fillRect(x + 5, y, 1, 5);
    ctx.fillRect(x + 11, y + 5, 1, 5);
    ctx.fillRect(x + 5, y + 10, 1, 5);
    ctx.fillStyle = '#a8562c';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(x + Math.floor(rnd() * 14), y + Math.floor(rnd() * 15), 2, 1);
    }
    ctx.fillStyle = '#e08a52';
    ctx.fillRect(x, y, TILE, 1);
    if ((edges & 1) === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, y, TILE, 1);
    }
    return;
  }
  if (ch === '?') {
    const pulse = Math.sin(t * 6) > 0;
    ctx.fillStyle = pulse ? '#ffd23f' : '#e0a91d';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = '#8a5a10';
    ctx.fillRect(x, y, TILE, 1);
    ctx.fillRect(x, y + 15, TILE, 1);
    ctx.fillRect(x, y, 1, TILE);
    ctx.fillRect(x + 15, y, 1, TILE);
    ctx.fillStyle = '#7a3a10';
    ctx.fillRect(x + 6, y + 4, 4, 2);
    ctx.fillRect(x + 8, y + 6, 2, 2);
    ctx.fillRect(x + 7, y + 9, 2, 2);
    if (pulse) {
      ctx.fillStyle = '#fff6c8';
      ctx.fillRect(x + 2, y + 2, 2, 1);
    }
    return;
  }
  if (ch === 'X') {
    ctx.fillStyle = '#8a7a5a';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = '#6a5a40';
    ctx.fillRect(x, y, TILE, 1);
    ctx.fillRect(x, y + 15, TILE, 1);
    ctx.fillRect(x, y, 1, TILE);
    ctx.fillRect(x + 15, y, 1, TILE);
    return;
  }
  if (ch === '-') {
    ctx.fillStyle = '#d8b070';
    ctx.fillRect(x, y, TILE, 2);
    ctx.fillStyle = '#8a6a3f';
    ctx.fillRect(x, y + 2, TILE, 1);
    ctx.fillRect(x + 2, y + 3, 2, 2);
    ctx.fillRect(x + 12, y + 3, 2, 2);
    return;
  }
  if (ch === '^') {
    ctx.fillStyle = '#8a8a92';
    for (const ox of [1, 9]) {
      ctx.fillRect(x + ox + 2, y + 6, 2, 2);
      ctx.fillRect(x + ox + 1, y + 8, 4, 2);
      ctx.fillRect(x + ox, y + 10, 6, 6);
    }
    ctx.fillStyle = '#5a5a62';
    ctx.fillRect(x, y + 14, TILE, 2);
    return;
  }
  if (ch === 'C') {
    const bob = Math.round(Math.sin(t * 4 + x * 0.3));
    ctx.fillStyle = '#fff6c8';
    ctx.fillRect(x + 5, y + 4 + bob, 6, 8);
    ctx.fillStyle = '#8fe070';
    ctx.fillRect(x + 4, y + 3 + bob, 3, 3);
    ctx.fillStyle = '#e84a2a';
    ctx.fillRect(x + 9, y + 1 + bob, 1, 4);
    return;
  }
  if (ch === 'G') {
    ctx.fillStyle = '#8a8a92';
    ctx.fillRect(x + 7, y, 2, TILE);
    const wave = Math.round(Math.sin(t * 5 + y * 0.2));
    ctx.fillStyle = '#1d9e57';
    ctx.fillRect(x + 1, y + 1 + wave, 6, 3);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(x - 1 + wave, y + 4 + wave, 4, 3);
    ctx.fillStyle = '#e84a2a';
    ctx.fillRect(x + 1, y + 7 - wave, 5, 2);
    return;
  }
}

// ---------- backdrops ----------

const W2 = VIEW_W * 2;
// wrap horizontal para atores do plano do mar (parallax 0.4); off desloca a janela
const wrapX = (v, span, off) => Math.round((((v % span) + span) % span) - off);

const SKY = {
  copacabana: ['#6ab8e8', '#c8ecfa'],
  morro: ['#3a4a8a', '#f0a060'],
  sambodromo: ['#150c30', '#3a2058'],
};

function getBG(theme) {
  if (bgCache.has(theme)) return bgCache.get(theme);
  const sky = document.createElement('canvas');
  sky.width = VIEW_W;
  sky.height = VIEW_H;
  const g = sky.getContext('2d');
  const [c0, c1] = SKY[theme] || SKY.copacabana;
  const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, c0);
  grad.addColorStop(1, c1);
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW_W, VIEW_H);

  // camada distante (parallax 0.15): silhuetas neblinosas p/ profundidade
  const far = document.createElement('canvas');
  far.width = W2;
  far.height = VIEW_H;
  const fg = far.getContext('2d');
  const frnd = seeded(theme === 'morro' ? 44 : theme === 'sambodromo' ? 55 : 66);
  if (theme === 'copacabana') {
    // Pão de Açúcar: domo maior + pico gêmeo colado pela sela (selo carioca nebuloso)
    fg.fillStyle = 'rgba(96,116,152,0.30)';
    fg.beginPath(); fg.arc(120, 352, 62, Math.PI, 0); fg.fill();
    fg.beginPath(); fg.arc(186, 352, 40, Math.PI, 0); fg.fill();
    fg.fillRect(120, 322, 66, 30);
    fg.beginPath(); fg.arc(480, 356, 70, Math.PI, 0); fg.fill();
    fg.fillStyle = 'rgba(255,255,255,0.10)';
    fg.fillRect(0, 336, W2, 20);
  } else if (theme === 'morro') {
    fg.fillStyle = 'rgba(38,48,88,0.42)';
    fg.beginPath(); fg.moveTo(0, 330);
    for (let x = 0; x <= W2; x += 16) {
      fg.lineTo(x, 300 - Math.round(Math.sin(x * 0.013) * 26 + Math.sin(x * 0.041) * 8));
    }
    fg.lineTo(W2, VIEW_H); fg.lineTo(0, VIEW_H); fg.fill();
    fg.fillStyle = 'rgba(255,210,63,0.35)';
    for (let i = 0; i < 40; i++) {
      fg.fillRect(Math.floor(frnd() * W2), 292 + Math.floor(frnd() * 36), 1, 1);
    }
  } else {
    for (let x = 0; x < W2; ) {
      const bw = 18 + Math.floor(frnd() * 30);
      const bh = 36 + Math.floor(frnd() * 60);
      fg.fillStyle = 'rgba(26,18,54,0.50)';
      fg.fillRect(x, 340 - bh, bw, bh);
      if (frnd() < 0.5) {
        fg.fillStyle = 'rgba(255,210,63,0.30)';
        fg.fillRect(x + 3, 340 - bh + 4, 2, 2);
      }
      x += bw + 4 + Math.floor(frnd() * 10);
    }
  }

  const feat = document.createElement('canvas');
  feat.width = W2;
  feat.height = VIEW_H;
  const f = feat.getContext('2d');
  const rnd = seeded(theme.length * 131 + 42);

  if (theme === 'copacabana') {
    // sol com glow
    g.fillStyle = 'rgba(255,246,200,0.35)';
    g.beginPath();
    g.arc(380, 52, 26, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff6c8';
    g.beginPath();
    g.arc(380, 52, 16, 0, Math.PI * 2);
    g.fill();
    // nuvens brancas no céu (cache estático)
    g.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i++) {
      const nx = 40 + i * 170 + Math.floor(rnd() * 60);
      const ny = 24 + Math.floor(rnd() * 40);
      const nw = 34 + Math.floor(rnd() * 30);
      g.beginPath();
      g.arc(nx, ny, nw * 0.32, 0, Math.PI * 2);
      g.arc(nx + nw * 0.3, ny - 4, nw * 0.26, 0, Math.PI * 2);
      g.arc(nx + nw * 0.6, ny, nw * 0.3, 0, Math.PI * 2);
      g.fill();
    }
    // cirros finos riscando o céu alto
    g.fillStyle = 'rgba(255,255,255,0.30)';
    for (let i = 0; i < 4; i++) {
      const cx2 = 60 + i * 230 + Math.floor(rnd() * 80);
      const cy2 = 16 + Math.floor(rnd() * 24);
      g.fillRect(cx2, cy2, 40 + Math.floor(rnd() * 40), 1);
      g.fillRect(cx2 + 8, cy2 + 2, 24, 1);
    }
    // ondas estaticas no mar (faixas claras; o brilho animado vem em drawBackground)
    f.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = 0; i < 90; i++) {
      const wx = Math.floor(rnd() * W2);
      f.fillRect(wx, 364 + Math.floor(rnd() * 36), 6 + Math.floor(rnd() * 10), 1);
    }
    // ilha distante no horizonte
    f.fillStyle = 'rgba(70,90,110,0.5)';
    f.beginPath();
    f.arc(560, 356, 26, Math.PI, 0);
    f.fill();
    f.beginPath();
    f.arc(602, 356, 14, Math.PI, 0);
    f.fill();
    // ilhinho distante à esquerda equilibrando o horizonte
    f.fillStyle = 'rgba(70,90,110,0.4)';
    f.beginPath();
    f.arc(52, 356, 12, Math.PI, 0);
    f.arc(74, 356, 7, Math.PI, 0);
    f.fill();
    // morros verde-oscuro ao fundo
    f.fillStyle = '#2a5f3a';
    f.beginPath();
    f.arc(140, 360, 70, Math.PI, 0);
    f.fill();
    f.fillStyle = '#3a7a4a';
    f.beginPath();
    f.arc(430, 364, 62, Math.PI, 0);
    f.fill();
    // pontilhado de árvores nos morros
    f.fillStyle = 'rgba(30,80,45,0.8)';
    for (let i = 0; i < 14; i++) {
      f.fillRect(90 + Math.floor(rnd() * 100), 322 + Math.floor(rnd() * 28), 2, 2);
      f.fillRect(380 + Math.floor(rnd() * 100), 318 + Math.floor(rnd() * 30), 2, 2);
    }
    // fila distante de prédios (camada de profundidade entre morros e fachadas)
    {
      let sx = 0;
      while (sx < W2 - 40) {
        const sw = 22 + Math.floor(rnd() * 18);
        const sh = 26 + Math.floor(rnd() * 30);
        const sy = 356 - sh;
        f.fillStyle = 'rgba(110,128,152,0.55)';
        f.fillRect(sx, sy, sw, sh);
        f.fillStyle = 'rgba(255,246,200,0.35)';
        for (let i = 0; i < 4; i++) {
          f.fillRect(sx + 2 + Math.floor(rnd() * Math.max(1, sw - 4)), sy + 2 + Math.floor(rnd() * Math.max(1, sh - 4)), 1, 1);
        }
        sx += sw + 2 + Math.floor(rnd() * 8);
      }
    }
    // prédios brancos de Copacabana atrás da praia (janelas em grade)
    const roofs = [];
    let bx = 8;
    while (bx < W2 - 60) {
      const bw = 34 + Math.floor(rnd() * 26);
      const bh = 46 + Math.floor(rnd() * 34);
      const by = 358 - bh;
      roofs.push([bx, bw, by]);
      f.fillStyle = rnd() < 0.5 ? '#e8e4da' : '#d8d2c4';
      f.fillRect(bx, by, bw, bh);
      f.fillStyle = 'rgba(0,0,0,0.18)';
      f.fillRect(bx + bw - 3, by, 3, bh);
      f.fillStyle = '#5a6a7a';
      for (let wy = by + 4; wy < by + bh - 6; wy += 7) {
        for (let wx = bx + 4; wx < bx + bw - 6; wx += 6) {
          f.fillStyle = rnd() < 0.25 ? '#ffd23f' : '#4a5a6a';
          f.fillRect(wx, wy, 3, 3);
        }
      }
      // varandas cariocas: laje saliente com guarda-corpo por andar
      if (rnd() < 0.45) {
        for (let fy = by + 3; fy < by + bh - 8; fy += 7) {
          f.fillStyle = 'rgba(255,255,255,0.5)';
          f.fillRect(bx, fy + 4, bw - 3, 1);
          f.fillStyle = 'rgba(0,0,0,0.22)';
          f.fillRect(bx, fy + 5, bw - 3, 1);
        }
      }
      // mural pintado na fachada branca
      if (rnd() < 0.25) {
        const mx = bx + 4 + Math.floor(rnd() * (bw - 14));
        const my = by + 8 + Math.floor(rnd() * (bh - 20));
        f.fillStyle = '#2980b9';
        f.fillRect(mx, my, 8, 5);
        f.fillStyle = '#ffd23f';
        f.fillRect(mx + 1, my + 1, 3, 3);
        f.fillStyle = '#e84a2a';
        f.fillRect(mx + 5, my + 2, 2, 2);
      }
      // andares escuros (banda horizontal) p/ quebrar a grade
      if (rnd() < 0.3) {
        f.fillStyle = 'rgba(20,26,34,0.30)';
        f.fillRect(bx, by + 6 + Math.floor(rnd() * Math.max(4, bh - 16)), bw, 4);
      }
      // clutter de telhado: caixa d'água / AC / antena / infiltração
      if (rnd() < 0.65) {
        const tw = 5 + Math.floor(rnd() * 3);
        const tx0 = bx + 2 + Math.floor(rnd() * Math.max(1, bw - tw - 4));
        f.fillStyle = '#7a8490';
        f.fillRect(tx0, by - 5, tw, 5);
        f.fillStyle = '#4a5460';
        f.fillRect(tx0, by - 5, tw, 1);
      }
      if (rnd() < 0.5) {
        f.fillStyle = '#9aa4b0';
        f.fillRect(bx + bw - 8, by - 3, 5, 3);
      }
      if (rnd() < 0.55) {
        f.fillStyle = '#2a3038';
        const ax = bx + 4 + Math.floor(rnd() * Math.max(1, bw - 8));
        f.fillRect(ax, by - 9, 1, 9);
        f.fillRect(ax - 2, by - 7, 5, 1);
      }
      if (rnd() < 0.4) {
        f.fillStyle = 'rgba(60,60,50,0.25)';
        f.fillRect(bx + 2 + Math.floor(rnd() * Math.max(1, bw - 6)), by + 2, 2, 6 + Math.floor(rnd() * 10));
      }
      // ondulação da fachada (onda de Copacabana em azul)
      f.fillStyle = '#2a6ab8';
      for (let s = 0; s < bw; s += 4) {
        f.fillRect(bx + s, by + bh - 14 + Math.round(Math.sin(s * 0.5) * 2), 3, 2);
      }
      bx += bw + 6 + Math.floor(rnd() * 14);
    }
    // cobertura urbana: caixas d'água, antenas e molas de ar condicionado
    for (const [rbx, rbw, rby] of roofs) {
      if (rnd() < 0.5) {
        const tx = rbx + 3 + Math.floor(rnd() * Math.max(1, rbw - 10));
        f.fillStyle = '#4a4a52';
        f.fillRect(tx, rby - 2, 1, 2);
        f.fillRect(tx + 4, rby - 2, 1, 2);
        f.fillStyle = '#8a8a92';
        f.fillRect(tx - 1, rby - 6, 7, 4);
        f.fillStyle = '#6a6a72';
        f.fillRect(tx - 1, rby - 6, 7, 1);
      }
      if (rnd() < 0.4) {
        const ax = rbx + 2 + Math.floor(rnd() * Math.max(1, rbw - 4));
        f.fillStyle = '#2a3038';
        f.fillRect(ax, rby - 9, 1, 9);
        f.fillRect(ax - 2, rby - 8, 5, 1);
        f.fillRect(ax - 1, rby - 6, 3, 1);
      }
      if (rnd() < 0.45) {
        const acx = rbx + 2 + Math.floor(rnd() * Math.max(1, rbw - 6));
        f.fillStyle = '#c8c8c8';
        f.fillRect(acx, rby - 3, 4, 3);
        f.fillStyle = '#7a7a7a';
        f.fillRect(acx + 1, rby - 2, 2, 1);
      }
    }
    // fios de força entre telhados (catenária aproximada por segmentos)
    f.fillStyle = 'rgba(20,24,30,0.55)';
    for (let i = 1; i < roofs.length; i++) {
      const a = roofs[i - 1], b = roofs[i];
      const x0 = a[0] + a[1] - 4, y0 = a[2] - 2;
      const x1 = b[0] + 4, y1 = b[2] - 2;
      for (let s = 0; s <= 10; s++) {
        const tt = s / 10;
        const px = Math.round(x0 + (x1 - x0) * tt);
        const py = Math.round(y0 + (y1 - y0) * tt + Math.sin(tt * Math.PI) * 5);
        f.fillRect(px, py, 1, 1);
      }
    }
    // frota de pesca ancorada no horizonte (midground denso estilo MS4)
    const brnd = seeded(77);
    for (let i = 0; i < 7; i++) {
      const bx3 = 40 + i * 180 + Math.floor(brnd() * 90);
      const bw3 = 7 + Math.floor(brnd() * 6);
      f.fillStyle = 'rgba(30,44,60,0.85)';
      f.fillRect(bx3, 353, bw3, 3);
      f.fillRect(bx3 + 2, 350, 1, 3);
      if (brnd() > 0.5) f.fillRect(bx3 + bw3 - 3, 351, 2, 2);
    }
    // mar cobre a base dos morros/prédios (horizonte limpo)
    f.fillStyle = '#1a6ab8';
    f.fillRect(0, 356, W2, 48);
    f.fillStyle = '#2a86d4';
    f.fillRect(0, 356, W2, 5);
    // reflexos fatiados dos prédios no mar (ondulação de 1px)
    for (const [rbx, rbw, rby] of roofs) {
      const rh = Math.min(26, 356 - rby);
      for (let s = 0; s < rh; s += 3) {
        const off = Math.round(Math.sin(s * 0.6 + rbx) * 1.5);
        f.fillStyle = s % 6 === 0 ? 'rgba(240,236,226,0.10)' : 'rgba(240,236,226,0.05)';
        f.fillRect(rbx + off, 357 + s, rbw, 2);
      }
    }
    // espuma da praia (encontro mar/areia)
    f.fillStyle = '#eaf6ff';
    for (let x = 0; x < W2; x += 6) f.fillRect(x, 401, 4, 2);
    f.fillStyle = 'rgba(234,246,255,0.45)';
    for (let x = 3; x < W2; x += 7) f.fillRect(x, 404, 3, 1);
    // faixa de areia até a linha do jogo
    f.fillStyle = '#e8d4a0';
    f.fillRect(0, 405, W2, 43);
    f.fillStyle = '#f7e7bc';
    f.fillRect(0, 405, W2, 2);
    // ondulação do vento na areia seca
    f.fillStyle = 'rgba(255,255,255,0.10)';
    for (let i = 0; i < 30; i++) {
      const rx0 = Math.floor(rnd() * W2);
      const ry0 = 408 + Math.floor(rnd() * 20);
      f.fillRect(rx0, ry0, 6, 1);
      f.fillRect(rx0 + 2, ry0 + 1, 4, 1);
    }
    // granulado/conchinhas na areia (textura de solo estilo Metal Slug)
    f.fillStyle = '#c9ae74';
    for (let i = 0; i < 260; i++) {
      f.fillRect(Math.floor(rnd() * W2), 408 + Math.floor(rnd() * 38), 2, 1);
    }
    f.fillStyle = '#fff2cc';
    for (let i = 0; i < 60; i++) {
      f.fillRect(Math.floor(rnd() * W2), 406 + Math.floor(rnd() * 40), 1, 1);
    }
    // banhistas na beira-mar (silhuetas com camisa colorida)
    {
      const SHIRT2 = ['#e84a2a', '#4a9fff', '#ffd23f', '#8fe070', '#f0f0e0'];
      let bx2 = 30;
      while (bx2 < W2 - 20) {
        if (rnd() > 0.55) {
          const by2 = 406;
          f.fillStyle = '#d9a066';
          f.fillRect(bx2, by2, 2, 2);
          if (rnd() < 0.4) f.fillRect(bx2 + 2, by2 + 1, 1, 2);
          f.fillStyle = SHIRT2[Math.floor(rnd() * 5)];
          f.fillRect(bx2, by2 + 2, 2, 3);
          f.fillStyle = '#2a2f3a';
          f.fillRect(bx2, by2 + 5, 1, 2);
          f.fillRect(bx2 + 1, by2 + 5, 1, 2);
          f.fillStyle = 'rgba(0,0,0,0.12)';
          f.fillRect(bx2 - 1, by2 + 7, 4, 1);
        }
        bx2 += 40 + Math.floor(rnd() * 70);
      }
    }
    // postes de iluminação da orla (postes + lâmpada apagada de dia)
    for (let lx = 40; lx < W2; lx += 96 + Math.floor(rnd() * 40)) {
      f.fillStyle = '#3a4048';
      f.fillRect(lx, 330, 1, 22);
      f.fillRect(lx - 3, 329, 4, 1);
      f.fillStyle = '#fff6c8';
      f.fillRect(lx - 4, 330, 2, 2);
      f.fillStyle = '#8a5a34';
      f.fillRect(lx + 40, 348, 6, 4);
      f.fillStyle = '#2a7a3a';
      f.fillRect(lx + 41, 345, 4, 3);
      f.fillStyle = '#e84a2a';
      f.fillRect(lx + 42, 344, 1, 1);
      f.fillRect(lx + 44, 345, 1, 1);
    }
    // bola de praia encostada na areia
    for (let i = 0; i < 2; i++) {
      const blx = 200 + i * 520 + Math.floor(rnd() * 120);
      f.fillStyle = '#e84a2a';
      f.fillRect(blx, 424, 4, 2);
      f.fillStyle = '#f4f4f4';
      f.fillRect(blx, 426, 2, 2);
      f.fillStyle = '#4a9fff';
      f.fillRect(blx + 2, 426, 2, 2);
      f.fillStyle = 'rgba(0,0,0,0.12)';
      f.fillRect(blx, 428, 5, 1);
    }
    // toalhas estendidas na areia
    const TOWEL = ['#4a9fff', '#e84a2a', '#ffd23f', '#8fe070'];
    for (let i = 0; i < 3; i++) {
      const twx = 260 + i * 380 + Math.floor(rnd() * 60);
      f.fillStyle = TOWEL[i % 4];
      f.fillRect(twx, 426, 10, 3);
      f.fillStyle = 'rgba(255,255,255,0.5)';
      f.fillRect(twx, 427, 10, 1);
    }
    // passarela de madeira sobre a areia
    f.fillStyle = '#8a5a34';
    f.fillRect(470, 418, 26, 12);
    f.fillStyle = '#6a4226';
    for (let wy3 = 419; wy3 < 430; wy3 += 3) f.fillRect(470, wy3, 26, 1);
    f.fillStyle = '#a06a3a';
    f.fillRect(470, 418, 26, 1);
    // criança com pipa na areia
    {
      const chx = 700 + Math.floor(rnd() * 80);
      f.fillStyle = '#d9a066';
      f.fillRect(chx, 420, 2, 2);
      f.fillStyle = '#e84a2a';
      f.fillRect(chx, 422, 2, 4);
      f.fillStyle = '#2a2f3a';
      f.fillRect(chx, 426, 1, 3);
      f.fillRect(chx + 1, 426, 1, 3);
      f.fillStyle = 'rgba(42,47,58,0.5)';
      for (let s = 0; s < 14; s += 2) f.fillRect(chx + 2 + s, 418 - s, 1, 1);
      f.fillStyle = '#ffd23f';
      f.fillRect(chx + 15, 402, 4, 4);
      f.fillStyle = '#e84a2a';
      f.fillRect(chx + 16, 400, 2, 2);
    }
    // torre de guarda-vidas na areia (marco do lado esquerdo, vista do spawn)
    f.fillStyle = 'rgba(0,0,0,0.10)';
    f.fillRect(58, 428, 26, 2);
    f.fillStyle = '#8a5a34';
    f.fillRect(62, 404, 2, 24);
    f.fillRect(78, 404, 2, 24);
    f.fillStyle = '#a06a3a';
    f.fillRect(60, 396, 22, 10);
    f.fillStyle = '#c0392b';
    f.fillRect(58, 392, 26, 4);
    f.fillStyle = '#f0f0e0';
    f.fillRect(66, 398, 6, 5);
    f.fillStyle = '#e84a2a';
    f.fillRect(82, 386, 1, 6);
    f.fillRect(83, 386, 4, 3);
    // guarda-sóis de praia
    for (let i = 0; i < 3; i++) {
      const ux = 120 + i * 300 + Math.floor(rnd() * 80);
      f.fillStyle = 'rgba(0,0,0,0.12)';
      f.fillRect(ux - 9, 427, 20, 2);
      f.fillStyle = '#8a6a40';
      f.fillRect(ux, 414, 2, 34);
      f.fillStyle = ['#e84a2a', '#4a9fff', '#ffd23f'][i];
      f.beginPath();
      f.moveTo(ux - 16, 416);
      f.lineTo(ux + 18, 416);
      f.lineTo(ux + 1, 402);
      f.closePath();
      f.fill();
      f.fillStyle = 'rgba(255,255,255,0.55)';
      f.fillRect(ux - 6, 408, 4, 8);
      f.fillStyle = 'rgba(255,255,255,0.30)';
      f.fillRect(ux - 7, 410, 3, 6);
      f.fillRect(ux - 1, 408, 3, 8);
      f.fillRect(ux + 5, 410, 3, 6);
    }
    // quiosque de praia (toldo listrado + balcão)
    {
      const kx = 250 + Math.floor(rnd() * 60);
      f.fillStyle = '#8a6a40';
      f.fillRect(kx, 422, 34, 22);
      f.fillStyle = '#f4f4f4';
      f.fillRect(kx + 2, 426, 30, 8);
      f.fillStyle = '#e84a2a';
      for (let s = 0; s < 30; s += 6) f.fillRect(kx + 2 + s, 426, 3, 8);
      f.fillStyle = '#4a9fff';
      f.fillRect(kx - 2, 416, 38, 6);
      f.fillStyle = '#ffd23f';
      f.fillRect(kx - 2, 416, 38, 2);
      // babados alternados na borda do toldo (assinatura de quiosque MS4)
      for (let s = 0; s < 38; s += 6) {
        f.fillStyle = s % 12 === 0 ? '#4a9fff' : '#f4f4f4';
        f.fillRect(kx - 2 + s, 422, 5, 2);
      }
      // vendedor atrás do balcão + dois clientes na fila
      f.fillStyle = '#d9a066';
      f.fillRect(kx + 8, 420, 2, 2);
      f.fillStyle = '#f0f0e0';
      f.fillRect(kx + 8, 422, 2, 3);
      f.fillStyle = '#d9a066';
      f.fillRect(kx + 38, 424, 2, 2);
      f.fillRect(kx + 43, 423, 2, 2);
      f.fillStyle = '#2980b9';
      f.fillRect(kx + 38, 426, 2, 4);
      f.fillStyle = '#27ae60';
      f.fillRect(kx + 43, 425, 2, 4);
    }
    // rede de vôlei de praia montada na areia (postos + malha)
    let netX = 0;
    {
      const vx = 620 + Math.floor(rnd() * 60);
      netX = vx;
      f.fillStyle = '#2a3038';
      f.fillRect(vx, 412, 2, 30);
      f.fillRect(vx + 56, 412, 2, 30);
      f.fillStyle = 'rgba(244,244,244,0.8)';
      f.fillRect(vx, 412, 58, 2);
      f.fillStyle = 'rgba(244,244,244,0.35)';
      for (let s = 4; s < 58; s += 5) f.fillRect(vx + s, 414, 1, 10);
      for (let s = 417; s < 424; s += 3) f.fillRect(vx + 2, s, 54, 1);
      // dois jogadores em posição com braços erguidos
      for (let side = 0; side < 2; side++) {
        const px2 = side ? vx + 62 : vx - 8;
        f.fillStyle = '#d9a066';
        f.fillRect(px2 + 1, 414, 2, 2);
        f.fillRect(px2 - 1, 412, 1, 3);
        f.fillRect(px2 + 4, 412, 1, 3);
        f.fillStyle = side ? '#4a9fff' : '#e84a2a';
        f.fillRect(px2, 416, 4, 4);
        f.fillStyle = '#2a2f3a';
        f.fillRect(px2, 420, 2, 3);
        f.fillRect(px2 + 2, 420, 2, 3);
      }
      // gaivota empoleirada no poste da rede
      f.fillStyle = '#f4f4f4';
      f.fillRect(vx - 1, 409, 3, 2);
      f.fillRect(vx + 1, 408, 1, 1);
      f.fillStyle = '#ffd23f';
      f.fillRect(vx + 2, 409, 1, 1);
      f.fillStyle = 'rgba(0,0,0,0.10)';
      f.fillRect(vx - 4, 429, 72, 1);
    }
    // Cristo no pico do morro 1 (pico em y≈82)
    f.fillStyle = '#d8e8d0';
    f.fillRect(138, 274, 4, 16);
    f.fillRect(132, 278, 16, 3);
    // palmeiras na areia (troncos no cache; frondes animadas em drawBackground)
    const palms = [];
    for (let i = 0; i < 8; i++) {
      const px = 60 + i * 160 + Math.floor(rnd() * 40);
      const ph = i < 6 ? 62 + Math.floor(rnd() * 14) : 34 + Math.floor(rnd() * 8);
      f.fillStyle = '#7a5a34';
      for (let s = 0; s < ph; s += 4) {
        f.fillRect(px + Math.round(Math.sin(s * 0.12) * 3), 448 - s, 3, 4);
      }
      f.fillStyle = '#6a4a2a';
      f.fillRect(px + 1, 448 - ph + 2, 1, 1);
      f.fillRect(px + 3, 448 - ph + 3, 1, 1);
      f.fillRect(px - 1, 448 - ph + 3, 1, 1);
      f.fillStyle = 'rgba(0,0,0,0.10)';
      f.fillRect(px - 12, 428, 26, 2);
      palms.push([px, ph]);
    }
    bgMeta.set(theme, { palms, netX });
  } else if (theme === 'morro') {
    // morro ao fundo
    f.fillStyle = '#2a3560';
    f.beginPath();
    f.arc(240, 418, 130, Math.PI, 0);
    f.fill();
    // face do morro pontilhada de luzes (evita semicírculo liso)
    for (let i = 0; i < 150; i++) {
      const ang = Math.PI + rnd() * Math.PI;
      const rr = 20 + rnd() * 105;
      const px = Math.round(240 + Math.cos(ang) * rr);
      const py = Math.round(418 + Math.sin(ang) * rr);
      if (py > 408) continue;
      f.fillStyle = rnd() < 0.35 ? 'rgba(255,210,63,0.45)' : 'rgba(10,14,26,0.5)';
      f.fillRect(px, py, 2, 2);
    }
    // favela distante na vertente (camada escura e menor)
    for (let hx = 112; hx < 372; hx += 6 + Math.floor(rnd() * 5)) {
      const dx = hx - 240;
      const yd = 418 - Math.sqrt(Math.max(0, 130 * 130 - dx * dx));
      const hw = 6 + Math.floor(rnd() * 6);
      const hh = 6 + Math.floor(rnd() * 7);
      f.fillStyle = '#161d33';
      f.fillRect(hx, Math.round(yd) - hh + 2, hw, hh);
    }
    // favela colada na vertente do morro (silhuetas com janelas acesas)
    for (let hx = 118; hx < 366; hx += 9 + Math.floor(rnd() * 7)) {
      const dx = hx - 240;
      const yd = 418 - Math.sqrt(Math.max(0, 130 * 130 - dx * dx));
      const hw = 8 + Math.floor(rnd() * 8);
      const hh = 9 + Math.floor(rnd() * 10);
      f.fillStyle = '#1c2540';
      f.fillRect(hx, Math.round(yd) - hh + 3, hw, hh);
      if (rnd() < 0.5) {
        f.fillStyle = '#ffd23f';
        f.fillRect(hx + 2, Math.round(yd) - hh + 5, 2, 2);
      }
      if (rnd() < 0.3) {
        f.fillStyle = '#141b30';
        f.fillRect(hx + hw - 4, Math.round(yd) - hh - 2, 1, 5);
      }
    }
    // postes + fios subindo a vertente
    let prevPole = null;
    for (let hx = 130; hx < 360; hx += 46) {
      const dx = hx - 240;
      const yd = Math.round(418 - Math.sqrt(Math.max(0, 130 * 130 - dx * dx)));
      f.fillStyle = '#10141f';
      f.fillRect(hx, yd - 14, 1, 14);
      f.fillRect(hx - 3, yd - 13, 7, 1);
      if (prevPole) {
        f.fillStyle = 'rgba(10,12,18,0.6)';
        for (let s = 0; s <= 8; s++) {
          const tt = s / 8;
          const px = Math.round(prevPole[0] + (hx - prevPole[0]) * tt);
          const py = Math.round(prevPole[1] + (yd - 13 - prevPole[1]) * tt + Math.sin(tt * Math.PI) * 3);
          f.fillRect(px, py, 1, 1);
        }
      }
      prevPole = [hx, yd - 13];
    }
    // casas do morro (2 níveis)
    const cols = ['#d89a6a', '#c07a4a', '#e0b080', '#b86a4a', '#d0a070'];
    let x = 0;
    const lit = [];
    while (x < W2) {
      const w = 22 + Math.floor(rnd() * 18);
      const h = 30 + Math.floor(rnd() * 40);
      const y = 408 - h;
      f.fillStyle = cols[Math.floor(rnd() * cols.length)];
      f.fillRect(x, y, w, h);
      f.fillStyle = 'rgba(0,0,0,0.25)';
      f.fillRect(x, y, 3, h);
      for (let wy = y + 4; wy < y + h - 4; wy += 8) {
        for (let wx = x + 4; wx < x + w - 4; wx += 7) {
          const on = rnd() < 0.45;
          f.fillStyle = on ? '#ffd23f' : '#3a2a1a';
          f.fillRect(wx, wy, 3, 4);
          if (on && lit.length < 60) lit.push([wx, wy]);
        }
      }
      // varal
      if (rnd() < 0.5 && x + w + 14 < W2) {
        f.fillStyle = '#1a1a22';
        f.fillRect(x + w, y + 6, 14, 1);
        for (let c = 0; c < 4; c++) {
          f.fillStyle = ['#e84a2a', '#4a9fff', '#ffd23f', '#8fe070'][c];
          f.fillRect(x + w + 2 + c * 3, y + 7, 2, 3);
        }
      }
      // antena de TV e caixa d'água no telhado (silhueta de morro)
      if (rnd() < 0.6) {
        f.fillStyle = '#1a1a22';
        f.fillRect(x + 4 + Math.floor(rnd() * (w - 8)), y - 10, 1, 10);
        f.fillRect(x + 2 + Math.floor(rnd() * (w - 8)), y - 8, 5, 1);
      }
      if (rnd() < 0.5) {
        f.fillStyle = '#2a3a4a';
        f.fillRect(x + w - 10, y - 6, 8, 6);
        f.fillStyle = '#4a5a6a';
        f.fillRect(x + w - 10, y - 6, 8, 1);
      }
      x += w + 2 + Math.floor(rnd() * 8);
    }
    // neblina urbana na base do morro (luz da cidade subindo)
    const mist = f.createLinearGradient(0, 380, 0, 408);
    mist.addColorStop(0, 'rgba(240,160,96,0)');
    mist.addColorStop(1, 'rgba(240,160,96,0.20)');
    f.fillStyle = mist;
    f.fillRect(0, 380, W2, 28);
    bgCache.set(theme, { sky, feat, far, lit });
    return bgCache.get(theme);
  } else {
    // sambodromo: estrelas + lua + arquibancada (público em pontos)
    g.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 90; i++) {
      const sx = Math.floor(rnd() * VIEW_W);
      const sy = Math.floor(rnd() * 130);
      g.globalAlpha = 0.3 + rnd() * 0.7;
      g.fillRect(sx, sy, rnd() < 0.2 ? 2 : 1, 1);
    }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,246,200,0.3)';
    g.beginPath();
    g.arc(400, 48, 22, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff6c8';
    g.beginPath();
    g.arc(400, 48, 14, 0, Math.PI * 2);
    g.fill();
    for (let tier = 0; tier < 3; tier++) {
      const y = 358 + tier * 16;
      f.fillStyle = tier % 2 ? '#1c1040' : '#150c30';
      f.fillRect(0, y, W2, 16);
      f.fillStyle = '#2a1a52';
      f.fillRect(0, y, W2, 1);
      for (let px = 0; px < W2; px += 5) {
        if (rnd() < 0.8) {
          f.fillStyle = ['#e84a2a', '#ffd23f', '#4a9fff', '#8fe070', '#c86a9a'][Math.floor(rnd() * 5)];
          f.fillRect(px + Math.floor(rnd() * 3), y + 4 + Math.floor(rnd() * 8), 2, 2);
        }
      }
    }
    // cordão de bandeirinhas sobre a arquibancada
    for (let gx = 0; gx < W2; gx += 12) {
      const fy = 352 + Math.round(Math.sin(gx * 0.05) * 2);
      f.fillStyle = ['#e84a2a', '#ffd23f', '#8fe070', '#4a9fff'][Math.floor(gx / 12) % 4];
      f.beginPath();
      f.moveTo(gx, fy);
      f.lineTo(gx + 8, fy);
      f.lineTo(gx + 4, fy + 6);
      f.closePath();
      f.fill();
    }
  }
  const out = { sky, feat, far, lit: [] };
  bgCache.set(theme, out);
  return out;
}

const bgCache = new Map();
const bgMeta = new Map();
const FW_COLORS = ['#ffd23f', '#e84a2a', '#4a9fff', '#8fe070'];

export function drawBackground(ctx, camX, theme, t) {
  const bg = getBG(theme);
  ctx.drawImage(bg.sky, 0, 0);
  const off2 = Math.round((camX * 0.15) % W2);
  ctx.drawImage(bg.far, -off2, 0);
  ctx.drawImage(bg.far, W2 - off2, 0);
  const off = Math.round((camX * 0.4) % W2);
  ctx.drawImage(bg.feat, -off, 0);
  ctx.drawImage(bg.feat, W2 - off, 0);

  if (theme === 'copacabana') {
    // nuvens à deriva (parallax lento próprio, fora do cache do céu)
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 5; i++) {
      const cx = Math.round((i * 240 + t * 3) % (VIEW_W + 120)) - 60;
      const cy = 48 + (i % 3) * 24;
      ctx.fillRect(cx, cy, 26, 6);
      ctx.fillRect(cx + 6, cy - 4, 14, 4);
      ctx.fillRect(cx - 6, cy + 2, 12, 4);
    }
    // pedestres na orla (parallax 0.55) com pernas alternadas
    {
      const offw = (camX * 0.55) % W2;
      const SHIRT3 = ['#e84a2a', '#2980b9', '#f0f0e0', '#27ae60', '#f39c12', '#8e44ad'];
      for (let i = 0; i < 4; i++) {
        const wx2 = Math.round((((i * 310 + t * (14 + i * 3) - offw) % (VIEW_W + 40)) + VIEW_W + 40) % (VIEW_W + 40)) - 20;
        const step = Math.sin(t * 7 + i * 2.1) > 0 ? 1 : 0;
        ctx.fillStyle = '#d9a066';
        ctx.fillRect(wx2, 342, 2, 2);
        ctx.fillStyle = SHIRT3[i % 6];
        ctx.fillRect(wx2, 344, 2, 4);
        ctx.fillStyle = '#2a2f3a';
        ctx.fillRect(wx2 - step, 348, 1, 3);
        ctx.fillRect(wx2 + 1 + step, 348, 1, 3);
      }
      // ciclista na orla mais rápido que os pedestres
      const offw2 = (camX * 0.55) % W2;
      const bx5 = Math.round((((t * 40 - offw2) % (VIEW_W + 50)) + VIEW_W + 50) % (VIEW_W + 50)) - 25;
      const by5 = 350;
      const spin = Math.sin(t * 14) > 0 ? 1 : 0;
      ctx.fillStyle = '#2a2f3a';
      ctx.fillRect(bx5, by5 + 2, 3, 3);
      ctx.fillRect(bx5 + 7, by5 + 2, 3, 3);
      ctx.fillRect(bx5 + spin, by5 + 3, 2, 1);
      ctx.fillRect(bx5 + 6 + spin, by5 + 3, 2, 1);
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(bx5 + 1, by5 - 1, 8, 1);
      ctx.fillStyle = '#d9a066';
      ctx.fillRect(bx5 + 4, by5 - 5, 2, 2);
      ctx.fillStyle = '#2980b9';
      ctx.fillRect(bx5 + 4, by5 - 3, 2, 3);
    }
    // parapente cruzando o céu devagar
    {
      const px3 = Math.round(((t * 6) % (VIEW_W + 120)) - 60);
      const py3 = 74 + Math.round(Math.sin(t * 0.8) * 6);
      ctx.fillStyle = '#e84a2a';
      ctx.beginPath();
      ctx.arc(px3, py3, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(px3 - 8, py3 - 6, 5, 6);
      ctx.fillRect(px3 + 3, py3 - 6, 5, 6);
      ctx.fillStyle = '#2a2f3a';
      ctx.fillRect(px3 - 10, py3, 1, 8);
      ctx.fillRect(px3 + 9, py3, 1, 8);
      ctx.fillRect(px3 - 1, py3 + 8, 3, 4);
    }
    // barril em chamas com coluna de fumaça (assinatura ambiental MS4)
    {
      const bx2 = 540 - Math.round(camX);
      if (bx2 > -24 && bx2 < VIEW_W + 24) {
      ctx.fillStyle = '#6a4a2a';
      ctx.fillRect(bx2, 414, 7, 9);
      ctx.fillStyle = '#4a331a';
      ctx.fillRect(bx2, 416, 7, 1);
      ctx.fillRect(bx2, 420, 7, 1);
      const fl = Math.sin(t * 11) > 0 ? 1 : 0;
      ctx.fillStyle = '#f39c12';
      ctx.fillRect(bx2 + 1, 408 - fl, 5, 6 + fl);
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(bx2 + 2, 410 - fl, 3, 4);
      ctx.fillStyle = '#e84a2a';
      ctx.fillRect(bx2 + 2, 406 - fl, 3, 3);
      for (let s = 0; s < 3; s++) {
        const sy = 402 - ((t * 14 + s * 9) % 26);
        ctx.fillStyle = s === 0 ? 'rgba(90,90,95,0.35)' : s === 1 ? 'rgba(90,90,95,0.26)' : 'rgba(90,90,95,0.17)';
        ctx.fillRect(bx2 + 1 + (s % 2), sy, 4 - (s % 2), 3);
      }
      }
    }
    // jorros de espuma subindo na linha da arrebentação (3 pontos, ciclo 5s)
    {
      const SPOT = [150, 380, 590];
      for (let i = 0; i < 3; i++) {
        const ph = (t + i * 1.7) % 5;
        // jorro no plano do mar (parallax 0.4) com wrap, como a espuma
        const sx = ((SPOT[i] - Math.round(camX * 0.4)) % (VIEW_W + 120) + VIEW_W + 120) % (VIEW_W + 120) - 60;
        if (ph < 0.7) {
          const h = Math.round(12 * Math.sin((ph / 0.7) * Math.PI));
          ctx.fillStyle = 'rgba(240,250,255,0.8)';
          ctx.fillRect(sx, 404 - h, 2, h);
          ctx.fillRect(sx - 3, 402, 8, 2);
          ctx.fillRect(sx - 1, 404 - h - 2, 4, 2);
        }
      }
      // reflexo tremulante do barril na areia molhada + gaivota empoleirada
      const brx = 540 - Math.round(camX);
      if (brx > -24 && brx < VIEW_W + 24) {
        const rfl = Math.sin(t * 11) > 0 ? 1 : 0;
        ctx.fillStyle = rfl === 1 ? 'rgba(243,156,18,0.25)' : 'rgba(243,156,18,0.15)';
        ctx.fillRect(brx - 1, 426, 9, 2);
        ctx.fillRect(brx + 1, 430, 5, 1);
        ctx.fillStyle = '#f4f4f4';
        ctx.fillRect(brx - 5, 412, 3, 2);
        ctx.fillRect(brx - 5, 411, 1, 1);
        ctx.fillStyle = '#f39c12';
        ctx.fillRect(brx - 6, 412, 1, 1);
      }
    }
    // trânsito na orla: carros em movimento nas duas direções (estilo MS4)
    {
      const CAR = ['#c0392b', '#2980b9', '#f0f0e0', '#27ae60', '#f39c12'];
      const SPAN = VIEW_W + 60;
      for (let i = 0; i < 4; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const cw = 12 + (i % 3) * 3;
        let m = (t * (26 + i * 6) * dir + i * 170 - camX * 0.55) % SPAN;
        if (m < 0) m += SPAN;
        const cx = Math.round(m) - 30;
        const cy = 350;
        ctx.fillStyle = CAR[i % 5];
        ctx.fillRect(cx, cy, cw, 3);
        ctx.fillRect(cx + 3, cy - 2, cw - 6, 2);
        ctx.fillStyle = '#9adcff';
        ctx.fillRect(cx + 4, cy - 1, cw - 8, 1);
        ctx.fillStyle = '#1a1a22';
        ctx.fillRect(cx + 1, cy + 3, 2, 1);
        ctx.fillRect(cx + cw - 3, cy + 3, 2, 1);
      }
    }
    // grade da orla separando a avenida do mar
    {
      const ro = Math.round((camX * 0.55) % 6);
      ctx.fillStyle = 'rgba(42,48,56,0.8)';
      ctx.fillRect(0, 353, VIEW_W, 1);
      for (let x = -ro; x < VIEW_W; x += 6) ctx.fillRect(x, 354, 1, 2);
    }
    // bando em V cruzando o céu alto
    {
      const fx = Math.round((VIEW_W + 60) - ((t * 9) % (VIEW_W + 120)) - 30);
      const fy = 46 + Math.round(Math.sin(t * 0.5) * 3);
      ctx.fillStyle = '#3a4048';
      for (let i = 0; i < 5; i++) {
        const vx3 = fx + i * 7;
        const vy3 = fy + Math.abs(i - 2) * 3;
        const flap = Math.sin(t * 9 + i) > 0 ? 1 : 0;
        ctx.fillRect(vx3, vy3, 2, 1);
        ctx.fillRect(vx3 - 1, vy3 - flap, 1, 1);
        ctx.fillRect(vx3 + 2, vy3 - flap, 1, 1);
      }
    }
    // raios do sol girando lentamente
    ctx.strokeStyle = 'rgba(255,246,200,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ra = t * 0.15 + i * Math.PI / 4;
      ctx.moveTo(380 + Math.cos(ra) * 24, 52 + Math.sin(ra) * 24);
      ctx.lineTo(380 + Math.cos(ra) * 33, 52 + Math.sin(ra) * 33);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
    // caranguejos lateralizando na areia
    for (let i = 0; i < 2; i++) {
      const cx3 = wrapX(100 + i * 500 - camX, VIEW_W + 160, 80) + Math.round(Math.sin(t * 0.7 + i * 3) * 40);
      const cy3 = 424;
      const snip = Math.sin(t * 6 + i) > 0 ? 1 : 0;
      ctx.fillStyle = '#e84a2a';
      ctx.fillRect(cx3, cy3, 4, 2);
      ctx.fillRect(cx3 - 1, cy3 - snip, 1, 1);
      ctx.fillRect(cx3 + 4, cy3 - snip, 1, 1);
      ctx.fillStyle = '#b03018';
      ctx.fillRect(cx3 + 1, cy3 + 2, 1, 1);
      ctx.fillRect(cx3 + 3, cy3 + 2, 1, 1);
    }
    // cachorro correndo com a lingua de fora
    const dx3 = wrapX(t * 30 - camX, VIEW_W + 60, 30);
    const hop = Math.abs(Math.sin(t * 8)) * 2;
    const dy3 = 424 - Math.round(hop);
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(dx3, dy3, 6, 3);
    ctx.fillRect(dx3 + 5, dy3 - 2, 3, 2);
    ctx.fillRect(dx3 - 1, dy3 - 1, 2, 1);
    ctx.fillStyle = '#6a4226';
    const lg = Math.sin(t * 16) > 0 ? 1 : 0;
    ctx.fillRect(dx3 + 1 + lg, dy3 + 3, 1, 2);
    ctx.fillRect(dx3 + 4 - lg, dy3 + 3, 1, 2);
    ctx.fillStyle = '#e84a2a';
    ctx.fillRect(dx3 + 7, dy3 - 1, 1, 1);
    // gaivotas planando (eco visual do grito da ambiência)
    ctx.fillStyle = 'rgba(50,56,66,0.85)';
    for (let i = 0; i < 6; i++) {
      const gx = Math.round((i * 210 + t * 9) % (VIEW_W + 40)) - 20;
      const gy = 108 + (i % 3) * 20 + Math.round(Math.sin(t * 1.1 + i * 2) * 4);
      const flap = Math.sin(t * 7 + i * 1.7) > 0;
      ctx.fillRect(gx, gy, 3, 1);
      ctx.fillRect(gx - 2, gy - (flap ? 1 : 0), 2, 1);
      ctx.fillRect(gx + 3, gy - (flap ? 1 : 0), 2, 1);
      if (!flap) {
        ctx.fillRect(gx - 2, gy + 1, 2, 1);
        ctx.fillRect(gx + 3, gy + 1, 2, 1);
      }
    }
    // brilhos do mar animados (abaixo da espuma estática)
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 10; i++) {
      const x = (i * 53 + Math.round(t * 12)) % VIEW_W;
      ctx.fillRect(x, 362 + (i % 4) * 8, 4, 1);
    }
    // espuma da arrebentação: 2 linhas senoides animadas
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let x = 0; x < VIEW_W; x += 4) {
      const y1 = 400 + Math.round(Math.sin(x * 0.05 + t * 2.2) * 1.5);
      ctx.fillRect(x, y1, 3, 1);
      const y2 = 404 + Math.round(Math.sin(x * 0.04 - t * 1.7) * 1.5);
      ctx.fillRect(x, y2, 2, 1);
    }
    // espuma pontilhada piscando na linha da quebra
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 10; i++) {
      const fdx = (i * 137 + Math.round(t * 18)) % (VIEW_W + 20) - 10;
      const fdy = 402 + ((i * 53) % 4);
      if ((i + Math.floor(t * 3)) % 3 !== 0) ctx.fillRect(fdx, fdy, 1, 1);
    }
    // sombra escura sob a crista da onda (volume da arrebentação)
    ctx.fillStyle = 'rgba(16,58,104,0.30)';
    for (let x = 0; x < VIEW_W; x += 4) {
      const y3 = 402 + Math.round(Math.sin(x * 0.05 + t * 2.2) * 1.5);
      ctx.fillRect(x, y3 + 2, 3, 1);
    }
    // brilho molhado da areia refletindo o céu
    ctx.fillStyle = 'rgba(140,190,230,0.14)';
    for (let x = 0; x < VIEW_W; x += 6) {
      const wy = 406 + Math.round(Math.sin(x * 0.06 + t * 1.3));
      ctx.fillRect(x, wy, 5, 2);
    }
    // glitter do sol na água: coluna de reflexos pulsantes
    const sunX = ((380 - off) % W2 + W2) % W2;
    if (sunX < VIEW_W) {
      ctx.fillStyle = 'rgba(255,246,200,0.30)';
      for (let i = 0; i < 9; i++) {
        const gy = 360 + i * 4;
        const gw = 2 + Math.round((Math.sin(t * 3 + i * 1.7) + 1) * 2);
        ctx.fillRect(Math.round(sunX - gw / 2 + Math.sin(t * 2 + i) * 2), gy, gw, 1);
      }
    }
    // caranguejo de lado na areia (passeio lateral + garra de gate)
    const cbx = wrapX(120 - camX, VIEW_W + 120, 60) + Math.round(Math.sin(t * 0.5) * 46);
    const cby = 416;
    ctx.fillStyle = '#d84a3a';
    ctx.fillRect(cbx, cby, 4, 2);
    ctx.fillRect(cbx - 1, cby + 1, 1, 1);
    ctx.fillRect(cbx + 4, cby + 1, 1, 1);
    const claw = Math.sin(t * 3) > 0.6 ? -1 : 0;
    ctx.fillRect(cbx + 3, cby + claw, 2, 1);
    ctx.fillStyle = '#2a2a34';
    ctx.fillRect(cbx + 1, cby, 1, 1);
    ctx.fillRect(cbx + 3, cby, 1, 1);
    // golfinho saltando em arco a cada 7s (direção alterna)
    const dT = t % 7;
    if (dT < 1.4) {
      const dir = Math.floor(t / 7) % 2 ? -1 : 1;
      const p = dT / 1.4;
      const dx = Math.round(dir > 0 ? 60 + p * 340 : 400 - p * 340);
      const dy = Math.round(396 - Math.sin(p * Math.PI) * 26);
      ctx.fillStyle = '#7a8ca0';
      ctx.fillRect(dx, dy, 5, 2);
      ctx.fillRect(dx + (dir > 0 ? 5 : -1), dy - 1, 1, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(dx - dir * 6, 398, 3, 1);
      ctx.fillRect(dx + dir * 6, 398, 3, 1);
    }
    // banhistas boiando entre o glitter e a arrebentação
    for (let i = 0; i < 3; i++) {
      const bx = wrapX(i * 173 + t * 5 - camX * 0.4, VIEW_W + 60, 30);
      const by = 393 + (i % 2) + Math.round(Math.sin(t * 2 + i * 2.1) * 1);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(bx - 2, by + 3, 5, 1);
      ctx.fillStyle = SWIM_CAP;
      ctx.fillRect(bx, by, 2, 1);
      ctx.fillStyle = SWIM_SKIN[i];
      ctx.fillRect(bx, by + 1, 2, 2);
    }
    // cacistas de kitesurf cruzando o mar (velocidades e direções opostas)
    const KITE_SPAN = VIEW_W + 140;
    for (let i = 0; i < 2; i++) {
      const dir = i === 0 ? 1 : -1;
      const kx = dir > 0
        ? wrapX(t * (30 + i * 8) + i * 300 - camX * 0.4, KITE_SPAN, 70)
        : Math.round(VIEW_W + 70 - ((((t * (24 + i * 6) + i * 300 - camX * 0.4) % KITE_SPAN) + KITE_SPAN) % KITE_SPAN));
      const ky = i === 0 ? 376 : 389;
      const bob = Math.round(Math.sin(t * 2.4 + i * 2) * 1);
      // esteira branca na esteira da prancha
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(kx - dir * 8, ky + 3, 6, 1);
      ctx.fillRect(kx - dir * 14, ky + 3, 4, 1);
      // prancha
      ctx.fillStyle = '#1d2733';
      ctx.fillRect(kx - 2, ky + 2 + bob, 6, 1);
      // corpo
      ctx.fillStyle = '#141a24';
      ctx.fillRect(kx, ky - 2 + bob, 2, 4);
      // mastro + vela
      ctx.fillStyle = '#3a3f4a';
      ctx.fillRect(kx + 1, ky - 8 + bob, 1, 6);
      ctx.fillStyle = i === 0 ? '#e84a2a' : '#4a9fff';
      ctx.fillRect(kx - 2, ky - 12 + bob, 6, 4);
      ctx.fillRect(kx - 3, ky - 11 + bob, 1, 2);
      // linha de força da vela até a prancha
      ctx.fillStyle = 'rgba(240,240,240,0.5)';
      ctx.fillRect(kx + 1, ky - 8 + bob, 1, 1);
      ctx.fillRect(kx + 2, ky - 6 + bob, 1, 1);
      ctx.fillRect(kx + 3, ky - 4 + bob, 1, 1);
    }
    // frequentadores caminhando na areia (faixa 198-215, atrás dos tiles)
    const SHIRTS = ['#e84a2a', '#4a9fff', '#ffd23f', '#8fe070'];
    for (let i = 0; i < 4; i++) {
      const wx = Math.round(((t * (9 + i * 2) + i * 137) % (VIEW_W + 60)) - 30);
      const step = Math.sin(t * 7 + i * 1.9) > 0 ? 1 : 0;
      // cabeça + torso
      ctx.fillStyle = '#d9a066';
      ctx.fillRect(wx, 410, 2, 2);
      ctx.fillStyle = SHIRTS[i];
      ctx.fillRect(wx, 412, 2, 4);
      // pernas alternadas
      ctx.fillStyle = '#2a2f3a';
      ctx.fillRect(wx - step, 416, 1, 3);
      ctx.fillRect(wx + 1 + step, 416, 1, 3);
    }
    // gaivotas com flap senoidal
    for (let i = 0; i < 2; i++) {
      const gx = Math.round(((t * (26 + i * 9) + i * 400) % (VIEW_W + 80)) - 40);
      const gy = 40 + i * 16 + Math.round(Math.sin(t * 1.1 + i * 2) * 4);
      const flap = Math.sin(t * 9 + i * 3) > 0 ? -2 : 0;
      ctx.fillStyle = '#f4f4f4';
      ctx.fillRect(gx, gy, 2, 1);
      ctx.fillRect(gx - 2, gy + flap, 2, 1);
      ctx.fillRect(gx + 2, gy + flap, 2, 1);
    }
    // gaivota em mergulho na arrebentação: entra fora da tela, espurra,
    // recupera e sai (ciclo 6s)
    const du = (t % 6) / 6;
    if (du < 0.6) {
      let dgx, dgy;
      if (du < 0.4) { const v = du / 0.4; dgx = 680 - Math.round(v * 240); dgy = 300 + Math.round(v * v * 96); }
      else if (du < 0.5) { dgx = 440; dgy = 396; }
      else { const v = (du - 0.5) / 0.1; dgx = 440 + Math.round(v * 260); dgy = 396 - Math.round(v * v * 200); }
      const dflap = Math.sin(t * 9) > 0 ? -2 : 0;
      // sublinhado escuro: gaivota branca leria invisível nas fachadas brancas
      ctx.fillStyle = 'rgba(20,30,50,0.35)';
      ctx.fillRect(dgx - 1, dgy + 1, 4, 1);
      ctx.fillStyle = '#f4f4f4';
      ctx.fillRect(dgx, dgy, 2, 1);
      ctx.fillRect(dgx - 2, dgy + dflap, 2, 1);
      ctx.fillRect(dgx + 2, dgy + dflap, 2, 1);
      if (du >= 0.38 && du < 0.56) {
        // gotas sobre o azul do mar (na faixa de espuma branca ficariam invisiveis)
        // gotas em bob defasado: splash parado por 1.1s pareceraria sticker
        const db1 = Math.round(Math.sin(t * 18) * 1);
        const db2 = Math.round(Math.sin(t * 18 + 2.1) * 1);
        const db3 = Math.round(Math.sin(t * 18 + 4.2) * 1);
        ctx.fillStyle = 'rgba(240,250,255,0.9)';
        ctx.fillRect(dgx - 2, 393 + db1, 2, 2);
        ctx.fillRect(dgx + 1, 390 + db2, 1, 1);
        ctx.fillRect(dgx + 3, 394 + db3, 2, 1);
      }
    }
    // sombras de nuvens deslizando sobre a areia
    for (let i = 0; i < 3; i++) {
      const shx = ((t * (6 + i * 2) + i * 200) % (VIEW_W + 160)) - 80;
      ctx.fillStyle = 'rgba(20,30,50,0.07)';
      ctx.beginPath();
      ctx.ellipse(Math.round(shx), 412 + i * 4, 46, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // lanchas cruzando o mar (parallax lento)
    for (let i = 0; i < 2; i++) {
      const bxp = ((t * (9 + i * 4) + i * 330) % (VIEW_W + 120)) - 60;
      const byp = 380 + i * 10 + Math.round(Math.sin(t * 2 + i) * 1.5);
      ctx.fillStyle = '#7a2a1a';
      ctx.fillRect(Math.round(bxp), byp, 16, 3);
      // linha d'água branca no bordo inferior do casco
      ctx.fillStyle = '#e8f4ff';
      ctx.fillRect(Math.round(bxp), byp + 2, 16, 1);
      ctx.fillStyle = '#f4f4f4';
      ctx.beginPath();
      ctx.moveTo(bxp + 8, byp);
      ctx.lineTo(bxp + 8, byp - 9);
      ctx.lineTo(bxp + 14, byp);
      ctx.closePath();
      ctx.fill();
      // bandeirola verde no tope do mastro (regnata)
      ctx.fillStyle = '#009c3b';
      ctx.fillRect(Math.round(bxp) + 8, byp - 11, 3, 2);
      // rastro de esteira na linha d'água (3 traços 1px, alfa decrescente)
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = `rgba(255,255,255,${0.62 - k * 0.16})`;
        ctx.fillRect(Math.round(bxp) - 4 - k * 5, byp + 3, 5 + k * 2, 1);
      }
    }
    // helicóptero da praia cruzando o céu a cada ~16s (rotor piscando, 6s visível)
    {
      const ph = t % 16;
      if (ph < 6) {
        const dir = Math.floor(t / 16) % 2 ? -1 : 1;
        const hx = Math.round(dir > 0 ? -30 + (ph / 6) * (VIEW_W + 60) : VIEW_W + 30 - (ph / 6) * (VIEW_W + 60));
        const hy = 84 + Math.round(Math.sin(t * 2) * 2);
        ctx.fillStyle = '#3a4a5a';
        ctx.fillRect(hx, hy, 14, 5);
        ctx.fillRect(hx - 8, hy + 1, 8, 2);
        ctx.fillRect(hx - 9, hy - 2, 1, 4);
        ctx.fillStyle = '#9adcff';
        ctx.fillRect(hx + 11, hy + 1, 2, 2);
        ctx.fillStyle = '#2a3038';
        ctx.fillRect(hx + 3, hy - 1, 1, 1);
        const rotor = Math.floor(t * 24) % 2;
        ctx.fillStyle = 'rgba(30,36,44,0.8)';
        ctx.fillRect(hx - 10 + rotor * 3, hy - 2, 24 - rotor * 6, 1);
        ctx.fillRect(hx + 2, hy - 4, 1, 2);
        ctx.fillRect(hx - 6, hy + 6, 10, 1);
      }
    }
    // jato distante com esteira de condensação a cada ~23s
    {
      const ph = t % 23;
      if (ph < 9) {
        const jx = Math.round(-20 + (ph / 9) * (VIEW_W + 40));
        ctx.fillStyle = '#4a5666';
        ctx.fillRect(jx, 34, 3, 1);
        ctx.fillRect(jx - 1, 33, 1, 3);
        for (let k = 1; k <= 5; k++) {
          ctx.globalAlpha = 0.30 - k * 0.05;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(jx - 4 - k * 6, 34, 5, 1);
        }
        ctx.globalAlpha = 1;
      }
    }
    // brilho do mar: dashes que piscam com o tempo
    for (let i = 0; i < 14; i++) {
      const a = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
      if (a < 0.35) continue;
      ctx.globalAlpha = (a - 0.35) * 0.5;
      ctx.fillStyle = '#eaf6ff';
      ctx.fillRect((i * 97 + Math.floor(Math.sin(i * 5) * 40) + VIEW_W) % VIEW_W, 362 + (i % 5) * 8, 3, 1);
    }
    ctx.globalAlpha = 1;
    // frondes das palmeiras balançando + bola de vôlei quicando (parallax 0.4)
    {
      const meta = bgMeta.get(theme);
      if (meta) {
        for (const [px, ph] of meta.palms) {
          let sx = px - off;
          if (sx < -40) sx += W2;
          else if (sx > VIEW_W + 40) sx -= W2;
          if (sx < -40 || sx > VIEW_W + 40) continue;
          const sway = Math.sin(t * 1.4 + px * 0.13) * 2;
          const topX = Math.round(sx + 1 + sway);
          const topY = 448 - ph;
          ctx.fillStyle = '#2a7a3a';
          for (let a = 0; a < 6; a++) {
            const ang = (a / 6) * Math.PI * 2;
            ctx.fillRect(topX + Math.round(Math.cos(ang) * 9) - 1, topY + Math.round(Math.sin(ang) * 4) - 1, 8, 3);
            ctx.fillRect(topX + Math.round(Math.cos(ang) * 4) - 1, topY + Math.round(Math.sin(ang) * 2) - 1, 5, 2);
          }
        }
        const per = 1.6;
        const cyc = (t / per) % 2;
        const side = Math.floor(cyc);
        const u2 = cyc - side;
        const x0 = meta.netX - 6;
        const x1 = meta.netX + 64;
        const bxr = side ? x1 + (x0 - x1) * u2 : x0 + (x1 - x0) * u2;
        const byr = 410 - Math.abs(Math.sin(u2 * Math.PI * 2)) * 18;
        let sbx = Math.round(bxr - off);
        if (sbx < -20) sbx += W2;
        else if (sbx > VIEW_W + 20) sbx -= W2;
        if (sbx > -20 && sbx < VIEW_W + 20) {
          ctx.fillStyle = 'rgba(0,0,0,0.15)';
          ctx.fillRect(sbx, 420, 2, 1);
          ctx.fillStyle = '#ffd23f';
          ctx.fillRect(sbx, Math.round(byr), 2, 2);
        }
      }
    }
    // pescadores na beira-mar com boia balançando
    for (let i = 0; i < 3; i++) {
      const fx = wrapX(230 + i * 470 - camX, VIEW_W + 240, 120);
      if (fx < -12 || fx > VIEW_W + 12) continue;
      ctx.fillStyle = i === 0 ? '#3a6a8a' : i === 1 ? '#c0392b' : '#2a7a3a';
      ctx.fillRect(fx, 395, 3, 6);
      ctx.fillStyle = '#d9a066';
      ctx.fillRect(fx, 393, 2, 2);
      ctx.fillStyle = '#8a5a34';
      ctx.fillRect(fx + 3, 396, 1, 1);
      ctx.fillRect(fx + 4, 394, 1, 1);
      ctx.fillRect(fx + 5, 392, 1, 1);
      ctx.fillRect(fx + 6, 390, 1, 1);
      const bob = Math.round(Math.sin(t * 2 + i * 2) * 1);
      ctx.fillStyle = 'rgba(240,250,255,0.7)';
      ctx.fillRect(fx + 6, 391, 1, 4 + bob);
      ctx.fillStyle = '#e84a2a';
      ctx.fillRect(fx + 6, 395 + bob, 2, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(fx, 402, 3, 1);
    }
    // boias de sinalização balançando no mar
    for (let i = 0; i < 3; i++) {
      const bx4 = wrapX(140 + i * 260 - camX * 0.4, VIEW_W + 120, 60) + Math.round(Math.sin(t * 1.2 + i * 2) * 2);
      const by4 = 378 + i * 6 + Math.round(Math.sin(t * 2.4 + i) * 1.5);
      ctx.fillStyle = '#e84a2a';
      ctx.fillRect(bx4, by4, 3, 3);
      ctx.fillStyle = '#f4f4f4';
      ctx.fillRect(bx4, by4 + 1, 3, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(bx4 - 1, by4 + 3, 5, 1);
    }
    // cargueiro distante cruzando o horizonte no sentido oposto
    {
      const shx = wrapX(VIEW_W + 40 - ((t * 3) % (VIEW_W + 160)) - camX * 0.4, VIEW_W + 160, 40);
      ctx.fillStyle = '#3a4048';
      ctx.fillRect(shx, 352, 26, 4);
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(shx + 4, 349, 5, 3);
      ctx.fillRect(shx + 10, 349, 5, 3);
      ctx.fillStyle = '#f4f4f4';
      ctx.fillRect(shx + 19, 347, 3, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(shx + 26, 354, 4, 1);
      ctx.fillRect(shx + 31, 355, 3, 1);
    }
    // veleiros distantes navegando no horizonte
    for (let i = 0; i < 2; i++) {
      const sx2 = wrapX(i * 400 + t * 4 - camX * 0.4, VIEW_W + 60, 30);
      const sy2 = 360 + i * 6;
      // esteira curta (mesmo tratamento do cargueiro); veleiro segue para a direita
      ctx.fillStyle = 'rgba(240,250,255,0.5)';
      ctx.fillRect(sx2 - 4, sy2 + 1, 4, 1);
      ctx.fillStyle = '#2a3038';
      ctx.fillRect(sx2, sy2, 6, 2);
      ctx.fillStyle = '#f4f4f4';
      ctx.fillRect(sx2 + 2, sy2 - 6, 1, 6);
      ctx.fillRect(sx2 + 3, sy2 - 5, 3, 4);
      ctx.fillRect(sx2 + 1, sy2 - 4, 2, 3);
    }
    // jet ski cruzando o mar com esteira e respingo
    {
      const ph = t % 11;
      if (ph < 5) {
        const dir = Math.floor(t / 11) % 2 ? -1 : 1;
        const jx = Math.round((dir > 0 ? -24 + (ph / 5) * (VIEW_W + 48) : VIEW_W + 24 - (ph / 5) * (VIEW_W + 48)) - camX * 0.4);
        const jy = 390 + Math.round(Math.sin(t * 5) * 1);
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillRect(jx - dir * 6, jy + 2, 4, 1);
        ctx.fillRect(jx - dir * 12, jy + 2, 5, 1);
        ctx.fillRect(jx - dir * 4, jy - 1, 2, 2);
        ctx.fillStyle = '#e84a2a';
        ctx.fillRect(jx, jy, 8, 2);
        ctx.fillStyle = '#f0f0e0';
        ctx.fillRect(jx + 6, jy, 2, 2);
        ctx.fillStyle = '#141a24';
        ctx.fillRect(jx + 2, jy - 3, 2, 3);
      }
    }
    // rajadas de vento arrastando areia seca (faixa 408-444)
    ctx.fillStyle = 'rgba(247,231,188,0.30)';
    for (let i = 0; i < 12; i++) {
      const sp = 40 + (i % 4) * 14;
      const wx = Math.round((((i * 97 - t * sp) % (VIEW_W + 40)) + (VIEW_W + 40)) % (VIEW_W + 40)) - 20;
      ctx.fillRect(wx, 408 + ((i * 31) % 36), 6 + (i % 3) * 4, 1);
    }
    // respingos da arrebentação subindo e desvanecendo (8 colunas fixas)
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) {
      const p = (t * 0.6 + i / 8) % 1;
      const sz = 1 + Math.round(p * 2);
      ctx.globalAlpha = (1 - p) * 0.30;
      ctx.fillRect(20 + i * 79, Math.round(402 - p * 9), sz, sz);
    }
    ctx.globalAlpha = 1;
  } else if (theme === 'morro') {
    // aves em círculo lento sobre o morro (orbita + flap senoidal)
    ctx.fillStyle = '#2a2a34';
    for (let i = 0; i < 3; i++) {
      const a = t * 0.45 + i * 2.1;
      const bx = Math.round(240 + Math.cos(a) * (70 + i * 22));
      const by = Math.round(52 + Math.sin(a) * (10 + i * 4) + i * 6);
      const flap = Math.sin(t * 7 + i * 2) > 0 ? -1 : 0;
      ctx.fillRect(bx, by, 2, 1);
      ctx.fillRect(bx - 2, by + flap, 2, 1);
      ctx.fillRect(bx + 2, by + flap, 2, 1);
    }
    // varal animado: roupas balançam com o vento (mesmo parallax do feat)
    const offV = Math.round((camX * 0.4) % W2);
    const shirtsV = ['#e84a2a', '#ffd23f', '#4a9fff', '#8fe070', '#f4f4f4'];
    for (let rep = 0; rep < 2; rep++) {
      for (let i = 0; i < 6; i++) {
        const xl = 128 + i * 40;
        const x0 = xl - offV + rep * W2;
        if (x0 < -40 || x0 > VIEW_W + 8) continue;
        const dx0 = xl - 240;
        const y0 = Math.round(418 - Math.sqrt(Math.max(0, 130 * 130 - dx0 * dx0))) - 5;
        if (y0 > 404) continue;
        ctx.fillStyle = 'rgba(10,12,18,0.55)';
        ctx.fillRect(x0, y0, 30, 1);
        for (let s = 0; s < 3; s++) {
          const sway = Math.round(Math.sin(t * 3 + i + s * 0.7));
          ctx.fillStyle = shirtsV[(i + s) % 5];
          ctx.fillRect(x0 + 4 + s * 9 + sway, y0 + 1, 3, 2);
        }
      }
    }
    // garoa leve com respingos no chão (clima do morro)
    ctx.fillStyle = 'rgba(200,220,255,0.30)';
    for (let i = 0; i < 90; i++) {
      const rx = (i * 61 + Math.round(t * 90)) % (VIEW_W + 20);
      const ry = (i * 37 + Math.round(t * 160)) % VIEW_H;
      ctx.fillRect(rx - 4, ry, 1, 4);
    }
    ctx.fillStyle = 'rgba(200,220,255,0.22)';
    for (let i = 0; i < 8; i++) {
      if (Math.sin(t * 5 + i * 2) > 0.6) ctx.fillRect((i * 67) % VIEW_W, 422, 2, 1);
    }
    // relâmpago distante suave a cada ~13s
    if (t % 13 < 0.12) {
      ctx.fillStyle = 'rgba(220,235,255,0.10)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    // fumaça de chaminé subindo da vertente (2 chaminés em espaço do cache)
    for (let c = 0; c < 2; c++) {
      const cx = c === 0 ? 300 : 170;
      const dxc = cx - 240;
      const cy = Math.round(418 - Math.sqrt(Math.max(0, 130 * 130 - dxc * dxc))) - 18;
      let sx = cx - off;
      if (sx > VIEW_W) sx -= W2;
      if (sx < -8 || sx > VIEW_W) continue;
      ctx.fillStyle = '#141b30';
      ctx.fillRect(sx, cy, 2, 6);
      for (let p = 0; p < 3; p++) {
        const ph = (t * 0.35 + p / 3 + c * 0.17) % 1;
        ctx.globalAlpha = (1 - ph) * 0.35;
        ctx.fillStyle = '#c8d0e0';
        const pw = 3 + Math.round(ph * 3);
        ctx.fillRect(sx + 1 - (pw >> 1) + Math.round(Math.sin(t + p * 2 + c) * 2), cy - 2 - ph * 24, pw, pw);
      }
      ctx.globalAlpha = 1;
    }
    // teleférico do Cantagalo: 2 cabos + cabines em movimento
    ctx.strokeStyle = 'rgba(16,20,30,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 304.5);
    ctx.lineTo(VIEW_W, 286.5);
    ctx.moveTo(0, 311.5);
    ctx.lineTo(VIEW_W, 293.5);
    ctx.stroke();
    for (let k = 0; k < 3; k++) {
      const u1 = ((t * 12 + k * 170) % (VIEW_W + 40)) - 20;
      const u2 = VIEW_W - (((t * 12 + k * 170) % (VIEW_W + 40)) - 20);
      const c1y = 304 - (18 * u1) / VIEW_W;
      const c2y = 311 - (18 * u2) / VIEW_W;
      ctx.fillStyle = '#10141f';
      ctx.fillRect(Math.round(u1), Math.round(c1y), 1, 3);
      ctx.fillRect(Math.round(u2), Math.round(c2y), 1, 3);
      ctx.fillStyle = k % 2 ? '#e84a2a' : '#ffd23f';
      ctx.fillRect(Math.round(u1) - 2, Math.round(c1y) + 3, 6, 5);
      ctx.fillStyle = k % 2 ? '#ffd23f' : '#e84a2a';
      ctx.fillRect(Math.round(u2) - 2, Math.round(c2y) + 3, 6, 5);
    }
    // helicóptero cruzando o céu (referência Metal Slug) com rotor e luz
    const hx = ((t * 46) % (VIEW_W + 240)) - 120;
    const hy = 52 + Math.round(Math.sin(t * 1.3) * 5);
    ctx.fillStyle = '#2a3038';
    ctx.fillRect(Math.round(hx), hy, 20, 7);
    ctx.fillRect(Math.round(hx) + 18, hy + 2, 10, 2);
    ctx.fillRect(Math.round(hx) + 26, hy - 1, 2, 5);
    ctx.fillStyle = '#8fd0f4';
    ctx.fillRect(Math.round(hx) + 16, hy + 1, 4, 3);
    // rotor: borrão oscilando
    const rw = 12 + Math.abs(Math.sin(t * 26)) * 14;
    ctx.fillStyle = 'rgba(200,210,220,0.7)';
    ctx.fillRect(Math.round(hx) + 10 - rw / 2, hy - 3, rw, 1);
    ctx.fillRect(Math.round(hx) + 9, hy - 2, 2, 2);
    // luz de navegação piscando
    if (Math.floor(t * 3) % 2 === 0) {
      ctx.fillStyle = '#ff3a2a';
      ctx.fillRect(Math.round(hx) + 26, hy - 2, 2, 2);
    }
    // holofote do helicóptero varrendo o chão em cone translúcido
    const sweep = Math.sin(t * 0.8) * 6;
    for (let s = 0; s < 7; s++) {
      ctx.globalAlpha = 0.10 - s * 0.012;
      ctx.fillStyle = '#cfe8ff';
      ctx.fillRect(Math.round(hx + 10 - (2 + s * 1.5) + sweep * s * 0.35), hy + 8 + s * 6, 4 + s * 3, 5);
    }
    ctx.globalAlpha = 1;
    if (bg.lit.length) {
    // TV piscando em 2 janelas
    const k = Math.floor(t * 6) % 2;
    for (let i = 0; i < 2; i++) {
      const [wx, wy] = bg.lit[(Math.floor(t * 2) * 7 + i * 13) % bg.lit.length];
      ctx.fillStyle = k === i ? '#8fd0f4' : '#ffd23f';
      ctx.fillRect(wx - (Math.round((camX * 0.4) % W2) % W2), wy, 3, 4);
    }
    }
  } else if (theme === 'sambodromo') {
    // estrelas cintilantes no céu noturno do sambódromo
    ctx.fillStyle = '#f4f4f4';
    for (let i = 0; i < 24; i++) {
      const a = Math.sin(t * 2 + i * 1.7);
      if (a < 0.2) continue;
      ctx.globalAlpha = 0.25 + a * 0.3;
      ctx.fillRect((i * 97 + 31) % VIEW_W, 8 + ((i * 53) % 96), 1, 1);
    }
    ctx.globalAlpha = 1;
    // cordão de bandeirinhas sobre a avenida (catenária senoidal + cores em ciclo)
    for (let i = 0; i < 24; i++) {
      const fx = 8 + i * 20;
      const fy = 320 + Math.round(Math.sin(i * 0.55) * 5);
      ctx.fillStyle = FW_COLORS[i % FW_COLORS.length];
      ctx.fillRect(fx, fy, 3, 4);
    }
    ctx.strokeStyle = 'rgba(240,240,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const fx = 8 + i * 20;
      const fy = 320 + Math.round(Math.sin(i * 0.55) * 5);
      if (i === 0) ctx.moveTo(fx, fy); else ctx.lineTo(fx, fy);
    }
    ctx.stroke();
    // espelhinho suspenso no centro: cabos + esfera com facetas girando
    const mbx = 240;
    const mby = 292;
    ctx.fillStyle = '#1a1030';
    ctx.fillRect(mbx - 24, 0, 1, mby - 6);
    ctx.fillRect(mbx + 24, 0, 1, mby - 6);
    ctx.fillRect(mbx - 24, mby - 6, 24, 1);
    ctx.fillRect(mbx, mby - 6, 24, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.arc(mbx, mby, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8b8cc';
    ctx.beginPath();
    ctx.arc(mbx, mby, 9, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 10; i++) {
      const ang = t * 1.6 + i * 0.628;
      const gx = Math.round(mbx + Math.cos(ang) * 5);
      const gy = Math.round(mby + Math.sin(ang) * 5);
      if (Math.sin(ang * 2 + t) > -0.2) {
        ctx.fillStyle = i % 3 === 0 ? '#fff6c8' : '#f4f4ff';
        ctx.fillRect(gx, gy, 2, 2);
      }
    }
    // fireworks sobre a arquibancada: um estouro por ciclo de 3.4s
    const fwT = t % 3.4;
    if (fwT < 1.1) {
      const seed = Math.floor(t / 3.4);
      const fxw = 60 + ((seed * 137) % 360);
      const fyw = 254 + ((seed * 71) % 38);
      const r = fwT * 26;
      const fade = 1 - fwT / 1.1;
      const col = FW_COLORS[seed % 4];
      ctx.globalAlpha = fade;
      ctx.fillStyle = col;
      for (let i = 0; i < 10; i++) {
        const ang = i * 0.628 + seed;
        ctx.fillRect(Math.round(fxw + Math.cos(ang) * r), Math.round(fyw + Math.sin(ang) * r * 0.8), 2, 2);
      }
      if (fwT < 0.2) { ctx.fillStyle = '#fff6c8'; ctx.fillRect(fxw - 2, fyw - 2, 4, 4); }
      ctx.globalAlpha = 1;
    }
    // laser do espelhinho: 3 feixes finos girando pelo céu da festa
    for (let i = 0; i < 3; i++) {
      const ang = t * 0.9 + i * 2.094;
      const lx = Math.round(mbx + Math.cos(ang) * 84);
      const ly = Math.round(mby + Math.sin(ang) * 42);
      ctx.strokeStyle = FW_COLORS[i % 4];
      ctx.globalAlpha = 0.10 + 0.05 * Math.sin(t * 3 + i);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mbx, mby);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // holofotes balançando
    for (let i = 0; i < 3; i++) {
      const bx = 80 + i * 160 + Math.sin(t * 0.7 + i * 2) * 30;
      ctx.fillStyle = 'rgba(255,246,200,0.10)';
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx - 40, 358);
      ctx.lineTo(bx + 40, 358);
      ctx.closePath();
      ctx.fill();
    }
    // confete caindo
    for (let i = 0; i < 36; i++) {
      const sx = (i * 37) % VIEW_W;
      const sy = ((i * 61) + t * 30 * (1 + (i % 3) * 0.3)) % VIEW_H;
      ctx.fillStyle = ['#e84a2a', '#ffd23f', '#4a9fff', '#8fe070'][i % 4];
      ctx.fillRect(sx + Math.round(Math.sin(t * 2 + i) * 4), Math.round(sy), 2, 2);
    }
    // onda do público (faixa suave, sem borda dura)
    const band = ((t * 40) % (VIEW_W + 160)) - 80;
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(band - 20, 358, 100, 48);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(band, 358, 60, 48);
    // carro alegórico desfilando atrás da linha de jogo
    const fx = ((t * 26) % (VIEW_W + 300)) - 150;
    const fy = 406;
    ctx.fillStyle = '#3a1a5a';
    ctx.fillRect(Math.round(fx), fy, 96, 16);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(Math.round(fx), fy, 96, 2);
    ctx.fillRect(Math.round(fx), fy + 14, 96, 2);
    // cúpula + plumagem
    ctx.fillStyle = '#e84a2a';
    ctx.beginPath();
    ctx.arc(Math.round(fx) + 48, fy, 18, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#8fe070';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(Math.round(fx) + 12 + i * 18, fy - 20 - (i % 2) * 6, 3, 12);
    }
    // luzes do carro piscando em ciclo
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = Math.floor(t * 8 + i) % 2 ? '#fff6c8' : '#4a9fff';
      ctx.fillRect(Math.round(fx) + 6 + i * 12, fy + 6, 3, 3);
    }
    // 2º carro alegórico (mais lento, fase deslocada)
    const fx2 = ((t * 18 + 500) % (VIEW_W + 340)) - 170;
    const fy2 = 410;
    ctx.fillStyle = '#1a3a5a';
    ctx.fillRect(Math.round(fx2), fy2, 72, 12);
    ctx.fillStyle = '#4a9fff';
    ctx.fillRect(Math.round(fx2), fy2, 72, 2);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(Math.round(fx2) + 36, fy2, 12, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#e84a2a';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(Math.round(fx2) + 10 + i * 16, fy2 - 14 - (i % 2) * 4, 3, 9);
    }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = Math.floor(t * 6 + i) % 2 ? '#8fe070' : '#fff6c8';
      ctx.fillRect(Math.round(fx2) + 5 + i * 11, fy2 + 5, 2, 2);
    }
    // glow sticks na arquibancada
    for (let i = 0; i < 12; i++) {
      const gx = (i * 107) % VIEW_W;
      const gy = 364 + (i % 3) * 14;
      ctx.fillStyle = ['#8fe070', '#ff6a9a', '#4a9fff'][i % 3];
      ctx.fillRect(gx + Math.round(Math.sin(t * 3 + i * 2) * 5), gy, 2, 2);
    }
    // confete caindo sobre a pista (40 pontos seeded, zero alloc)
    for (let i = 0; i < 40; i++) {
      const cx = (i * 97 + 13) % VIEW_W;
      const cy = 326 + ((i * 53 + t * 40) % 92);
      ctx.fillStyle = ['#ffd23f', '#e84a2a', '#4a9fff', '#8fe070', '#fff6c8'][i % 5];
      ctx.fillRect(cx + Math.round(Math.sin(t * 2 + i) * 3), cy, 2, 1);
    }
    // público pulando em ondas (3 fileiras sobre a arquibancada)
    const rows = [362, 378, 394];
    const waveX = (t * 70) % (VIEW_W + 160) - 80;
    for (let r = 0; r < 3; r++) {
      for (let px = 0; px < VIEW_W; px += 9) {
        const inWave = Math.abs(px - waveX) < 34;
        const ph = Math.sin(t * 4 + px * 0.13 + r * 2.1);
        if (!inWave && ph < 0.55) continue;
        ctx.fillStyle = ['#e84a2a', '#ffd23f', '#4a9fff', '#8fe070'][(px / 9 + r) % 4 | 0];
        ctx.fillRect(px, rows[r] - (inWave || ph > 0.85 ? 2 : 0), 2, 2);
      }
    }
    // flashes de câmera da plateia (12 pontos seeded piscando)
    for (let i = 0; i < 12; i++) {
      if (Math.sin(t * 6 + i * 2.7) < 0.94) continue;
      const fx = (i * 83 + 41) % VIEW_W;
      const fy = rows[i % 3] - 3;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(fx, fy, 2, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.30)';
      ctx.fillRect(fx - 1, fy, 4, 2);
      ctx.fillRect(fx, fy - 1, 2, 4);
    }
  }
}
