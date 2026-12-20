// Things to find between and around the story: chance meetings on the road, the Keep's bounty board
// with its tougher quarry, and caches that only open to the right person at the right time.
// Everything here repeats or waits, so a journey with no deadline does not run dry.
import type { Choice, Cond, Enemy, Scene } from '../engine/types';

// ---- Tougher quarry -------------------------------------------------------------
// Built for reforged gear. Each borrows the picture of a creature it resembles.

export const ELITES: Enemy[] = [
  {
    id: 'grey_alpha', name: 'The Grey Alpha', art: 'lone_wolf', hp: 58, armor: 1, speed: 2, tags: ['beast'], xp: 40, gold: [20, 30], loot: 'elite',
    desc: 'Twice the size of the others and scarred across the muzzle. The pack hunts where it looks.',
    moves: [
      { name: 'Rake', tell: 'It comes in low and sideways, faster than its size allows.', dmg: 8, range: 0, bleed: 1 },
      { name: 'Circle', tell: 'It gives ground without taking its eyes off you.', retreat: 1 },
      { name: 'Throat-Lunge', tell: 'It gathers itself, hindquarters shaking with the held spring.', dmg: 17, range: 0, windup: true, bleed: 2 },
      { name: 'Worry', tell: 'It snaps at your legs, trying to turn you.', dmg: 9, range: 0 },
    ],
  },
  {
    id: 'pall_reaver', name: 'Pall-Reaver', art: 'pall_shade', hp: 72, armor: 0, speed: 2, tags: ['fog'], xp: 50, gold: [25, 35], loot: 'elite',
    desc: 'A Shade that has fed. It has the outline of a mounted man, and no horse.',
    moves: [
      { name: 'Scything Arm', tell: 'One long limb draws back, thinning to an edge.', dmg: 11, range: 1 },
      { name: 'Gather', tell: 'It pulls the fog in toward itself and thickens.', heal: 8, block: 2 },
      { name: 'Ride Down', tell: 'It rears. The whole height of it leans toward you.', dmg: 18, range: 1, windup: true },
      { name: 'Cold Breath', tell: 'The mist ahead of it turns white and starts to settle.', dmg: 9, range: 2, poison: 1 },
    ],
  },
  {
    id: 'collector', name: 'The Collector', art: 'hand_enforcer', hp: 64, armor: 4, speed: 1, tags: ['human'], xp: 45, gold: [40, 60], loot: 'elite',
    desc: 'The Gilded Hand sends him for debts that have stopped being about money.',
    moves: [
      { name: 'Bolt', tell: 'He levels the crossbow without hurry.', dmg: 10, range: 2 },
      { name: 'Reload', tell: 'He steps back behind his shield arm and spans the bow.', block: 3, retreat: 1 },
      { name: 'Shield Rush', tell: 'He drops the bow on its sling and sets his shoulder.', dmg: 16, range: 0, windup: true },
      { name: 'Mace', tell: 'A flanged mace comes off his belt.', dmg: 12, range: 0 },
    ],
  },
  {
    id: 'drowned_host', name: 'The Drowned Host', art: 'drowned_priest', hp: 80, armor: 2, speed: 1, tags: ['undead'], xp: 55, gold: [25, 40], loot: 'elite',
    desc: 'A congregation, risen together, moving as one body with too many hands.',
    moves: [
      { name: 'Many Hands', tell: 'Arms reach out of the mass at every height.', dmg: 10, range: 0, poison: 1 },
      { name: 'Litany', tell: 'They begin, wetly, to pray in unison.', heal: 10 },
      { name: 'Drag Under', tell: 'The whole press of them leans, like a wave before it breaks.', dmg: 19, range: 0, windup: true },
      { name: 'Censer Swing', tell: 'Something on a chain whirls up out of the crowd.', dmg: 11, range: 1 },
    ],
  },
];

// ---- Road encounters ------------------------------------------------------------

export interface RoadEvent { id: string; if?: Cond[]; once?: boolean; weight?: number }

/** One of these may be met on any road. The last choice of each is always a free way onward. */
export const ROAD_EVENTS: RoadEvent[] = [
  { id: 'road_peddler', weight: 2 },
  { id: 'road_cart', weight: 2 },
  { id: 'road_pilgrim' },
  { id: 'road_herbs', weight: 2 },
  { id: 'road_dice' },
  { id: 'road_milestone' },
  { id: 'road_carcass' },
  { id: 'road_fogbank' },
  { id: 'road_axle' },
  { id: 'road_cairn' },
  { id: 'road_tinker' },
  { id: 'road_singer', once: true },
  { id: 'road_reaver', if: [{ fromDay: 3 }] },
];

const on = '@loc';

export const ROAD_SCENES: Scene[] = [
  {
    id: 'road_peddler', title: 'A Peddler',
    text: `A man with a handcart is coming the other way, which nobody else is. "Everyone's selling up and I'm the only one buying," he says cheerfully. "Makes me the only one selling, too."`,
    choices: [
      { text: 'See what is on the cart', shop: 'peddler' },
      { text: 'Walk on', goto: on },
    ],
  },
  {
    id: 'road_cart', title: 'An Overturned Cart',
    text: `A cart lies on its side in the ditch, one wheel still turning in the wind. Whoever owned it left in a hurry, and has not come back.`,
    choices: [
      { text: 'Go through it properly: one watch', do: [{ time: 1 }, { pickLoot: 'cache_small' }, { gold: 6 }], goto: on },
      { text: 'Take what lies on top', do: [{ loot: 'roadside' }], goto: on },
      { text: 'Leave it', goto: on },
    ],
  },
  {
    id: 'road_pilgrim', title: 'A Pilgrim, Sitting',
    text: `A pilgrim sits at the roadside with one boot off and a foot the colour of old meat. "Walked from the coast," she says. "I'd like to have seen the light, that's all."`,
    choices: [
      { text: 'Give her a healing draught', if: [{ has: 'draught' }], do: [{ take: 'draught' }, { xp: 12 }, { give: 'saint_token' }], goto: on },
      { text: 'Bind the foot with a bandage', if: [{ has: 'bandage' }], do: [{ take: 'bandage' }, { xp: 8 }, { gold: 8 }], goto: on },
      { text: 'Wish her luck and walk on', goto: on },
    ],
  },
  {
    id: 'road_herbs', title: 'Pallbloom',
    text: `Where the fog lay last night the verge is thick with pale flowers that were not there yesterday. They will be gone by evening.`,
    choices: [
      { text: 'Know which heads to take, and take them all', if: [{ stat: 'wits', gte: 4 }], do: [{ loot: 'herbs' }, { loot: 'herbs' }], goto: on },
      { text: 'Gather a handful', do: [{ loot: 'herbs' }], goto: on },
      { text: 'Leave them', goto: on },
    ],
  },
  {
    id: 'road_dice', title: 'Bones',
    text: `A deserter with no boots sits on a milestone rattling knucklebones in a cup. "Ten gets you twenty," he says. "Honest dice. I've nothing left worth cheating for."`,
    choices: [
      { text: 'Stake ten gold', if: [{ gold: 10 }], do: [{ gold: -10 }, { gamble: 20 }] },
      { text: 'Stake thirty gold', if: [{ gold: 30 }], do: [{ gold: -30 }, { gamble: 60 }] },
      { text: 'Leave him to his bones', goto: on },
    ],
  },
  {
    id: 'road_milestone', title: 'A Milestone',
    text: `An old milestone leans at the verge, older than the road. Under the distances someone has cut a small lantern and a row of marks.`,
    choices: [
      { text: "Read the marks: a waymen's sign for a buried stash", if: [{ stat: 'wits', gte: 4 }], do: [{ gold: 18 }, { xp: 6 }], goto: on },
      { text: 'Sit against it and rest a while', do: [{ hp: 5 }], goto: on },
      { text: 'Walk on', goto: on },
    ],
  },
  {
    id: 'road_carcass', title: 'A Kill',
    text: `A deer lies opened in the road and wolves are at it, too busy to have heard you. There are a lot of them.`,
    choices: [
      { text: 'Drive them off it', combat: { enemy: 'wolf_pack', win: on, flee: on, distance: 2 } },
      { text: 'Go round, wide and downwind', if: [{ stat: 'finesse', gte: 4 }], do: [{ xp: 5 }], goto: on },
      { text: 'Wait until they have finished: one watch', do: [{ time: 1 }], goto: on },
    ],
  },
  {
    id: 'road_fogbank', title: 'A Bank of Fog',
    text: `Fog lies across the road in a slab, grey and exact, with clear air either side. Something inside it is walking up and down.`,
    choices: [
      { text: 'Go in after it', combat: { enemy: 'fog_wretch', win: 'road_fogbank_won', flee: on, distance: 1 } },
      { text: 'Wait for it to lift: one watch', do: [{ time: 1 }], goto: on },
    ],
  },
  {
    id: 'road_fogbank_won', title: 'A Bank of Fog',
    text: `The fog comes apart with the thing that walked in it. On the road where it paced lies what it was circling: a satchel, damp, the strap still buckled.`,
    choices: [{ text: 'Open the satchel', do: [{ pickLoot: 'cache_small' }], goto: on }],
  },
  {
    id: 'road_axle', title: 'A Broken Axle',
    text: `A family stands round a laden cart with its axle split. The father has the look of a man working out what to leave behind.`,
    choices: [
      { text: 'Get your shoulder under it while he splices the axle', if: [{ stat: 'might', gte: 4 }], do: [{ xp: 10 }, { give: 'bandage' }, { rep: 'wardens', by: 1 }], goto: on },
      { text: 'Give them five gold toward a wheelwright', if: [{ gold: 5 }], do: [{ gold: -5 }, { xp: 8 }], goto: on },
      { text: 'Walk on', goto: on },
    ],
  },
  {
    id: 'road_cairn', title: 'A New Cairn',
    text: `Fresh-piled stones at the roadside, and a stick thrust in at the head with a strip of blue cloth tied to it. No name.`,
    choices: [
      { text: 'Add a stone, and leave a coin under it', if: [{ gold: 2 }], do: [{ gold: -2 }, { xp: 8 }, { hp: 3 }], goto: on },
      { text: 'See what was buried with them: one watch', do: [{ time: 1 }, { pickLoot: 'cache_small' }, { rep: 'mireborn', by: -1 }], goto: on },
      { text: 'Walk on', goto: on },
    ],
  },
  {
    id: 'road_tinker', title: 'A Tinker Under an Overhang',
    text: `Rain comes over the hill and you share an overhang with a tinker and her grinding wheel. She looks at what you carry the way a farrier looks at a horse.`,
    choices: [
      { text: 'Have her work on your weapon (25 gold)', if: [{ gold: 25 }], do: [{ gold: -25 }, { upgrade: 'weapon' }], goto: on },
      { text: 'Have her work on your armour (25 gold)', if: [{ gold: 25 }], do: [{ gold: -25 }, { upgrade: 'armor' }], goto: on },
      { text: 'Wait out the rain', goto: on },
    ],
  },
  {
    id: 'road_singer', title: 'A Song on the Road',
    text: `You hear her before you see her: an old woman walking with a goat on a rope, singing something with a great many verses. She stops when she sees you and starts again from the top, for your benefit. It is about nine kings and what the ninth refused.`,
    choices: [
      { text: 'Walk with her and hear it through: one watch', do: [{ time: 1 }, { xp: 14 }, { stat: 'wits', by: 1 }, { journal: 'A song on the road: the ninth king would not be crowned while the thing under the marsh still slept, and so was never crowned at all.' }], goto: on },
      { text: 'Nod, and pass', goto: on },
    ],
  },
  {
    id: 'road_reaver', title: 'What Rides in the Fog',
    text: `The road ahead is fogged from ditch to ditch, and in it stands something with the outline of a mounted man and no horse under it. It has not seen you yet. It is very large.`,
    choices: [
      { text: 'Fight it', combat: { enemy: 'pall_reaver', win: 'road_reaver_won', flee: on, distance: 2 } },
      { text: 'Back away, slowly, and find another way round: one watch', do: [{ time: 1 }], goto: on },
    ],
  },
  {
    id: 'road_reaver_won', title: 'What Rides in the Fog',
    text: `It does not fall so much as stop being held together. The fog it was made of goes flat on the road and runs off into the ditches like water, and leaves behind the things it had taken off other travellers.`,
    choices: [{ text: 'See what it carried', do: [{ pickLoot: 'cache_great' }], goto: on }],
  },

  // ---------------------------------------------------------------- The bounty board
  {
    id: 'keep_board', title: 'The Bounty Board',
    text: `A board by the gate, under a strip of roof. The Wardens cannot hold the valley with eleven, so they pay for what they cannot do. Most of the notices are old. Six are kept fresh.`,
    also: [
      { if: [{ flag: 'bounty_on' }], text: 'One notice has your mark on it. The gate-warden will not let you take a second until the first is settled.' },
    ],
    choices: [
      { text: 'Deserters robbing carts at Greywatch Quarry (30 gold)', if: [{ notFlag: 'bounty_on' }], do: [{ setFlag: 'bounty_on' }, { setFlag: 'bounty_1_on' }, { journal: 'Bounty: deserters at Greywatch Quarry.' }] },
      { text: 'Things at the doors on Gallows Hill (35 gold)', if: [{ notFlag: 'bounty_on' }], do: [{ setFlag: 'bounty_on' }, { setFlag: 'bounty_2_on' }, { journal: 'Bounty: fog-things on Gallows Hill.' }] },
      { text: 'The Grey Alpha, Thornwood: dangerous (60 gold)', if: [{ notFlag: 'bounty_on' }], do: [{ setFlag: 'bounty_on' }, { setFlag: 'bounty_3_on' }, { journal: 'Bounty: the Grey Alpha, in the Thornwood.' }] },
      { text: 'The Collector, on the Tollhouse road: dangerous (70 gold)', if: [{ notFlag: 'bounty_on' }], do: [{ setFlag: 'bounty_on' }, { setFlag: 'bounty_4_on' }, { journal: 'Bounty: the Collector, near the Tollhouse.' }] },
      { text: 'A Pall-Reaver on the Barrow Downs: very dangerous (80 gold)', if: [{ notFlag: 'bounty_on' }], do: [{ setFlag: 'bounty_on' }, { setFlag: 'bounty_5_on' }, { journal: 'Bounty: a Pall-Reaver on the Barrow Downs.' }] },
      { text: 'The Drowned Host at the Ferry Landing: very dangerous (90 gold)', if: [{ notFlag: 'bounty_on' }], do: [{ setFlag: 'bounty_on' }, { setFlag: 'bounty_6_on' }, { journal: 'Bounty: the Drowned Host, at the Ferry Landing.' }] },
      ...[30, 35, 60, 70, 80, 90].map((gold, i): Choice => ({
        text: `Claim the bounty (${gold} gold)`, if: [{ flag: `bounty_${i + 1}_done` }],
        do: [{ clearFlag: `bounty_${i + 1}_done` }, { clearFlag: `bounty_${i + 1}_on` }, { clearFlag: 'bounty_on' }, { gold }, { xp: 10 + i * 4 }, ...(i >= 2 ? [{ rep: 'wardens' as const, by: 1 }] : [])],
      })),
      { text: 'Tear your mark off the notice and give it up', if: [{ flag: 'bounty_on' }], do: [1, 2, 3, 4, 5, 6].flatMap(n => [{ clearFlag: `bounty_${n}_on` }, { clearFlag: `bounty_${n}_done` }]).concat([{ clearFlag: 'bounty_on' }]) },
      { text: 'Back to the yard', goto: 'keep' },
    ],
  },
  ...['The deserters will rob no more carts.', 'The doors on Gallows Hill are quiet.', 'The Grey Alpha is dead. The Thornwood sounds different.', 'The Collector has collected his last.', 'The Downs are clear of what rode there.', 'The river has its dead back.']
    .map((line, i): Scene => ({
      id: `bounty_won_${i + 1}`, title: 'Bounty Earned',
      text: `${line} The Wardens will pay for it at the Keep.`,
      choices: [{ text: 'Take proof of it', do: [{ setFlag: `bounty_${i + 1}_done` }, { journal: 'A bounty is earned. Claim it at the board in Greywatch Keep.' }], goto: on }],
    })),
];

const hunt = (n: number, text: string, enemy: string): Choice => ({
  text, if: [{ flag: `bounty_${n}_on` }, { notFlag: `bounty_${n}_done` }],
  combat: { enemy, win: `bounty_won_${n}`, flee: on, distance: 2 },
});

/** Extra choices slotted into existing scenes, just above each scene's last choice. */
export const ROAD_CHOICES: Record<string, Choice[]> = {
  keep: [{ text: 'Read the bounty board', goto: 'keep_board' }],
  quarry: [
    hunt(1, 'Bounty: flush the deserters out of the workings', 'deserter'),
    { text: 'Climb to where the first light falls into the far cut', if: [{ watch: 0 }], once: 'cache_quarry', do: [{ loot: 'ore' }, { gold: 20 }, { xp: 6 }] },
  ],
  gallows: [hunt(2, 'Bounty: wait for what comes to the doors', 'night_wretches')],
  thornwood: [
    hunt(3, 'Bounty: track the Grey Alpha', 'grey_alpha'),
    { text: 'Dig up the cache you buried here two winters ago', if: [{ origin: 'poacher' }], once: 'cache_thornwood', do: [{ pickLoot: 'cache_good' }, { gold: 15 }] },
  ],
  toll: [hunt(4, 'Bounty: call out the Collector', 'collector')],
  downs: [
    hunt(5, 'Bounty: go up among the mounds after the Pall-Reaver', 'pall_reaver'),
    { text: 'Read the tally cut into the oldest ring-stone', if: [{ stat: 'wits', gte: 5 }], once: 'cache_downs', do: [{ gold: 30 }, { xp: 10 }] },
  ],
  ferry: [hunt(6, 'Bounty: wade out and meet the Drowned Host', 'drowned_host')],
  shrine: [
    { text: 'Reach behind the lantern while it burns blue', if: [{ watch: 2 }], once: 'cache_shrine', do: [{ pickLoot: 'cache_good' }] },
  ],
  mill: [
    { text: "Sound the dry race with Osk's Pole", if: [{ has: 'ferry_pole' }], once: 'cache_mill', do: [{ pickLoot: 'cache_good' }, { xp: 6 }] },
  ],
  tower: [
    { text: 'Climb the broken stair to the signal room', if: [{ stat: 'finesse', gte: 5 }], once: 'cache_tower', do: [{ pickLoot: 'cache_good' }, { xp: 8 }] },
  ],
  stair: [
    { text: 'Lift the loose step the Witch-Lamp shows hollow', if: [{ has: 'witch_lamp' }], once: 'cache_stair', do: [{ pickLoot: 'cache_great' }] },
  ],
};
