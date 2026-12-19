// Núcleo do jogo: grade de tiles, física AABB, câmera, partículas, input.
// Unidades: pixels. Velocidades em px/frame a 60fps (dt normalmente 1).

export const TILE = 16;
export const VIEW_W = 640;
export const VIEW_H = 480;
export const GRAVITY = 0.525;
export const MAX_FALL = 10;

const SOLID_CHARS = '#BX?';
const ONEWAY_CHARS = '-';
const HAZARD_CHARS = '^';

// Legenda do mapa:
//   .  vazio            #  chão sólido       B  bloco de tijolo
//   ?  bloco de item    X  bloco usado       -  plataforma atravessável
//   ^  espinho/perigo   C  caipirinha (moeda) G  bandeira/portal (fim)
//   S  início do jogador
export class Grid {
  constructor(rows, theme = 'copacabana') {
    this.theme = theme;
    this.h = rows.length;
    this.w = rows.reduce((m, r) => Math.max(m, r.length), 0);
    this.rows = rows.map((r) => r.padEnd(this.w, '.').split(''));
    this.padded = rows.map((r, i) => (r.length === this.w ? -1 : i)).filter((i) => i >= 0);
  }

  at(tx, ty) {
    if (ty < 0 || ty >= this.h || tx < 0 || tx >= this.w) return '.';
    return this.rows[ty][tx];
  }

  set(tx, ty, ch) {
    if (ty < 0 || ty >= this.h || tx < 0 || tx >= this.w) return;
    this.rows[ty][tx] = ch;
  }

  solid(tx, ty) {
    if (tx < 0 || tx >= this.w) return true; // paredes invisíveis nas bordas laterais
    if (ty < 0 || ty >= this.h) return false;
    return SOLID_CHARS.includes(this.rows[ty][tx]);
  }

  oneWay(tx, ty) {
    if (ty < 0 || ty >= this.h || tx < 0 || tx >= this.w) return false;
    return ONEWAY_CHARS.includes(this.rows[ty][tx]);
  }

  hazard(tx, ty) {
    if (ty < 0 || ty >= this.h || tx < 0 || tx >= this.w) return false;
    return HAZARD_CHARS.includes(this.rows[ty][tx]);
  }

  find(ch) {
    for (let ty = 0; ty < this.h; ty++) {
      const tx = this.rows[ty].indexOf(ch);
      if (tx >= 0) return { tx, ty };
    }
    return null;
  }

  get pxWidth() {
    return this.w * TILE;
  }
}

// Move um corpo {x,y,w,h,vx,vy} resolvendo colisão com a grade, com subpassos.
// Preenche body.onGround, body.hitWall, body.hitCeil, body.ceilTile.
export function moveWithCollision(body, grid, opts = {}) {
  body.onGround = false;
  body.hitWall = false;
  body.hitCeil = false;
  body.ceilTile = null;

  const n = Math.max(1, Math.ceil(Math.max(Math.abs(body.vx), Math.abs(body.vy)) / 6));
  const dx = body.vx / n;
  const dy = body.vy / n;

  for (let i = 0; i < n; i++) {
    if (dx !== 0) {
      body.x += dx;
      const edge = dx > 0 ? body.x + body.w : body.x;
      const tx = Math.floor(edge / TILE);
      const ty0 = Math.floor((body.y + 1) / TILE);
      const ty1 = Math.floor((body.y + body.h - 1) / TILE);
      let blocked = false;
      for (let ty = ty0; ty <= ty1; ty++) if (grid.solid(tx, ty)) blocked = true;
      if (blocked) {
        body.x = dx > 0 ? tx * TILE - body.w : (tx + 1) * TILE;
        body.vx = 0;
        body.hitWall = true;
        break;
      }
    }

    const prevBottom = body.y + body.h;
    body.y += dy;

    if (dy > 0) {
      const ty = Math.floor((body.y + body.h) / TILE);
      const tx0 = Math.floor((body.x + 1) / TILE);
      const tx1 = Math.floor((body.x + body.w - 1) / TILE);
      let landed = false;
      for (let tx = tx0; tx <= tx1; tx++) {
        const hard = grid.solid(tx, ty);
        const soft = !opts.dropThrough && grid.oneWay(tx, ty) && prevBottom <= ty * TILE + 1;
        if (hard || soft) {
          body.y = ty * TILE - body.h;
          body.vy = 0;
          body.onGround = true;
          landed = true;
          break;
        }
      }
      if (landed) break;
    } else if (dy < 0) {
      const ty = Math.floor(body.y / TILE);
      const tx0 = Math.floor((body.x + 1) / TILE);
      const tx1 = Math.floor((body.x + body.w - 1) / TILE);
      for (let tx = tx0; tx <= tx1; tx++) {
        if (grid.solid(tx, ty) || grid.oneWay(tx, ty)) {
          body.y = (ty + 1) * TILE;
          body.vy = 0;
          body.hitCeil = true;
          body.ceilTile = { tx, ty };
          break;
        }
      }
      if (body.hitCeil) break;
    }
  }
  return body;
}

export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Gerador determinístico (para cenários estáveis entre frames).
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return function next() {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

export class Particles {
  constructor() {
    this.list = [];
  }

  burst(x, y, count, color, power = 2.2) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = Math.random() * power;
      this.list.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 28 + Math.random() * 14, color, size: 1 + Math.floor(Math.random() * 2) });
    }
  }

  // Anel uniforme de partículas (explosões maiores).
  burstRing(x, y, count, color, speed = 2.4) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      this.list.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 22 + Math.random() * 8, color, size: 2 });
    }
  }

  // poeira de aterrissagem/corrida: gravidade baixa, vida curta
  dust(x, y, count = 4, color = '#d4b978') {
    for (let i = 0; i < count; i++) {
      this.list.push({
        x: x + (Math.random() * 8 - 4), y,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -0.3 - Math.random() * 0.5,
        life: 14 + Math.random() * 8,
        color, size: 1 + Math.floor(Math.random() * 2), g: 0.02,
      });
    }
  }

  update() {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.g ?? 0.18;
      p.vx *= 0.98;
      p.life--;
      if (p.life <= 0) this.list.splice(i, 1);
    }
  }

  draw(ctx, camX, camY) {
    for (const p of this.list) {
      if (p.life <= 0) continue;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), p.size, p.size);
    }
  }
}

export function cameraFor(x, grid) {
  return clamp(Math.round(x - VIEW_W / 2), 0, Math.max(0, grid.pxWidth - VIEW_W));
}

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowDown: 'down', KeyS: 'down',
  ArrowUp: 'up', KeyW: 'up',
  Space: 'jump', KeyZ: 'jump', KeyJ: 'jump',
  ShiftLeft: 'run', ShiftRight: 'run',
  KeyX: 'shoot', KeyK: 'shoot',
  Enter: 'start', KeyP: 'pause', Escape: 'pause', KeyM: 'mute',
  // atalhos de depuração: pulam direto pra fase N
  Digit1: 'lvl1', Digit2: 'lvl2', Digit3: 'lvl3',
};

export class Input {
  constructor(target = window) {
    this.down = new Set();
    this.hits = new Set();
    this.target = target;
    this._onDown = (e) => {
      const a = KEYMAP[e.code];
      if (!a) return;
      if (['left', 'right', 'down', 'up', 'jump', 'run', 'shoot', 'start', 'pause'].includes(a)) e.preventDefault();
      if (!this.down.has(a)) this.hits.add(a);
      this.down.add(a);
    };
    this._onUp = (e) => {
      const a = KEYMAP[e.code];
      if (!a) return;
      this.down.delete(a);
    };
    this._onBlur = () => this.down.clear();
    target.addEventListener('keydown', this._onDown, { passive: false });
    target.addEventListener('keyup', this._onUp);
    target.addEventListener('blur', this._onBlur);
  }

  press(name) {
    return this.hits.has(name);
  }

  held(name) {
    return this.down.has(name);
  }

  // Botões virtuais (pad de toque): mesma semântica das teclas físicas.
  setVirtual(name, on) {
    if (on) {
      if (!this.down.has(name)) this.hits.add(name);
      this.down.add(name);
    } else this.down.delete(name);
  }

  // Consome os "hits" do frame. Chamar uma vez por frame lógico.
  endFrame() {
    this.hits.clear();
  }
}
