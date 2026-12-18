// Loop principal, estados de jogo e colisões. Junta engine, player, inimigos,
// sprites, áudio e as três fases. Unidades: pixels, dt = 1 frame a 60fps.
import {
  TILE, VIEW_W, VIEW_H, GRAVITY, MAX_FALL,
  Grid, Input, Particles, cameraFor, moveWithCollision, overlaps,
} from './engine.js';
import {
  createPlayer, updatePlayer, growPlayer, shrinkPlayer, killPlayer, knockback,
} from './player.js';
import { createEnemy } from './enemies.js';
import { drawBackground, drawDeco, drawTile, drawPlayer, drawItem, drawEnemy, drawBullet, drawExplosion, drawMuzzle } from './sprites.js';
import { Sfx, Music } from './audio.js';
import { LEVELS } from './levels.js';
import { drawHUD, drawOverlay, drawTitle, THEME_ACCENT } from './ui.js';
import { createScene3D } from './scene3d.js';

// 3D real (Three.js) só na fase 1; null = fallback 2D.
let scene3d = null;

// Pixel-perfect: escala inteira do mundo 480x272; letterbox pelo flex-center do body.
const MAX_K = 4;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
ctx.imageSmoothingEnabled = false;

function applyScale() {
  const availW = Math.max(240, window.innerWidth - 24);
  const availH = Math.max(200, window.innerHeight * 0.9);
  const k = Math.max(1, Math.min(MAX_K, Math.floor(Math.min(availW / VIEW_W, availH / VIEW_H))));
  canvas.width = VIEW_W * k;
  canvas.height = VIEW_H * k;
  // em telas menores que o mundo, encolhe com graça (proporcional, pixelated)
  const cw = Math.min(VIEW_W * k, availW);
  canvas.style.width = `${cw}px`;
  canvas.style.height = `${Math.round(cw * VIEW_H / VIEW_W)}px`;
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  ctx.imageSmoothingEnabled = false;
}
applyScale();
let scaleQueued = false;
window.addEventListener('resize', () => {
  if (scaleQueued) return;
  scaleQueued = true;
  requestAnimationFrame(() => { scaleQueued = false; applyScale(); });
});

const STEP = 1000 / 60;
const SPAWN_X = 32;
const SPAWN_Y = 416; // 208 + TOP_PAD(13)*16 — grade 640×480 (PLAN-10)
const LIVES = 3;

const input = new Input(window);
const particles = new Particles();

let state = 'title';
let stateT = 0;
let introT = 0;
let bossCardT = 0;
let bossSeen = false;
let checkpoints = [];
let cpIndex = -1;
let contT = 0;
let continues = 2;
let t = 0;
let score = 0;
let coins = 0;
let lives = LIVES;
let levelIndex = 0;
let level = LEVELS[0];
let grid = null;
let player = null;
let enemies = [];
let items = [];
let bullets = [];
let camX = 0;
// pan estéreo de SFX pela posição na tela (-0.8..0.8)
const panAt = (x) => Math.max(-0.8, Math.min(0.8, (x - camX - VIEW_W / 2) / (VIEW_W / 2)));
let cleared = false;
let deathDone = false;

// Frases meme flutuantes (popups) em eventos do jogo.
const MEMES = ['SACADE!', 'TÁ PAGO', 'PIX?', 'CARACA!', 'TÁ OGUM!'];
let popups = [];
let shake = 0;
// FX Metal Slug: congelamento de impacto, explosões animadas, muzzle flash
let hitstop = 0;
let explosions = [];
let muzzles = [];
let vignette = null;
let flash = 0; // flash de tela (mortes do boss)
const embers = []; // embers ambientais por fase
const gradingCache = new Map(); // grading por tema; morro/sambodromo mantêm o gradiente original

function getGrading(theme) {
  let grading = gradingCache.get(theme);
  if (grading) return grading;
  grading = document.createElement('canvas');
  grading.width = VIEW_W;
  grading.height = VIEW_H;
  const g = grading.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
  const coastal = theme === 'copacabana';
  grad.addColorStop(0, coastal ? 'rgba(140,210,255,0.06)' : 'rgba(255,150,60,0.05)');
  grad.addColorStop(0.6, coastal ? 'rgba(255,240,200,0.03)' : 'rgba(255,110,40,0.06)');
  grad.addColorStop(1, coastal ? 'rgba(230,160,80,0.10)' : 'rgba(200,60,30,0.10)');
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  gradingCache.set(theme, grading);
  return grading;
}

// mapeia vida restante -> frame 0..9 da explosão
function explFrame(e) {
  return Math.max(0, Math.min(9, Math.floor(((e.max - e.life) * 10) / e.max)));
}

function spawnAmbientEmbers() {
  if (embers.length > 36) return;
  if (Math.random() < 0.25) {
    embers.push({
      x: camX + Math.random() * VIEW_W,
      y: 40 + Math.random() * (VIEW_H - 60),
      vx: -4 + Math.random() * 8,
      vy: -6 - Math.random() * 14,
      life: 60 + Math.random() * 80,
      max: 140,
    });
  }
}

function getVignette() {
  if (vignette) return vignette;
  vignette = document.createElement('canvas');
  vignette.width = VIEW_W;
  vignette.height = VIEW_H;
  const g = vignette.getContext('2d');
  const grad = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(8,4,16,0.34)');
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  return vignette;
}

function popup(x, y, text) {
  popups.push({ x, y, text, life: 70 });
}

function memePopup(x, y) {
  if (Math.random() < 0.5) popup(x, y, MEMES[Math.floor(Math.random() * MEMES.length)]);
}

function updatePopups() {
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.y -= 0.4;
    p.life -= 1;
    if (p.life <= 0) popups.splice(i, 1);
  }
}

function spawnPlayer() {
  player = createPlayer(SPAWN_X, SPAWN_Y);
  // contrato do enemies.js: onTouch pode chamar world.player.knockback(dir)
  player.knockback = (dir) => knockback(player, dir);
  deathDone = false;
}

function loadLevel(i) {
  levelIndex = i;
  level = LEVELS[i];
  grid = new Grid(level.map, level.theme);
  if (scene3d) { scene3d.dispose(); scene3d = null; }
  if (i === 0) {
    try {
      scene3d = createScene3D();
      if (scene3d) scene3d.build(grid);
      else scene3d = null;
    } catch (e) {
      console.warn('3D indisponível, usando 2D:', e);
      scene3d = null;
    }
  }
  // checkpoints: 3 por fase, em terreno livre a 35%/62%/85% da largura
  checkpoints = [];
  cpIndex = -1;
  for (const r of [0.35, 0.62, 0.85]) {
    const from = Math.floor(grid.w * r);
    for (let tx = from; tx < Math.min(grid.w, from + 30); tx++) {
      let placed = false;
      for (let ty = 3; ty < grid.h - 1; ty++) {
        if (grid.solid(tx, ty) && !grid.solid(tx, ty - 1) && !grid.solid(tx, ty - 2)) {
          checkpoints.push({ x: tx * TILE + 8, y: ty * TILE });
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
  }
  enemies = level.enemies.map((e) => createEnemy(e.type, e.tx * TILE, e.ty * TILE));
  items = [];
  bullets = [];
  popups = [];
  particles.list.length = 0;
  cleared = false;
  explosions.length = 0;
  muzzles.length = 0;
  hitstop = 0;
  flash = 0;
  introT = 150;
  bossCardT = 0;
  bossSeen = false;
  embers.length = 0;
  Sfx.setAmbience(level.theme);
  spawnPlayer();
  camX = Math.round(cameraFor(player.x + player.w / 2, grid));
}

function startGame() {
  score = 0;
  coins = 0;
  lives = LIVES;
  continues = 2;
  contT = 0;
  loadLevel(0);
  state = 'playing';
  stateT = 0;
  Sfx.init();
  Sfx.play('start');
}

function makeWorld() {
  return {
    t,
    grid,
    player,
    enemies,
    spawn(e) { enemies.push(e); },
    spawnBullet(b) { bullets.push(b); },
    fx(x, y, color, count) { particles.burst(x, y, count ?? 8, color ?? '#ffd23f'); },
    sfx(name) { Sfx.play(name); },
    addScore(n) { score += n; },
  };
}

function hurtPlayer(dir) {
  if (player.dead || player.invuln > 0) return;
  if (player.big) {
    shrinkPlayer(player);
    knockback(player, dir || 1);
    Sfx.play('hurt');
    particles.burst(player.x + player.w / 2, player.y + 4, 10, '#ffe33a', 2.4);
  } else {
    killPlayer(player);
    Sfx.play('hurt');
    shake = 6;
  }
}

// Varre os tiles sob a caixa do jogador (moeda, espinho, bandeira).
function forPlayerTiles(fn) {
  const tx0 = Math.floor(player.x / TILE);
  const tx1 = Math.floor((player.x + player.w - 1) / TILE);
  const ty0 = Math.floor(player.y / TILE);
  const ty1 = Math.floor((player.y + player.h - 1) / TILE);
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) fn(tx, ty);
  }
}

// Tiro estilo Metal Slug: mira na direção que se segura (cima/baixo),
// máx. 3 projéteis do jogador na tela, cadência de 10 frames.
function tryShoot() {
  if (player.shootCd > 0) return;
  if (bullets.filter((b) => b.from === 'player').length >= 3) return;
  let vx = player.dir * 6.5;
  let vy = 0;
  if (input.held('up')) {
    vx = 0;
    vy = -6.5;
  } else if (!player.onGround && input.held('down')) {
    vx = 0;
    vy = 6.5;
  }
  bullets.push({
    from: 'player', kind: 'pinga', w: 4, h: 3, vx, vy, life: 90,
    x: player.x + player.w / 2 - 2 + (vx !== 0 ? Math.sign(vx) * 7 : 0),
    y: player.y + (vy < 0 ? -2 : vy > 0 ? player.h - 1 : 5),
  });
  player.shootCd = 10;
  player.aim = vy < 0 ? 'up' : vy > 0 ? 'down' : 'fwd';
  player.aimT = 8;
  muzzles.push({
    x: player.x + player.w / 2 + (vy !== 0 ? 0 : player.dir * 9),
    y: player.y + (vy < 0 ? 2 : vy > 0 ? player.h - 2 : 6),
    dir: vy !== 0 ? 1 : player.dir,
    life: 3,
  });
  Sfx.play('shoot');
}

function updateBullets(world) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx;
    b.y += b.vy;
    b.life -= 1;
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    let dead = b.life <= 0
      || b.x < camX - 48 || b.x > camX + VIEW_W + 48
      || b.y < -24 || b.y > grid.h * TILE + 24;
    if (!dead && grid.solid(Math.floor(cx / TILE), Math.floor(cy / TILE))) {
      particles.burst(cx, cy, 3, '#ffd23f', 1.2);
      dead = true;
    }
    if (!dead) {
      if (b.from === 'enemy') {
        // projétil inimigo (garrafa/rolha): só acerta o jogador, hit único
        if (!player.dead && overlaps(b, player)) {
          particles.burst(cx, cy, 4, '#ffffff', 1.4);
          hurtPlayer(Math.sign(b.vx) || 1);
          dead = true;
        }
      } else {
        for (const e of enemies) {
          if (!e.alive || !overlaps(b, e)) continue;
          const res = e.hurt(world, Math.sign(b.vx) || 1);
          if (res === 'dead') {
            score += e.type === 'bicheiro' ? 500 : 100;
            Sfx.play('stomp', panAt(e.x));
            particles.burst(e.x + e.w / 2, e.y + e.h / 2, 12, '#ffd23f', 2.6);
            onEnemyDeath(e);
          } else {
            score += 50;
            Sfx.play('hit', panAt(e.x));
            hitstop = 2;
            particles.burst(cx, cy, 5, '#ffffff', 1.6);
          }
          dead = true;
          break;
        }
      }
    }
    if (dead) bullets.splice(i, 1);
  }
}

// Morte de inimigo: +score flutuante, arrastão solta celular roubado,
// boss explode de verdade (burst duplo + anel + screen shake); meme flutua.
function onEnemyDeath(e) {
  popup(e.x, e.y - 4, e.type === 'bicheiro' ? '+500' : '+100');
  hitstop = e.type === 'bicheiro' ? 6 : 3;
  const ex = { x: e.x + e.w / 2, y: e.y + e.h / 2, life: 26, max: 26, scale: e.type === 'bicheiro' ? 3 : 2 };
  explosions.push(ex);
  if (e.type === 'arrastao') {
    items.push({
      kind: 'celular',
      x: e.x + e.w / 2 - 5, y: e.y - 8,
      w: 10, h: 12, vx: 0, vy: -2.4,
      onGround: false, hitWall: false, hitCeil: false,
    });
  } else if (e.type === 'bicheiro') {
    // cadeia de explosões + flash de tela (impacto Metal Slug)
    flash = 1;
    for (let k = 1; k <= 3; k++) {
      explosions.push({
        x: ex.x + k * 14 - 21,
        y: ex.y - k * 6 + 8,
        life: 26,
        max: 26,
        scale: 2.2,
        delay: k * 7,
      });
    }
    Sfx.play('explode', panAt(e.x));
    particles.burst(e.x + e.w / 2, e.y + e.h / 2, 24, '#ff7a3d', 3.4);
    particles.burst(e.x + e.w / 2, e.y + e.h / 2, 16, '#ffd23f', 2.2);
    particles.burstRing(e.x + e.w / 2, e.y + e.h / 2, 16, '#fff6c8', 2.6);
    shake = 9;
  }
  memePopup(e.x, e.y - 16);
}

function updatePlaying() {
  // hitstop: congela a simulação alguns frames no impacto (estilo MS)
  if (hitstop > 0) {
    hitstop -= 1;
    return;
  }
  if (introT > 0) introT--;
  if (bossCardT > 0) bossCardT--;
  if (!bossSeen && introT <= 0 && enemies.some((e) => e.type === 'bicheiro' && e.alive
      && e.x + e.w > camX - 24 && e.x < camX + VIEW_W - 40)) {
    bossSeen = true;
    bossCardT = 130;
    Sfx.play('boss');
  }
  stateT++;
  if (input.press('pause')) {
    state = 'paused';
    return;
  }

  const world = makeWorld();
  const wasOnGround = player.onGround;
  updatePlayer(player, input, grid, { jump: () => Sfx.play('jump') });
  if (player.aimT > 0) player.aimT -= 1;
  if (!wasOnGround && player.onGround && !player.dead) {
    particles.dust(player.x + player.w / 2, player.y + player.h, 5);
    Sfx.play('land');
    if (grid.theme === 'morro') {
      // pouso na garoa levanta respingo frio
      particles.burst(player.x + player.w / 2, player.y + player.h, 6, '#9fc8ff', 1.6);
    }
  }
  if (player.onGround && !player.dead && Math.abs(player.vx) > 2.4 && player.frame % 7 === 0) {
    particles.dust(player.x + player.w / 2 - player.dir * 5, player.y + player.h, 2);
  }

  // ativa checkpoints ao passar deles (do último para o primeiro)
  for (let i = checkpoints.length - 1; i > cpIndex; i--) {
    if (player.x + player.w / 2 > checkpoints[i].x - 4) {
      cpIndex = i;
      Sfx.play('power');
      particles.burst(checkpoints[i].x, checkpoints[i].y - 8, 10, '#ffd23f', 2.0);
      break;
    }
  }

  if (player.dead) {
    if (!deathDone && player.deadTimer > 90) {
      deathDone = true;
      lives -= 1;
      if (lives <= 0) {
        if (continues > 0) {
          // arcade: tela CONTINUE com contagem em vez de gameover direto
          continues -= 1;
          contT = 9;
          state = 'continue';
          stateT = 0;
          deathDone = false;
          Sfx.play('start');
          Sfx.setAmbience(null);
        } else {
          state = 'gameover';
          stateT = 0;
          Sfx.play('gameover');
          Sfx.setAmbience(null);
        }
      } else {
        // respawn no último checkpoint ativado (ou no início da fase)
        const cp = cpIndex >= 0 ? checkpoints[cpIndex] : null;
        if (cp) {
          player.x = cp.x - player.w / 2;
          player.y = cp.y - player.h - 1;
          player.vx = 0;
          player.vy = 0;
          player.dead = false;
          player.invuln = 90;
          deathDone = false;
          camX = Math.round(cameraFor(player.x + player.w / 2, grid));
        } else {
          spawnPlayer();
        }
      }
    }
    return;
  }

  if (player.y > grid.h * TILE + 16) {
    killPlayer(player);
    Sfx.play('hurt');
    return;
  }

  // bloco de item atingido de baixo: vira bloco usado e solta a caipirinha
  if (player.hitCeil && player.ceilTile) {
    const { tx, ty } = player.ceilTile;
    if (grid.at(tx, ty) === '?') {
      grid.set(tx, ty, 'X');
      scene3d?.setTile(tx, ty, 'X');
      items.push({
        kind: 'caipirinha',
        x: tx * TILE + 1, y: ty * TILE - 14,
        w: 14, h: 14, vx: 0, vy: -2.2,
        onGround: false, hitWall: false, hitCeil: false,
      });
      Sfx.play('stomp');
      particles.burst(tx * TILE + 8, ty * TILE, 6, '#ffd23f', 1.8);
    }
  }

  forPlayerTiles((tx, ty) => {
    const ch = grid.at(tx, ty);
    if (ch === 'C') {
      grid.set(tx, ty, '.');
      scene3d?.setTile(tx, ty, '.');
      coins += 1;
      score += 50;
      Sfx.play('coin');
      particles.burst(tx * TILE + 8, ty * TILE + 8, 5, '#a8e06a', 1.6);
    } else if (ch === '^') {
      hurtPlayer(player.x + player.w / 2 < tx * TILE + 8 ? -1 : 1);
    } else if (ch === 'G' && !cleared) {
      cleared = true;
      score += 1000 + lives * 100;
      state = 'clear';
      stateT = 0;
      Sfx.play('clear');
      particles.burst(player.x + player.w / 2, player.y, 20, '#ffd23f', 4);
      particles.burst(player.x + player.w / 2, player.y, 16, '#8fe070', 3.4);
      particles.burst(player.x + player.w / 2, player.y, 16, '#4a9fff', 3.4);
      particles.burstRing(player.x + player.w / 2, player.y + 6, 14, '#fff6c8', 2.8);
    }
  });

  if (player.dead || state !== 'playing') return;

  if (input.press('shoot')) tryShoot();
  if (player.shootCd > 0) player.shootCd -= 1;
  updateBullets(world);
  if (player.dead || state !== 'playing') return;

  // itens flutuantes
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    it.vy = Math.min(it.vy + GRAVITY, MAX_FALL);
    moveWithCollision(it, grid);
    if (overlaps(player, it)) {
      if (it.kind === 'celular') {
        // item roubado do arrastão recuperado: +200 e meme
        score += 200;
        Sfx.play('coin');
        popup(it.x, it.y - 4, 'TÁ PAGO');
        particles.burst(it.x + 5, it.y + 6, 10, '#4a9fff', 2.4);
      } else if (growPlayer(player)) {
        score += 200;
        Sfx.play('power');
        particles.burst(it.x + 7, it.y + 7, 14, '#8fe070', 2.8);
      } else {
        score += 500;
        Sfx.play('coin');
      }
      items.splice(i, 1);
    } else if (it.y > grid.h * TILE + 80) {
      items.splice(i, 1);
    }
  }

  // inimigos: pisão por cima, dano pela lateral
  for (const e of enemies) {
    e.update(1, world);
    if (!e.alive) continue;
    if (!overlaps(player, e)) continue;

    const prevBottom = player.y + player.h - player.vy;
    const stomp = player.vy > 0 && prevBottom <= e.y + 10;
    if (stomp) {
      const res = e.onStomp(world);
      score += res === 'dead' ? (e.type === 'bicheiro' ? 500 : 100) : 50;
      player.y = e.y - player.h;
      player.vy = -4.4;
      player.onGround = false;
      Sfx.play('stomp', panAt(e.x));
      particles.burst(e.x + e.w / 2, e.y + 4, 8, '#ffd23f', 2.2);
      if (res === 'dead') onEnemyDeath(e);
    } else {
      e.onTouch(world);
      hurtPlayer(player.x + player.w / 2 < e.x + e.w / 2 ? -1 : 1);
      if (player.dead) break;
    }
  }
  enemies = enemies.filter((e) => e.alive || e.deadTimer < 22);
  updatePopups();

  // FX: explosões e muzzle flash decaem junto com a simulação
  flash = Math.max(0, flash - 0.05);
  spawnAmbientEmbers();
  for (let i = embers.length - 1; i >= 0; i--) {
    const em = embers[i];
    em.x += em.vx * 0.016;
    em.y += em.vy * 0.016;
    em.life -= 1;
    if (em.life <= 0) embers.splice(i, 1);
  }
  for (let i = explosions.length - 1; i >= 0; i--) {
    if (explosions[i].delay > 0) {
      explosions[i].delay -= 1;
      continue;
    }
    explosions[i].life -= 1;
    if (explosions[i].life <= 0) explosions.splice(i, 1);
  }
  for (let i = muzzles.length - 1; i >= 0; i--) {
    muzzles[i].life -= 1;
    if (muzzles[i].life <= 0) muzzles.splice(i, 1);
  }
}

// Trilha conforme o estado (Music.play é idempotente por id).
function updateMusic() {
  let want = null;
  if (state === 'title') want = 'title';
  else if (state === 'playing') {
    const boss = enemies.some((e) => e.type === 'bicheiro' && e.alive
      && e.x + e.w > camX - 24 && e.x < camX + VIEW_W + 24);
    want = boss ? 'boss' : ['fase1', 'fase2', 'fase3'][levelIndex] || 'fase1';
  }
  if (want) Music.play(want);
  else Music.stop();
}

function step() {
  t += 1 / 60;
  updateMusic();
  if (shake > 0) shake = Math.max(0, shake - 0.35);

  // atalhos de depuração 1/2/3: pulam direto pra fase
  if (state === 'playing') {
    for (let i = 1; i <= 3; i++) {
      if (input.press('lvl' + i)) {
        loadLevel(i - 1);
        state = 'playing';
        stateT = 0;
      }
    }
  }

  if (input.press('mute')) Sfx.setMuted(!Sfx.muted);

  if (state === 'title') {
    if (input.press('start')) startGame();
    return;
  }

  if (state === 'playing') {
    updatePlaying();
    return;
  }

  if (state === 'paused') {
    if (input.press('pause') || input.press('start')) state = 'playing';
    return;
  }

  stateT++;

  if (state === 'clear') {
    particles.update();
    updatePopups();
    if (stateT > 180 || (stateT > 30 && input.press('start'))) {
      if (levelIndex + 1 >= LEVELS.length) {
        state = 'win';
        Sfx.setAmbience(null);
        stateT = 0;
        Sfx.play('win');
        particles.burst(VIEW_W / 2, 120, 60, '#ffd23f', 5);
      } else {
        loadLevel(levelIndex + 1);
        state = 'playing';
        stateT = 0;
      }
    }
    return;
  }

  if (state === 'continue') {
    stateT++;
    if (stateT % 60 === 0 && contT > 0) {
      contT -= 1;
      Sfx.play('land');
    }
    if (contT <= 0) {
      state = 'gameover';
      stateT = 0;
      Sfx.play('gameover');
      Sfx.setAmbience(null);
      return;
    }
    if (input.press('start')) resumeFromCheckpoint();
    return;
  }

  if (state === 'gameover' || state === 'win') {
    particles.update();
    if (state === 'win' && stateT > 30 && stateT % 42 === 0) {
      const cols = ['#ffd23f', '#e84a2a', '#4a9fff', '#8fe070', '#fff6c8'];
      particles.burst(
        camX + 60 + Math.random() * (VIEW_W - 120),
        36 + Math.random() * 90,
        26, cols[(stateT / 42) % 5], 2.6);
    }
    if (stateT > 45 && input.press('start')) {
      state = 'title';
      stateT = 0;
      Sfx.setAmbience(null);
    }
  }
}

// Retoma a fase no último checkpoint ativado após um CONTINUE confirmado.
function resumeFromCheckpoint() {
  const cp = cpIndex >= 0 ? checkpoints[cpIndex] : null;
  lives = LIVES;
  if (cp) {
    player.x = cp.x - player.w / 2;
    player.y = cp.y - player.h - 1;
  } else {
    spawnPlayer();
  }
  player.vx = 0;
  player.vy = 0;
  player.dead = false;
  player.invuln = 90;
  deathDone = false;
  camX = Math.round(cameraFor(player.x + player.w / 2, grid));
  state = 'playing';
  stateT = 0;
  Sfx.setAmbience(grid.theme);
}

// ---------- desenho ----------

function drawTiles() {
  const tx0 = Math.max(0, Math.floor(camX / TILE) - 1);
  const tx1 = Math.min(grid.w - 1, Math.floor((camX + VIEW_W) / TILE) + 1);
  for (let ty = 0; ty < grid.h; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const ch = grid.at(tx, ty);
      if (ch === '.') continue;
      // bitmask de faces expostas (1 topo, 2 esq, 4 dir, 8 baixo) p/ sombreamento por vizinhanca
      let edges = 15;
      if (ch === '#' || ch === 'B' || ch === 'X' || ch === '?') {
        edges = 0;
        if (!grid.solid(tx, ty - 1)) edges |= 1;
        if (!grid.solid(tx - 1, ty)) edges |= 2;
        if (!grid.solid(tx + 1, ty)) edges |= 4;
        if (!grid.solid(tx, ty + 1)) edges |= 8;
      }
      drawTile(ctx, ch, tx * TILE - camX, ty * TILE, grid.theme, t, edges);
    }
  }
}

function render() {
  if (state === 'title') {
    drawTitle(ctx, t);
    return;
  }

  // câmera com lerp + lookahead na direção (feel Metal Slug)
  const camTarget = cameraFor(player.x + player.w / 2 + player.dir * 24, grid);
  camX = Math.round(camX + (camTarget - camX) * 0.15);

  // screen shake: treme o mundo; HUD fica parado
  const shx = shake > 0 ? Math.round((Math.random() * 2 - 1) * shake) : 0;
  const shy = shake > 0 ? Math.round((Math.random() * 2 - 1) * shake * 0.6) : 0;
  ctx.save();
  ctx.translate(shx, shy);

  if (scene3d) {
    scene3d.sync({ player, enemies, items, bullets, explosions, camX, t });
    scene3d.render();
    ctx.drawImage(scene3d.canvas, 0, 0, VIEW_W, VIEW_H);
  }
  if (!scene3d) {
  drawBackground(ctx, camX, level.theme, t);
  drawDeco(ctx, camX, level.theme, t);
  drawTiles();

  ctx.save();
  ctx.translate(-camX, 0);
  // sombras de contato (grounding estilo MS) sob entidades
  const shadowAt = (x, feetY, w) => {
    let ty = Math.floor(feetY / TILE) + 1;
    let gy = -1;
    const tx0 = Math.floor(x / TILE);
    const tx1 = Math.floor((x + w - 1) / TILE);
    for (let i = 0; i < 6 && gy < 0; i++, ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        if (grid.solid(tx, ty)) { gy = ty * TILE; break; }
      }
    }
    if (gy < 0) return;
    const dy = gy - feetY;
    if (dy > 72) return;
    const k = 1 - dy / 72;
    ctx.fillStyle = `rgba(10,14,20,${(0.3 * k).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(x + w / 2), gy + 2, Math.max(2, Math.round(w * 0.45 * (0.5 + 0.5 * k))), 2, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const it of items) shadowAt(it.x, it.y + it.h, it.w);
  for (const e of enemies) if (e.state !== 'dead') shadowAt(e.x, e.y + e.h, e.w);
  if (!player.dead) shadowAt(player.x, player.y + player.h, player.w);
  for (const it of items) drawItem(ctx, it, t);
  for (const b of bullets) drawBullet(ctx, b);
  for (const e of enemies) drawEnemy(ctx, e, t);
  drawPlayer(ctx, player, t);
  for (const ex of explosions) {
    if (ex.delay > 0) continue;
    drawExplosion(ctx, ex.x, ex.y, explFrame(ex), ex.scale || 2);
  }
  for (const m of muzzles) drawMuzzle(ctx, m.x, m.y, m.dir);
  ctx.restore();
  }

  // bandeirinhas de checkpoint (cinza = inativo, verde = ativado), acima das entidades
  for (let i = 0; i < checkpoints.length; i++) {
    const cp = checkpoints[i];
    const sx = cp.x - camX;
    if (sx < -16 || sx > VIEW_W + 16) continue;
    const on = i <= cpIndex;
    const fx2 = sx - 12;
    if (on) {
      ctx.fillStyle = 'rgba(143,224,112,0.14)';
      ctx.fillRect(fx2 - 3, cp.y - 17, 12, 17);
    }
    ctx.fillStyle = '#6a6a72';
    ctx.fillRect(fx2, cp.y - 14, 1, 14);
    const wave = Math.round(Math.sin(t * 6 + i));
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(fx2 + 1, cp.y - 9 + wave, 7, 1);
    ctx.fillStyle = on ? '#8fe070' : '#f4f4f4';
    ctx.fillRect(fx2 + 1, cp.y - 14 + wave, 7, 5);
  }

  // popups meme flutuantes (seguem o mundo, não a câmera)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 7px "Courier New", monospace';
  for (const p of popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 30));
    ctx.fillStyle = '#0b1b12';
    ctx.fillText(p.text, Math.round(p.x - camX) + 1, Math.round(p.y) + 1);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(p.text, Math.round(p.x - camX), Math.round(p.y));
  }
  ctx.restore();

  particles.draw(ctx, camX, 0);
  // embers ambientais (brasa subindo) em espaço de tela
  for (const em of embers) {
    ctx.globalAlpha = Math.max(0, Math.min(1, em.life / em.max)) * 0.8;
    ctx.fillStyle = '#ff9a3d';
    ctx.fillRect(Math.round(em.x - camX), Math.round(em.y), 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.drawImage(getGrading(level.theme), 0, 0);
  if (flash > 0) {
    ctx.fillStyle = `rgba(255,240,210,${(flash * 0.45).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.drawImage(getVignette(), 0, 0);
  drawHUD(ctx, score, coins, lives, Sfx.muted, state, stateT, level);

  if (introT > 0 && stateT > 60 && state === 'playing') {
    const fadeIn = Math.min(1, (150 - introT) / 15);
    const a = Math.max(0, Math.min(fadeIn, introT / 30));
    ctx.save();
    ctx.globalAlpha = a;
    const bw2 = 250, bh2 = 40;
    const bx2 = Math.round((VIEW_W - bw2) / 2);
    const by2 = Math.round(96 - (1 - fadeIn) * 12);
    ctx.fillStyle = 'rgba(8,12,18,0.72)';
    ctx.fillRect(bx2, by2, bw2, bh2);
    ctx.fillStyle = THEME_ACCENT[level.theme] || '#ffd23f';
    ctx.fillRect(bx2, by2, bw2, 2);
    ctx.fillRect(bx2, by2 + bh2 - 2, bw2, 2);
    ctx.fillStyle = '#fff6c8';
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(level.name, VIEW_W / 2, by2 + 24);
    ctx.restore();
  }

  if (bossCardT > 0 && state === 'playing') {
    const a = Math.max(0, Math.min(Math.min(1, (130 - bossCardT) / 12), bossCardT / 26));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(10,6,12,0.55)';
    ctx.fillRect(0, 114, VIEW_W, 36);
    ctx.fillStyle = 'rgba(232,74,42,0.55)';
    ctx.fillRect(0, 114, VIEW_W, 2);
    ctx.fillRect(0, 148, VIEW_W, 2);
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillStyle = '#12060a';
    ctx.fillText('BICHEIRO', VIEW_W / 2 + 2, 133);
    ctx.fillStyle = '#e84a2a';
    ctx.fillText('BICHEIRO', VIEW_W / 2, 131);
    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.fillStyle = '#fff6c8';
    ctx.fillText('O CHEFE DO SAMBÓDROMO', VIEW_W / 2, 145);
    ctx.restore();
  }

  if (state === 'paused') {
    drawOverlay(ctx, 'PAUSADO', 'P / Esc para voltar', stateT);
  } else if (state === 'clear') {
    const next = LEVELS[levelIndex + 1];
    drawOverlay(ctx, 'FASE LIMPA!', next ? `A seguir: ${next.name}` : 'Última fase!', stateT);
  } else if (state === 'gameover') {
    drawOverlay(ctx, 'ACABOU, PARÇA', 'Enter pra voltar ao início', stateT);
  } else if (state === 'continue') {
    drawOverlay(ctx, 'CONTINUE?', `Enter ou toque = continuar · ${contT}s · restam ${continues}`, stateT);
    ctx.save();
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 44px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(contT), VIEW_W / 2, 104);
    ctx.restore();
  } else if (state === 'win') {
    drawOverlay(ctx, 'REI DO RIO!', 'Enter pra jogar de novo', stateT);
  }
}

// ---------- loop de tempo fixo ----------

let last = performance.now();
let acc = 0;

function frame(now) {
  const delta = Math.min(250, now - last);
  last = now;
  acc += delta;

  let steps = 0;
  while (acc >= STEP && steps < 6) {
    step();
    input.endFrame();
    acc -= STEP;
    steps++;
  }
  if (steps >= 6) acc = 0;

  render();
  requestAnimationFrame(frame);
}

const unlockAudio = () => Sfx.init();
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('pointerdown', () => {
  if (state === 'continue') resumeFromCheckpoint();
});
window.addEventListener('keydown', unlockAudio, { once: true });

// Ponte do pad de toque → Input virtual (pointer events cobrem mouse+dedo).
for (const b of document.querySelectorAll('#pad button')) {
  const a = b.dataset.a;
  const on = (v) => (e) => { e.preventDefault(); input.setVirtual(a, v); };
  b.addEventListener('pointerdown', on(true));
  b.addEventListener('pointerup', on(false));
  b.addEventListener('pointercancel', on(false));
  b.addEventListener('pointerleave', on(false));
}

// Hook de verificação/depuração (exposto para os scripts de teste).
window.__mdr = {
  Sfx,
  Music,
  mode3d: () => !!scene3d,
  tileAt: (tx, ty) => grid.at(tx, ty),
  playerPos: () => ({ x: player.x, y: player.y, vy: player.vy, onGround: player.onGround, dead: player.dead, hitCeil: player.hitCeil, ceil: player.ceilTile }),
  // Debug p/ verificação: teleporta o jogador e localiza a bandeira da fase.
  warp(x, y = 200) {
    player.x = x;
    player.y = y;
    player.vx = 0;
    player.vy = 0;
    player.dead = false;
    camX = Math.round(cameraFor(player.x + player.w / 2, grid));
  },
  flagPos() {
    for (let ty = 0; ty < grid.h; ty++) {
      for (let tx = 0; tx < grid.w; tx++) {
        if (grid.at(tx, ty) === 'G') return { x: tx * TILE, y: ty * TILE };
      }
    }
    return null;
  },
  get state() {
    return {
      scene: state,
      cont: contT,
      continues,
      score,
      lives,
      music: Music.current,
      player: player ? { x: Math.round(player.x), y: Math.round(player.y), dead: player.dead } : null,
      enemies: enemies.map((e) => ({ t: e.type, x: Math.round(e.x), y: Math.round(e.y), a: e.alive })),
      bullets: bullets.length,
      bossCard: bossCardT,
      bossSeen,
      cp: cpIndex,
      cam: Math.round(camX),
      cps: checkpoints.map((c) => Math.round(c.x)),
      explosions: explosions.length,
      hitstop,
    };
  },
};

requestAnimationFrame(frame);
