import { AFFIXES, BASES, LOOT, SHOPS, type LootEntry } from '../content/items';
import { skillById } from '../content/skills';
import { GEAR_SLOTS, isGearSlot, type Affix, type BaseItem, type GameState, type GearSlot, type Item, type Mods, type ModKey, type Player, type Rarity, type Slot } from './types';

export const baseById: Record<string, BaseItem> = Object.fromEntries(BASES.map(b => [b.id, b]));
export const affixById: Record<string, Affix> = Object.fromEntries(AFFIXES.map(a => [a.id, a]));

/** Seeded RNG. The seed lives in the game state, so rewinding replays the same rolls. */
export function rand(s: GameState): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = <T>(s: GameState, arr: T[]): T => arr[Math.floor(rand(s) * arr.length)];

const isGear = (slot: Slot) => isGearSlot(slot);
const RARITIES: Rarity[] = ['common', 'fine', 'rare', 'relic'];

export function makeItem(s: GameState, baseId: string, rarity: Rarity = 'common', qty = 1): Item {
  const base = baseById[baseId];
  if (!base) throw new Error(`Unknown item base: ${baseId}`);
  const item: Item = { uid: ++s.uid, base: baseId, rarity: 'common' };
  if (base.unique) { item.rarity = 'unique'; return item; }
  if (!isGear(base.slot)) { if (qty > 1) item.qty = qty; return item; }
  item.rarity = rarity;
  const options = (kind: 'prefix' | 'suffix') => AFFIXES.filter(a => a.kind === kind && a.slots.includes(base.slot));
  if (rarity === 'fine') {
    if (rand(s) < 0.5) item.prefix = pick(s, options('prefix')).id;
    else item.suffix = pick(s, options('suffix')).id;
  } else if (rarity === 'rare' || rarity === 'relic') {
    item.prefix = pick(s, options('prefix')).id;
    item.suffix = pick(s, options('suffix')).id;
  }
  return item;
}

export function itemAffixes(item: Item): Affix[] {
  return [item.prefix, item.suffix, ...(item.extra ?? [])].filter(Boolean).map(id => affixById[id!]);
}

export function itemMods(item: Item): Mods {
  const out: Mods = { ...(baseById[item.base].mods ?? {}) };
  const boost = item.rarity === 'relic' ? 1.5 : 1;
  for (const af of itemAffixes(item)) {
    for (const [k, v] of Object.entries(af.mods) as [ModKey, number][]) {
      out[k] = (out[k] ?? 0) + Math.ceil(v * boost);
    }
  }
  return out;
}

export function itemName(item: Item): string {
  const base = baseById[item.base];
  const pre = item.prefix ? affixById[item.prefix].name + ' ' : '';
  const suf = item.suffix ? ' ' + affixById[item.suffix].name : '';
  const plus = item.extra?.length ? ` +${item.extra.length}` : '';
  const qty = item.qty && item.qty > 1 ? ` ×${item.qty}` : '';
  return `${pre}${base.name}${suf}${plus}${qty}`;
}

const VALUE_MULT: Record<Rarity, number> = { common: 1, fine: 1.6, rare: 2.6, relic: 4.5, unique: 1 };
export function itemValue(item: Item): number {
  const base = baseById[item.base];
  return Math.round(base.value * VALUE_MULT[item.rarity] + (item.extra?.length ?? 0) * 15);
}

const MOD_TEXT: Record<ModKey, (n: number) => string> = {
  dmg: n => `${sign(n)} damage`,
  might: n => `${sign(n)} Might`,
  finesse: n => `${sign(n)} Finesse`,
  wits: n => `${sign(n)} Wits`,
  maxHp: n => `${sign(n)} max health`,
  armor: n => `Armour ${n} (each hit you take is reduced by ${n}, but never by more than half)`,
  bleed: n => `Hits cause ${n} bleeding`,
  burn: n => `Hits cause ${n} burning`,
  poison: n => `Hits cause ${n} poison`,
  leech: n => `Heal ${n} per hit`,
  thorns: n => `Melee attackers take ${n}`,
  regen: n => `Heal ${n} each turn in a fight`,
  startAp: n => `${sign(n)} action point on the first turn`,
  opening: n => `${sign(n)} damage on your first attack`,
  guard: n => `${sign(n)} to Guard`,
  vsBeast: n => `${sign(n)} damage to beasts`,
  vsUndead: n => `${sign(n)} damage to the dead and the fog`,
  vsHuman: n => `${sign(n)} damage to people`,
  pierce: n => `Ignores ${n} armour`,
  stride: () => 'Your first step each turn costs 1 action point less',
  mend: n => `Healing items heal ${n} more`,
};
const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export function modLines(mods: Mods): string[] {
  return (Object.entries(mods) as [ModKey, number][]).filter(([, v]) => v !== 0).map(([k, v]) => MOD_TEXT[k](v));
}

const RANGE_TEXT = ['melee', 'reach', 'ranged'];
export function itemLines(item: Item): string[] {
  const base = baseById[item.base];
  const lines: string[] = [];
  if (base.weapon) {
    lines.push(`${base.weapon.dmg} damage · ${base.weapon.ap} AP · ${RANGE_TEXT[base.weapon.range]} · scales with ${cap(base.weapon.scale)}`);
  }
  lines.push(...modLines(itemMods(item)));
  if (base.desc) lines.push(base.desc);
  return lines;
}
export const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

// ---- Player-derived numbers -------------------------------------------------

export function equipped(p: Player): Item[] {
  return GEAR_SLOTS.map(sl => p[sl]).filter((i): i is Item => !!i);
}
export const hasSkill = (p: Player, id: string) => !!p.skills?.includes(id);
export function totalMods(p: Player): Mods {
  const out: Mods = {};
  const add = (m: Mods) => { for (const [k, v] of Object.entries(m) as [ModKey, number][]) out[k] = (out[k] ?? 0) + v; };
  for (const it of equipped(p)) add(itemMods(it));
  for (const id of p.skills ?? []) { const m = skillById[id]?.mods; if (m) add(m); }
  return out;
}
export function stats(p: Player) {
  const mods = totalMods(p);
  const might = p.might + (mods.might ?? 0);
  return {
    mods,
    might,
    finesse: p.finesse + (mods.finesse ?? 0),
    wits: p.wits + (mods.wits ?? 0),
    maxHp: p.baseMaxHp + might * 2 + (mods.maxHp ?? 0),
    armor: mods.armor ?? 0,
  };
}

// ---- Pack -------------------------------------------------------------------

export function addToPack(p: Player, item: Item): void {
  const slot = baseById[item.base].slot;
  if (slot === 'consumable' || slot === 'material') {
    const have = p.pack.find(i => i.base === item.base);
    if (have) { have.qty = (have.qty ?? 1) + (item.qty ?? 1); return; }
  }
  p.pack.push(item);
}
export function countOf(p: Player, baseId: string): number {
  return [...p.pack, ...equipped(p)].filter(i => i.base === baseId).reduce((n, i) => n + (i.qty ?? 1), 0);
}
export function removeFromPack(p: Player, baseId: string, qty = 1): boolean {
  const ix = p.pack.findIndex(i => i.base === baseId);
  if (ix < 0) {
    // Not in the pack: it may be the piece you are wearing or holding.
    for (const slot of GEAR_SLOTS) {
      if (p[slot]?.base === baseId) { p[slot] = null; p.hp = Math.min(p.hp, stats(p).maxHp); return true; }
    }
    return false;
  }
  const it = p.pack[ix];
  if ((it.qty ?? 1) > qty) it.qty = (it.qty ?? 1) - qty;
  else p.pack.splice(ix, 1);
  return true;
}

// ---- Loot and shops ---------------------------------------------------------

function rollRarity(s: GameState, w: [number, number, number, number]): Rarity {
  let r = rand(s) * w.reduce((x, y) => x + y, 0);
  for (let i = 0; i < 4; i++) { r -= w[i]; if (r < 0) return RARITIES[i]; }
  return 'common';
}
function rollEntry(s: GameState, e: LootEntry): Item {
  const slots: Slot[] = e.pool === 'wear' ? ['head', 'hands', 'legs', 'feet'] : e.pool === 'jewel' ? ['charm', 'ring'] : Array.isArray(e.pool) ? [] : [e.pool];
  const baseId = Array.isArray(e.pool)
    ? pick(s, e.pool)
    : pick(s, BASES.filter(b => slots.includes(b.slot) && !b.unique)).id;
  return makeItem(s, baseId, e.w ? rollRarity(s, e.w) : 'common', e.qty ?? 1);
}
export function rollLoot(s: GameState, tableId: string): Item[] {
  const t = LOOT[tableId];
  if (!t) throw new Error(`Unknown loot table: ${tableId}`);
  return t.entries.map(e => rollEntry(s, e));
}
/** Three offers to choose one from. */
export function rollPick(s: GameState, tableId: string): Item[] {
  const t = LOOT[tableId];
  if (!t) throw new Error(`Unknown loot table: ${tableId}`);
  // With more than three kinds on offer, three of them at random.
  const es = [...t.entries];
  while (es.length > 3) es.splice(Math.floor(rand(s) * es.length), 1);
  return [0, 1, 2].map(i => rollEntry(s, es[i % es.length]));
}
export function shopStock(s: GameState, shopId: string, day: number): Item[] {
  const have = s.shops[shopId];
  // Restock every three days.
  if (have && Math.floor(have.day / 3) === Math.floor(day / 3)) return have.stock;
  const def = SHOPS[shopId];
  const stock = [...def.fixed.map(b => makeItem(s, b)), ...def.random.map(e => rollEntry(s, e))];
  s.shops[shopId] = { day, stock };
  return stock;
}
export const buyPrice = (shopId: string, item: Item) => Math.max(1, Math.round(itemValue(item) * SHOPS[shopId].markup));
export const sellPrice = (item: Item) => Math.max(1, Math.floor(itemValue(item) * 0.5));

/** Reforges an item up one grade, keeping what it already has. Returns the new grade, or null at the top. */
export function regradeItem(s: GameState, item: Item): Rarity | null {
  const at = RARITIES.indexOf(item.rarity);
  if (at < 0 || at >= RARITIES.length - 1) return null;
  const slot = baseById[item.base].slot;
  const taken = new Set([item.prefix, item.suffix, ...(item.extra ?? [])]);
  const options = (kind: 'prefix' | 'suffix') => AFFIXES.filter(a => a.kind === kind && a.slots.includes(slot) && !taken.has(a.id));
  const next = RARITIES[at + 1];
  if (next === 'fine' && !item.prefix && !item.suffix) {
    if (rand(s) < 0.5) item.prefix = pick(s, options('prefix')).id; else item.suffix = pick(s, options('suffix')).id;
  } else if (next === 'rare') {
    if (!item.prefix) item.prefix = pick(s, options('prefix')).id;
    if (!item.suffix) item.suffix = pick(s, options('suffix')).id;
  }
  item.rarity = next;
  return next;
}

/** Adds a random extra affix. Returns its name, or null if the item is at its limit. */
export function upgradeItem(s: GameState, item: Item): string | null {
  if ((item.extra?.length ?? 0) >= 2) return null;
  const slot = baseById[item.base].slot;
  const taken = new Set([item.prefix, item.suffix, ...(item.extra ?? [])]);
  const options = AFFIXES.filter(a => a.slots.includes(slot) && !taken.has(a.id));
  const af = pick(s, options);
  item.extra = [...(item.extra ?? []), af.id];
  return af.name;
}
