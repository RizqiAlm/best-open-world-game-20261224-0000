// Deterministic scenes for the entry screenshots (?shot=cover|map|dock|night).
// Each one is a real moment of the game, posed: the courier mid-bridge at
// sunset, the route map, the airship dock, and a night flight to Starwatch.

import { islandById, groundAt } from './world.js';

export function applyShot(G, name) {
  G.shotMode = true;
  G.mode = 'play';
  G.time = 12.5;
  if (name === 'cover') {
    // Mid rope-bridge toward Emberlight, lamp oil aboard, ship sailing past.
    G.dayT = 0.745;
    G.quests.active = 'q-lamp-oil';
    G.quests.done = new Set();
    G.coins = 36;
    G.player.x = -1800;
    const ground = groundAt(G.player.x);
    G.player.y = ground ? ground.y : 392;
    G.player.face = 1;
    G.player.vx = 190;
    G.player.grounded = true;
    G.player.onBridge = true;
    G.player.walkPhase = 2.2;
    G.ship.x = -1965;
    G.ship.y = 92;
    G.ship.vx = 120;
    G.ship.boarded = false;
    G.cam.x = -1680;
    G.cam.y = 262;
  } else if (name === 'map') {
    G.dayT = 0.70;
    G.quests.active = 'q-saffron';
    G.quests.done = new Set(['q-lamp-oil']);
    G.coins = 64;
    const market = islandById('market');
    G.player.x = market.x - 60;
    G.player.y = market.y - 14;
    G.ship.x = market.x + 330;
    G.ship.y = market.y - 70;
    G.cam.x = market.x;
    G.cam.y = 330;
    G.mode = 'map';
  } else if (name === 'dock') {
    G.dayT = 0.665;
    G.quests.active = null;
    G.quests.done = new Set(['q-lamp-oil', 'q-saffron', 'q-kite']);
    G.coins = 118;
    const tinker = islandById('tinker');
    G.player.x = tinker.x - 60;
    G.player.y = tinker.y - 14;
    G.player.face = -1;
    G.ship.x = tinker.x + 345;
    G.ship.y = tinker.y - 66;
    G.cam.x = tinker.x + 40;
    G.cam.y = 278;
  } else if (name === 'night') {
    G.dayT = 0.93;
    G.quests.active = 'q-letter';
    G.quests.done = new Set(['q-lamp-oil', 'q-saffron', 'q-bell-rope', 'q-star-chart', 'q-kite', 'q-seeds', 'q-lens', 'q-propeller']);
    G.coins = 264;
    const star = islandById('starwatch');
    G.ship.boarded = true;
    G.ship.x = star.x - 430;
    G.ship.y = star.y - 190;
    G.ship.vx = 210;
    G.ship.tilt = 0.07;
    G.player.x = G.ship.x;
    G.player.y = G.ship.y + 26;
    G.player.face = 1;
    G.cam.x = star.x - 260;
    G.cam.y = 150;
  }
}
