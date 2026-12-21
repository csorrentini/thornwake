// Head, hands, legs, feet and ring: the pieces added once the body, neck and weapon were not enough.
// Each slot leans one way: heads guard and think, hands hit, legs carry health, feet move, rings do a little of anything.
// Armour on these is kept to 1 or 2, and armour properties never roll on them, so a full set adds up without breaking fights.
import type { Affix, BaseItem, GearSlot, Mods, Slot } from '../engine/types';

const g = (id: string, name: string, slot: GearSlot, value: number, mods: Mods, desc?: string): BaseItem =>
  ({ id, name, slot, value, mods, ...(desc ? { desc } : {}) });

export const GEAR_BASES: BaseItem[] = [
  // Head: guard, wits, a little armour.
  g('leather_cap', 'Leather Cap', 'head', 12, { guard: 1, maxHp: 2 }),
  g('scholar_hood', "Scholar's Hood", 'head', 30, { wits: 1 }),
  g('pilgrim_cowl', "Pilgrim's Cowl", 'head', 34, { vsUndead: 2, maxHp: 2 }),
  g('kettle_hat', 'Kettle Hat', 'head', 40, { armor: 1 }),
  g('wolf_hood', 'Wolf-Head Hood', 'head', 44, { vsBeast: 2, maxHp: 3 }),
  g('sallet', 'Warden Sallet', 'head', 75, { armor: 1, guard: 2 }),
  g('barrow_helm', 'Barrow Helm', 'head', 90, { armor: 2, finesse: -1 }, 'Bronze gone green, cut for a narrower skull.'),

  // Hands: damage, bleeding, grip.
  g('work_gloves', 'Work Gloves', 'hands', 10, { guard: 1 }),
  g('brawler_wraps', "Brawler's Wraps", 'hands', 30, { might: 1 }),
  g('archer_gloves', "Archer's Gloves", 'hands', 34, { finesse: 1 }),
  g('grave_mitts', "Gravedigger's Mitts", 'hands', 36, { vsUndead: 2 }),
  g('barbed_wraps', 'Barbed Wraps', 'hands', 40, { bleed: 1 }),
  g('spiked_knuckles', 'Spiked Knuckles', 'hands', 55, { dmg: 1, thorns: 1 }),
  g('gauntlets', 'Iron Gauntlets', 'hands', 64, { armor: 1, dmg: 1 }),

  // Legs: health first.
  g('wool_breeches', 'Wool Breeches', 'legs', 12, { maxHp: 3 }),
  g('leather_leggings', 'Leather Leggings', 'legs', 32, { armor: 1 }),
  g('riders_trews', "Rider's Trews", 'legs', 34, { maxHp: 3, finesse: 1 }),
  g('padded_hose', 'Padded Hose', 'legs', 38, { maxHp: 6 }),
  g('chausses', 'Mail Chausses', 'legs', 70, { armor: 2, finesse: -1 }),
  g('greaves', 'Warden Greaves', 'legs', 80, { armor: 1, maxHp: 5 }),

  // Feet: moving well.
  g('worn_boots', 'Worn Boots', 'feet', 10, { maxHp: 2 }),
  g('hobnail_boots', 'Hobnailed Boots', 'feet', 34, { armor: 1 }),
  g('waders', 'Marsh Waders', 'feet', 36, { regen: 1 }),
  g('soft_boots', 'Soft Boots', 'feet', 40, { stride: 1 }),
  g('ranger_boots', "Ranger's Boots", 'feet', 70, { stride: 1, finesse: 1 }),
  g('sabatons', 'Iron Sabatons', 'feet', 75, { armor: 1, guard: 2 }),

  // Rings: small and particular.
  g('copper_ring', 'Copper Ring', 'ring', 14, { maxHp: 3 }),
  g('bone_ring', 'Bone Ring', 'ring', 30, { vsUndead: 2 }),
  g('thorn_band', 'Thorn Band', 'ring', 32, { thorns: 2 }),
  g('jade_ring', 'Jade Ring', 'ring', 40, { wits: 1 }),
  g('iron_band', 'Iron Band', 'ring', 44, { armor: 1 }),
  g('blood_ring', 'Blood Ring', 'ring', 48, { leech: 1 }),
  g('garnet_ring', 'Garnet Ring', 'ring', 50, { dmg: 1 }),
  g('early_bell', 'Ring of the Early Bell', 'ring', 72, { startAp: 1 }, 'It rings once, very quietly, just before trouble.'),
];

const a = (id: string, name: string, kind: 'prefix' | 'suffix', slots: Slot[], mods: Affix['mods']): Affix => ({ id, name, kind, slots, mods });
export const GEAR_AFFIXES: Affix[] = [
  a('watchful', 'Watchful', 'prefix', ['head'], { wits: 1 }),
  a('honed', 'Honed', 'prefix', ['hands'], { dmg: 1 }),
  a('cruel', 'Cruel', 'prefix', ['hands'], { bleed: 1 }),
  a('sturdy', 'Sturdy', 'prefix', ['legs'], { maxHp: 5 }),
  a('fleet', 'Fleet', 'prefix', ['feet'], { stride: 1 }),
  a('striking', 'of Striking', 'suffix', ['hands', 'ring'], { opening: 2 }),
  a('ward_s', 'of Warding', 'suffix', ['head', 'feet'], { guard: 2 }),
];

const WEAR: Slot[] = ['head', 'hands', 'legs', 'feet'];
/** Existing properties that may also roll on the new pieces. Armour, healing each turn and extra action points stay off them. */
const WEAR_OK = new Set(['padded', 'barbed', 'bulwark', 'quilted', 'hallowed', 'thorns', 'wall', 'bear', 'fox', 'owl', 'ox', 'grave', 'pack', 'crow']);

/** Lets existing properties roll on the new slots: wear pieces take the safe body ones, rings take what neck charms take. */
export function widenAffixes(all: Affix[]): void {
  for (const af of all) {
    if (WEAR_OK.has(af.id)) for (const sl of WEAR) if (!af.slots.includes(sl)) af.slots.push(sl);
    if (af.slots.includes('charm') && !af.slots.includes('ring')) af.slots.push('ring');
  }
}
