// Second wave of content. Merged into the main tables at the bottom of items.ts.
import type { Affix, BaseItem, Slot, Stat, WeaponKind } from '../engine/types';

const w = (
  id: string, name: string, kind: WeaponKind, dmg: number, ap: number, range: 0 | 1 | 2,
  scale: Stat, value: number, extra: Partial<BaseItem> = {},
): BaseItem => ({ id, name, slot: 'weapon', value, weapon: { kind, dmg, ap, range, scale }, ...extra });

export const MORE_BASES: BaseItem[] = [
  // Blades
  w('sabre', 'Cavalry Sabre', 'blade', 6, 2, 0, 'finesse', 36, { mods: { opening: 1 } }),
  w('bastard_sword', 'Bastard Sword', 'blade', 8, 2, 0, 'might', 72),
  w('estoc', 'Estoc', 'blade', 6, 2, 0, 'finesse', 64, { mods: { pierce: 2 } }),
  w('billhook', 'Billhook', 'blade', 6, 2, 0, 'might', 24, { mods: { bleed: 1 } }),
  // Axes
  w('bearded_axe', 'Bearded Axe', 'axe', 11, 3, 0, 'might', 46, { mods: { bleed: 1 } }),
  w('maul', 'Quarry Maul', 'axe', 11, 3, 0, 'might', 50, { mods: { pierce: 2 } }),
  // Spears
  w('pike', 'Warden Pike', 'spear', 7, 2, 1, 'might', 58),
  w('trident', 'Eel Trident', 'spear', 5, 2, 1, 'finesse', 40, { mods: { bleed: 1 } }),
  w('quarterstaff', 'Quarterstaff', 'spear', 4, 2, 1, 'might', 9, { mods: { guard: 1 } }),
  // Daggers
  w('kris', 'Marsh Kris', 'dagger', 2, 1, 0, 'finesse', 34, { mods: { poison: 1 } }),
  w('punch_dagger', 'Punch Dagger', 'dagger', 3, 1, 0, 'might', 30, { mods: { pierce: 1 } }),
  w('fish_knife', 'Gutting Knife', 'dagger', 2, 1, 0, 'finesse', 12, { mods: { bleed: 1 } }),
  // Bows and thrown
  w('longbow', 'Longbow', 'bow', 6, 2, 2, 'finesse', 62),
  w('sling', 'Shepherd\'s Sling', 'bow', 2, 1, 2, 'finesse', 16),
  w('arbalest', 'Siege Arbalest', 'bow', 11, 3, 2, 'might', 80, { mods: { pierce: 2 } }),
  // Staves
  w('thorn_staff', 'Blackthorn Staff', 'staff', 4, 2, 2, 'wits', 32, { mods: { bleed: 1 } }),
  w('lantern_staff', 'Lantern Staff', 'staff', 4, 2, 2, 'wits', 44, { mods: { vsUndead: 2 } }),
  w('reed_flute', 'Reed Flute', 'staff', 2, 1, 2, 'wits', 40, { mods: { poison: 1 } }),
  // Maces
  w('morningstar', 'Morningstar', 'mace', 6, 2, 0, 'might', 48, { mods: { pierce: 1, bleed: 1 } }),
  w('censer_flail', 'Censer Flail', 'mace', 5, 2, 0, 'wits', 42, { mods: { pierce: 1, burn: 1 } }),

  // Armour
  { id: 'leather_coat', name: 'Leather Coat', slot: 'armor', value: 26, mods: { armor: 1, maxHp: 3 } },
  { id: 'chain_shirt', name: 'Chain Shirt', slot: 'armor', value: 58, mods: { armor: 3, finesse: -1 } },
  { id: 'plate_cuirass', name: 'Plate Cuirass', slot: 'armor', value: 130, mods: { armor: 5, finesse: -2 } },
  { id: 'marsh_cloak', name: 'Marsh Cloak', slot: 'armor', value: 42, mods: { armor: 1, vsUndead: 1, regen: 1 } },
  { id: 'pilgrim_habit', name: "Pilgrim's Habit", slot: 'armor', value: 38, mods: { wits: 1, maxHp: 4 } },
  { id: 'poacher_cloak', name: "Poacher's Cloak", slot: 'armor', value: 48, mods: { armor: 1, finesse: 1 } },
  { id: 'quilted_jack', name: 'Quilted Jack', slot: 'armor', value: 34, mods: { armor: 2 } },
  { id: 'thornmail', name: 'Thornmail', slot: 'armor', value: 76, mods: { armor: 2, thorns: 2 } },

  // Charms
  { id: 'wolf_fang', name: 'Wolf Fang', slot: 'charm', value: 28, mods: { bleed: 1 } },
  { id: 'ember_bead', name: 'Ember Bead', slot: 'charm', value: 32, mods: { burn: 1 } },
  { id: 'leech_stone', name: 'Leech Stone', slot: 'charm', value: 44, mods: { leech: 1 } },
  { id: 'raven_feather', name: 'Raven Feather', slot: 'charm', value: 36, mods: { wits: 1 } },
  { id: 'bear_claw', name: 'Bear Claw', slot: 'charm', value: 36, mods: { might: 1 } },
  { id: 'cat_eye', name: "Cat's-Eye Stone", slot: 'charm', value: 36, mods: { finesse: 1 } },
  { id: 'chapel_bell', name: 'Hand Bell', slot: 'charm', value: 40, mods: { guard: 1, vsUndead: 2 } },
  { id: 'gallows_knot', name: 'Gallows Knot', slot: 'charm', value: 38, mods: { vsHuman: 2 } },
  { id: 'river_pearl', name: 'River Pearl', slot: 'charm', value: 50, mods: { maxHp: 6 } },
  { id: 'adder_skin', name: 'Adder Skin', slot: 'charm', value: 34, mods: { poison: 1 } },

  // Consumables
  { id: 'pall_tea', name: 'Pallbloom Tea', slot: 'consumable', value: 9, desc: 'Restores 8 health and stops bleeding and poison.', use: { heal: 8, cure: true } },
  { id: 'throwing_knives', name: 'Throwing Knives', slot: 'consumable', value: 9, desc: 'Thrown. 6 damage at any distance.', use: { dmg: 6 } },
  { id: 'pitch_flask', name: 'Pitch Flask', slot: 'consumable', value: 22, desc: 'Thrown. 5 damage and heavy burning.', use: { dmg: 5, burn: 6 } },

  // Key items
  { id: 'toll_ledger', name: 'The Tollhouse Ledger', slot: 'key', value: 0, desc: 'Lamp oil, bought in bulk, forty-one nights ago. One night before the light went out.' },
  { id: 'pardon', name: "Serjeant's Pardon", slot: 'key', value: 0, desc: 'Three names, and Brann\'s mark beneath them.' },
  { id: 'farm_deed', name: 'Witherfield Deed', slot: 'key', value: 0, desc: 'Forty acres, signed away for the price of a cart.' },

  // Uniques
  { id: 'kiln_spark', name: 'Kiln-Spark', slot: 'charm', value: 130, unique: true, mods: { burn: 2, opening: 2 }, desc: 'A mote of the Heart\'s own fire, asleep in a horn lantern.' },
  w('last_light', 'Last Light', 'bow', 8, 2, 2, 'finesse', 150, { unique: true, mods: { pierce: 1, vsUndead: 2 }, desc: 'The Third Lantern\'s company crossbow. It was the last thing off the wall.' }),
  w('dunmore_knife', "Dunmore's Promise", 'dagger', 3, 1, 0, 'finesse', 120, { unique: true, mods: { bleed: 2, opening: 3 }, desc: 'He swore he would give it back to you. He did.' }),
  w('ferry_pole', "Osk's Pole", 'spear', 6, 2, 1, 'wits', 120, { unique: true, mods: { guard: 2, vsUndead: 2 }, desc: 'Forty years of pushing off from things that reach up out of the water.' }),
  { id: 'witherfield_quilt', name: 'Witherfield Quilt', slot: 'armor', value: 110, unique: true, mods: { armor: 2, regen: 2, maxHp: 4 }, desc: 'Three generations of patches. It smells of woodsmoke and somebody\'s kitchen.' },
  { id: 'hanged_coin', name: "Hanged Man's Coin", slot: 'charm', value: 120, unique: true, mods: { startAp: 1, leech: 1 }, desc: 'It was under his tongue. It is always cold.' },
];

const a = (id: string, name: string, kind: 'prefix' | 'suffix', slots: Slot[], mods: Affix['mods']): Affix => ({ id, name, kind, slots, mods });

export const MORE_AFFIXES: Affix[] = [
  a('balanced', 'Balanced', 'prefix', ['weapon'], { guard: 2 }),
  a('barbed_w', 'Hooked', 'prefix', ['weapon'], { bleed: 1, vsBeast: 1 }),
  a('hallowed', 'Hallowed', 'prefix', ['weapon', 'armor'], { vsUndead: 2 }),
  a('quilted', 'Quilted', 'prefix', ['armor'], { maxHp: 3, guard: 1 }),
  a('oiled', 'Oiled', 'prefix', ['armor'], { finesse: 1 }),
  a('lucky', 'Lucky', 'prefix', ['charm'], { opening: 2 }),
  a('warm', 'Warm', 'prefix', ['charm'], { regen: 1 }),
  a('marsh', 'of the Marsh', 'suffix', ['weapon'], { poison: 1 }),
  a('wolf', 'of the Wolf', 'suffix', ['weapon', 'charm'], { bleed: 1 }),
  a('embers', 'of Embers', 'suffix', ['charm', 'armor'], { burn: 1 }),
  a('warden', 'of the Warden', 'suffix', ['armor', 'charm'], { armor: 1 }),
  a('crow', 'of the Crow', 'suffix', ['weapon', 'armor', 'charm'], { vsHuman: 2 }),
  a('breaking', 'of Breaking', 'suffix', ['weapon'], { pierce: 1 }),
];
