// The people of the sunset isles and the parcels they need carried.
// One active delivery at a time; the route marker always points at the task.

export const NPCS = [
  { id: 'wren', name: 'Postmaster Wren', island: 'roost', dx: -120, coat: '#7a4a8c', hat: 'cap', skin: '#e8b48c' },
  { id: 'ilo', name: 'Keeper Ilo', island: 'emberlight', dx: 150, coat: '#b5502f', hat: 'beanie', skin: '#c98a5e' },
  { id: 'saff', name: 'Merchant Saff', island: 'market', dx: -210, coat: '#2f7a6e', hat: 'turban', skin: '#a9714b' },
  { id: 'tam', name: 'Old Tam, cloud-fisher', island: 'market', dx: 300, coat: '#4a6b8c', hat: 'straw', skin: '#e0a878' },
  { id: 'tova', name: 'Bellringer Tova', island: 'bellspire', dx: 130, coat: '#8c3a4a', hat: 'hood', skin: '#f0c8a0' },
  { id: 'pell', name: 'Gardener Pell', island: 'cloudgardens', dx: -190, coat: '#4a7a3a', hat: 'straw', skin: '#8a5a3b' },
  { id: 'jun', name: 'Kite-maker Jun', island: 'cloudgardens', dx: 240, coat: '#c98a2f', hat: 'cap', skin: '#e8b48c' },
  { id: 'brann', name: 'Tinker Brann', island: 'tinker', dx: -160, coat: '#5a4a6e', hat: 'goggles', skin: '#d89a6c' },
  { id: 'mira', name: 'Astronomer Mira', island: 'starwatch', dx: 140, coat: '#2f3a6e', hat: 'hood', skin: '#f0c8a0' },
];

export function npcById(id) {
  return NPCS.find((npc) => npc.id === id);
}

// Each quest: who hands it over, who receives it, what is inside,
// the coin reward, and the two short conversations that bookend the trip.
export const QUESTS = [
  {
    id: 'q-lamp-oil', from: 'wren', to: 'ilo', item: 'a tin of lamp oil', coins: 24,
    title: 'Oil for the Emberlight',
    offer: [
      'Ah, my favourite pair of wings. Keeper Ilo is down to his last tin.',
      'Take this lamp oil across the rope bridge to Emberlight, and mind the sway.',
    ],
    thanks: [
      'Just in time. The lamp drinks deep on long evenings.',
      'Tell Wren the light will be burning when she looks west tonight.',
    ],
  },
  {
    id: 'q-saffron', from: 'saff', to: 'pell', item: 'a pouch of sunset saffron', coins: 30,
    title: 'Saffron for the Gardens',
    offer: [
      'Courier! Pell swears this saffron makes his roses blush.',
      'Carry it to Cloudgardens — by bridge or by airship, the pouch does not mind.',
    ],
    thanks: [
      'Smell that. The whole garden will turn the colour of evening.',
      'Saff always sends the good threads. Coins for your trouble.',
    ],
  },
  {
    id: 'q-bell-rope', from: 'brann', to: 'tova', item: 'a coil of bell rope', coins: 34,
    title: 'A Rope for the Bell',
    offer: [
      'Tova\u2019s bell rope is frayed to a whisper. I braided her a new one.',
      'It is heavier than it looks. Everything I make is.',
    ],
    thanks: [
      'Feel that weave. This will ring the hours for a decade.',
      'When you hear the bell at dusk, that first note is yours.',
    ],
  },
  {
    id: 'q-star-chart', from: 'mira', to: 'wren', item: 'a rolled star chart', coins: 40,
    title: 'The Chart of Returning Stars',
    offer: [
      'I have mapped the stars that come back every winter. Wren collects such things.',
      'All the way to Postmaster\u2019s Roost. The long road west, courier.',
    ],
    thanks: [
      'Mira\u2019s handwriting, and not one smudge. Remarkable.',
      'This goes on the post office wall, where every courier can steer by it.',
    ],
  },
  {
    id: 'q-kite', from: 'jun', to: 'tam', item: 'a kite shaped like a gull', coins: 26,
    title: 'A Gull for Old Tam',
    offer: [
      'Old Tam fishes the cloud sea and catches nothing but weather.',
      'This kite-gull will keep him company. Market of Winds, far stall.',
    ],
    thanks: [
      'Ha! A gull that never steals my lunch. Jun knows me too well.',
      'Take these coins, and tell Jun the gull flies true.',
    ],
  },
  {
    id: 'q-seeds', from: 'pell', to: 'saff', item: 'a jar of moonflower seeds', coins: 28,
    title: 'Seeds That Open at Night',
    offer: [
      'Moonflower seeds, courier. They only open when the stars are out.',
      'Saff will sell them to romantics at a scandalous price. As is tradition.',
    ],
    thanks: [
      'Moonflowers! By tomorrow every balcony in the market will glow.',
      'Pell pretends not to care about money. Pell is a liar. Here.',
    ],
  },
  {
    id: 'q-lens', from: 'ilo', to: 'mira', item: 'a polished telescope lens', coins: 38,
    title: 'A Lens for Starwatch',
    offer: [
      'I polished this lens the way I polish the lamp glass. Slowly, and twice.',
      'Mira at Starwatch has been squinting at Saturn for a month.',
    ],
    thanks: [
      'Oh, it is perfect. I can see the rings as if they were rope.',
      'Ilo sends his regards, I hope. He never writes. Coins, courier.',
    ],
  },
  {
    id: 'q-propeller', from: 'tova', to: 'brann', item: 'a brass propeller blade', coins: 32,
    title: 'Brass for the Tinker',
    offer: [
      'This blade fell off a passing airship and landed in my bell tower. Rude.',
      'Brann at Tinker Dock will know whose it is. He knows every rivet up here.',
    ],
    thanks: [
      'That is off the Widow Larkspur\u2019s ship. She owes me a landing fee.',
      'Good carrying, courier. The sky is smaller with you in it.',
    ],
  },
  {
    id: 'q-letter', from: 'wren', to: 'mira', item: 'a letter sealed with gold wax', coins: 48,
    title: 'The Last Letter of the Day',
    offer: [
      'One more, courier, and it is the important kind. Gold wax. No peeking.',
      'Mira, at Starwatch, before the stars are fully out. Fly well.',
    ],
    thanks: [
      'Gold wax. She only seals the letters she means.',
      'Thank you for carrying the whole sky today, courier. Rest now.',
    ],
  },
];

export function questById(id) {
  return QUESTS.find((quest) => quest.id === id);
}

// Quest state machine helpers. state: { done: Set, active: questId | null }
export function availableQuestFor(npcId, state) {
  if (state.active) return null;
  return QUESTS.find((q) => q.from === npcId && !state.done.has(q.id)) || null;
}

export function deliveryQuestFor(npcId, state) {
  if (!state.active) return null;
  const quest = questById(state.active);
  return quest && quest.to === npcId ? quest : null;
}

export function allDelivered(state) {
  return QUESTS.every((q) => state.done.has(q.id));
}
