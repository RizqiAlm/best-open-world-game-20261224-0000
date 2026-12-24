// Skyward Post — an open world courier game across seven floating isles.
// Walk the rope bridges or sail your airship; carry parcels for the keepers
// of the sunset isles, by day, by dusk and under the stars.

import { ISLANDS, islandById } from './world.js';
import { NPCS, npcById, questById, availableQuestFor, deliveryQuestFor, allDelivered } from './quests.js';
import { input, initInput, wasPressed, endFrame } from './input.js';
import { makePlayer, makeShip, updatePlayer, updateShip, nearShip } from './player.js';
import { drawWorld, VIEW_W, VIEW_H } from './render.js';
import { drawHud, drawFullMap, drawMenu, drawPause, drawEnding } from './hud.js';
import { initAudio, toggleMute, updateAudio, sfxTalk, sfxAccept, sfxDeliver, sfxBell, sfxBoard } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const DAY_LENGTH = 300; // seconds for a full dawn-to-dawn cycle

const G = {
  time: 0,
  dayT: 0.72,           // begin at golden sunset
  mode: 'menu',         // menu | play | dialog | map | pause | ending
  player: makePlayer(),
  ship: makeShip(),
  cam: { x: -1750, y: 300 },
  coins: 0,
  quests: { done: new Set(), active: null },
  dialog: null,
  prompt: null,
  message: null,
  messageTimer: 0,
  particles: [],
  popups: [],
  fade: 0,
  endingShown: false,
  shotMode: false,
  bellRungAt: -1,

  burst(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 110;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50,
        r: 2 + Math.random() * 3.4, life: 0.7 + Math.random() * 0.5, color,
      });
    }
  },

  showMessage(text) {
    this.message = text;
    this.messageTimer = 4.2;
  },

  npcMarker(npcId) {
    if (deliveryQuestFor(npcId, this.quests)) return 'deliver';
    if (availableQuestFor(npcId, this.quests)) return 'offer';
    return null;
  },

  questTarget() {
    if (!this.quests.active) return null;
    const quest = questById(this.quests.active);
    const npc = npcById(quest.to);
    const isle = islandById(npc.island);
    return { x: isle.x + npc.dx, y: isle.y - 12, npc, isle };
  },
};

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

// ---- Save / load (progress survives a closed tab) ----

function save() {
  if (G.shotMode) return;
  try {
    localStorage.setItem('skyward-post-save', JSON.stringify({
      coins: G.coins,
      done: [...G.quests.done],
      active: G.quests.active,
    }));
  } catch (err) { /* private mode: play on without saving */ }
}

function load() {
  try {
    const raw = localStorage.getItem('skyward-post-save');
    if (!raw) return;
    const data = JSON.parse(raw);
    G.coins = data.coins || 0;
    G.quests.done = new Set(data.done || []);
    G.quests.active = data.active || null;
  } catch (err) { /* a fresh round is fine too */ }
}

// ---- Conversations and deliveries ----

function nearestNpc() {
  let best = null;
  let bestDist = 92;
  for (const npc of NPCS) {
    const isle = islandById(npc.island);
    const wx = isle.x + npc.dx;
    const dist = Math.abs(G.player.x - wx) + Math.abs(G.player.y - (isle.y - 12)) * 0.6;
    if (dist < bestDist) { bestDist = dist; best = npc; }
  }
  return best;
}

const SMALL_TALK = {
  wren: ['Mind the bridges in a crosswind, courier.', 'Every letter matters. Even the ones to Brann.'],
  ilo: ['The lamp is lit. The sky can do its worst.', 'West wind tonight. Fly low, fly kind.'],
  saff: ['Business is brisk when the wind behaves.', 'No parcel today. Browse the stalls, eh?'],
  tam: ['Caught a fine cloud this morning. Threw it back.', 'The gulls know things. They just won\u2019t say.'],
  tova: ['Hear that? The bell likes you.', 'I ring the hours. You carry them. Fair trade.'],
  pell: ['The roses are showing off again.', 'Rain, caught and poured politely. That is the secret.'],
  jun: ['A kite is just a letter the wind reads aloud.', 'No parcels. Only string and sky today.'],
  brann: ['Your propeller sounds healthy. I can tell from here.', 'Bring me anything broken. Especially airships.'],
  mira: ['Saturn is showing off tonight.', 'The stars come back. So do couriers, mostly.'],
};

function talkTo(npc) {
  const deliver = deliveryQuestFor(npc.id, G.quests);
  const offer = availableQuestFor(npc.id, G.quests);
  sfxTalk();
  if (deliver) {
    G.dialog = {
      npcId: npc.id, lines: deliver.thanks, index: 0,
      onDone: 'deliver', questId: deliver.id, actionLabel: 'E — hand it over',
    };
  } else if (offer) {
    G.dialog = {
      npcId: npc.id, lines: offer.offer, index: 0,
      onDone: 'accept', questId: offer.id, actionLabel: 'E — take the parcel',
    };
  } else {
    const lines = SMALL_TALK[npc.id] || ['Safe skies, courier.'];
    G.dialog = {
      npcId: npc.id, lines: [lines[Math.floor(Math.random() * lines.length)]],
      index: 0, onDone: null, questId: null, actionLabel: 'E — close',
    };
  }
  G.mode = 'dialog';
  announce('Talking with ' + npc.name);
}

function finishDialog() {
  const d = G.dialog;
  G.dialog = null;
  G.mode = 'play';
  if (!d || !d.onDone) return;
  const quest = questById(d.questId);
  if (d.onDone === 'accept') {
    G.quests.active = quest.id;
    sfxAccept();
    const target = npcById(quest.to);
    G.showMessage('Parcel aboard: ' + quest.item + ' for ' + target.name + '.');
    announce('Accepted: ' + quest.title);
    save();
  } else if (d.onDone === 'deliver') {
    G.quests.active = null;
    G.quests.done.add(quest.id);
    G.coins += quest.coins;
    sfxDeliver();
    const npc = npcById(quest.to);
    const isle = islandById(npc.island);
    G.burst(isle.x + npc.dx, isle.y - 70, 34, '#ffd166');
    G.burst(isle.x + npc.dx, isle.y - 70, 18, '#7ac4a8');
    G.popups.push({ x: isle.x + npc.dx, y: isle.y - 130, text: '+' + quest.coins + ' coins', life: 1.8 });
    G.showMessage('Delivered: ' + quest.title + '.');
    announce('Delivered ' + quest.title + ' for ' + quest.coins + ' coins');
    save();
    if (allDelivered(G.quests) && !G.endingShown) {
      G.endingShown = true;
      G.mode = 'ending';
    }
  }
}

function boardOrLeaveShip() {
  if (G.ship.boarded) {
    if (!G.ship.landed && Math.abs(G.ship.vx) > 60) {
      G.showMessage('Too fast to step off. Ease her down first.');
      return;
    }
    G.ship.boarded = false;
    G.player.x = G.ship.x + 70;
    G.player.y = G.ship.y + 40;
    G.player.vx = 0;
    G.player.vy = 0;
    sfxBoard();
    G.showMessage('Moored. The isle is yours to walk.');
  } else {
    G.ship.boarded = true;
    sfxBoard();
    G.showMessage('Away we sail. W climbs, S sinks, E steps off.');
    announce('Boarded the airship');
  }
}

// ---- Per-frame update ----

function update(dt) {
  G.time += dt;
  if (!G.shotMode) G.dayT = (G.dayT + dt / DAY_LENGTH) % 1;

  // The Bellspire bell tolls as dusk settles.
  const duskMark = Math.floor(G.time / DAY_LENGTH);
  if (G.dayT > 0.79 && G.dayT < 0.81 && G.bellRungAt !== duskMark && G.mode !== 'menu') {
    G.bellRungAt = duskMark;
    sfxBell();
    G.showMessage('Bellspire rings the dusk in.');
  }

  if (G.messageTimer > 0) G.messageTimer -= dt;
  G.fade = Math.max(0, G.fade - dt * 1.6);

  for (const p of G.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const pop of G.popups) {
    pop.y -= 42 * dt;
    pop.life -= dt;
  }
  G.popups = G.popups.filter((p) => p.life > 0);

  if (G.mode === 'menu') {
    // A slow establishing pan across the isles behind the title.
    const t = (G.time * 0.016) % 1;
    G.cam.x = -1900 + Math.sin(t * Math.PI * 2) * 1500;
    G.cam.y = 300 + Math.sin(G.time * 0.11) * 60;
    G.ship.x = G.cam.x + 330;
    G.ship.y = 90 + Math.sin(G.time * 0.5) * 16;
    G.ship.propPhase += dt * 20;
    if (wasPressed('Enter') || input.clicked) startRound();
    return;
  }

  if (G.mode === 'ending') {
    if (wasPressed('Enter') || input.clicked) G.mode = 'play';
    return;
  }

  if (wasPressed('KeyN')) {
    const nowMuted = toggleMute();
    G.showMessage(nowMuted ? 'Sound off.' : 'Sound on.');
  }

  if (G.mode === 'pause') {
    if (wasPressed('Escape') || wasPressed('KeyP')) G.mode = 'play';
    return;
  }
  if (G.mode === 'map') {
    if (wasPressed('KeyM') || wasPressed('Escape')) G.mode = 'play';
    return;
  }
  if (G.mode === 'dialog') {
    if (wasPressed('KeyE') || wasPressed('Enter') || wasPressed('Space') || input.clicked) {
      G.dialog.index++;
      if (G.dialog.index >= G.dialog.lines.length) finishDialog();
      else sfxTalk();
    }
    updateCamera(dt);
    return;
  }

  // Playing.
  if (wasPressed('Escape') || wasPressed('KeyP')) { G.mode = 'pause'; return; }
  if (wasPressed('KeyM')) { G.mode = 'map'; return; }

  updateShip(G, dt);
  updatePlayer(G, dt);

  const npc = G.ship.boarded ? null : nearestNpc();
  const byShip = nearShip(G);
  if (G.ship.boarded) {
    G.prompt = G.ship.landed ? 'E — step off the airship' : null;
  } else if (npc) {
    const marker = G.npcMarker(npc.id);
    G.prompt = marker === 'deliver'
      ? 'E — deliver to ' + npc.name
      : marker === 'offer'
        ? 'E — ' + npc.name + ' has a parcel'
        : 'E — talk to ' + npc.name;
  } else if (byShip) {
    G.prompt = 'E — board the airship';
  } else {
    G.prompt = null;
  }

  if (wasPressed('KeyE')) {
    if (G.ship.boarded) boardOrLeaveShip();
    else if (npc) talkTo(npc);
    else if (byShip) boardOrLeaveShip();
  }

  updateCamera(dt);
  const altitude = Math.max(0, Math.min(1, (500 - G.player.y) / 900));
  const speed = Math.min(1, Math.hypot(G.player.vx, G.player.vy) / 430);
  updateAudio(altitude, speed, G.ship.boarded);
}

function updateCamera(dt) {
  const focusX = G.ship.boarded ? G.ship.x : G.player.x;
  const focusY = G.ship.boarded ? G.ship.y : G.player.y;
  const lookX = focusX + G.player.face * 70 + (G.ship.boarded ? G.ship.vx * 0.35 : G.player.vx * 0.22);
  const lookY = focusY - 40;
  const k = Math.min(1, dt * 3.4);
  G.cam.x += (lookX - G.cam.x) * k;
  G.cam.y += (lookY - G.cam.y) * k;
  G.cam.x = Math.max(-2750, Math.min(4550, G.cam.x));
  G.cam.y = Math.max(-300, Math.min(560, G.cam.y));
}

function startRound() {
  initAudio();
  G.mode = 'play';
  G.cam.x = G.player.x + 80;
  G.cam.y = 320;
  if (G.quests.done.size === 0 && !G.quests.active) {
    G.showMessage('Postmaster Wren is waiting by the post office. Press E to talk.');
  } else if (G.quests.active) {
    G.showMessage('Your parcel is still aboard, courier. Follow the gold dashes.');
  }
  announce('Skyward Post. Walk with A and D, talk with E, map with M.');
}

// ---- Boot and main loop ----

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(G, shot);
} else {
  load();
  if (allDelivered(G.quests)) G.endingShown = true;
}

initInput(canvas, () => initAudio());

let last = performance.now();
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  dt = Math.max(0, Math.min(0.05, dt));
  if (G.shotMode) {
    G.time += dt * 0.35;   // gentle life in posed scenes, nothing moves house
    G.ship.propPhase += dt * 18;
    if (G.mode === 'play') G.prompt = null;
  } else {
    update(dt);
  }
  drawWorld(ctx, G);
  if (G.mode === 'menu') drawMenu(ctx, G);
  else if (G.mode === 'map') { drawHud(ctx, G); drawFullMap(ctx, G); }
  else if (G.mode === 'pause') { drawHud(ctx, G); drawPause(ctx, G); }
  else if (G.mode === 'ending') { drawHud(ctx, G); drawEnding(ctx, G); }
  else drawHud(ctx, G);
  if (G.fade > 0) {
    ctx.fillStyle = 'rgba(246,232,210,' + Math.min(1, G.fade).toFixed(3) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for curious couriers in the console.
window.skywardPost = { G, ISLANDS };
