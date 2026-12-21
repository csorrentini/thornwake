import type { Affix, BaseItem, Slot, Stat, WeaponKind } from '../engine/types';

const w = (
  id: string, name: string, kind: WeaponKind, dmg: number, ap: number, range: 0 | 1 | 2,
  scale: Stat, value: number, extra: Partial<BaseItem> = {},
): BaseItem => ({ id, name, slot: 'weapon', value, weapon: { kind, dmg, ap, range, scale }, ...extra });

export const BASES: BaseItem[] = [
  // Blades: balanced, 2 AP.
  w('arming_sword', 'Notched Arming Sword', 'blade', 5, 2, 0, 'might', 12),
  w('falchion', 'Falchion', 'blade', 6, 2, 0, 'might', 30),
  w('longsword', 'Warden Longsword', 'blade', 7, 2, 0, 'might', 55),
  w('rapier', 'Ford Rapier', 'blade', 6, 2, 0, 'finesse', 50),
  // Axes: slow, heavy, 3 AP.
  w('hatchet', 'Hatchet', 'axe', 8, 3, 0, 'might', 14),
  w('felling_axe', 'Felling Axe', 'axe', 10, 3, 0, 'might', 32),
  w('greataxe', 'Barrow Greataxe', 'axe', 12, 3, 0, 'might', 60),
  // Spears: reach.
  w('boar_spear', 'Boar Spear', 'spear', 5, 2, 1, 'might', 20),
  w('glaive', 'Glaive', 'spear', 6, 2, 1, 'might', 45),
  w('reed_spear', 'Reed Fishing-Spear', 'spear', 5, 2, 1, 'finesse', 22),
  // Daggers: 1 AP, weak against armour, strong with on-hit effects.
  w('skinning_knife', 'Skinning Knife', 'dagger', 2, 1, 0, 'finesse', 8),
  w('stiletto', 'Stiletto', 'dagger', 3, 1, 0, 'finesse', 28),
  w('sickle', 'Reaping Sickle', 'dagger', 3, 1, 0, 'finesse', 26, { mods: { bleed: 1 } }),
  // Bows: ranged, poor at arm's length.
  w('shortbow', 'Yew Shortbow', 'bow', 4, 2, 2, 'finesse', 18),
  w('hunting_bow', 'Hunting Bow', 'bow', 5, 2, 2, 'finesse', 38),
  w('crossbow', 'Warden Crossbow', 'bow', 9, 3, 2, 'finesse', 58, { mods: { pierce: 1 } }),
  // Staves: ranged, scale with Wits.
  w('ash_staff', 'Ashwood Staff', 'staff', 4, 2, 2, 'wits', 15),
  w('rowan_staff', 'Rowan Staff', 'staff', 5, 2, 2, 'wits', 36),
  w('bone_wand', 'Bone Wand', 'staff', 2, 1, 2, 'wits', 48),
  // Maces: punch through armour.
  w('cudgel', 'Cudgel', 'mace', 5, 2, 0, 'might', 10, { mods: { pierce: 1 } }),
  w('flail', "Miller's Flail", 'mace', 6, 2, 0, 'might', 30, { mods: { pierce: 1 } }),
  w('warhammer', 'Warhammer', 'mace', 7, 2, 0, 'might', 54, { mods: { pierce: 2 } }),

  // Armour.
  { id: 'gambeson', name: 'Gambeson', slot: 'armor', value: 15, mods: { armor: 1 } },
  { id: 'hide_jerkin', name: 'Hide Jerkin', slot: 'armor', value: 15, mods: { armor: 1 } },
  { id: 'robe', name: "Traveller's Robe", slot: 'armor', value: 15, mods: { wits: 1 } },
  { id: 'ringmail', name: 'Ringmail', slot: 'armor', value: 40, mods: { armor: 2 } },
  { id: 'wolfskin', name: 'Wolfskin Mantle', slot: 'armor', value: 55, mods: { armor: 2, maxHp: 4 } },
  { id: 'reed_weave', name: 'Reed-Weave Coat', slot: 'armor', value: 45, mods: { armor: 1, regen: 1 } },
  { id: 'scholar_coat', name: "Lorekeeper's Coat", slot: 'armor', value: 60, mods: { armor: 1, wits: 2 } },
  { id: 'brigandine', name: 'Brigandine', slot: 'armor', value: 70, mods: { armor: 3 } },
  { id: 'scale', name: 'Scale Hauberk', slot: 'armor', value: 95, mods: { armor: 4, finesse: -1 } },

  // Charms.
  { id: 'iron_ring', name: 'Iron Ring', slot: 'charm', value: 18, mods: { maxHp: 4 } },
  { id: 'lucky_coin', name: 'Bent Coin', slot: 'charm', value: 22, mods: { opening: 2 } },
  { id: 'saint_token', name: "Lantern Saint's Token", slot: 'charm', value: 24, mods: { vsUndead: 2 } },
  { id: 'hound_tooth', name: 'Hound Tooth', slot: 'charm', value: 24, mods: { vsBeast: 2 } },
  { id: 'whet_amulet', name: 'Whetstone Amulet', slot: 'charm', value: 40, mods: { dmg: 1 } },
  { id: 'thorn_bracelet', name: 'Thorn Bracelet', slot: 'charm', value: 30, mods: { thorns: 2 } },
  { id: 'reed_knot', name: 'Reed Knot', slot: 'charm', value: 34, mods: { regen: 1 } },
  { id: 'lodestone', name: 'Lodestone', slot: 'charm', value: 28, mods: { guard: 2 } },
  { id: 'hare_foot', name: "Hare's Foot", slot: 'charm', value: 60, mods: { startAp: 1 } },

  // Consumables.
  { id: 'draught', name: 'Healing Draught', slot: 'consumable', value: 8, desc: 'Restores 12 health.', use: { heal: 12 } },
  { id: 'strong_draught', name: 'Strong Draught', slot: 'consumable', value: 20, desc: 'Restores 24 health.', use: { heal: 24 } },
  { id: 'bandage', name: 'Clean Bandage', slot: 'consumable', value: 5, desc: 'Stops bleeding and poison. Restores 4 health.', use: { heal: 4, cure: true } },
  { id: 'firepot', name: 'Firepot', slot: 'consumable', value: 14, desc: 'Thrown. 8 damage and sets the target burning.', use: { dmg: 8, burn: 3 } },
  { id: 'blade_oil', name: 'Blade Oil', slot: 'consumable', value: 10, desc: '+2 damage on every attack for the rest of the fight.', use: { oil: 2 } },
  { id: 'smoke_bomb', name: 'Smoke Bomb', slot: 'consumable', value: 16, desc: 'Opens the distance fully and staggers the enemy.', use: { smoke: true } },

  // Materials.
  { id: 'ore', name: 'Greywatch Ore', slot: 'material', value: 6, desc: 'A smith can temper a weapon with this.' },
  { id: 'pelt', name: 'Wolf Pelt', slot: 'material', value: 7, desc: 'Good for trade, or for a hedge-witch.' },
  { id: 'herb', name: 'Pallbloom', slot: 'material', value: 4, desc: 'Grows where the fog has been. Brewable.' },

  // Key items.
  { id: 'barrow_key', name: 'Barrow Key', slot: 'key', value: 0, desc: 'A bronze key the length of your forearm.' },
  { id: 'chapel_sigil', name: 'Chapel Sigil', slot: 'key', value: 0, desc: 'A silver lantern-sign, cold as well water.' },
  { id: 'ember_heart', name: 'The Ember Heart', slot: 'key', value: 0, desc: 'It beats, slowly, against your ribs.' },
  { id: 'maren_journal', name: "Maren Vosk's Journal", slot: 'key', value: 0, desc: 'The last Keeper\'s hand, growing less steady page by page.' },
  { id: 'wight_heart', name: "Bog-Wight's Heart", slot: 'key', value: 0, desc: 'A knot of black root. It is not quite still.' },
  { id: 'miller_letter', name: "The Miller's Letter", slot: 'key', value: 0, desc: 'Addressed to Wenna, at Reedwater.' },

  // Uniques: hand-placed, never random.
  w('marens_brand', "Maren's Brand", 'blade', 8, 2, 0, 'might', 140, { unique: true, mods: { burn: 2 }, desc: 'The Keeper\'s sword. The fuller still holds a line of ember.' }),
  w('priest_censer', 'Drowned Censer', 'mace', 6, 2, 0, 'wits', 120, { unique: true, mods: { burn: 1, vsUndead: 3 }, desc: 'It smokes underwater. It smokes always.' }),
  w('stagheart_bow', 'Stagheart Bow', 'bow', 6, 2, 2, 'finesse', 150, { unique: true, mods: { pierce: 2, opening: 3 }, desc: 'Strung with white sinew. It was not yours to take.' }),
  w('wight_fang', 'Wight-Fang', 'dagger', 3, 1, 0, 'finesse', 110, { unique: true, mods: { poison: 2, leech: 1 }, desc: 'A sliver of something that drowned long ago.' }),
  { id: 'antler_charm', name: 'White Antler Tine', slot: 'charm', value: 120, unique: true, mods: { finesse: 1, startAp: 1 }, desc: 'Freely shed. Freely given.' },
  { id: 'witch_lamp', name: 'Witch-Lamp', slot: 'charm', value: 130, unique: true, mods: { vsUndead: 3, regen: 1 }, desc: 'The fog leans away from its light.' },
  { id: 'warden_tabard', name: 'Warden Tabard', slot: 'armor', value: 110, unique: true, mods: { armor: 3, guard: 2 }, desc: 'Grey wool, a lantern stitched in gold thread gone brown.' },
  { id: 'reed_charm', name: 'Sedge-Mother\'s Knot', slot: 'charm', value: 120, unique: true, mods: { regen: 2, poison: 1 }, desc: 'Braided wet. It has never dried.' },
  { id: 'hand_signet', name: 'Gilded Signet', slot: 'charm', value: 125, unique: true, mods: { opening: 4, vsHuman: 1 }, desc: 'Opens doors. Closes others.' },
];

const a = (id: string, name: string, kind: 'prefix' | 'suffix', slots: Slot[], mods: Affix['mods']): Affix => ({ id, name, kind, slots, mods });
const W: Slot[] = ['weapon'];
const A: Slot[] = ['armor'];
const C: Slot[] = ['charm'];
const GEAR: Slot[] = ['weapon', 'armor', 'charm'];

export const AFFIXES: Affix[] = [
  a('keen', 'Keen', 'prefix', W, { dmg: 1 }),
  a('jagged', 'Jagged', 'prefix', W, { bleed: 1 }),
  a('smouldering', 'Smouldering', 'prefix', W, { burn: 1 }),
  a('venomed', 'Venomed', 'prefix', W, { poison: 1 }),
  a('hungry', 'Hungry', 'prefix', W, { leech: 1 }),
  a('weighted', 'Weighted', 'prefix', W, { pierce: 1 }),
  a('swift', 'Swift', 'prefix', W, { opening: 2 }),
  a('wolfbane', 'Wolfbane', 'prefix', W, { vsBeast: 2 }),
  a('gravebane', 'Gravebane', 'prefix', W, { vsUndead: 2 }),
  a('manhunter', "Manhunter's", 'prefix', W, { vsHuman: 2 }),
  a('padded', 'Padded', 'prefix', A, { maxHp: 4 }),
  a('studded', 'Studded', 'prefix', A, { armor: 1 }),
  a('barbed', 'Barbed', 'prefix', A, { thorns: 1 }),
  a('mended', 'Mended', 'prefix', A, { regen: 1 }),
  a('bulwark', 'Bulwark', 'prefix', A, { guard: 2 }),
  a('bright', 'Bright', 'prefix', C, { wits: 1 }),
  a('sure', 'Sure', 'prefix', C, { finesse: 1 }),
  a('stout', 'Stout', 'prefix', C, { might: 1 }),
  a('bear', 'of the Bear', 'suffix', GEAR, { might: 1 }),
  a('fox', 'of the Fox', 'suffix', GEAR, { finesse: 1 }),
  a('owl', 'of the Owl', 'suffix', GEAR, { wits: 1 }),
  a('ox', 'of the Ox', 'suffix', GEAR, { maxHp: 5 }),
  a('ash', 'of Ash', 'suffix', W, { burn: 1 }),
  a('ruin', 'of Ruin', 'suffix', W, { dmg: 1 }),
  a('leech', 'of the Leech', 'suffix', ['weapon', 'charm'], { leech: 1 }),
  a('hunt', 'of the Hunt', 'suffix', ['weapon', 'charm'], { opening: 2 }),
  a('thorns', 'of Thorns', 'suffix', ['armor', 'charm'], { thorns: 1 }),
  a('vanguard', 'of the Vanguard', 'suffix', ['armor', 'charm'], { startAp: 1 }),
  a('wall', 'of the Wall', 'suffix', ['armor', 'charm'], { guard: 2 }),
  a('mending', 'of Mending', 'suffix', ['armor', 'charm'], { regen: 1 }),
  a('grave', 'of the Grave', 'suffix', GEAR, { vsUndead: 2 }),
  a('pack', 'of the Pack', 'suffix', GEAR, { vsBeast: 2 }),
];

/** Rarity weights: [common, fine, rare, relic]. */
/** 'wear' is any head, hands, legs or feet piece; 'jewel' a neck charm or a ring. */
export interface LootEntry { pool: Slot | 'wear' | 'jewel' | string[]; w?: [number, number, number, number]; qty?: number }
export interface LootTable { entries: LootEntry[]; gold?: [number, number] }

const GEARPOOL: LootEntry['pool'][] = ['weapon', 'armor', 'wear', 'jewel'];
const gearEntries = (wt: [number, number, number, number]): LootEntry[] => GEARPOOL.map(pool => ({ pool, w: wt }));

export const LOOT: Record<string, LootTable> = {
  cache_small: { entries: gearEntries([45, 45, 10, 0]) },
  cache_good: { entries: gearEntries([5, 50, 40, 5]) },
  cache_great: { entries: gearEntries([0, 25, 55, 20]) },
  wolves: { entries: [{ pool: ['pelt'], qty: 2 }], gold: [0, 0] },
  wolf: { entries: [{ pool: ['pelt'] }] },
  deserter: { entries: [{ pool: 'weapon', w: [60, 40, 0, 0] }, { pool: ['draught', 'bandage'] }] },
  enforcer: { entries: [{ pool: 'armor', w: [30, 55, 15, 0] }, { pool: ['blade_oil', 'smoke_bomb'] }] },
  wretch: { entries: [{ pool: ['herb'], qty: 2 }] },
  priest: { entries: [{ pool: ['priest_censer'] }] },
  guardian: { entries: [{ pool: 'weapon', w: [0, 20, 60, 20] }, { pool: ['strong_draught'] }] },
  shade: { entries: [{ pool: 'charm', w: [0, 30, 50, 20] }] },
  herbs: { entries: [{ pool: ['herb'], qty: 2 }] },
  ore: { entries: [{ pool: ['ore'], qty: 2 }] },
};

export interface ShopDef {
  name: string;
  keeper: string;
  fixed: string[];
  random: LootEntry[];
  /** Price multiplier when buying. */
  markup: number;
}

export const SHOPS: Record<string, ShopDef> = {
  ford_market: {
    name: 'Ford Market', keeper: 'A dozen stalls under tarred canvas, half of them shuttered.',
    fixed: ['draught', 'draught', 'bandage', 'blade_oil', 'firepot'],
    random: [...gearEntries([50, 40, 10, 0]), { pool: 'weapon', w: [50, 40, 10, 0] }], markup: 1.4,
  },
  keep_smith: {
    name: 'The Keep Forge', keeper: 'Hod the smith works one-handed. The other sleeve is pinned.',
    fixed: ['longsword', 'crossbow', 'ringmail', 'blade_oil', 'ore', 'ore'],
    random: [{ pool: 'weapon', w: [10, 55, 30, 5] }, { pool: 'weapon', w: [10, 55, 30, 5] }, { pool: 'armor', w: [10, 55, 30, 5] }], markup: 1.5,
  },
  nan: {
    name: "Nan Hesper's Shelf", keeper: 'Jars, bundles, things in jars that watch you back.',
    fixed: ['draught', 'strong_draught', 'strong_draught', 'bandage', 'firepot', 'smoke_bomb'],
    random: [{ pool: 'charm', w: [10, 50, 35, 5] }, { pool: 'charm', w: [10, 50, 35, 5] }], markup: 1.3,
  },
  reed_market: {
    name: 'The Reedwater Rafts', keeper: 'Trade is done boat to boat, in low voices.',
    fixed: ['reed_spear', 'reed_weave', 'reed_knot', 'draught', 'bandage'],
    random: [{ pool: 'charm', w: [20, 50, 25, 5] }, { pool: 'armor', w: [20, 50, 25, 5] }], markup: 1.4,
  },
  poachers: {
    name: "The Poachers' Blanket", keeper: 'Everything on the blanket was somebody else\'s last week.',
    fixed: ['hunting_bow', 'skinning_knife', 'hound_tooth', 'smoke_bomb'],
    random: [{ pool: 'weapon', w: [20, 55, 25, 0] }, { pool: 'charm', w: [20, 55, 25, 0] }], markup: 1.25,
  },
  pell: {
    name: "Pell's Barrow-Finds", keeper: 'Pell wipes grave-dirt from each piece before naming a price.',
    fixed: ['saint_token', 'strong_draught'],
    random: [...gearEntries([0, 40, 45, 15]), { pool: 'weapon', w: [0, 40, 45, 15] }], markup: 1.6,
  },
};

// ---- Second wave -------------------------------------------------------------
import { MORE_AFFIXES, MORE_BASES } from './items_more';
import { GLASS_FROM, HUNT_BASES, UNIQUE_HINTS } from './hunts';
BASES.push(...MORE_BASES, ...HUNT_BASES);
for (const b of BASES) if (UNIQUE_HINTS[b.id]) b.hint = UNIQUE_HINTS[b.id];
AFFIXES.push(...MORE_AFFIXES);
import { GEAR_AFFIXES, GEAR_BASES, widenAffixes } from './gear';
BASES.push(...GEAR_BASES);
AFFIXES.push(...GEAR_AFFIXES);
widenAffixes(AFFIXES);

Object.assign(LOOT, {
  river: { entries: [{ pool: ['river_pearl'] }, { pool: ['fish_knife', 'trident', 'kris'], w: [30, 50, 20, 0] }] },
  captain: { entries: [{ pool: 'armor', w: [0, 40, 50, 10] }, { pool: ['throwing_knives'], qty: 2 }] },
  wisp: { entries: [{ pool: ['ember_bead'], w: [0, 50, 40, 10] }] },
  tollman: { entries: [{ pool: 'weapon', w: [10, 50, 35, 5] }, { pool: ['throwing_knives'] }] },
  hanged: { entries: [{ pool: ['gallows_knot'], w: [0, 40, 50, 10] }] },
  tea: { entries: [{ pool: ['pall_tea'], qty: 2 }] },
} satisfies Record<string, LootTable>);

Object.assign(SHOPS, {
  kiln: {
    name: "Ysa's Burnings", keeper: 'Clay pots packed in straw, each one sealed with wax and a warning.',
    fixed: ['firepot', 'firepot', 'pitch_flask', 'pitch_flask', 'ember_bead', 'maul'],
    random: [{ pool: 'charm', w: [20, 50, 25, 5] }, { pool: 'weapon', w: [20, 50, 25, 5] }], markup: 1.3,
  },
  ferry: {
    name: "Osk's Oddments", keeper: 'What the river brings down, the ferryman sells on.',
    fixed: ['fish_knife', 'trident', 'pall_tea', 'pall_tea', 'throwing_knives', 'marsh_cloak'],
    random: [{ pool: 'charm', w: [20, 50, 25, 5] }, { pool: 'armor', w: [20, 50, 25, 5] }, { pool: 'weapon', w: [20, 50, 25, 5] }], markup: 1.35,
  },
  farm: {
    name: 'The Witherfield Larder', keeper: 'They will not take much for it. They would rather it went with someone who is staying.',
    fixed: ['pall_tea', 'pall_tea', 'draught', 'sling', 'quilted_jack', 'leather_coat', 'billhook'],
    random: [{ pool: 'charm', w: [30, 50, 20, 0] }], markup: 1.1,
  },
} satisfies Record<string, ShopDef>);
SHOPS.ford_market.fixed.push('throwing_knives', 'pall_tea', 'quarterstaff');
SHOPS.keep_smith.fixed.push('pike', 'chain_shirt');
SHOPS.reed_market.fixed.push('kris', 'marsh_cloak');
SHOPS.poachers.fixed.push('longbow', 'poacher_cloak');

// The strongest things in the valley leave Pall-glass behind: the smith's price for his best work.
for (const id of GLASS_FROM) LOOT[id].entries.push({ pool: ['pall_glass'] });

// ---- The open road ------------------------------------------------------------
Object.assign(LOOT, {
  elite: { entries: [{ pool: 'weapon', w: [0, 10, 50, 40] }, { pool: ['strong_draught'] }] },
  roadside: { entries: [{ pool: ['draught', 'bandage', 'blade_oil', 'ore', 'herb'] }] },
} satisfies Record<string, LootTable>);
Object.assign(SHOPS, {
  peddler: {
    name: "The Peddler's Cart", keeper: 'Everything on it belonged to someone who left.',
    fixed: ['draught', 'bandage', 'ore', 'blade_oil'],
    random: [{ pool: 'weapon', w: [30, 45, 20, 5] }, { pool: 'armor', w: [30, 45, 20, 5] }, { pool: 'charm', w: [30, 45, 20, 5] }], markup: 1.3,
  },
} satisfies Record<string, ShopDef>);

// ---- Head, hands, legs, feet and rings ------------------------------------------
const WEAR_W: [number, number, number, number] = [10, 55, 30, 5];
SHOPS.keep_smith.random.push({ pool: 'wear', w: WEAR_W }, { pool: 'wear', w: WEAR_W });
SHOPS.keep_smith.fixed.push('kettle_hat', 'hobnail_boots');
SHOPS.ford_market.fixed.push('leather_cap', 'wool_breeches', 'copper_ring');
SHOPS.nan.random.push({ pool: 'jewel', w: [10, 50, 35, 5] });
SHOPS.nan.fixed.push('bone_ring');
SHOPS.reed_market.random.push({ pool: 'wear', w: [20, 50, 25, 5] });
SHOPS.reed_market.fixed.push('waders');
SHOPS.poachers.random.push({ pool: 'wear', w: [20, 55, 25, 0] });
SHOPS.poachers.fixed.push('soft_boots', 'archer_gloves', 'wolf_hood');
SHOPS.kiln.random.push({ pool: 'jewel', w: [20, 50, 25, 5] });
SHOPS.ferry.random.push({ pool: 'wear', w: [20, 50, 25, 5] });
SHOPS.farm.random.push({ pool: 'wear', w: [30, 50, 20, 0] });
SHOPS.farm.fixed.push('padded_hose', 'work_gloves');
SHOPS.peddler.random.push({ pool: 'wear', w: [30, 45, 20, 5] }, { pool: 'jewel', w: [30, 45, 20, 5] });
LOOT.enforcer.entries.push({ pool: 'wear', w: [30, 55, 15, 0] });
LOOT.deserter.entries.push({ pool: 'wear', w: [60, 40, 0, 0] });
LOOT.captain.entries.push({ pool: 'wear', w: [0, 40, 50, 10] });
LOOT.guardian.entries.push({ pool: 'wear', w: [0, 20, 60, 20] });
LOOT.shade.entries.push({ pool: 'jewel', w: [0, 30, 50, 20] });
LOOT.elite.entries.push({ pool: 'wear', w: [0, 10, 50, 40] }, { pool: 'jewel', w: [0, 10, 50, 40] });
