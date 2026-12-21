// Shared types. Everything in GameState is plain JSON so it can be snapshotted for rewind.

export type Stat = 'might' | 'finesse' | 'wits';
export type Faction = 'wardens' | 'mireborn' | 'hand';
export type Origin = 'sellsword' | 'poacher' | 'scholar';
export type Rarity = 'common' | 'fine' | 'rare' | 'relic' | 'unique';
export type Slot = 'weapon' | 'armor' | 'charm' | 'head' | 'hands' | 'legs' | 'feet' | 'ring' | 'consumable' | 'material' | 'key';
/** Everything you can wear, in the order the character screen shows it. 'armor' is the body piece, 'charm' the neck. */
export const GEAR_SLOTS = ['weapon', 'head', 'armor', 'hands', 'legs', 'feet', 'charm', 'ring'] as const;
export type GearSlot = typeof GEAR_SLOTS[number];
export const SLOT_NAMES: Record<GearSlot, string> = { weapon: 'Weapon', head: 'Head', armor: 'Body', hands: 'Hands', legs: 'Legs', feet: 'Feet', charm: 'Neck', ring: 'Ring' };
export const isGearSlot = (s: Slot): s is GearSlot => (GEAR_SLOTS as readonly string[]).includes(s);
export type WeaponKind = 'blade' | 'axe' | 'spear' | 'dagger' | 'bow' | 'staff' | 'mace' | 'fist';

export const WATCHES_PER_DAY = 3;
export const WATCH_NAMES = ['Morning', 'Afternoon', 'Night'];
/** The story is written for nine days: the Pall swallows the valley at the start of day ten. Other paces stretch that. */
export const LAST_DAY = 10;

/** How long the valley has, chosen when a journey begins. */
export type Pace = 'short' | 'standard' | 'long' | 'free';
export const PACES: Record<Pace, { name: string; days: number | null; blurb: string }> = {
  short: { name: 'Nine days', days: 9, blurb: 'Tight. You will see a fraction of the valley each life, and every road is a decision.' },
  standard: { name: 'Fourteen days', days: 14, blurb: 'Room for the story and two or three side ventures. The fog still takes places as it comes.' },
  long: { name: 'Twenty-one days', days: 21, blurb: 'Time to follow most of what you find. The deadline is real but distant.' },
  free: { name: 'Free to explore', days: null, blurb: 'No deadline. The fog waits, nothing is lost to it, and you end the story when you choose.' },
};

export type ModKey =
  | 'dmg' | 'might' | 'finesse' | 'wits' | 'maxHp' | 'armor'
  | 'bleed' | 'burn' | 'poison' | 'leech' | 'thorns' | 'regen'
  | 'startAp' | 'opening' | 'guard' | 'vsBeast' | 'vsUndead' | 'vsHuman' | 'pierce'
  /** Your first step each turn costs 1 action point less. */
  | 'stride'
  /** Healing items heal this much more. */
  | 'mend';
export type Mods = Partial<Record<ModKey, number>>;

export interface BaseItem {
  id: string;
  name: string;
  slot: Slot;
  value: number;
  desc?: string;
  mods?: Mods;
  weapon?: { kind: WeaponKind; dmg: number; ap: number; range: 0 | 1 | 2; scale: Stat };
  use?: { heal?: number; dmg?: number; burn?: number; cure?: boolean; oil?: number; smoke?: boolean };
  unique?: boolean;
  /** Where a one-of-a-kind item is found, shown in the codex until it has been. */
  hint?: string;
}

export interface Affix {
  id: string;
  name: string;
  kind: 'prefix' | 'suffix';
  slots: Slot[];
  mods: Mods;
}

export interface Item {
  uid: number;
  base: string;
  rarity: Rarity;
  prefix?: string;
  suffix?: string;
  /** Extra affixes added by smiths and enchanters. */
  extra?: string[];
  qty?: number;
}

export type Cond =
  | { flag: string }
  | { notFlag: string }
  | { stat: Stat; gte: number }
  | { has: string; n?: number }
  | { gold: number }
  | { origin: Origin }
  | { rep: Faction; gte: number }
  | { beforeDay: number }
  | { fromDay: number }
  | { echo: string }
  /** The equipped weapon or armour is of this grade. */
  | { grade: GearSlot; is: Rarity }
  | { worn: GearSlot }
  /** Watch of the day: 0 morning, 1 afternoon, 2 night. */
  | { watch: number }
  | { any: Cond[] }
  | { not: Cond };

export type Effect =
  | { setFlag: string }
  | { clearFlag: string }
  | { gold: number }
  | { hp: number }
  | { healFull: true }
  | { give: string; rarity?: Rarity; qty?: number }
  | { loot: string }
  | { pickLoot: string }
  | { take: string; qty?: number }
  | { rep: Faction; by: number }
  | { time: number }
  | { stat: Stat; by: number }
  | { xp: number }
  | { secret: string }
  | { journal: string }
  | { upgrade: GearSlot }
  /** Reforge the equipped piece up one grade. */
  | { regrade: GearSlot }
  /** A wager: pays this much a little under half the time, nothing otherwise. */
  | { gamble: number }
  | { reveal: string };

export interface Choice {
  text: string;
  if?: Cond[];
  /** Locked choices are shown greyed out with their requirement unless this is set. */
  hideIfLocked?: boolean;
  /** Flag set when picked; the choice disappears afterwards. */
  once?: string;
  do?: Effect[];
  /** Scene id, 'map' to leave, or '@loc' for the current location's entry scene. */
  goto?: string;
  combat?: { enemy: string; win: string; flee?: string; distance?: number };
  shop?: string;
  ending?: string;
}

export interface Scene {
  id: string;
  title?: string;
  text: string;
  also?: { if: Cond[]; text: string }[];
  choices: Choice[];
}

export interface Location {
  id: string;
  name: string;
  x: number;
  y: number;
  blurb: string;
  scene: string;
  /** Hidden from the map until revealed. */
  hidden?: boolean;
  /** From this day on the Pall has taken the place. */
  lostFromDay?: number;
  lostScene?: string;
}

export interface Edge {
  a: string;
  b: string;
  cost: number;
  /** Ambush scene that may trigger on this road, and its chance (0-1). */
  ambush?: string;
  risk?: number;
  /** Not drawn on the map until it opens. */
  secret?: boolean;
  /** Edge only usable once this flag is set. */
  needsFlag?: string;
}

export interface EnemyMove {
  name: string;
  /** Prose hint shown before the enemy acts. */
  tell: string;
  dmg?: number;
  /** Max distance at which the attack lands. */
  range?: number;
  /** A committed blow: wasted if you are out of reach. */
  windup?: boolean;
  bleed?: number;
  poison?: number;
  block?: number;
  heal?: number;
  retreat?: number;
}

export interface Enemy {
  id: string;
  name: string;
  desc: string;
  hp: number;
  armor: number;
  speed: number;
  tags: ('beast' | 'undead' | 'human' | 'fog')[];
  moves: EnemyMove[];
  xp: number;
  gold: [number, number];
  loot?: string;
  /** Borrow another creature's picture. */
  art?: string;
}

export interface CombatState {
  enemy: string;
  ehp: number;
  /** The enemy's full health and blow strength in this fight: both grow with your level. Missing in older fights. */
  emax?: number;
  edmg?: number;
  earmor: number;
  eblock: number;
  dist: number;
  ap: number;
  turn: number;
  block: number;
  moveIx: number;
  cooldown: number;
  oil: number;
  opened: boolean;
  riposte: boolean;
  /** Turns until each skill is ready again. Missing in fights saved before skills. */
  sk?: Record<string, number>;
  /** Extra damage on every hit from Mark Prey. */
  mark?: number;
  /** The next hit ignores armour and block. */
  feint?: boolean;
  /** A free step or a free item already taken this turn. */
  stepped?: boolean;
  freeItem?: boolean;
  /** Unbroken has already saved you this fight. */
  unbroken?: boolean;
  es: { bleed: number; burn: number; poison: number; weak: number; stagger: number; pinned: number };
  ps: { bleed: number; poison: number };
  log: string[];
  win: string;
  flee?: string;
  over?: 'win' | 'lose' | 'fled';
}

export interface Player {
  name: string;
  origin: Origin;
  might: number;
  finesse: number;
  wits: number;
  hp: number;
  baseMaxHp: number;
  xp: number;
  level: number;
  pendingLevels: number;
  gold: number;
  pack: Item[];
  weapon: Item | null;
  armor: Item | null;
  charm: Item | null;
  head?: Item | null;
  hands?: Item | null;
  legs?: Item | null;
  feet?: Item | null;
  ring?: Item | null;
  /** Skills learned. Missing in saves from before skills. */
  skills?: string[];
  /** Skills still to choose from level-ups. */
  pendingSkills?: number;
}

export type View = 'scene' | 'map' | 'combat' | 'shop' | 'ending' | 'dead';

export interface GameState {
  v: 1;
  /** Missing in older saves, which were all nine-day journeys. */
  pace?: Pace;
  /** The last chance meeting on the road, so the same one does not come twice running. */
  lastRoad?: string;
  rng: number;
  uid: number;
  player: Player;
  time: number;
  location: string;
  view: View;
  sceneId: string | null;
  /** Result lines from the last choice ("+12 gold"). */
  notes: string[];
  flags: Record<string, true>;
  /** Rolls failed, by choice: the day of the last try. Missing in older saves. */
  tried?: Record<string, number>;
  rep: Record<Faction, number>;
  visited: Record<string, number>;
  revealed: Record<string, true>;
  journal: { time: number; text: string }[];
  combat: CombatState | null;
  shops: Record<string, { day: number; stock: Item[] }>;
  shopId: string | null;
  pendingPick: Item[] | null;
  ending: string | null;
}

export interface Snapshot {
  label: string;
  time: number;
  location: string;
  state: string;
}

/** Persists across rewinds and playthroughs. */
export interface Meta {
  runs: number;
  endings: string[];
  secrets: string[];
  uniques: string[];
  echoes: string[];
  origins: string[];
  /** Places walked and foes fought, across all lives: they fill the codex. */
  places: string[];
  foes: string[];
}
