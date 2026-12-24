// Rendering Skyward Post: a sunset sky over a sea of cloud, seven floating
// isles with hand-drawn landmarks, rope bridges, and one small courier.
// Everything is canvas shapes; there are no image assets.

import { ISLANDS, BRIDGES, bridgePoint, islandScenery, distantIsles, WORLD } from './world.js';
import { NPCS } from './quests.js';
import { islandById } from './world.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const ZOOM = 0.82;   // a wide establishing view of the isles

const scenery = ISLANDS.map((isle, i) => islandScenery(isle, i));
const farIsles = distantIsles(0);
const midIsles = distantIsles(1);

// Sky palettes through the day: dawn, noon, afternoon, sunset, dusk, night.
const SKY_STOPS = [
  { t: 0.00, top: '#5a6bb0', mid: '#e8a37c', horizon: '#ffd9a0', sun: 0.85, stars: 0.05, shade: 0.12 },
  { t: 0.22, top: '#4a90c4', mid: '#9fd0e8', horizon: '#eaf3e0', sun: 1.0, stars: 0.0, shade: 0.0 },
  { t: 0.48, top: '#3f83c2', mid: '#a8d4ea', horizon: '#f2ecd8', sun: 1.0, stars: 0.0, shade: 0.0 },
  { t: 0.68, top: '#5a5aa8', mid: '#e88a6e', horizon: '#ffc46e', sun: 0.95, stars: 0.04, shade: 0.10 },
  { t: 0.78, top: '#3d2f6e', mid: '#b85a7a', horizon: '#ff9e5e', sun: 0.55, stars: 0.25, shade: 0.22 },
  { t: 0.88, top: '#1d1b45', mid: '#4a3568', horizon: '#8c4a6e', sun: 0.08, stars: 0.85, shade: 0.38 },
  { t: 1.00, top: '#141233', mid: '#32265a', horizon: '#5a3a66', sun: 0.0, stars: 1.0, shade: 0.46 },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mixColor(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
}

export function skyAt(dayT) {
  const t = ((dayT % 1) + 1) % 1;
  let i = 0;
  while (i < SKY_STOPS.length - 2 && SKY_STOPS[i + 1].t < t) i++;
  const a = SKY_STOPS[i];
  const b = SKY_STOPS[i + 1];
  const f = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
  return {
    top: mixColor(a.top, b.top, f),
    mid: mixColor(a.mid, b.mid, f),
    horizon: mixColor(a.horizon, b.horizon, f),
    sun: a.sun + (b.sun - a.sun) * f,
    stars: a.stars + (b.stars - a.stars) * f,
    shade: a.shade + (b.shade - a.shade) * f,
  };
}

function sx(G, x) { return x - G.cam.x + VIEW_W / 2; }
function sy(G, y) { return y - G.cam.y + VIEW_H / 2; }

export function drawWorld(ctx, G) {
  const sky = skyAt(G.dayT);
  drawSky(ctx, G, sky);
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(ZOOM, ZOOM);
  ctx.translate(-VIEW_W / 2, -VIEW_H / 2);
  drawDistantIsles(ctx, G, farIsles, 0.22, sky, 0.20);
  drawCloudBand(ctx, G, 0.35, 640, sky, 0.5);
  drawDistantIsles(ctx, G, midIsles, 0.45, sky, 0.30);
  drawBirds(ctx, G, sky);
  for (const bridge of BRIDGES) drawBridge(ctx, G, bridge, sky);
  ISLANDS.forEach((isle, i) => drawIsland(ctx, G, isle, scenery[i], sky));
  drawNpcs(ctx, G, sky);
  drawShip(ctx, G, sky);
  if (!G.ship.boarded) drawCourier(ctx, G, G.player.x, G.player.y, sky);
  drawCloudSea(ctx, G, sky);
  drawParticles(ctx, G);
  ctx.restore();
  if (sky.shade > 0.01) {
    ctx.fillStyle = 'rgba(24,16,64,' + (sky.shade * 0.55).toFixed(3) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  drawWarmVignette(ctx, sky);
}

function drawSky(ctx, G, sky) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.55, sky.mid);
  grad.addColorStop(1, sky.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars, fading in as the sun leaves.
  if (sky.stars > 0.02) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 170; i++) {
      const x = ((i * 733) % 1280);
      const y = ((i * 389) % 520);
      const tw = 0.55 + 0.45 * Math.sin(G.time * 2 + i * 1.7);
      ctx.globalAlpha = sky.stars * tw * (1 - y / 640);
      const r = i % 9 === 0 ? 2.1 : 1.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // The sun rides low in the west; the moon takes the east at night.
  const sunX = VIEW_W * 0.70 - (G.cam.x * 0.02 % 60);
  const sunY = 170 + (1 - sky.sun) * 460;
  if (sky.sun > 0.02) {
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 340);
    glow.addColorStop(0, 'rgba(255,214,140,' + (0.85 * sky.sun) + ')');
    glow.addColorStop(0.35, 'rgba(255,166,88,' + (0.38 * sky.sun) + ')');
    glow.addColorStop(1, 'rgba(255,140,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 360, sunY - 360, 720, 720);
    ctx.fillStyle = '#ffd27a';
    ctx.globalAlpha = Math.min(1, sky.sun + 0.25);
    ctx.beginPath();
    ctx.arc(sunX, sunY, 37, 0, 6.283);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (sky.stars > 0.25) {
    const mx = VIEW_W * 0.16;
    const my = 118;
    ctx.globalAlpha = Math.min(1, sky.stars);
    ctx.fillStyle = '#f4f0dc';
    ctx.beginPath();
    ctx.arc(mx, my, 30, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath();
    ctx.arc(mx + 13, my - 7, 26, 0, 6.283);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawDistantIsles(ctx, G, list, parallax, sky, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (const isle of list) {
    const x = isle.x - G.cam.x * parallax + VIEW_W / 2;
    const y = isle.y - G.cam.y * parallax * 0.4 + 120;
    if (x < -420 || x > VIEW_W + 420) continue;
    ctx.fillStyle = mixColor('#4a3a6e', '#2c2150', sky.shade);
    ctx.beginPath();
    ctx.moveTo(x - isle.w, y);
    ctx.quadraticCurveTo(x, y - 26, x + isle.w, y);
    ctx.quadraticCurveTo(x + isle.w * 0.45, y + isle.depth * 0.7, x, y + isle.depth);
    ctx.quadraticCurveTo(x - isle.w * 0.45, y + isle.depth * 0.7, x - isle.w, y);
    ctx.fill();
    if (isle.tower) {
      ctx.fillRect(x - 9, y - 74, 18, 74);
      ctx.beginPath();
      ctx.moveTo(x - 15, y - 74);
      ctx.lineTo(x, y - 98);
      ctx.lineTo(x + 15, y - 74);
      ctx.fill();
    }
    // A pine or two on the silhouette.
    ctx.beginPath();
    ctx.moveTo(x - isle.w * 0.4, y - 4);
    ctx.lineTo(x - isle.w * 0.4 + 12, y - 52);
    ctx.lineTo(x - isle.w * 0.4 + 24, y - 4);
    ctx.fill();
  }
  ctx.restore();
}

// Soft drifting cloud puffs at a given parallax depth.
function drawCloudBand(ctx, G, parallax, baseY, sky, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = mixColor('#ffffff', '#8c7ab8', sky.shade + 0.25);
  for (let i = 0; i < 14; i++) {
    const drift = (G.time * (4 + i % 5)) % 1800;
    let x = ((i * 397 + drift) % 1800) - 260 - (G.cam.x * parallax % 1800);
    if (x < -420) x += 1800;
    const y = baseY + ((i * 173) % 150) - G.cam.y * parallax * 0.3;
    cloudPuff(ctx, x, y, 90 + (i % 4) * 34);
  }
  ctx.restore();
}

function cloudPuff(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.34, 0, 0, 6.283);
  ctx.ellipse(x - r * 0.55, y + r * 0.10, r * 0.62, r * 0.26, 0, 0, 6.283);
  ctx.ellipse(x + r * 0.58, y + r * 0.08, r * 0.66, r * 0.28, 0, 0, 6.283);
  ctx.ellipse(x + r * 0.1, y - r * 0.20, r * 0.55, r * 0.30, 0, 0, 6.283);
  ctx.fill();
}

// The cloud sea below everything, warm-lit at sunset.
function drawCloudSea(ctx, G, sky) {
  const baseY = sy(G, WORLD.cloudSeaY);
  if (baseY > VIEW_H + 160) return;
  const top = mixColor('#ffe3c2', '#6e5a9e', sky.shade + 0.18);
  const deep = mixColor('#e8a37c', '#3d2f66', sky.shade + 0.18);
  const grad = ctx.createLinearGradient(0, baseY - 60, 0, VIEW_H);
  grad.addColorStop(0, top);
  grad.addColorStop(1, deep);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const wx = x + G.cam.x * 0.92;
    const y = baseY + Math.sin(wx * 0.008 + G.time * 0.25) * 16 + Math.sin(wx * 0.021) * 8;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.fill();
  ctx.fillStyle = top;
  for (let i = 0; i < 16; i++) {
    const drift = (G.time * 7) % 1600;
    let x = ((i * 281 + drift) % 1600) - 160 - (G.cam.x * 0.92 % 1600);
    if (x < -320) x += 1600;
    const y = baseY + 6 + ((i * 97) % 90);
    cloudPuff(ctx, x, y, 110 + (i % 3) * 42);
  }
}

function drawBirds(ctx, G, sky) {
  ctx.strokeStyle = 'rgba(40,26,64,' + (0.55 - sky.shade * 0.5) + ')';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const speed = 26 + i * 4;
    const x = ((i * 613 + G.time * speed) % 1700) - 210 - (G.cam.x * 0.3 % 1700);
    const px = x < -260 ? x + 1700 : x;
    const y = 120 + (i * 67) % 240 + Math.sin(G.time * 0.9 + i * 2.1) * 12;
    const flap = Math.sin(G.time * 7 + i * 1.9) * 6;
    ctx.beginPath();
    ctx.moveTo(px - 13, y + flap);
    ctx.quadraticCurveTo(px - 5, y - 5, px, y);
    ctx.quadraticCurveTo(px + 5, y - 5, px + 13, y + flap);
    ctx.stroke();
  }
}

function drawWarmVignette(ctx, sky) {
  const grad = ctx.createRadialGradient(640, 400, 420, 640, 400, 900);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(30,14,48,' + (0.16 + sky.shade * 0.22) + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// ---- Isles, bridges and landmarks ----

function drawIsland(ctx, G, isle, deco, sky) {
  const x = sx(G, isle.x);
  const y = sy(G, isle.y);
  if (x < -isle.w - 240 || x > VIEW_W + isle.w + 240) return;
  const w = isle.w;
  const depth = 252 + w * 0.36;

  // Rocky underside with warm strata.
  const rockGrad = ctx.createLinearGradient(0, y, 0, y + depth);
  rockGrad.addColorStop(0, isle.rock);
  rockGrad.addColorStop(1, mixColor(isle.rock, '#241a3d', 0.72));
  ctx.fillStyle = rockGrad;
  ctx.beginPath();
  ctx.moveTo(x - w, y + 4);
  ctx.quadraticCurveTo(x - w * 0.72, y + depth * 0.55, x - w * 0.16, y + depth * 0.94);
  ctx.quadraticCurveTo(x, y + depth, x + w * 0.18, y + depth * 0.92);
  ctx.quadraticCurveTo(x + w * 0.74, y + depth * 0.52, x + w, y + 4);
  ctx.quadraticCurveTo(x, y - 30, x - w, y + 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,140,0.20)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 4; i++) {
    const fy = y + depth * (0.16 + i * 0.17);
    const fw = w * (1 - i * 0.19);
    ctx.beginPath();
    ctx.moveTo(x - fw, fy);
    ctx.quadraticCurveTo(x, fy + 26, x + fw, fy);
    ctx.stroke();
  }
  // Little satellite rocks drifting below.
  ctx.fillStyle = mixColor(isle.rock, '#8c6a8c', 0.35);
  for (const [ox, oy, r] of [[-0.62, 0.80, 17], [0.55, 0.90, 13], [0.1, 1.10, 10]]) {
    const bob = Math.sin(G.time * 0.7 + ox * 9) * 5;
    ctx.beginPath();
    ctx.moveTo(x + ox * w - r, y + depth * oy + bob);
    ctx.lineTo(x + ox * w + r, y + depth * oy + bob);
    ctx.lineTo(x + ox * w, y + depth * oy + r * 1.7 + bob);
    ctx.fill();
  }

  // Grassy top, rim-lit by the setting sun.
  const grassGrad = ctx.createLinearGradient(0, y - 34, 0, y + 26);
  grassGrad.addColorStop(0, mixColor(isle.grass, '#ffd166', 0.34));
  grassGrad.addColorStop(1, mixColor(isle.grass, '#2f5a34', 0.4));
  ctx.fillStyle = grassGrad;
  ctx.beginPath();
  ctx.ellipse(x, y - 4, w, 34, 0, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y - 5, w - 3, 32, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();

  // A worn path across the grass.
  ctx.strokeStyle = 'rgba(232,214,178,0.55)';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w + 30, y - 8);
  ctx.quadraticCurveTo(x, y - 22, x + w - 30, y - 8);
  ctx.stroke();

  for (const rock of deco.rocks) drawRock(ctx, x + rock.dx, y - 8, rock.r);
  for (const pine of deco.pines) drawPine(ctx, x + pine.dx, y - 10, pine.h, pine.lean, sky);
  drawLandmark(ctx, G, isle, x, y, sky);
  for (const tuft of deco.tufts) {
    const sway = Math.sin(G.time * 1.6 + tuft.sway) * 2.4;
    ctx.strokeStyle = mixColor(isle.grass, '#1f4426', 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + tuft.dx, y - 6);
    ctx.quadraticCurveTo(x + tuft.dx + sway, y - 6 - tuft.h * 0.6, x + tuft.dx + sway * 1.6, y - 6 - tuft.h);
    ctx.stroke();
  }
  for (const flower of deco.flowers) {
    ctx.fillStyle = flower.hue;
    ctx.beginPath();
    ctx.arc(x + flower.dx, y - 10 - ((flower.dx * 7) % 9), 2.6, 0, 6.283);
    ctx.fill();
  }
  for (const lamp of deco.lamps) drawLampPost(ctx, G, x + lamp.dx, y - 8, sky);

  // Island name, carved on a hanging sign at the rim.
  ctx.font = '600 19px Georgia, serif';
  ctx.textAlign = 'center';
  const label = isle.name;
  const tw = ctx.measureText(label).width + 30;
  ctx.fillStyle = 'rgba(43,30,58,0.78)';
  roundRect(ctx, x - tw / 2, y + 44, tw, 30, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x - tw / 2, y + 44, tw, 30, 8);
  ctx.stroke();
  ctx.fillStyle = '#ffe9c2';
  ctx.fillText(label, x, y + 65);
}

function drawRock(ctx, x, y, r) {
  ctx.fillStyle = '#7a6a86';
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x - r * 0.4, y - r * 0.8);
  ctx.lineTo(x + r * 0.5, y - r * 0.65);
  ctx.lineTo(x + r, y);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,209,166,0.35)';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.4, y - r * 0.8);
  ctx.lineTo(x + r * 0.5, y - r * 0.65);
  ctx.lineTo(x + r * 0.1, y - r * 0.2);
  ctx.fill();
}

function drawPine(ctx, x, y, h, lean, sky) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(-4, -h * 0.22, 8, h * 0.22);
  const greens = ['#2f5a44', '#38684e', '#427858'];
  for (let i = 0; i < 3; i++) {
    const wHalf = h * (0.34 - i * 0.085);
    const baseY = -h * (0.16 + i * 0.27);
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(-wHalf, baseY);
    ctx.lineTo(0, baseY - h * 0.42);
    ctx.lineTo(wHalf, baseY);
    ctx.quadraticCurveTo(0, baseY + h * 0.07, -wHalf, baseY);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,180,110,' + (0.35 + sky.shade * 0.3) + ')';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.98);
  ctx.lineTo(h * 0.17, -h * 0.55);
  ctx.stroke();
  ctx.restore();
}

function drawLampPost(ctx, G, x, y, sky) {
  ctx.strokeStyle = '#3a2c48';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 52);
  ctx.stroke();
  const lit = 0.35 + sky.shade * 1.5;
  if (lit > 0.4) {
    const glow = ctx.createRadialGradient(x, y - 58, 2, x, y - 58, 52);
    glow.addColorStop(0, 'rgba(255,196,110,' + Math.min(0.8, lit) + ')');
    glow.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 54, y - 112, 108, 108);
  }
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath();
  ctx.arc(x, y - 58, 6.5, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = '#3a2c48';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 66);
  ctx.lineTo(x, y - 76);
  ctx.lineTo(x + 9, y - 66);
  ctx.stroke();
}

function drawBridge(ctx, G, bridge, sky) {
  const steps = 26;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const p = bridgePoint(bridge, i / steps);
    pts.push({ x: sx(G, p.x), y: sy(G, p.y) });
  }
  if (pts[steps].x < -80 || pts[0].x > VIEW_W + 80) return;
  const sway = Math.sin(G.time * 0.8 + bridge.x1 * 0.01) * 2;

  // Deck planks.
  for (let i = 0; i < steps; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.save();
    ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2 + sway * Math.sin(Math.PI * i / steps));
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 ? '#8a6242' : '#966e4a';
    ctx.fillRect(-13, -3.5, 26, 7);
    ctx.fillStyle = 'rgba(255,209,166,0.28)';
    ctx.fillRect(-13, -3.5, 26, 2.2);
    ctx.restore();
  }
  // Hand ropes and hangers.
  for (const lift of [46, 30]) {
    ctx.strokeStyle = lift === 46 ? '#d8c49a' : 'rgba(216,196,154,0.65)';
    ctx.lineWidth = lift === 46 ? 3.4 : 2.2;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const yy = p.y - lift + sway * Math.sin(Math.PI * i / steps);
      if (i === 0) ctx.moveTo(p.x, yy); else ctx.lineTo(p.x, yy);
    });
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(120,92,64,0.9)';
  ctx.lineWidth = 2;
  for (let i = 1; i < steps; i += 2) {
    const p = pts[i];
    const s = sway * Math.sin(Math.PI * i / steps);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + s);
    ctx.lineTo(p.x, p.y - 46 + s);
    ctx.stroke();
  }
  // Anchor posts with lanterns at both ends.
  for (const p of [pts[0], pts[steps]]) {
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(p.x - 5, p.y - 58, 10, 62);
    drawLampPost(ctx, G, p.x, p.y - 56, sky);
  }
  // Paper lanterns strung along the span, glowing as dusk falls.
  for (let i = 3; i < steps; i += 5) {
    const p = pts[i];
    const s = sway * Math.sin(Math.PI * i / steps);
    const ly = p.y - 34 + s;
    const lit = 0.3 + sky.shade * 1.6;
    if (lit > 0.35) {
      const glow = ctx.createRadialGradient(p.x, ly, 2, p.x, ly, 40);
      glow.addColorStop(0, 'rgba(255,170,90,' + Math.min(0.75, lit) + ')');
      glow.addColorStop(1, 'rgba(255,170,90,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(p.x - 42, ly - 42, 84, 84);
    }
    ctx.fillStyle = ['#ff9e5e', '#ffd166', '#ff8fab'][i % 3];
    ctx.beginPath();
    ctx.ellipse(p.x, ly, 8, 10, 0, 0, 6.283);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,40,0.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(p.x, ly, 4.5, 10, 0, 0, 6.283);
    ctx.stroke();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- Landmarks: one unmistakable silhouette per isle ----

function cottage(ctx, x, y, w, h, wall, roof, sky) {
  ctx.fillStyle = wall;
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 9, y - h);
  ctx.lineTo(x, y - h - h * 0.52);
  ctx.lineTo(x + w / 2 + 9, y - h);
  ctx.fill();
  ctx.fillStyle = '#4a3428';
  ctx.fillRect(x - 8, y - 30, 16, 30);
  const lit = 0.45 + sky.shade * 1.4;
  ctx.fillStyle = 'rgba(255,205,120,' + Math.min(1, lit) + ')';
  ctx.fillRect(x - w / 2 + 10, y - h + 14, 15, 17);
  ctx.fillRect(x + w / 2 - 25, y - h + 14, 15, 17);
  ctx.strokeStyle = 'rgba(60,40,30,0.8)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x - w / 2 + 10, y - h + 14, 15, 17);
  ctx.strokeRect(x + w / 2 - 25, y - h + 14, 15, 17);
}

function drawLandmark(ctx, G, isle, x, y, sky) {
  const gy = y - 12;
  switch (isle.landmark) {
    case 'lighthouse': {
      cottage(ctx, x - 150, gy, 104, 66, '#e8dcc8', '#8c4a3a', sky);
      const tx = x + 40;
      const th = 252;
      for (let i = 0; i < 5; i++) {
        const wBot = 54 - i * 5.5;
        const wTop = 54 - (i + 1) * 5.5;
        const yBot = gy - i * (th / 5);
        const yTop = gy - (i + 1) * (th / 5);
        ctx.fillStyle = i % 2 ? '#c4503c' : '#f2e6d4';
        ctx.beginPath();
        ctx.moveTo(tx - wBot / 2, yBot);
        ctx.lineTo(tx - wTop / 2, yTop);
        ctx.lineTo(tx + wTop / 2, yTop);
        ctx.lineTo(tx + wBot / 2, yBot);
        ctx.fill();
      }
      ctx.fillStyle = '#3a2c48';
      ctx.fillRect(tx - 30, gy - th - 8, 60, 10);
      const lampY = gy - th - 34;
      const beamA = G.time * 0.45;
      const beamLit = 0.25 + sky.shade * 1.5;
      for (const dir of [0, Math.PI]) {
        const a = beamA + dir;
        const bx = tx + Math.cos(a) * 560;
        const by = lampY + Math.sin(a) * 90;
        const grad = ctx.createLinearGradient(tx, lampY, bx, by);
        grad.addColorStop(0, 'rgba(255,230,160,' + Math.min(0.55, beamLit) + ')');
        grad.addColorStop(1, 'rgba(255,230,160,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(tx, lampY);
        ctx.lineTo(bx, by - 46);
        ctx.lineTo(bx, by + 46);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(tx, lampY, 17, 0, 6.283);
      ctx.fill();
      ctx.strokeStyle = '#3a2c48';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#8c3a30';
      ctx.beginPath();
      ctx.moveTo(tx - 26, lampY - 16);
      ctx.lineTo(tx, lampY - 46);
      ctx.lineTo(tx + 26, lampY - 16);
      ctx.fill();
      break;
    }
    case 'postoffice': {
      cottage(ctx, x - 40, gy, 190, 96, '#f0e2c8', '#2f6e6e', sky);
      ctx.fillStyle = '#2f6e6e';
      roundRect(ctx, x - 118, gy - 138, 156, 34, 6);
      ctx.fill();
      ctx.fillStyle = '#ffe9c2';
      ctx.font = '700 21px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('SKYWARD POST', x - 40, gy - 114);
      // Flag pole with the post flag snapping in the wind.
      ctx.strokeStyle = '#5a4632';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 130, gy);
      ctx.lineTo(x + 130, gy - 150);
      ctx.stroke();
      const wave = Math.sin(G.time * 5) * 5;
      ctx.fillStyle = '#e8873a';
      ctx.beginPath();
      ctx.moveTo(x + 130, gy - 150);
      ctx.quadraticCurveTo(x + 162, gy - 144 + wave, x + 192, gy - 136 + wave);
      ctx.quadraticCurveTo(x + 162, gy - 126 + wave, x + 130, gy - 120);
      ctx.fill();
      ctx.fillStyle = '#fff6e0';
      ctx.beginPath();
      ctx.arc(x + 152, gy - 135 + wave * 0.6, 7, 0, 6.283);
      ctx.fill();
      // Red post box and stacked parcels.
      ctx.fillStyle = '#b53a30';
      roundRect(ctx, x + 176, gy - 52, 34, 52, 8);
      ctx.fill();
      ctx.fillStyle = '#2c1e30';
      ctx.fillRect(x + 183, gy - 44, 20, 5);
      for (const [ox, oy, s] of [[-190, 0, 30], [-158, 0, 24], [-176, -28, 22]]) {
        ctx.fillStyle = '#c9a06a';
        ctx.fillRect(x + ox, gy - s + oy, s, s);
        ctx.strokeStyle = '#8a6a42';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + ox, gy - s + oy, s, s);
        ctx.beginPath();
        ctx.moveTo(x + ox + s / 2, gy - s + oy);
        ctx.lineTo(x + ox + s / 2, gy + oy);
        ctx.stroke();
      }
      break;
    }
    case 'market': {
      cottage(ctx, x - 330, gy, 110, 72, '#ecd8b8', '#a85a3a', sky);
      cottage(ctx, x + 345, gy, 100, 66, '#e2d4c0', '#7a4a6e', sky);
      const stalls = [
        { ox: -185, c1: '#c4503c', c2: '#f2e6d4', goods: '#ffb347' },
        { ox: -20, c1: '#2f7a6e', c2: '#f2e6d4', goods: '#ff8fab' },
        { ox: 150, c1: '#7a4a8c', c2: '#ffd166', goods: '#9fd06e' },
      ];
      for (const stall of stalls) {
        const sxp = x + stall.ox;
        ctx.fillStyle = '#6e4e32';
        ctx.fillRect(sxp - 62, gy - 44, 124, 44);
        ctx.fillStyle = stall.goods;
        for (let i = 0; i < 7; i++) {
          ctx.beginPath();
          ctx.arc(sxp - 48 + i * 16, gy - 50 - (i % 2) * 7, 8, 0, 6.283);
          ctx.fill();
        }
        ctx.strokeStyle = '#5a4030';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sxp - 66, gy);
        ctx.lineTo(sxp - 66, gy - 104);
        ctx.moveTo(sxp + 66, gy);
        ctx.lineTo(sxp + 66, gy - 104);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 ? stall.c1 : stall.c2;
          const ax = sxp - 78 + i * 26;
          ctx.beginPath();
          ctx.moveTo(ax, gy - 104);
          ctx.lineTo(ax + 13, gy - 132);
          ctx.lineTo(ax + 26, gy - 104);
          ctx.quadraticCurveTo(ax + 13, gy - 94, ax, gy - 104);
          ctx.fill();
        }
      }
      // Bunting strung over the market lane.
      ctx.strokeStyle = 'rgba(70,50,60,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 300, gy - 150);
      ctx.quadraticCurveTo(x, gy - 104, x + 300, gy - 150);
      ctx.stroke();
      const flagColors = ['#ff8fab', '#ffd166', '#7ac4a8', '#c77dff', '#ff9e5e'];
      for (let i = 0; i < 17; i++) {
        const t = i / 16;
        const fx = x - 300 + t * 600;
        const fy = gy - 150 + Math.sin(Math.PI * t) * 40;
        ctx.fillStyle = flagColors[i % flagColors.length];
        ctx.beginPath();
        ctx.moveTo(fx - 8, fy);
        ctx.lineTo(fx + 8, fy);
        ctx.lineTo(fx, fy + 17);
        ctx.fill();
      }
      break;
    }
    case 'belltower': {
      cottage(ctx, x - 170, gy, 96, 62, '#e6d8c4', '#6e3a4a', sky);
      const tx = x + 30;
      ctx.fillStyle = '#cbb49a';
      ctx.fillRect(tx - 42, gy - 238, 84, 238);
      ctx.fillStyle = '#b89a7e';
      for (let i = 0; i < 6; i++) ctx.fillRect(tx - 42, gy - 40 - i * 36, 84, 5);
      ctx.fillStyle = '#3a2c48';
      ctx.beginPath();
      ctx.moveTo(tx - 30, gy - 238);
      ctx.lineTo(tx - 30, gy - 176);
      ctx.quadraticCurveTo(tx, gy - 208, tx + 30, gy - 176);
      ctx.lineTo(tx + 30, gy - 238);
      ctx.fill();
      const swing = Math.sin(G.time * 1.5) * 0.16;
      ctx.save();
      ctx.translate(tx, gy - 228);
      ctx.rotate(swing);
      ctx.fillStyle = '#e8b34a';
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.quadraticCurveTo(-24, 26, -27, 48);
      ctx.lineTo(27, 48);
      ctx.quadraticCurveTo(24, 26, 9, 0);
      ctx.fill();
      ctx.fillStyle = '#b57f2a';
      ctx.fillRect(-29, 46, 58, 7);
      ctx.beginPath();
      ctx.arc(0, 60, 7, 0, 6.283);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#6e3a4a';
      ctx.beginPath();
      ctx.moveTo(tx - 56, gy - 238);
      ctx.lineTo(tx, gy - 306);
      ctx.lineTo(tx + 56, gy - 238);
      ctx.fill();
      ctx.strokeStyle = '#3a2c48';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx, gy - 306);
      ctx.lineTo(tx, gy - 330);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(tx, gy - 336, 6, 0, 6.283);
      ctx.fill();
      // Clock face below the arch.
      ctx.fillStyle = '#f6ecd8';
      ctx.beginPath();
      ctx.arc(tx, gy - 132, 25, 0, 6.283);
      ctx.fill();
      ctx.strokeStyle = '#3a2c48';
      ctx.lineWidth = 3;
      ctx.stroke();
      const hourA = (G.dayT * 6.283) - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(tx, gy - 132);
      ctx.lineTo(tx + Math.cos(hourA) * 15, gy - 132 + Math.sin(hourA) * 15);
      ctx.moveTo(tx, gy - 132);
      ctx.lineTo(tx + Math.cos(hourA * 12) * 20, gy - 132 + Math.sin(hourA * 12) * 20);
      ctx.stroke();
      break;
    }
    case 'garden': {
      // Great round tree at the heart of the gardens.
      ctx.fillStyle = '#5f4630';
      ctx.beginPath();
      ctx.moveTo(x - 16, gy);
      ctx.quadraticCurveTo(x - 8, gy - 90, x - 34, gy - 128);
      ctx.lineTo(x - 18, gy - 134);
      ctx.quadraticCurveTo(x - 2, gy - 96, x + 4, gy - 130);
      ctx.lineTo(x + 20, gy - 124);
      ctx.quadraticCurveTo(x + 12, gy - 84, x + 17, gy);
      ctx.fill();
      const canopy = [['#4a8c52', 0, -168, 86], ['#5a9c5e', -62, -138, 58], ['#67aa66', 64, -140, 60], ['#7ab86e', 4, -196, 56]];
      for (const [color, ox, oy, r] of canopy) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x + ox, gy + oy, r, 0, 6.283);
        ctx.fill();
      }
      ctx.fillStyle = '#ffb7c9';
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4;
        const rr = 40 + (i * 37) % 70;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * rr, gy - 162 + Math.sin(a) * rr * 0.62, 3.4, 0, 6.283);
        ctx.fill();
      }
      // Rose trellis arch and fountain.
      ctx.strokeStyle = '#6e5138';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x - 250, gy);
      ctx.quadraticCurveTo(x - 250, gy - 108, x - 196, gy - 108);
      ctx.quadraticCurveTo(x - 142, gy - 108, x - 142, gy);
      ctx.stroke();
      ctx.fillStyle = '#e85a7a';
      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        const ax = x - 250 + t * 108;
        const ay = gy - Math.sin(Math.PI * t) * 108 - 4;
        ctx.beginPath();
        ctx.arc(ax, ay, 5, 0, 6.283);
        ctx.fill();
      }
      ctx.fillStyle = '#9ab4c4';
      ctx.beginPath();
      ctx.ellipse(x + 230, gy - 8, 62, 16, 0, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = '#bfe0ea';
      ctx.beginPath();
      ctx.ellipse(x + 230, gy - 13, 54, 12, 0, 0, 6.283);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220,244,255,0.9)';
      ctx.lineWidth = 3;
      for (const dir of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + 230, gy - 52);
        ctx.quadraticCurveTo(x + 230 + dir * 30, gy - 66, x + 230 + dir * 44, gy - 14);
        ctx.stroke();
      }
      ctx.fillStyle = '#8aa4b4';
      ctx.fillRect(x + 224, gy - 56, 12, 44);
      // Flower beds.
      for (const bx of [-330, 320]) {
        ctx.fillStyle = '#5a4030';
        ctx.beginPath();
        ctx.ellipse(x + bx, gy - 4, 66, 13, 0, 0, 6.283);
        ctx.fill();
        const cols = ['#ff8fab', '#ffd166', '#c77dff', '#ff6e6e'];
        for (let i = 0; i < 14; i++) {
          ctx.fillStyle = cols[i % 4];
          ctx.beginPath();
          ctx.arc(x + bx - 52 + i * 8, gy - 13 - (i % 3) * 5, 4.4, 0, 6.283);
          ctx.fill();
        }
      }
      break;
    }
    case 'dock': {
      cottage(ctx, x - 190, gy, 150, 84, '#d8c4a8', '#5a4a6e', sky);
      // Crane with a hanging crate.
      ctx.strokeStyle = '#6e5138';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(x + 120, gy);
      ctx.lineTo(x + 120, gy - 196);
      ctx.lineTo(x + 268, gy - 196);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 120, gy - 196);
      ctx.lineTo(x + 196, gy);
      ctx.stroke();
      const swayX = Math.sin(G.time * 0.9) * 9;
      ctx.strokeStyle = '#3a2c30';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x + 248, gy - 196);
      ctx.lineTo(x + 248 + swayX, gy - 118);
      ctx.stroke();
      ctx.fillStyle = '#c9a06a';
      ctx.fillRect(x + 224 + swayX, gy - 118, 48, 42);
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(x + 224 + swayX, gy - 118, 48, 42);
      // Barrels, crates, mooring posts and a spare balloon.
      for (const [ox, s] of [[-300, 30], [-264, 24], [330, 28]]) {
        ctx.fillStyle = '#8a6242';
        ctx.beginPath();
        ctx.ellipse(x + ox, gy - s / 2, s * 0.42, s / 2, 0, 0, 6.283);
        ctx.fill();
        ctx.strokeStyle = '#5a4030';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(x + ox, gy - s / 2, s * 0.42, s / 2, 0, 0, 6.283);
        ctx.stroke();
      }
      for (const px of [-60, 40, 300]) {
        ctx.fillStyle = '#5a4030';
        ctx.fillRect(x + px - 6, gy - 44, 12, 44);
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(x + px, gy - 50, 6, 0, 6.283);
        ctx.fill();
      }
      ctx.fillStyle = '#7a4a8c';
      ctx.beginPath();
      ctx.ellipse(x - 330, gy - 92, 40, 48, 0, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = '#e8dcc8';
      ctx.beginPath();
      ctx.ellipse(x - 330, gy - 92, 15, 48, 0, 0, 6.283);
      ctx.fill();
      break;
    }
    case 'observatory': {
      cottage(ctx, x - 190, gy, 104, 66, '#dcd2e8', '#3a3568', sky);
      const tx = x + 60;
      ctx.fillStyle = '#c9bcd8';
      ctx.fillRect(tx - 72, gy - 96, 144, 96);
      ctx.fillStyle = '#4a4478';
      ctx.beginPath();
      ctx.arc(tx, gy - 96, 76, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,166,0.4)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, gy - 96, 76, Math.PI * 1.15, Math.PI * 1.75);
      ctx.stroke();
      // Dome slit and telescope angled at the first stars.
      ctx.fillStyle = '#241a3d';
      ctx.save();
      ctx.translate(tx, gy - 96);
      ctx.rotate(-0.5);
      ctx.fillRect(-11, -80, 22, 84);
      ctx.restore();
      ctx.save();
      ctx.translate(tx + 6, gy - 118);
      ctx.rotate(-0.72);
      ctx.fillStyle = '#c98a3a';
      ctx.fillRect(0, -9, 96, 18);
      ctx.fillStyle = '#8a5a24';
      ctx.fillRect(88, -12, 14, 24);
      ctx.fillRect(-16, -6, 18, 12);
      ctx.restore();
      const lit = 0.45 + sky.shade * 1.4;
      ctx.fillStyle = 'rgba(255,205,120,' + Math.min(1, lit) + ')';
      ctx.fillRect(tx - 46, gy - 66, 20, 26);
      ctx.fillRect(tx + 28, gy - 66, 20, 26);
      ctx.fillStyle = '#3a2c48';
      ctx.fillRect(tx - 10, gy - 44, 20, 44);
      // Armillary sphere on a plinth.
      ctx.fillStyle = '#8a7a9e';
      ctx.fillRect(x - 70, gy - 34, 16, 34);
      ctx.strokeStyle = '#e8b34a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x - 62, gy - 62, 27, 0, 6.283);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x - 62, gy - 62, 27, 10, 0.5, 0, 6.283);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x - 62, gy - 62, 10, 27, 0.5, 0, 6.283);
      ctx.stroke();
      break;
    }
    default:
      break;
  }
}

// ---- People ----

function drawPerson(ctx, x, y, opts) {
  const { coat, skin, hat, face, walkPhase, moving, bob } = opts;
  const legSwing = moving ? Math.sin(walkPhase) * 13 : 0;
  const bodyBob = moving ? Math.abs(Math.sin(walkPhase)) * 3 : bob;
  ctx.save();
  ctx.translate(x, y);
  // Shadow.
  ctx.fillStyle = 'rgba(30,18,48,0.30)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 17, 5, 0, 0, 6.283);
  ctx.fill();
  ctx.translate(0, -bodyBob);
  // Legs and boots.
  ctx.strokeStyle = '#3a3350';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(legSwing, -2);
  ctx.moveTo(0, -26);
  ctx.lineTo(-legSwing, -2);
  ctx.stroke();
  // Coat with a swinging hem.
  const hem = moving ? Math.sin(walkPhase) * 3 : 0;
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-11, -58);
  ctx.quadraticCurveTo(-14, -34, -12 + hem, -18);
  ctx.lineTo(12 + hem, -18);
  ctx.quadraticCurveTo(14, -34, 11, -58);
  ctx.quadraticCurveTo(0, -64, -11, -58);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,170,0.30)';
  ctx.fillRect(face > 0 ? 4 : -11, -58, 7, 38);
  // Arm.
  ctx.strokeStyle = coat;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(face * 8, -52);
  ctx.lineTo(face * 15, -34 + (moving ? -legSwing * 0.5 : 0));
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(face * 15, -32 + (moving ? -legSwing * 0.5 : 0), 4.4, 0, 6.283);
  ctx.fill();
  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -70, 11.5, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = '#2c1e30';
  ctx.beginPath();
  ctx.arc(face * 5, -71, 1.9, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,50,0.8)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(face * 4, -65, 4, 0.3, 2.2);
  ctx.stroke();
  // Hair bun at the back.
  ctx.fillStyle = '#4a2f28';
  ctx.beginPath();
  ctx.arc(-face * 9, -76, 5.5, 0, 6.283);
  ctx.fill();
  drawHat(ctx, hat, face);
  ctx.restore();
}

function drawHat(ctx, hat, face) {
  if (hat === 'cap') {
    ctx.fillStyle = '#2f6e6e';
    ctx.beginPath();
    ctx.arc(0, -76, 12, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(face > 0 ? 4 : -20, -78, 16, 4.5);
  } else if (hat === 'beanie') {
    ctx.fillStyle = '#b5502f';
    ctx.beginPath();
    ctx.arc(0, -74, 12.5, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-12.5, -77, 25, 6);
    ctx.fillStyle = '#f2e6d4';
    ctx.beginPath();
    ctx.arc(0, -88, 4.6, 0, 6.283);
    ctx.fill();
  } else if (hat === 'turban') {
    ctx.fillStyle = '#e8b34a';
    ctx.beginPath();
    ctx.ellipse(0, -79, 14, 10, 0, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#c4503c';
    ctx.beginPath();
    ctx.arc(face * 6, -82, 4, 0, 6.283);
    ctx.fill();
  } else if (hat === 'straw') {
    ctx.fillStyle = '#e8cf8a';
    ctx.beginPath();
    ctx.ellipse(0, -77, 19, 5, 0, 0, 6.283);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -77, 10.5, Math.PI, 0);
    ctx.fill();
  } else if (hat === 'hood') {
    ctx.strokeStyle = '#3a3568';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -70, 14, Math.PI * 0.95, Math.PI * 2.05);
    ctx.stroke();
  } else if (hat === 'goggles') {
    ctx.fillStyle = '#5a4632';
    ctx.beginPath();
    ctx.arc(0, -76, 12, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#c98a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(face * 5, -80, 6, 0, 6.283);
    ctx.stroke();
    ctx.fillStyle = 'rgba(190,230,245,0.75)';
    ctx.beginPath();
    ctx.arc(face * 5, -80, 5, 0, 6.283);
    ctx.fill();
  }
}

export function drawCourier(ctx, G, wx, wy, sky) {
  const x = sx(G, wx);
  const y = sy(G, wy);
  const p = G.player;
  const moving = Math.abs(p.vx) > 24 && p.grounded;
  drawPerson(ctx, x, y, {
    coat: '#1f7a78', skin: '#e8b48c', hat: 'cap',
    face: p.face, walkPhase: p.walkPhase, moving, bob: Math.sin(G.time * 2.2) * 1.2,
  });
  // The orange scarf, streaming behind — the courier's banner.
  const speed = Math.min(1, Math.abs(p.vx) / 330);
  const flutter = Math.sin(G.time * 9) * (3 + speed * 5);
  ctx.fillStyle = '#e8873a';
  ctx.beginPath();
  const neckX = x - p.face * 4;
  const neckY = y - 60;
  const tailX = neckX - p.face * (26 + speed * 30);
  ctx.moveTo(neckX, neckY - 5);
  ctx.quadraticCurveTo(neckX - p.face * 18, neckY - 2 + flutter, tailX, neckY + 4 + flutter * 1.6);
  ctx.quadraticCurveTo(neckX - p.face * 16, neckY + 8 + flutter, neckX, neckY + 6);
  ctx.fill();
  ctx.fillStyle = '#f4a259';
  ctx.fillRect(x - 9, y - 64, 18, 8);
  // Satchel, plump when a parcel is aboard.
  const carrying = Boolean(G.quests.active);
  ctx.fillStyle = '#8a5a34';
  roundRect(ctx, x - p.face * 16 - 9, y - 44, carrying ? 21 : 17, carrying ? 19 : 15, 4);
  ctx.fill();
  ctx.strokeStyle = '#5f3c20';
  ctx.lineWidth = 2;
  roundRect(ctx, x - p.face * 16 - 9, y - 44, carrying ? 21 : 17, carrying ? 19 : 15, 4);
  ctx.stroke();
  if (carrying) {
    ctx.fillStyle = '#f6ecd8';
    ctx.fillRect(x - p.face * 16 - 5, y - 52, 13, 9);
    ctx.fillStyle = '#b53a30';
    ctx.beginPath();
    ctx.arc(x - p.face * 16 + 1.5, y - 47.5, 2.6, 0, 6.283);
    ctx.fill();
  }
}

function drawNpcs(ctx, G, sky) {
  for (const npc of NPCS) {
    const isle = islandById(npc.island);
    const wx = isle.x + npc.dx;
    const x = sx(G, wx);
    if (x < -70 || x > VIEW_W + 70) continue;
    const y = sy(G, isle.y - 12);
    const face = G.player.x >= wx ? 1 : -1;
    drawPerson(ctx, x, y, {
      coat: npc.coat, skin: npc.skin, hat: npc.hat,
      face, walkPhase: 0, moving: false,
      bob: Math.sin(G.time * 1.8 + npc.dx) * 1.4,
    });
    // Quest markers: gold ! to accept, parcel diamond to deliver.
    const marker = G.npcMarker(npc.id);
    if (marker) {
      const my = y - 108 + Math.sin(G.time * 3.2) * 5;
      if (marker === 'offer') {
        ctx.fillStyle = '#ffd166';
        ctx.strokeStyle = '#7a4a1e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, my, 14, 0, 6.283);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5a3410';
        ctx.font = '800 19px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', x, my + 7);
      } else {
        ctx.save();
        ctx.translate(x, my);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#7ac4a8';
        ctx.strokeStyle = '#1f4a3a';
        ctx.lineWidth = 2;
        ctx.fillRect(-10, -10, 20, 20);
        ctx.strokeRect(-10, -10, 20, 20);
        ctx.restore();
        ctx.fillStyle = '#123a2c';
        ctx.font = '800 13px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('E', x, my + 4.5);
      }
    }
  }
}

// ---- The airship ----

function drawShip(ctx, G, sky) {
  const ship = G.ship;
  const x = sx(G, ship.x);
  const y = sy(G, ship.y) + Math.sin(ship.bob * 1.4) * 3;
  if (x < -260 || x > VIEW_W + 260) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.tilt);

  // Balloon with sunset stripes.
  const balloonY = -118;
  const stripes = ['#1f7a78', '#f2e6d4', '#e8873a', '#f2e6d4', '#1f7a78'];
  for (let i = 0; i < stripes.length; i++) {
    ctx.fillStyle = stripes[i];
    ctx.beginPath();
    const wHalf = 96 * Math.sin(Math.PI * (i + 0.5) / stripes.length) ** 0.4;
    ctx.ellipse(0, balloonY, Math.max(14, wHalf * (1 - Math.abs(i - 2) * 0.22)), 62, 0, 0, 6.283);
    if (i === 0 || i === stripes.length - 1) ctx.fill();
  }
  ctx.fillStyle = '#1f7a78';
  ctx.beginPath();
  ctx.ellipse(0, balloonY, 98, 62, 0, 0, 6.283);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, balloonY, 98, 62, 0, 0, 6.283);
  ctx.clip();
  ctx.fillStyle = '#f2e6d4';
  ctx.fillRect(-58, balloonY - 64, 34, 128);
  ctx.fillRect(24, balloonY - 64, 34, 128);
  ctx.fillStyle = '#e8873a';
  ctx.fillRect(-17, balloonY - 64, 34, 128);
  const shade = ctx.createLinearGradient(0, balloonY - 62, 0, balloonY + 62);
  shade.addColorStop(0, 'rgba(255,230,190,0.35)');
  shade.addColorStop(0.6, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(30,16,60,0.38)');
  ctx.fillStyle = shade;
  ctx.fillRect(-100, balloonY - 64, 200, 128);
  ctx.restore();
  ctx.strokeStyle = 'rgba(43,30,58,0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, balloonY, 98, 62, 0, 0, 6.283);
  ctx.stroke();
  // Envelope lettering.
  ctx.fillStyle = 'rgba(43,30,58,0.85)';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('POST', 0, balloonY + 6);

  // Rigging.
  ctx.strokeStyle = 'rgba(60,44,36,0.9)';
  ctx.lineWidth = 2.2;
  for (const [bx, gx] of [[-74, -44], [-30, -20], [30, 20], [74, 44]]) {
    ctx.beginPath();
    ctx.moveTo(bx, balloonY + 44);
    ctx.lineTo(gx, -16);
    ctx.stroke();
  }
  // Gondola: a little wooden boat.
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.moveTo(-56, -18);
  ctx.lineTo(56, -18);
  ctx.quadraticCurveTo(48, 16, 22, 26);
  ctx.lineTo(-22, 26);
  ctx.quadraticCurveTo(-48, 16, -56, -18);
  ctx.fill();
  ctx.fillStyle = '#a8713f';
  ctx.fillRect(-58, -24, 116, 9);
  ctx.strokeStyle = 'rgba(70,44,24,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-52 + i * 4, -8 + i * 9);
    ctx.quadraticCurveTo(0, 2 + i * 9, 52 - i * 4, -8 + i * 9);
    ctx.stroke();
  }
  // Parcels stacked in the stern, lantern at the bow.
  ctx.fillStyle = '#c9a06a';
  ctx.fillRect(-48, -42, 22, 18);
  ctx.fillRect(-40, -58, 17, 16);
  ctx.strokeStyle = '#8a6a42';
  ctx.strokeRect(-48, -42, 22, 18);
  ctx.strokeRect(-40, -58, 17, 16);
  const lampLit = 0.4 + sky.shade * 1.5;
  if (lampLit > 0.45) {
    const glow = ctx.createRadialGradient(58, -34, 2, 58, -34, 46);
    glow.addColorStop(0, 'rgba(255,196,110,' + Math.min(0.8, lampLit) + ')');
    glow.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(10, -82, 96, 96);
  }
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath();
  ctx.arc(58, -34, 6, 0, 6.283);
  ctx.fill();
  // Propeller at the stern.
  const propX = -66;
  ctx.strokeStyle = '#5a4030';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-54, -8);
  ctx.lineTo(propX, -8);
  ctx.stroke();
  ctx.save();
  ctx.translate(propX, -8);
  ctx.rotate(ship.propPhase);
  ctx.fillStyle = 'rgba(216,196,154,0.9)';
  ctx.beginPath();
  ctx.ellipse(0, -22, 6, 24, 0, 0, 6.283);
  ctx.ellipse(0, 22, 6, 24, 0, 0, 6.283);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#3a2c48';
  ctx.beginPath();
  ctx.arc(propX, -8, 5, 0, 6.283);
  ctx.fill();
  // Pennant.
  const wave = Math.sin(G.time * 6) * 4;
  ctx.fillStyle = '#e8873a';
  ctx.beginPath();
  ctx.moveTo(0, balloonY - 62);
  ctx.quadraticCurveTo(20, balloonY - 66 + wave, 38, balloonY - 58 + wave);
  ctx.quadraticCurveTo(20, balloonY - 52 + wave, 0, balloonY - 50);
  ctx.fill();

  ctx.restore();

  // The courier rides in the gondola.
  if (ship.boarded) {
    drawCourier(ctx, G, ship.x + 14, ship.y + 14, sky);
  }
}

function drawParticles(ctx, G) {
  for (const p of G.particles) {
    const x = sx(G, p.x);
    const y = sy(G, p.y);
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(x, y, p.r, 0, 6.283);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Drifting motes of evening light.
  for (let i = 0; i < 36; i++) {
    const x = ((i * 461 + G.time * 13) % 1400) - 60;
    const y = 140 + ((i * 271) % 560) + Math.sin(G.time * 0.8 + i) * 14;
    ctx.globalAlpha = 0.10 + 0.10 * Math.sin(G.time * 2 + i * 2.3);
    ctx.fillStyle = '#ffd98c';
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, 6.283);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
