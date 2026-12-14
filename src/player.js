// Física e estado do "Mário do Rio".
import { GRAVITY, MAX_FALL, moveWithCollision, clamp } from './engine.js';

export const PLAYER_W = 12;
export const SMALL_H = 14;
export const BIG_H = 24;

const ACCEL = 0.55;
const AIR_ACCEL = 0.4;
const FRICTION = 0.42;
const MAX_WALK = 2.1;   // PLAN-10 F2: ×1.25 para a view 640-wide
const MAX_RUN = 3.6;
const JUMP_V = -8.25;
const COYOTE = 7;
const JUMP_BUFFER = 8;

export function createPlayer(x, y) {
  return {
    x, y, w: PLAYER_W, h: SMALL_H, vx: 0, vy: 0, dir: 1,
    onGround: false, hitWall: false, hitCeil: false, ceilTile: null,
    big: false, invuln: 0, coyote: 0, jumpBuf: 0, shootCd: 0,
    dead: false, deadTimer: 0, frame: 0, hop: 0,
  };
}

export function growPlayer(p) {
  if (p.big) return false;
  p.big = true;
  p.y -= BIG_H - p.h;
  p.h = BIG_H;
  return true;
}

export function shrinkPlayer(p) {
  if (!p.big) return false;
  p.big = false;
  p.y += p.h - SMALL_H;
  p.h = SMALL_H;
  p.invuln = 100;
  return true;
}

// dt em frames (1 = 1/60s). Retorna eventos para o main tocar som.
export function updatePlayer(p, input, grid, ev = {}) {
  p.frame += 1;

  if (p.dead) {
    p.vy = Math.min(p.vy + GRAVITY, MAX_FALL);
    p.vx *= 0.94;
    moveWithCollision(p, grid);
    p.deadTimer += 1;
    return;
  }

  if (p.invuln > 0) p.invuln -= 1;

  const left = input.held('left');
  const right = input.held('right');
  const run = input.held('run');
  const maxSpeed = run ? MAX_RUN : MAX_WALK;
  const accel = p.onGround ? ACCEL : AIR_ACCEL;

  if (left && !right) {
    p.vx -= accel;
    p.dir = -1;
  } else if (right && !left) {
    p.vx += accel;
    p.dir = 1;
  } else if (p.onGround) {
    const f = Math.min(Math.abs(p.vx), FRICTION + 0.18);
    p.vx -= Math.sign(p.vx) * f;
  }

  if (p.vx > maxSpeed) p.vx = Math.max(maxSpeed, p.vx - 0.3);
  if (p.vx < -maxSpeed) p.vx = Math.min(-maxSpeed, p.vx + 0.3);

  // coyote time + buffer de pulo
  if (p.onGround) p.coyote = COYOTE;
  else if (p.coyote > 0) p.coyote -= 1;

  if (input.press('jump')) p.jumpBuf = JUMP_BUFFER;
  else if (p.jumpBuf > 0) p.jumpBuf -= 1;

  if (p.jumpBuf > 0 && p.coyote > 0) {
    p.vy = JUMP_V;
    p.jumpBuf = 0;
    p.coyote = 0;
    p.onGround = false;
    if (ev.jump) ev.jump();
  }

  // pulo variável: soltar corta a subida
  if (!input.held('jump') && p.vy < -2) p.vy *= 0.45;

  const g = p.vy < 0 ? GRAVITY * 0.72 : GRAVITY;
  p.vy = Math.min(p.vy + g, MAX_FALL);

  moveWithCollision(p, grid, { dropThrough: input.held('down') });

  if (p.onGround) p.vx = clamp(p.vx, -maxSpeed, maxSpeed);
}

export function killPlayer(p) {
  p.dead = true;
  p.deadTimer = 0;
  p.vy = -6.2;
  p.vx = 0;
}

export function knockback(p, dir) {
  p.vx = dir * 2.2;
  p.vy = -3.2;
  p.onGround = false;
}
