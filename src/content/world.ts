import type { Edge, Faction, Location, Origin, Stat } from '../engine/types';

export const LOCATIONS: Location[] = [
  { id: 'ford', name: "Harrow's Ford", x: 16, y: 88, scene: 'ford', blurb: 'The last town before the valley. Inn, market, counting-house.' },
  { id: 'mill', name: 'The Old Mill', x: 34, y: 78, scene: 'mill', blurb: 'The race is dry. The wheel turns anyway.', lostFromDay: 8, lostScene: 'mill_lost' },
  { id: 'shrine', name: 'Crossroads Shrine', x: 56, y: 66, scene: 'shrine', blurb: 'Four roads and a stone lantern.' },
  { id: 'thornwood', name: 'The Thornwood', x: 32, y: 46, scene: 'thornwood', blurb: 'Old forest. Wolves, poachers, and something white.' },
  { id: 'oak', name: 'The Hollow Oak', x: 13, y: 36, scene: 'oak', blurb: 'A hedge-witch keeps house in a lightning-split tree.' },
  { id: 'quarry', name: 'Greywatch Quarry', x: 70, y: 82, scene: 'quarry', blurb: 'Abandoned, except for one well-guarded hut.' },
  { id: 'reedwater', name: 'Reedwater', x: 92, y: 58, scene: 'reedwater', blurb: 'The stilt village of the Mireborn.' },
  { id: 'chapel', name: 'The Drowned Chapel', x: 104, y: 72, scene: 'chapel', blurb: 'The water is at the lintel and rising.', lostFromDay: 4, lostScene: 'chapel_lost' },
  { id: 'sink', name: 'The Sink', x: 108, y: 40, scene: 'sink', blurb: 'The deep marsh, where the Pall is thickest.', lostFromDay: 7, lostScene: 'sink_lost' },
  { id: 'keep', name: 'Greywatch Keep', x: 64, y: 28, scene: 'keep', blurb: 'Eleven Wardens hold a wall built for three hundred.' },
  { id: 'downs', name: 'The Barrow Downs', x: 38, y: 18, scene: 'downs', blurb: 'Green mounds, and one great slab.' },
  { id: 'barrow', name: 'The Deep Barrow', x: 22, y: 8, scene: 'barrow', blurb: 'The hall of the stone kings.', hidden: true },
  { id: 'stair', name: 'The Beacon Stair', x: 82, y: 16, scene: 'stair', blurb: 'A thousand steps into the fog.' },
  { id: 'beacon', name: 'The Beacon', x: 102, y: 8, scene: 'beacon', blurb: 'Cold iron, forty nights dark.' },
  { id: 'ferry', name: 'The Ferry Landing', x: 15, y: 72, scene: 'ferry', blurb: 'A ferryman who will not cross, and something stuck in the weir.' },
  { id: 'farm', name: 'Witherfield Farm', x: 28, y: 62, scene: 'farm', blurb: 'The carts are loaded. Nobody has hitched the horse.', lostFromDay: 6, lostScene: 'farm_lost' },
  { id: 'kiln', name: 'Charcoal Kilns', x: 13, y: 54, scene: 'kiln', blurb: 'Six kilns smoulder. A seventh glows white.' },
  { id: 'tower', name: 'The Broken Tower', x: 48, y: 34, scene: 'tower', blurb: 'A snapped signal tower. Someone is watching the road from it.' },
  { id: 'gallows', name: 'Gallows Hill', x: 74, y: 46, scene: 'gallows', blurb: 'Three ropes. One of the hanged is still talking.' },
  { id: 'toll', name: 'The Tollhouse', x: 94, y: 88, scene: 'toll', blurb: 'The Gilded Hand counts every cart on the east road.' },
];

export const EDGES: Edge[] = [
  { a: 'ford', b: 'mill', cost: 1 },
  { a: 'mill', b: 'shrine', cost: 1 },
  { a: 'ford', b: 'thornwood', cost: 2, ambush: 'ambush_wolf', risk: 0.5 },
  { a: 'shrine', b: 'thornwood', cost: 1, ambush: 'ambush_wolf', risk: 0.35 },
  { a: 'thornwood', b: 'oak', cost: 1 },
  { a: 'shrine', b: 'quarry', cost: 1 },
  { a: 'shrine', b: 'reedwater', cost: 1 },
  { a: 'shrine', b: 'keep', cost: 1 },
  { a: 'quarry', b: 'chapel', cost: 1, ambush: 'ambush_fog', risk: 0.35 },
  { a: 'reedwater', b: 'chapel', cost: 1 },
  { a: 'reedwater', b: 'sink', cost: 1, ambush: 'ambush_fog', risk: 0.5 },
  { a: 'thornwood', b: 'downs', cost: 2, ambush: 'ambush_wolf', risk: 0.35 },
  { a: 'keep', b: 'downs', cost: 1 },
  { a: 'downs', b: 'barrow', cost: 1, needsFlag: 'barrow_open' },
  { a: 'keep', b: 'stair', cost: 1 },
  { a: 'sink', b: 'stair', cost: 2, needsFlag: 'marsh_road', secret: true, ambush: 'ambush_fog', risk: 0.35 },
  { a: 'stair', b: 'beacon', cost: 1, needsFlag: 'stair_clear' },
  { a: 'ford', b: 'ferry', cost: 1 },
  { a: 'ferry', b: 'kiln', cost: 1, ambush: 'ambush_wolf', risk: 0.3 },
  { a: 'kiln', b: 'thornwood', cost: 1 },
  { a: 'kiln', b: 'oak', cost: 1 },
  { a: 'mill', b: 'farm', cost: 1 },
  { a: 'farm', b: 'thornwood', cost: 1, ambush: 'ambush_wolf', risk: 0.3 },
  { a: 'thornwood', b: 'tower', cost: 1 },
  { a: 'tower', b: 'keep', cost: 1 },
  { a: 'tower', b: 'downs', cost: 1, ambush: 'ambush_wolf', risk: 0.35 },
  { a: 'shrine', b: 'gallows', cost: 1 },
  { a: 'gallows', b: 'reedwater', cost: 1 },
  { a: 'gallows', b: 'keep', cost: 1 },
  { a: 'quarry', b: 'toll', cost: 1 },
  { a: 'toll', b: 'chapel', cost: 1, ambush: 'ambush_fog', risk: 0.3 },
  { a: 'ferry', b: 'reedwater', cost: 2, needsFlag: 'ferry_pass' },
];

export const FACTION_NAMES: Record<Faction, string> = {
  wardens: 'The Wardens',
  mireborn: 'The Mireborn',
  hand: 'The Gilded Hand',
};

export interface OriginDef {
  name: string;
  blurb: string;
  detail: string;
  stats: Record<Stat, number>;
  weapon: string;
  armor: string;
  pack: string[];
  gold: number;
}

export const ORIGINS: Record<Origin, OriginDef> = {
  sellsword: {
    name: 'Sellsword', blurb: 'You have stood in a shield line and been paid for it.',
    detail: 'Strong and hard to kill. Soldiers talk to you as one of their own.',
    stats: { might: 4, finesse: 2, wits: 2 }, weapon: 'arming_sword', armor: 'gambeson', pack: ['draught'], gold: 30,
  },
  poacher: {
    name: 'Poacher', blurb: 'You know the Thornwood better than the people who claim to own it.',
    detail: 'Quick and quiet. You find ways in that others cannot, and the woods remember you.',
    stats: { might: 2, finesse: 4, wits: 2 }, weapon: 'shortbow', armor: 'hide_jerkin', pack: ['skinning_knife', 'draught'], gold: 25,
  },
  scholar: {
    name: 'Hedge-Scholar', blurb: 'You came to the valley chasing a footnote.',
    detail: 'Fragile, but you read what others cannot and talk your way past what others must fight.',
    stats: { might: 2, finesse: 2, wits: 4 }, weapon: 'ash_staff', armor: 'robe', pack: ['draught', 'firepot'], gold: 40,
  },
};

export interface EndingDef { title: string; text: string; echo: string }

export const ENDINGS: Record<string, EndingDef> = {
  relit: {
    title: 'The Light Returns',
    text: `The Heart takes to the iron like a hawk to the glove. Fire climbs out of it, white, then gold, and the Pall recoils down the valley as though struck.

By dawn you can see Harrow's Ford from the rim. By noon the carts in the square are being unloaded. The Wardens will hold this wall another three hundred years, and people will be born and grow old and die in the light without once asking what it burns.

You asked. Some nights, when the wind is from the marsh, you can hear it answer.`,
    echo: 'You will remember a loose flagstone in the Keep, and half of a name.',
  },
  unbound: {
    title: 'The Sleeper Breathes',
    text: `The Heart breaks like a coal dropped on stone. For a moment nothing happens. Then, far out over the marsh, the Pall draws one long breath in, and lets it go.

It does not vanish. It thins, settles, becomes mist of the ordinary kind, the kind that burns off by midmorning. Whatever lay under the Sink for three hundred years turns over in its sleep and is quiet.

The Ford empties within the year. No one trusts a valley without a light. The reeds come up through the market square, and the Mireborn pole their boats between the roofs, and sing.`,
    echo: 'You will remember the reed-song, and the other half of a name.',
  },
  sold: {
    title: 'A Fair Price',
    text: `Factor Marrin weighs the Ember Heart in a jeweller's scale, writes a figure, and turns the ledger for you to see. It is more money than you have ever held.

The Beacon is burning again inside a month, behind a new gate with a new lock. There is a toll on the south road now, and another on the light itself: so much per household, per season, payable to the Gilded Hand. Those who cannot pay are free to live where the fog is.

You are a long way from the valley by then. You do not hear what the Sleeper thinks of its new owners.`,
    echo: 'You will remember a pass-phrase, and the third line of a private ledger.',
  },
  keeper: {
    title: 'The Keeper\'s Watch',
    text: `Maren Vosk's journal ends in the middle of a sentence. You finish it.

You do not relight the Beacon and you do not break the Heart. You set it in a lantern no bigger than a bucket and you tend it yourself, every dusk, feeding it just enough to hold the Pall at the marsh's edge and not one ember more. The thing beneath the Sink stops screaming. The Ford stops emptying. Neither the Wardens nor the Mireborn thank you.

It is a narrow life, lived on a ledge between two wrongs. Maren thought it was the only honest one. You are beginning to agree.`,
    echo: 'You will remember how to read the stone kings\' riddle at a glance.',
  },
  wake: {
    title: 'The Name',
    text: `You have lit this fire and you have broken it. You have died in the fog and walked out of the valley rich. Somewhere in all those lives you gathered the two halves of a word, and now, on the rim of the cold iron, you say it.

The Pall stops. All of it, all at once, from the marsh to the Thornwood, like a breath held. Then it lifts, not driven and not dissolved, simply going, the way a sleeper's dream goes when someone gently says their name.

Under the Sink, something three hundred years tormented opens its eyes, sees the stars, and does not close them. The Ember Heart goes dark in your hands. It was never a stone. It is very light now, and it is no longer beating, and that is the first mercy this valley has seen in a long time.`,
    echo: 'There is nothing left to remember. But the valley will still be here, if you want to walk it again.',
  },
  swallowed: {
    title: 'The Pall Takes the Valley',
    text: `You are still on the road when the last day ends. The fog comes down the valley like a tide, without hurry, and there is nowhere left that it has not been.

You walk for a while. Then you find you cannot remember which way you were walking, or from where, or the name of the town with the inn. You sit down to think about it.

The fog is patient. It has all of you it needs.`,
    echo: 'You will remember the taste of the fog, and wake with something in your hand.',
  },
  walked: {
    title: 'The South Road',
    text: `You shoulder your pack and take the south road with the carts. Nobody stops you. Nobody asks.

Behind you the valley goes dark a field at a time. News reaches the lowlands a season later, garbled, the way news of small places is: a light that went out, a fog, a town nobody lives in now.

You tell yourself it was never your fight. On most days you believe it.`,
    echo: 'You will remember that the road out is always open, and what it costs to take it.',
  },
};

export const SECRETS: Record<string, string> = {
  wheel: 'What turns the mill wheel',
  stag_spared: 'The Pale One, spared',
  stag_slain: 'The Pale One, slain',
  sleeper: 'What the Beacon burns',
  archive: "Maren Vosk's journal",
  lamp: 'The Witch-Lamp',
  rite: 'The Rite of Quiet Water',
  wenna: "The miller's last letter",
  name: 'Half of a name',
  sigil_pass: 'The door-warden bows',
  riddle: "The stone kings' riddle",
  lamp_stair: 'Fog leans from the light',
  reed_song: 'The reed-song',
  ledger: "The Factor's private ledger",
  password: 'The tide pays its debts',
  flagstone: 'The loose flagstone',
  fog_gift: 'A gift from the fog',
  weir: 'The thing in the weir',
  kiln_spark: "A mote of the Heart's fire",
  ledger_truth: 'Who knew the light would fail',
  pardon: 'The Third Lantern comes home',
  witherfield: 'The night at Witherfield',
  dunmore: "Dunmore's promise",
  hanged: 'What the hanged man knows',
  tower_view: 'The valley from above',
};
