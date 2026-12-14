// UI pura (HUD, overlays e título). Sem estado próprio: recebe tudo por parâmetro
// para main.js manter a máquina de cenas e o hot path sem alocações por frame.
import { VIEW_W, VIEW_H } from './engine.js';
import { drawBackground } from './sprites.js';

export const THEME_ACCENT = { copacabana: '#4a9fff', morro: '#f0a060', sambodromo: '#c86a9a' };

export function drawHUD(ctx, score, coins, lives, muted, state, stateT, level) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, VIEW_W, 16);
  // faixa de acento na cor do tema (amarra o HUD à fase)
  ctx.fillStyle = THEME_ACCENT[level.theme] || '#ffd23f';
  ctx.fillRect(0, 16, VIEW_W, 2);
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff6c8';
  ctx.fillText(`PONTOS ${String(score).padStart(5, '0')}`, 6, 12);
  // copinho de caipirinha ao lado do contador
  const cwTxt = ctx.measureText(`CAIPIRINHAS ${String(coins).padStart(2, '0')}`).width;
  const cupX = Math.round(VIEW_W / 2 - cwTxt / 2 - 8);
  ctx.fillStyle = '#e8f4c8';
  ctx.fillRect(cupX, 4, 5, 6);
  ctx.fillStyle = '#b8d860';
  ctx.fillRect(cupX + 1, 6, 3, 3);
  ctx.fillStyle = '#e84a2a';
  ctx.fillRect(cupX + 3, 2, 1, 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fe070';
  ctx.fillText(`CAIPIRINHAS ${String(coins).padStart(2, '0')}`, VIEW_W / 2, 12);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`VIDAS ${lives}${muted ? '  MUDO' : ''}`, VIEW_W - 6, 12);

  if (state === 'playing' && stateT < 150) {
    ctx.globalAlpha = Math.max(0, 1 - stateT / 150);
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(level.name, VIEW_W / 2, 52);
    ctx.font = 'bold 9px "Courier New", monospace';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(level.subtitle, VIEW_W / 2, 66);
  }
  ctx.restore();
}

export function drawOverlay(ctx, title, sub, stateT) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,6,14,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2 - 8);
  ctx.rotate(-0.05);
  ctx.fillStyle = 'rgba(255,210,63,0.12)';
  ctx.fillRect(-220, -30, 440, 10);
  ctx.fillStyle = 'rgba(232,74,42,0.12)';
  ctx.fillRect(-220, 14, 440, 8);
  ctx.restore();
  ctx.font = 'bold 26px "Courier New", monospace';
  ctx.fillStyle = '#0b1b12';
  ctx.fillText(title, VIEW_W / 2 + 2, VIEW_H / 2 - 6);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(title, VIEW_W / 2, VIEW_H / 2 - 8);
  ctx.font = 'bold 10px "Courier New", monospace';
  ctx.fillStyle = '#e9f7d8';
  ctx.fillText(sub, VIEW_W / 2, VIEW_H / 2 + 16);
  if (stateT > 30 && Math.floor(stateT / 30) % 2 === 0) {
    ctx.fillStyle = '#8fe070';
    ctx.fillText('ENTER', VIEW_W / 2, VIEW_H / 2 + 40);
  }
  ctx.restore();
}

export function drawTitle(ctx, t) {
  drawBackground(ctx, Math.round(t * 26), 'copacabana', t);
  ctx.fillStyle = 'rgba(10,6,20,0.42)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = 'center';
  ctx.font = 'bold 38px "Courier New", monospace';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#0b1b12';
  ctx.strokeText('MÁRIO DO RIO', VIEW_W / 2, 100);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('MÁRIO DO RIO', VIEW_W / 2, 100);

  // marquise de lâmpadas em chase ao redor do logo
  const mx = VIEW_W / 2 - 150, my = 70, mw = 300, mh = 40;
  ctx.strokeStyle = 'rgba(11,27,18,0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(mx, my, mw, mh);
  const chase = Math.floor(t * 6);
  for (let i = 0; i < 12; i++) {
    const bx = mx + 8 + i * 25;
    ctx.fillStyle = (i + chase) % 3 !== 0 ? '#ffd23f' : '#5a4a20';
    ctx.fillRect(bx, my - 2, 3, 3);
    ctx.fillStyle = (i + chase) % 3 === 1 ? '#fff6c8' : '#5a4a20';
    ctx.fillRect(bx, my + mh - 1, 3, 3);
  }

  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillStyle = '#e9f7d8';
  ctx.fillText('COPACABANA · CANTAGALO · SAMBÓDROMO', VIEW_W / 2, 126);

  // diorama rolante: palmeira, morro e carro alegórico em ciclo
  const DW = VIEW_W + 160;
  for (let i = 0; i < 4; i++) {
    const dx = Math.round((((i * 160 - t * 30) % DW) + DW) % DW) - 80;
    const kind = i % 3;
    if (kind === 0) {
      ctx.fillStyle = '#7a4a2a';
      ctx.fillRect(dx, 204, 2, 10);
      ctx.fillStyle = '#3a7a4a';
      ctx.fillRect(dx - 4, 200, 10, 2);
      ctx.fillRect(dx - 2, 198, 6, 2);
    } else if (kind === 1) {
      ctx.fillStyle = '#2a5f3a';
      ctx.beginPath();
      ctx.arc(dx + 8, 214, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#c8a060';
      ctx.fillRect(dx + 4, 206, 4, 4);
      ctx.fillRect(dx + 10, 208, 4, 4);
    } else {
      ctx.fillStyle = '#c86a9a';
      ctx.fillRect(dx, 206, 16, 6);
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(dx + 2, 204, 2, 2);
      ctx.fillRect(dx + 8, 203, 2, 2);
      ctx.fillRect(dx + 12, 204, 2, 2);
    }
  }

  ctx.font = 'bold 10px "Courier New", monospace';
  ctx.fillStyle = '#8fe070';
  if (Math.floor(t * 2) % 2 === 0) ctx.fillText('ENTER PRA JOGAR', VIEW_W / 2, 176);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '10px "Courier New", monospace';
  ctx.fillText('Setas/WASD andar · Espaço pular · Shift correr · X atirar', VIEW_W / 2, 222);
  ctx.fillText('P pausa · M som · Arte 100% procedural', VIEW_W / 2, 236);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 9px "Courier New", monospace';
  ctx.fillText('Cuidado com o arrastão. Beba sua caipirinha. Suba o morro.', VIEW_W / 2, 258);
}
