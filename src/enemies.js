// Inimigos: IA apenas. Sem desenho (sprites.js cuida disso).
// dt em frames a 60fps (normalmente 1). Unidades: pixels.
import { GRAVITY, MAX_FALL, moveWithCollision, clamp } from './engine.js';

export const ENEMY_TYPES = ['bola', 'arrastao', 'pipa', 'pivete', 'motoqueiro', 'bicheiro'];

const SIZE = {
  bola: [14, 14],
  arrastao: [12, 16],
  pipa: [14, 14],
  pivete: [12, 16],
  motoqueiro: [22, 14],
  bicheiro: [20, 26],
};

// Só grounded usa gravidade; pipa é script puro.
const GROUNDED = new Set(['bola', 'arrastao', 'pivete', 'motoqueiro', 'bicheiro']);

function kill(e) {
  e.alive = false;
  e.state = 'dead';
  e.vx = 0;
  e.deadTimer = 0;
}

// Probe do pivete: existe chão no tile à frente/abaixo?
function groundAhead(e, grid) {
  const probeX = e.dir > 0 ? e.x + e.w + 1 : e.x - 1;
  const tx = Math.floor(probeX / 16);
  const ty = Math.floor((e.y + e.h) / 16);
  return grid.solid(tx, ty) || grid.oneWay(tx, ty);
}

// Direção do empurrão do boss: longe do jogador.
function awayDir(e, world) {
  const p = world && world.player;
  if (p && p.x !== undefined) return e.x + e.w / 2 < p.x ? -1 : 1;
  return -e.dir;
}

function step(e, dt, world) {
  if (e.state === 'dead') {
    e.deadTimer += dt;
    e.vx = 0;
    return;
  }

  e.frame += dt;
  const p = world && world.player; // opcional; nunca assumir campos
  const px = p && p.x !== undefined ? p.x : e.x;
  const py = p && p.y !== undefined ? p.y : e.y;

  switch (e.type) {
    case 'bola':
      e.vx = e.dir * 1.1;
      break;
    case 'arrastao': {
      const near = Math.abs(px - e.x) < 160;
      e.vx = e.dir * (near ? 1.8 : 0.6);
      break;
    }
    case 'pivete': {
      if (e.onGround && !groundAhead(e, world.grid)) e.dir *= -1;
      e.vx = e.dir * 0.9;
      // garrafa pet: arremessa na direção do jogador quando perto, ~a cada 2s
      e.throwCd -= dt;
      const nearP = Math.abs(px - e.x) < 110 && Math.abs(py - e.y) < 40;
      if (nearP && e.throwCd <= 0) {
        const d = px > e.x + e.w / 2 ? 1 : -1;
        world?.spawnBullet?.({
          from: 'enemy', kind: 'garrafa', w: 5, h: 5, vx: d * 3, vy: 0, life: 100,
          x: e.x + e.w / 2 + d * 6, y: e.y + 4,
        });
        world?.sfx?.('shoot');
        e.throwCd = 120;
      }
      break;
    }
    case 'motoqueiro': {
      const sameHeight = Math.abs(py - e.y) < 32;
      const near = sameHeight && Math.abs(px - e.x) < 200;
      e.vx = e.dir * (near ? 3.2 : 0.7);
      if (near && !e.bused) {
        e.bused = true; // buzinão só na primeira vez que vê o jogador
        world?.sfx?.('busa');
      }
      if (near && !e.screeched) {
        e.screeched = true; // patinada ao entrar em perseguição
        world?.sfx?.('screech');
      }
      break;
    }
    case 'bicheiro': {
      if (e.hurtTimer > 0) {
        e.hurtTimer = Math.max(0, e.hurtTimer - dt);
      } else {
        e.vx = e.dir * 0.5; // durante hurtTimer preserva o empurrão do stomp
      }
      // cospe rolha de champanhe na direção do jogador; mais rápido conforme perde hp
      e.spitCd -= dt;
      if (e.spitCd <= 0) {
        const d = px > e.x + e.w / 2 ? 1 : -1;
        world?.spawnBullet?.({
          from: 'enemy', kind: 'rola', w: 4, h: 4, vx: d * 3.5, vy: -0.6, life: 120,
          x: e.x + (d > 0 ? e.w : -4), y: e.y + 12,
        });
        world?.sfx?.('shoot');
        e.spitCd = Math.max(50, 130 - (6 - e.hp) * 18);
      }
      break;
    }
    case 'pipa': {
      // Script puro: senoide em volta de baseY, reversão periódica.
      e.vx = e.dir * 0.8;
      e.turnTimer -= dt;
      if (e.turnTimer <= 0) {
        e.dir *= -1;
        e.turnTimer = 120;
      }
      e.y = clamp(e.baseY + Math.sin(e.frame / 20) * 10, 16, 1e9);
      break;
    }
  }

  if (GROUNDED.has(e.type)) {
    e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
    moveWithCollision(e, world.grid);
    if (e.hitWall) e.dir *= -1;
    // Não caminha para fora do mundo: vira na beira do buraco (boss fica na arena plana).
    if (e.type !== 'bicheiro' && e.onGround && !groundAhead(e, world.grid)) e.dir *= -1;
  }
}

export function createEnemy(type, x, y) {
  if (!ENEMY_TYPES.includes(type)) {
    throw new Error(`createEnemy: tipo de inimigo desconhecido "${type}"`);
  }
  const [w, h] = SIZE[type];
  const e = {
    type, x, y, w, h,
    vx: 0, vy: 0, dir: 1,
    onGround: false, hitWall: false,
    alive: true,
    state: 'alive',
    frame: 0,
    deadTimer: 0,
    hp: type === 'bicheiro' ? 6 : 1,
    baseY: y,
    turnTimer: 120, // pipa
    hurtTimer: 0,   // bicheiro
    throwCd: 90,    // pivete: garrafa pet
    spitCd: 130,    // bicheiro: rolha de champanhe
    bused: false,   // motoqueiro: buzinão já tocado
    update(dt, world) { step(this, dt, world); },
    onStomp(world) {
      if (this.type !== 'bicheiro') {
        kill(this);
        return 'dead';
      }
      this.hp -= 1;
      if (this.hp <= 0) {
        kill(this);
        return 'dead';
      }
      this.hurtTimer = 45; // invulnerável brevemente
      this.vx = awayDir(this, world) * 3; // empurrão
      this.vy = -3;
      return 'hurt';
    },
    // dano de tiro: estilo Metal Slug, matar ou reduzir hp do boss
    hurt(world, dir) {
      if (this.type !== 'bicheiro') {
        kill(this);
        return 'dead';
      }
      this.hp -= 1;
      if (this.hp <= 0) {
        kill(this);
        return 'dead';
      }
      this.hurtTimer = 45;
      this.vx = (dir || awayDir(this, world)) * 3; // recuo do tiro
      return 'hurt';
    },
    onTouch(world) {
      if (this.type === 'bicheiro' && this.hurtTimer <= 0) {
        world?.player?.knockback?.(awayDir(this, world));
      }
    },
  };
  return e;
}