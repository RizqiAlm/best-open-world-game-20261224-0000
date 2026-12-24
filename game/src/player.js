// Movement: walking, running and jumping on isles and rope bridges,
// and flying the little airship between them. Falling is forgiving —
// the cloud sea sends you back to the last isle you stood on.

import { groundAt, islandById, WORLD } from './world.js';
import { input } from './input.js';
import { sfxStep, sfxJump, sfxFall } from './audio.js';

const GRAVITY = 1500;
const WALK_SPEED = 215;
const RUN_SPEED = 345;
const JUMP_VELOCITY = -640;

export function makePlayer() {
  const roost = islandById('roost');
  return {
    x: roost.x - 260, y: roost.y - 20, vx: 0, vy: 0,
    face: 1, grounded: true, onBridge: false,
    walkPhase: 0, stepTimer: 0, lastIsland: 'roost',
    coyote: 0, scarf: [],
  };
}

export function makeShip() {
  const roost = islandById('roost');
  return {
    x: roost.x + 250, y: roost.y - 66, vx: 0, vy: 0,
    boarded: false, landed: true, tilt: 0, propPhase: 0, bob: 0,
  };
}

export function updatePlayer(G, dt) {
  const p = G.player;
  if (G.ship.boarded) {
    p.x = G.ship.x;
    p.y = G.ship.y + 26;
    p.vx = G.ship.vx;
    p.vy = G.ship.vy;
    p.face = G.ship.vx < -12 ? -1 : G.ship.vx > 12 ? 1 : p.face;
    return;
  }

  const accel = p.grounded ? 2600 : 1500;
  const topSpeed = input.run ? RUN_SPEED : WALK_SPEED;
  if (input.left) { p.vx -= accel * dt; p.face = -1; }
  if (input.right) { p.vx += accel * dt; p.face = 1; }
  if (!input.left && !input.right) {
    const friction = p.grounded ? 2400 : 260;
    if (Math.abs(p.vx) <= friction * dt) p.vx = 0;
    else p.vx -= Math.sign(p.vx) * friction * dt;
  }
  if (p.grounded && (input.left || input.right)) {
    p.vx = Math.max(-topSpeed, Math.min(topSpeed, p.vx));
  } else {
    p.vx = Math.max(-RUN_SPEED * 1.3, Math.min(RUN_SPEED * 1.3, p.vx));
  }

  p.coyote = p.grounded ? 0.12 : Math.max(0, p.coyote - dt);
  if ((input.jump || input.up) && p.coyote > 0 && !p.jumpHeld) {
    p.vy = JUMP_VELOCITY;
    p.grounded = false;
    p.coyote = 0;
    sfxJump();
    G.burst(p.x, p.y, 8, '#ffffff');
  }
  p.jumpHeld = input.jump || input.up;

  p.vy += GRAVITY * dt;
  if (p.vy > 980) p.vy = 980;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(WORLD.left, Math.min(WORLD.right, p.x));

  const ground = groundAt(p.x);
  const wasGrounded = p.grounded;
  p.grounded = false;
  p.onBridge = false;
  const stepDown = wasGrounded ? 48 : 30;
  if (ground && p.vy >= 0 && p.y >= ground.y - 30 && p.y <= ground.y + stepDown) {
    if (!wasGrounded && p.vy > 420) G.burst(p.x, ground.y, 10, '#e8dcc0');
    p.y = ground.y;
    p.vy = 0;
    p.grounded = true;
    p.onBridge = Boolean(ground.bridge);
    if (ground.island) p.lastIsland = ground.island;
  }

  // Walk cycle and footsteps.
  if (p.grounded && Math.abs(p.vx) > 24) {
    p.walkPhase += dt * Math.abs(p.vx) * 0.045;
    p.stepTimer -= dt * Math.abs(p.vx);
    if (p.stepTimer <= 0) {
      p.stepTimer = 120;
      sfxStep(p.onBridge);
      if (input.run) G.burst(p.x - p.face * 8, p.y, 2, '#ffffff');
    }
  } else {
    p.walkPhase *= 0.8;
  }

  // The cloud sea is kind: fall, and you wake on the last isle.
  if (p.y > WORLD.fallY) {
    sfxFall();
    const isle = islandById(p.lastIsland);
    G.fade = 1;
    p.x = isle.x;
    p.y = isle.y - 30;
    p.vx = 0;
    p.vy = 0;
    G.showMessage('The cloud sea sets you gently back on ' + isle.name + '.');
  }
}

export function updateShip(G, dt) {
  const ship = G.ship;
  ship.bob += dt;
  ship.propPhase += dt * (ship.boarded ? 26 + Math.abs(ship.vx) * 0.06 : 3);

  if (!ship.boarded) {
    // Moored: settle onto the grass and sway a little.
    const ground = groundAt(ship.x);
    if (ground) ship.y += ((ground.y - 58) - ship.y) * Math.min(1, dt * 4);
    ship.tilt *= 0.95;
    return;
  }

  const thrust = 330;
  if (input.left) ship.vx -= thrust * dt;
  if (input.right) ship.vx += thrust * dt;
  if (input.up) ship.vy -= 300 * dt;
  if (input.down) ship.vy += 300 * dt;
  // Buoyancy: the ship wants to float level, the pilot argues with W and S.
  ship.vy += 46 * dt;
  ship.vx *= Math.pow(0.42, dt);
  ship.vy *= Math.pow(0.30, dt);
  ship.vx = Math.max(-430, Math.min(430, ship.vx));
  ship.vy = Math.max(-300, Math.min(320, ship.vy));
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(WORLD.left + 60, Math.min(WORLD.right - 60, ship.x));
  ship.y = Math.max(-560, ship.y);
  ship.tilt += ((ship.vx * 0.00042) - ship.tilt) * Math.min(1, dt * 3);

  const ground = groundAt(ship.x);
  ship.landed = false;
  if (ground && ship.y + 58 >= ground.y && ship.vy > -40) {
    ship.y = ground.y - 58;
    if (ship.vy > 60) G.burst(ship.x, ground.y, 12, '#ffffff');
    ship.vy = Math.min(ship.vy, 0);
    ship.landed = Math.abs(ship.vx) < 190;
    if (ground.island) G.player.lastIsland = ground.island;
  }
  if (ship.y > WORLD.cloudSeaY - 130) {
    ship.y = WORLD.cloudSeaY - 130;
    ship.vy = Math.min(ship.vy, -60);
    G.showMessage('The cloud sea is too thick to sail. Climb, courier.');
  }
}

export function nearShip(G) {
  const p = G.player;
  const s = G.ship;
  return Math.abs(p.x - s.x) < 105 && Math.abs(p.y - (s.y + 58)) < 90;
}
