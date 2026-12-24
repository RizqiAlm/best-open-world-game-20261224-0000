// The interface: quest card, minimap with the delivery route, the full
// parchment map, conversations, menus and prompts. Parchment and ink,
// to match a post office that floats above the clouds.

import { ISLANDS, BRIDGES, islandById } from './world.js';
import { npcById, questById, allDelivered, QUESTS } from './quests.js';
import { roundRect, VIEW_W, VIEW_H, ZOOM } from './render.js';

const INK = '#33241e';
const PARCHMENT = 'rgba(246,232,200,0.94)';
const GOLD = '#c98a2f';

export function drawHud(ctx, G) {
  drawQuestCard(ctx, G);
  drawMinimap(ctx, G);
  drawPurse(ctx, G);
  drawTargetArrow(ctx, G);
  drawPopups(ctx, G);
  if (G.message && G.messageTimer > 0) drawMessage(ctx, G);
  if (G.mode === 'play' && G.prompt) drawPrompt(ctx, G.prompt);
  if (G.mode === 'dialog' && G.dialog) drawDialog(ctx, G);
}

function parchmentPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(43,30,20,0.35)';
  roundRect(ctx, x + 4, y + 6, w, h, 12);
  ctx.fill();
  ctx.fillStyle = PARCHMENT;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(201,138,47,0.45)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 8);
  ctx.stroke();
}

function drawQuestCard(ctx, G) {
  const x = 22;
  const y = 20;
  const w = 352;
  const active = G.quests.active ? questById(G.quests.active) : null;
  const h = active ? 118 : 92;
  parchmentPanel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8a5a24';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('S K Y W A R D   P O S T', x + 20, y + 30);
  if (active) {
    const target = npcById(active.to);
    const isle = islandById(target.island);
    ctx.fillStyle = INK;
    ctx.font = '700 21px Georgia, serif';
    ctx.fillText(active.title, x + 20, y + 58);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#5a4632';
    ctx.fillText('Carrying ' + active.item, x + 20, y + 82);
    ctx.fillText('Deliver to ' + target.name + ' · ' + isle.name, x + 20, y + 104);
    // Parcel seal.
    ctx.fillStyle = '#b53a30';
    ctx.beginPath();
    ctx.arc(x + w - 34, y + 40, 15, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#f6ecd8';
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✉', x + w - 34, y + 45);
  } else if (allDelivered(G.quests)) {
    ctx.fillStyle = INK;
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText('Every parcel delivered', x + 20, y + 58);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#5a4632';
    ctx.fillText('The isles are yours, courier. Fly for joy.', x + 20, y + 80);
  } else {
    ctx.fillStyle = INK;
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText('No parcel aboard', x + 20, y + 58);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#5a4632';
    ctx.fillText('Find a gold ! and press E to take a delivery.', x + 20, y + 80);
  }
}

// World-to-map projection shared by minimap and full map.
function projector(x, y, w, h) {
  const minX = -3050;
  const maxX = 4850;
  const minY = -300;
  const maxY = 680;
  return (wx, wy) => [
    x + ((wx - minX) / (maxX - minX)) * w,
    y + ((wy - minY) / (maxY - minY)) * h,
  ];
}

function drawMapContents(ctx, G, x, y, w, h, detailed) {
  const project = projector(x, y, w, h);
  // Bridges as faint dotted crossings.
  ctx.strokeStyle = 'rgba(120,92,64,0.75)';
  ctx.lineWidth = detailed ? 2.4 : 1.6;
  ctx.setLineDash([4, 5]);
  for (const bridge of BRIDGES) {
    const a = islandById(bridge.a);
    const b = islandById(bridge.b);
    const [ax, ay] = project(a.x + a.w - 26, a.y);
    const [bx, by] = project(b.x - b.w + 26, b.y);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + (detailed ? 26 : 12), bx, by);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // The delivery route: a bold gold dashed line to the task.
  const target = G.questTarget();
  if (target) {
    const [px, py] = project(G.player.x, G.player.y);
    const [tx, ty] = project(target.x, target.y);
    ctx.strokeStyle = '#d98a1e';
    ctx.lineWidth = detailed ? 4 : 3;
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -G.time * 26;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo((px + tx) / 2, Math.min(py, ty) - (detailed ? 70 : 30), tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#d98a1e';
    ctx.beginPath();
    ctx.arc(tx, ty, detailed ? 8 : 6, 0, 6.283);
    ctx.fill();
    ctx.strokeStyle = '#fff6e0';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Isles as little grassy blobs with rocky tails.
  for (const isle of ISLANDS) {
    const [ix, iy] = project(isle.x, isle.y);
    const iw = Math.max(16, (isle.w * 2 / 6850) * w);
    ctx.fillStyle = '#8a7a9e';
    ctx.beginPath();
    ctx.moveTo(ix - iw / 2, iy);
    ctx.quadraticCurveTo(ix - iw * 0.28, iy + iw * 0.30, ix, iy + iw * 0.44);
    ctx.quadraticCurveTo(ix + iw * 0.28, iy + iw * 0.30, ix + iw / 2, iy);
    ctx.fill();
    ctx.fillStyle = isle.grass;
    ctx.beginPath();
    ctx.ellipse(ix, iy, iw / 2, Math.max(5, iw * 0.14), 0, 0, 6.283);
    ctx.fill();
    if (detailed) {
      ctx.fillStyle = INK;
      ctx.font = '700 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(isle.name, ix, iy - 16);
      ctx.font = 'italic 12.5px Georgia, serif';
      ctx.fillStyle = '#6e5638';
      const blurbW = ctx.measureText(isle.blurb).width;
      const blurbX = Math.max(x + blurbW / 2 + 6, Math.min(x + w - blurbW / 2 - 6, ix));
      ctx.fillText(isle.blurb, blurbX, iy + iw * 0.44 + 22);
    }
  }
  // The courier, an orange arrow; the ship, a teal dot.
  const [sx2, sy2] = project(G.ship.x, G.ship.y);
  ctx.fillStyle = '#1f7a78';
  ctx.beginPath();
  ctx.arc(sx2, sy2, detailed ? 6 : 4.5, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = '#fff6e0';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  const [px, py] = project(G.player.x, G.player.y);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(G.player.face > 0 ? 0 : Math.PI);
  ctx.fillStyle = '#e8873a';
  ctx.strokeStyle = '#7a3c10';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(detailed ? 13 : 10, 0);
  ctx.lineTo(detailed ? -9 : -7, detailed ? -8 : -6);
  ctx.lineTo(detailed ? -4 : -3, 0);
  ctx.lineTo(detailed ? -9 : -7, detailed ? 8 : 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMinimap(ctx, G) {
  const w = 318;
  const h = 128;
  const x = VIEW_W - w - 22;
  const y = 20;
  parchmentPanel(ctx, x, y, w, h);
  ctx.save();
  roundRect(ctx, x + 8, y + 8, w - 16, h - 16, 8);
  ctx.clip();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#c9d8e8');
  grad.addColorStop(1, '#f2ddba');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  drawMapContents(ctx, G, x + 14, y + 16, w - 28, h - 34, false);
  ctx.restore();
  ctx.fillStyle = '#8a5a24';
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE SUNSET ISLES · M FOR MAP', x + 16, y + h - 10);
}

export function drawFullMap(ctx, G) {
  ctx.fillStyle = 'rgba(24,16,48,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 90;
  const y = 56;
  const w = VIEW_W - 180;
  const h = VIEW_H - 150;
  parchmentPanel(ctx, x, y, w, h);
  ctx.save();
  roundRect(ctx, x + 10, y + 10, w - 20, h - 20, 10);
  ctx.clip();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#b8cfe4');
  grad.addColorStop(0.7, '#f2ddba');
  grad.addColorStop(1, '#f7cfa0');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  // Compass rose.
  ctx.strokeStyle = 'rgba(138,90,36,0.8)';
  ctx.lineWidth = 2;
  const cx = x + w - 86;
  const cy = y + 84;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, 6.283);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a24';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - 48);
  drawMapContents(ctx, G, x + 36, y + 66, w - 72, h - 170, true);
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('The Sunset Isles', VIEW_W / 2, y + 46);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#5a4632';
  const active = G.quests.active ? questById(G.quests.active) : null;
  const line = active
    ? 'Route: ' + active.title + ' — gold dashes lead to ' + npcById(active.to).name + '.'
    : 'Orange arrow: you. Teal dot: your airship. Dotted lines: rope bridges.';
  ctx.fillText(line + '   Press M or Esc to close.', VIEW_W / 2, y + h - 22);
}

function drawPurse(ctx, G) {
  const x = 22;
  const y = VIEW_H - 64;
  parchmentPanel(ctx, x, y, 252, 46);
  ctx.fillStyle = '#e8b34a';
  ctx.strokeStyle = '#9a6e1e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + 30, y + 23, 12, 0, 6.283);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7a5410';
  ctx.font = '800 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('c', x + 30, y + 28);
  ctx.fillStyle = INK;
  ctx.font = '700 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(G.coins), x + 52, y + 30);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#5a4632';
  const done = G.quests.done.size;
  ctx.fillText('·  ' + done + ' / ' + QUESTS.length + ' delivered', x + 104, y + 30);
}

function drawTargetArrow(ctx, G) {
  const target = G.questTarget();
  if (!target || G.mode !== 'play') return;
  const tx = (target.x - G.cam.x) * ZOOM + VIEW_W / 2;
  const ty = (target.y - G.cam.y) * ZOOM + VIEW_H / 2;
  if (tx > 60 && tx < VIEW_W - 60 && ty > 60 && ty < VIEW_H - 60) {
    // On screen: a bouncing gold diamond over the recipient.
    const my = ty - 128 + Math.sin(G.time * 3.4) * 6;
    ctx.save();
    ctx.translate(tx, my);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#7a4a1e';
    ctx.lineWidth = 2.4;
    ctx.fillRect(-11, -11, 22, 22);
    ctx.strokeRect(-11, -11, 22, 22);
    ctx.restore();
    return;
  }
  const cx = Math.max(56, Math.min(VIEW_W - 56, tx));
  const cy = Math.max(120, Math.min(VIEW_H - 90, ty));
  const ang = Math.atan2(ty - VIEW_H / 2, tx - VIEW_W / 2);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#7a4a1e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  const dist = Math.round(Math.hypot(target.x - G.player.x, target.y - G.player.y) / 10);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(dist + ' paces', cx, cy + 34);
}

function drawPrompt(ctx, text) {
  ctx.font = '600 19px Georgia, serif';
  const w = ctx.measureText(text).width + 44;
  const x = (VIEW_W - w) / 2;
  const y = VIEW_H - 118;
  ctx.fillStyle = 'rgba(36,24,48,0.82)';
  roundRect(ctx, x, y, w, 42, 21);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.8)';
  ctx.lineWidth = 1.8;
  roundRect(ctx, x, y, w, 42, 21);
  ctx.stroke();
  ctx.fillStyle = '#ffe9c2';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, y + 28);
}

function drawMessage(ctx, G) {
  ctx.globalAlpha = Math.min(1, G.messageTimer);
  ctx.font = 'italic 600 20px Georgia, serif';
  const w = ctx.measureText(G.message).width + 52;
  const x = (VIEW_W - w) / 2;
  ctx.fillStyle = 'rgba(36,24,48,0.78)';
  roundRect(ctx, x, 168, w, 44, 22);
  ctx.fill();
  ctx.fillStyle = '#ffe9c2';
  ctx.textAlign = 'center';
  ctx.fillText(G.message, VIEW_W / 2, 197);
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, G) {
  ctx.textAlign = 'center';
  for (const pop of G.popups) {
    const x = pop.x - G.cam.x + VIEW_W / 2;
    const y = pop.y - G.cam.y + VIEW_H / 2;
    ctx.globalAlpha = Math.max(0, Math.min(1, pop.life));
    ctx.font = '800 24px Georgia, serif';
    ctx.fillStyle = '#7a4a1e';
    ctx.fillText(pop.text, x + 2, y + 2);
    ctx.fillStyle = '#ffd166';
    ctx.fillText(pop.text, x, y);
  }
  ctx.globalAlpha = 1;
}

function drawDialog(ctx, G) {
  const d = G.dialog;
  const npc = npcById(d.npcId);
  const x = 190;
  const y = VIEW_H - 196;
  const w = VIEW_W - 380;
  const h = 158;
  parchmentPanel(ctx, x, y, w, h);
  // Portrait disc in the speaker's coat colour.
  ctx.fillStyle = npc.coat;
  ctx.beginPath();
  ctx.arc(x + 62, y + 66, 40, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = npc.skin;
  ctx.beginPath();
  ctx.arc(x + 62, y + 56, 21, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = '#2c1e30';
  ctx.beginPath();
  ctx.arc(x + 55, y + 54, 2.6, 0, 6.283);
  ctx.arc(x + 69, y + 54, 2.6, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,50,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x + 62, y + 62, 8, 0.3, Math.PI - 0.3);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8a5a24';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(npc.name.toUpperCase() + ' · ' + islandById(npc.island).name.toUpperCase(), x + 126, y + 42);
  ctx.fillStyle = INK;
  ctx.font = '21px Georgia, serif';
  wrapText(ctx, d.lines[d.index], x + 126, y + 76, w - 160, 29);
  ctx.fillStyle = '#8a5a24';
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'right';
  const last = d.index >= d.lines.length - 1;
  ctx.fillText(last ? (d.actionLabel || 'E — close') : 'E — continue ▸', x + w - 26, y + h - 22);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawMenu(ctx, G) {
  ctx.fillStyle = 'rgba(24,14,44,0.34)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(60,30,60,0.55)';
  ctx.font = '700 96px Georgia, serif';
  ctx.fillText('SKYWARD POST', VIEW_W / 2 + 4, 196);
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('SKYWARD POST', VIEW_W / 2, 192);
  ctx.font = 'italic 600 26px Georgia, serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('a courier of the sunset isles', VIEW_W / 2, 238);
  // Wax-seal divider.
  ctx.strokeStyle = 'rgba(255,217,160,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 240, 268);
  ctx.lineTo(VIEW_W / 2 - 34, 268);
  ctx.moveTo(VIEW_W / 2 + 34, 268);
  ctx.lineTo(VIEW_W / 2 + 240, 268);
  ctx.stroke();
  ctx.fillStyle = '#b53a30';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 268, 17, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = '#f6ecd8';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('✉', VIEW_W / 2, 274);

  const pulse = 0.72 + 0.28 * Math.sin(G.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 27px Georgia, serif';
  ctx.fillText('Press Enter or click to begin the round', VIEW_W / 2, 596);
  ctx.globalAlpha = 1;

  const lines = [
    'A / D or ← → — walk        Shift — run        Space — jump',
    'E — talk, take and deliver parcels, board the airship',
    'In the airship: A / D — sail,  W / S — climb and sink',
    'M — map with your route        N — sound        Esc — pause',
  ];
  ctx.font = '600 18px Georgia, serif';
  lines.forEach((line, i) => {
    ctx.fillStyle = 'rgba(36,24,48,0.55)';
    const w = ctx.measureText(line).width + 40;
    roundRect(ctx, (VIEW_W - w) / 2, 626 + i * 34, w, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#ffe9c2';
    ctx.fillText(line, VIEW_W / 2, 647 + i * 34);
  });
}

export function drawPause(ctx, G) {
  ctx.fillStyle = 'rgba(24,14,44,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = VIEW_W / 2 - 300;
  const y = 190;
  parchmentPanel(ctx, x, y, 600, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText('Paused for tea', VIEW_W / 2, y + 72);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#5a4632';
  const lines = [
    'Deliver parcels between the seven sunset isles.',
    'Walk the rope bridges, or sail your airship —',
    'the gold dashes on the map (M) always show the way.',
    '',
    'A / D walk · Shift run · Space jump · E interact',
    'Airship: A / D sail · W climb · S sink · E step off',
    'M map · N sound · Esc resume',
    '',
    G.coins + ' coins · ' + G.quests.done.size + ' of ' + QUESTS.length + ' parcels delivered',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 126 + i * 30));
  ctx.fillStyle = '#8a5a24';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText('Esc — back to the sky', VIEW_W / 2, y + 368);
}

export function drawEnding(ctx, G) {
  ctx.fillStyle = 'rgba(24,14,44,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = VIEW_W / 2 - 360;
  const y = 210;
  parchmentPanel(ctx, x, y, 720, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a5a24';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('S K Y W A R D   P O S T', VIEW_W / 2, y + 54);
  ctx.fillStyle = INK;
  ctx.font = '700 42px Georgia, serif';
  ctx.fillText('The round is complete', VIEW_W / 2, y + 106);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#5a4632';
  const lines = [
    'Nine parcels, seven isles, one small courier.',
    'The lamp is lit, the bell is rung, the stars are charted,',
    'and somewhere a kite shaped like a gull is flying.',
    '',
    G.coins + ' coins earned. The sky thanks you.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 152 + i * 30));
  ctx.fillStyle = '#8a5a24';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('Press Enter to keep flying', VIEW_W / 2, y + 296);
}
