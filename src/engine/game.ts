// The game loop: state, conditions, effects, travel, rewind, saving.
import { ROAD_EVENTS } from '../content/roads';
import { ORIGIN_SKILL, SKILLS, TIER_NEED, skillById, type Skill } from '../content/skills';
import { SCENES } from '../content/scenes';
import { EDGES, ENDINGS, FACTION_NAMES, LOCATIONS, ORIGINS, SECRETS } from '../content/world';
import { act as combatActRaw, enemyById, startCombat } from './combat';
import {
  addToPack, baseById, buyPrice, cap, countOf, itemName, makeItem, rand, removeFromPack, rollLoot, rollPick,
  regradeItem, sellPrice, shopStock, stats, upgradeItem,
} from './items';
import {
  GEAR_SLOTS, LAST_DAY, PACES, WATCHES_PER_DAY, WATCH_NAMES, isGearSlot,
  type Choice, type GearSlot, type Player, type Cond, type Edge, type Effect, type GameState, type Item, type Location, type Meta,
  type Origin, type Pace, type Scene, type Snapshot, type Stat,
} from './types';

export const sceneById: Record<string, Scene> = Object.fromEntries(SCENES.map(s => [s.id, s]));
export const locById: Record<string, Location> = Object.fromEntries(LOCATIONS.map(l => [l.id, l]));

const SAVE_KEY = 'thornwake.save';
const META_KEY = 'thornwake.meta';
const LEVELS = [20, 50, 90, 140, 200, 270, 350];

// ---- Storage (falls back to memory outside a browser, e.g. in tests) ---------

const mem: Record<string, string> = {};
const store = {
  get(k: string): string | null {
    try { return typeof localStorage !== 'undefined' ? localStorage.getItem(k) : mem[k] ?? null; } catch { return mem[k] ?? null; }
  },
  set(k: string, v: string) {
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(k, v); else mem[k] = v; } catch { mem[k] = v; }
  },
  del(k: string) {
    try { if (typeof localStorage !== 'undefined') localStorage.removeItem(k); else delete mem[k]; } catch { delete mem[k]; }
  },
};

// ---- Module state -------------------------------------------------------------

let G: GameState | null = null;
let snapshots: Snapshot[] = [];
const emptyMeta = (): Meta => ({ runs: 0, endings: [], secrets: [], uniques: [], echoes: [], origins: [], places: [], foes: [] });
let meta: Meta = { ...emptyMeta(), ...JSON.parse(store.get(META_KEY) ?? '{}') };

const listeners: (() => void)[] = [];
export const subscribe = (fn: () => void) => { listeners.push(fn); };
const emit = () => listeners.forEach(fn => fn());

export const game = (): GameState => { if (!G) throw new Error('No game in progress'); return G; };
export const hasGame = () => !!G;
export const getMeta = () => meta;
export const getSnapshots = () => snapshots;
const saveMeta = () => store.set(META_KEY, JSON.stringify(meta));
function seen(list: 'places' | 'foes', id: string) { if (!meta[list].includes(id)) { meta[list].push(id); saveMeta(); } }
function save() { if (G) store.set(SAVE_KEY, JSON.stringify({ state: G, snapshots })); }
export const hasSave = () => !!store.get(SAVE_KEY);
export function loadSave(): boolean {
  const raw = store.get(SAVE_KEY);
  if (!raw) return false;
  try {
    const data = JSON.parse(raw);
    G = data.state; snapshots = data.snapshots ?? [];
    upgradeSave(G!);
    // Journals written before story text followed the pace: correct the two lines that named a fixed day.
    const mend: [string, string][] = [
      ['The Drowned Chapel will be under water by the fourth day.', tell(G!, '{chapel|The Drowned Chapel will be under water by the # day.|The Drowned Chapel is half under water, but the water has stopped rising.}')],
      ['Both will be under the Pall within days.', tell(G!, '{sink|Both will be under the Pall by the # day.|Both lie at the edge of the Pall.}')],
    ];
    for (const [old, now] of mend) {
      for (const j of G!.journal) j.text = j.text.replace(old, now);
      for (const snap of snapshots) if (typeof snap.state === 'string') snap.state = snap.state.replace(old, now);
    }
    emit();
    return true;
  } catch { return false; }
}
export function quitToTitle() { save(); G = null; emit(); }
export function resetMeta() { meta = emptyMeta(); saveMeta(); emit(); }
/** Test hook. */
export function setMeta(m: Partial<Meta>) { meta = { ...emptyMeta(), ...m }; }

// ---- Time ---------------------------------------------------------------------

export const dayOf = (time: number) => Math.floor(time / WATCHES_PER_DAY) + 1;
export const watchOf = (time: number) => WATCH_NAMES[time % WATCHES_PER_DAY];
export const timeLabel = (time: number) => `Day ${dayOf(time)}, ${watchOf(time)}`;
/** Days this journey has before the Pall arrives, or null with no deadline. */
export const daysAllowed = (s: GameState) => PACES[s.pace ?? 'short'].days;
/** The day on which the Pall takes the valley: Infinity when there is no deadline. */
export const lastDay = (s: GameState) => { const d = daysAllowed(s); return d === null ? Infinity : d + 1; };
export const watchesLeft = (s: GameState) => (lastDay(s) - 1) * WATCHES_PER_DAY - s.time;
/** The day the Pall takes this place, stretched to the journey's pace; null if it never does. */
export function lostDay(s: GameState, loc: Location): number | null {
  const d = daysAllowed(s);
  if (!loc.lostFromDay || d === null) return null;
  return Math.round(loc.lostFromDay * d / (LAST_DAY - 1));
}
const ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth', 'twenty-first', 'twenty-second'];
const NUMBERS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two'];
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * Story text that speaks of time is written as {place|with a deadline|with none}, or {deadline|…|…}.
 * In the first form # is the day the Pall takes the place ("fourth"), @ is how long that is from now
 * ("three days") and ^ is the same with a capital. Nothing in the story states a day outright.
 */
export function tell(s: GameState, text: string): string {
  if (!text.includes('{')) return text;
  return text.replace(/\{(\w+)\|([^|}]*)\|([^}]*)\}/g, (_m, key: string, timed: string, free: string) => {
    if (daysAllowed(s) === null) return free;
    if (key === 'deadline') return timed;
    const day = lostDay(s, locById[key]);
    if (day === null) return free;
    const left = day - dayOf(s.time);
    const span = left <= 0 ? 'hours' : left === 1 ? 'a day' : `${NUMBERS[left] ?? left} days`;
    return timed.replace(/#/g, ORDINALS[day] ?? `${day}th`).replace(/@/g, span).replace(/\^/g, capital(span));
  });
}

export const isLost = (s: GameState, loc: Location) => { const d = lostDay(s, loc); return d !== null && dayOf(s.time) >= d; };

// ---- New game -----------------------------------------------------------------

export function newGame(origin: Origin, name: string, seed = Date.now(), pace: Pace = 'short'): void {
  const o = ORIGINS[origin];
  G = {
    v: 1, pace, rng: seed | 0, uid: 0,
    player: {
      name: name.trim() || 'Wanderer', origin, ...o.stats, hp: 0, baseMaxHp: 20, xp: 0, level: 1, pendingLevels: 0,
      gold: o.gold, pack: [], weapon: null, armor: null, charm: null,
    },
    time: 0, location: 'ford', view: 'scene', sceneId: 'intro', notes: [],
    flags: {}, rep: { wardens: 0, mireborn: 0, hand: 0 }, visited: { ford: 1 }, revealed: {},
    journal: [{ time: 0, text: 'The Beacon of Greywatch has gone dark. Find out why, and decide what to do about it.' }],
    combat: null, shops: {}, shopId: null, pendingPick: null, ending: null,
  };
  const p = G.player;
  p.weapon = makeItem(G, o.weapon);
  p.armor = makeItem(G, o.armor);
  p.feet = makeItem(G, 'worn_boots');
  p.skills = [ORIGIN_SKILL[origin]];
  p.pendingSkills = 0;
  for (const b of o.pack) addToPack(p, makeItem(G, b));
  p.hp = stats(p).maxHp;
  snapshots = [];
  snapshot();
  save();
  emit();
}

// ---- Conditions ---------------------------------------------------------------

export function check(s: GameState, c: Cond): boolean {
  if ('flag' in c) return !!s.flags[c.flag];
  if ('notFlag' in c) return !s.flags[c.notFlag];
  if ('stat' in c) return stats(s.player)[c.stat] >= c.gte;
  if ('has' in c) return countOf(s.player, c.has) >= (c.n ?? 1);
  if ('gold' in c) return s.player.gold >= c.gold;
  if ('origin' in c) return s.player.origin === c.origin;
  if ('rep' in c) return s.rep[c.rep] >= c.gte;
  if ('beforeDay' in c) return dayOf(s.time) < c.beforeDay;
  if ('fromDay' in c) return dayOf(s.time) >= c.fromDay;
  if ('echo' in c) return meta.echoes.includes(c.echo);
  if ('grade' in c) return s.player[c.grade]?.rarity === c.is;
  if ('worn' in c) return !!s.player[c.worn];
  if ('watch' in c) return s.time % WATCHES_PER_DAY === c.watch;
  if ('any' in c) return c.any.some(x => check(s, x));
  return !check(s, c.not);
}

/** Requirements worth showing a player. Story flags and days are not: those choices just stay hidden. */
function label(c: Cond): string | null {
  if ('stat' in c) return `${cap(c.stat)} ${c.gte}`;
  if ('has' in c) return `Needs ${c.n && c.n > 1 ? `${c.n} × ` : ''}${baseById[c.has].name}`;
  if ('gold' in c) return `${c.gold} gold`;
  if ('origin' in c) return `${ORIGINS[c.origin].name} only`;
  if ('rep' in c) return `Trust of ${FACTION_NAMES[c.rep]}`;
  if ('echo' in c) return '✦ Another life';
  if ('watch' in c) return `Only ${['in the morning', 'in the afternoon', 'at night'][c.watch]}`;
  return null;
}

export interface ShownChoice {
  index: number; text: string; locked: string | null; tags: string[]; echo: boolean;
  /** Short of one stat by a little: it can be tried on a roll of two dice. */
  roll?: { stat: Stat; need: number; have: number; chance: number };
}

/** Two dice plus your stat must reach the requirement plus 7: one short is about a 2 in 5 chance, three short 1 in 6. */
export const ROLL_BASE = 7;
const ROLL_REACH = 3;
const FAIL_HURT = 4;
/** Chance that two six-sided dice total at least n. */
export function chanceAtLeast(n: number): number {
  let k = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b >= n) k++;
  return k / 36;
}
const triedKey = (sceneId: string, index: number) => `tried:${sceneId}:${index}`;

/** The last roll made, for the dice on screen. Not saved. */
export let lastRoll: { id: number; dice: [number, number]; have: number; target: number; stat: Stat; ok: boolean } | null = null;
let rollId = 0;
/** Items found since the screen last showed them. Not saved. */
let gains: Item[] = [];
export function takeGains(): Item[] { const g = gains; gains = []; return g; }

export function shownChoices(s: GameState, scene: Scene): ShownChoice[] {
  const out: ShownChoice[] = [];
  scene.choices.forEach((ch, index) => {
    if (ch.once && s.flags[ch.once]) return;
    const conds = ch.if ?? [];
    const failing = conds.filter(c => !check(s, c));
    const tags = conds.map(label).filter((t): t is string => !!t && !t.startsWith('✦'));
    const echo = conds.some(c => 'echo' in c);
    if (failing.length === 0) { out.push({ index, text: ch.text, locked: null, tags, echo }); return; }
    if (ch.hideIfLocked || failing.some(c => label(c) === null)) return;
    // Short of a single stat by a little: offer a roll, once a day.
    const only = failing.length === 1 && 'stat' in failing[0] ? failing[0] : null;
    if (only && 'stat' in only && scene.id) {
      const have = stats(s.player)[only.stat];
      if (only.gte - have <= ROLL_REACH) {
        const tried = s.tried?.[triedKey(scene.id, index)];
        if (tried === dayOf(s.time)) {
          out.push({ index, text: ch.text, tags, echo, locked: `${label(only)} (you have ${have}) · you tried today` });
          return;
        }
        out.push({ index, text: ch.text, tags: [], echo, locked: null, roll: { stat: only.stat, need: only.gte, have, chance: chanceAtLeast(only.gte + ROLL_BASE - have) } });
        return;
      }
    }
    const missingEcho = failing.some(c => 'echo' in c);
    // Hints of other lives only appear once you have finished a journey.
    if (missingEcho && meta.runs === 0) return;
    out.push({
      index, echo, tags,
      // A choice from another life is not spelled out until you have lived it.
      text: missingEcho ? '✦ A path you have not lived yet.' : ch.text,
      locked: failing.map(c => ('stat' in c ? `${label(c)} (you have ${stats(s.player)[c.stat]})` : label(c))).join(' · '),
    });
  });
  return out;
}

// ---- Effects ------------------------------------------------------------------

const note = (s: GameState, t: string) => { s.notes.push(t); };

function give(s: GameState, item: Item) {
  addToPack(s.player, item);
  gains.push({ ...item });
  note(s, `Received: ${itemName({ ...item })}`);
  if (item.rarity === 'unique' && !meta.uniques.includes(item.base)) { meta.uniques.push(item.base); saveMeta(); }
}

function gainXp(s: GameState, n: number) {
  const p = s.player;
  p.xp += n;
  note(s, `+${n} experience`);
  while (p.level - 1 < LEVELS.length && p.xp >= LEVELS[p.level - 1]) {
    p.level++; p.pendingLevels++; p.pendingSkills = (p.pendingSkills ?? 0) + 1; p.baseMaxHp += 3; p.hp += 3;
    note(s, `You reached level ${p.level}.`);
  }
}
export const xpForNext = (s: GameState) => LEVELS[s.player.level - 1] ?? null;

function apply(s: GameState, e: Effect): void {
  const p = s.player;
  if ('setFlag' in e) s.flags[e.setFlag] = true;
  else if ('clearFlag' in e) delete s.flags[e.clearFlag];
  else if ('gold' in e) { p.gold = Math.max(0, p.gold + e.gold); note(s, `${e.gold >= 0 ? '+' : '−'}${Math.abs(e.gold)} gold`); }
  else if ('hp' in e) {
    const max = stats(p).maxHp;
    p.hp = Math.max(1, Math.min(max, p.hp + e.hp));
    note(s, e.hp >= 0 ? `+${e.hp} health` : `−${-e.hp} health`);
  }
  else if ('healFull' in e) { p.hp = stats(p).maxHp; note(s, 'Fully rested.'); }
  else if ('give' in e) give(s, makeItem(s, e.give, e.rarity ?? 'common', e.qty ?? 1));
  else if ('loot' in e) rollLoot(s, e.loot).forEach(it => give(s, it));
  else if ('pickLoot' in e) s.pendingPick = rollPick(s, e.pickLoot);
  else if ('take' in e) { removeFromPack(p, e.take, e.qty ?? 1); note(s, `Gave up: ${baseById[e.take].name}${(e.qty ?? 1) > 1 ? ` ×${e.qty}` : ''}`); }
  else if ('rep' in e) { s.rep[e.rep] += e.by; note(s, `${FACTION_NAMES[e.rep]} think ${e.by > 0 ? 'better' : 'worse'} of you.`); }
  else if ('time' in e) { s.time += e.time; note(s, `Time passes. It is now ${timeLabel(s.time)}.`); }
  else if ('stat' in e) { p[e.stat] += e.by; note(s, `+${e.by} ${cap(e.stat)}`); }
  else if ('xp' in e) gainXp(s, e.xp);
  else if ('secret' in e) {
    if (!meta.secrets.includes(e.secret)) { meta.secrets.push(e.secret); saveMeta(); note(s, `Secret found: ${SECRETS[e.secret] ?? e.secret}`); }
  }
  else if ('journal' in e) {
    const text = tell(s, e.journal);
    if (!s.journal.some(j => j.text === text)) {
      s.journal.push({ time: s.time, text });
      if (!s.notes.includes('Journal updated.')) note(s, 'Journal updated.');
    }
  }
  else if ('upgrade' in e) {
    const it = p[e.upgrade];
    if (!it) { note(s, `You have no ${e.upgrade} equipped to work on.`); return; }
    const added = upgradeItem(s, it);
    note(s, added ? `${baseById[it.base].name} gained: ${added}` : 'It cannot be improved any further.');
  }
  else if ('regrade' in e) {
    const it = p[e.regrade];
    if (!it) { note(s, `You have no ${e.regrade} equipped to work on.`); return; }
    const grade = regradeItem(s, it);
    note(s, grade ? `Reforged: it is now ${itemName({ ...it })} (${grade}).` : 'It cannot be reforged any further.');
  }
  else if ('gamble' in e) {
    if (rand(s) < 0.45) { p.gold += e.gamble; note(s, `The bones fall your way. +${e.gamble} gold`); }
    else note(s, 'The bones fall badly. Your stake is gone.');
  }
  else if ('reveal' in e) { s.revealed[e.reveal] = true; note(s, `Marked on your map: ${locById[e.reveal].name}`); }
}

// ---- Scenes -------------------------------------------------------------------

export function currentScene(): Scene | null {
  const s = game();
  return s.sceneId ? sceneById[s.sceneId] : null;
}

function entryScene(s: GameState): string {
  const loc = locById[s.location];
  return isLost(s, loc) && loc.lostScene ? loc.lostScene : loc.scene;
}

function enterScene(s: GameState, id: string): void {
  if (id === 'map') { s.view = 'map'; s.sceneId = null; return; }
  const real = id === '@loc' ? entryScene(s) : id;
  if (!sceneById[real]) throw new Error(`Unknown scene: ${real}`);
  s.sceneId = real;
  s.view = 'scene';
}

function endGame(s: GameState, ending: string): void {
  s.ending = ending;
  s.view = 'ending';
  s.combat = null;
  if (!meta.endings.includes(ending)) meta.endings.push(ending);
  if (!meta.echoes.includes(ending)) meta.echoes.push(ending);
  if (!meta.origins.includes(s.player.origin)) meta.origins.push(s.player.origin);
  meta.runs++;
  saveMeta();
}

/** The Pall takes the valley when the last day begins. */
function checkDoom(s: GameState): void {
  if (s.view === 'combat' || s.view === 'ending' || s.view === 'dead') return;
  if (dayOf(s.time) >= lastDay(s)) endGame(s, 'swallowed');
}

function done(s: GameState) { checkDoom(s); save(); emit(); }

export function choose(index: number): void {
  const s = game();
  const scene = currentScene();
  if (!scene || s.view !== 'scene' || s.pendingPick) return;
  const shown = shownChoices(s, scene).find(c => c.index === index);
  if (!shown || shown.locked) return;
  const ch: Choice = scene.choices[index];
  s.notes = [];
  if (shown.roll) {
    const r = shown.roll;
    const dice: [number, number] = [1 + Math.floor(rand(s) * 6), 1 + Math.floor(rand(s) * 6)];
    const target = r.need + ROLL_BASE;
    const ok = dice[0] + dice[1] + r.have >= target;
    lastRoll = { id: ++rollId, dice, have: r.have, target, stat: r.stat, ok };
    if (!ok) {
      (s.tried ??= {})[triedKey(scene.id, index)] = dayOf(s.time);
      const p = s.player;
      p.hp = Math.max(1, p.hp - FAIL_HURT);
      note(s, `You rolled ${dice[0]} and ${dice[1]}, plus ${r.have} ${cap(r.stat)}: ${dice[0] + dice[1] + r.have}, short of ${target}. It goes wrong, and costs you ${FAIL_HURT} health. You can try again tomorrow.`);
      done(s);
      return;
    }
    note(s, `You rolled ${dice[0]} and ${dice[1]}, plus ${r.have} ${cap(r.stat)}: ${dice[0] + dice[1] + r.have}. Enough.`);
  }
  if (ch.once) s.flags[ch.once] = true;
  (ch.do ?? []).forEach(e => apply(s, e));
  if (ch.ending) endGame(s, ch.ending);
  else if (ch.combat) { seen('foes', ch.combat.enemy); startCombat(s, ch.combat.enemy, ch.combat.win, ch.combat.flee, ch.combat.distance ?? 1); }
  else if (ch.shop) { s.shopId = ch.shop; s.view = 'shop'; shopStock(s, ch.shop, dayOf(s.time)); }
  else if (ch.goto) enterScene(s, ch.goto);
  done(s);
}

// ---- Travel and the map ---------------------------------------------------------

export interface Route { to: Location; cost: number; edge: Edge; lost: boolean; risky: boolean }

const edgeOpen = (s: GameState, e: Edge) => !e.needsFlag || !!s.flags[e.needsFlag];
export const locVisible = (s: GameState, l: Location) => !l.hidden || !!s.revealed[l.id];

export function routes(s: GameState): Route[] {
  return EDGES.filter(e => (e.a === s.location || e.b === s.location) && edgeOpen(s, e))
    .map(e => ({ edge: e, to: locById[e.a === s.location ? e.b : e.a], cost: e.cost }))
    .filter(r => locVisible(s, r.to))
    .map(r => ({ ...r, lost: isLost(s, r.to), risky: !!r.edge.ambush }));
}
export const visibleEdges = (s: GameState) =>
  EDGES.filter(e => (edgeOpen(s, e) || !e.secret) && locVisible(s, locById[e.a]) && locVisible(s, locById[e.b]));

function snapshot(): void {
  const s = game();
  snapshots.push({
    label: `${timeLabel(s.time)}: ${locById[s.location].name}`,
    time: s.time, location: s.location, state: JSON.stringify(s),
  });
}

/** About one journey in three meets something on the road that is not an ambush. */
const ROAD_CHANCE = 0.3;
function roadEvent(s: GameState): string | null {
  if (rand(s) >= ROAD_CHANCE) return null;
  const open = ROAD_EVENTS.filter(e => e.id !== s.lastRoad && !(e.once && s.flags[`met_${e.id}`]) && (e.if ?? []).every(c => check(s, c)));
  if (!open.length) return null;
  let roll = rand(s) * open.reduce((n, e) => n + (e.weight ?? 1), 0);
  const ev = open.find(e => (roll -= e.weight ?? 1) < 0) ?? open[0];
  s.lastRoad = ev.id;
  if (ev.once) s.flags[`met_${ev.id}`] = true;
  return ev.id;
}

export function travel(to: string): void {
  const s = game();
  if (s.view !== 'map') return;
  const r = routes(s).find(x => x.to.id === to);
  if (!r) return;
  s.notes = [];
  s.time += r.cost;
  s.location = to;
  s.visited[to] = (s.visited[to] ?? 0) + 1;
  seen('places', to);
  const ambushed = !!r.edge.ambush && dayOf(s.time) < lastDay(s) && rand(s) < (r.edge.risk ?? 0);
  const met = ambushed || dayOf(s.time) >= lastDay(s) ? null : roadEvent(s);
  enterScene(s, ambushed ? r.edge.ambush! : met ?? '@loc');
  checkDoom(s);
  if (!s.ending) snapshot();
  save();
  emit();
}

export function enterLocation(): void {
  const s = game();
  if (s.view !== 'map') return;
  s.notes = [];
  enterScene(s, '@loc');
  done(s);
}

export function openMap(): void {
  const s = game();
  if (s.view !== 'scene') return;
  s.view = 'map';
  emit();
}

/** Make camp on the road: costs a watch, restores 40% of your health. */
export function camp(): void {
  const s = game();
  if (s.view !== 'map') return;
  const p = s.player;
  const max = stats(p).maxHp;
  s.notes = [];
  s.time += 1;
  const before = p.hp;
  p.hp = Math.min(max, p.hp + Math.ceil(max * 0.4));
  note(s, `You make a cold camp. +${p.hp - before} health. It is now ${timeLabel(s.time)}.`);
  done(s);
}

// ---- Rewind ---------------------------------------------------------------------

export function rewind(index: number): void {
  const snap = snapshots[index];
  if (!snap) return;
  G = JSON.parse(snap.state);
  upgradeSave(G!);
  snapshots.length = index + 1;
  save();
  emit();
}

// ---- Combat ---------------------------------------------------------------------

export function combatAct(id: string): void {
  const s = game();
  const c = s.combat;
  if (!c || s.view !== 'combat') return;
  combatActRaw(s, id);
  if (c.over === 'win') {
    const e = enemyById[c.enemy];
    s.notes = [`You defeated ${e.name}.`];
    s.combat = null;
    const gold = e.gold[0] + Math.floor(rand(s) * (e.gold[1] - e.gold[0] + 1));
    if (gold > 0) apply(s, { gold });
    if (e.loot) rollLoot(s, e.loot).forEach(it => give(s, it));
    gainXp(s, e.xp);
    enterScene(s, c.win);
  } else if (c.over === 'fled') {
    s.notes = ['You break away and run.'];
    s.combat = null;
    enterScene(s, c.flee ?? 'map');
  } else if (c.over === 'lose') {
    s.view = 'dead';
  }
  done(s);
}

// ---- Loot choice ----------------------------------------------------------------

export function takePick(index: number | null): void {
  const s = game();
  if (!s.pendingPick) return;
  if (index !== null && s.pendingPick[index]) give(s, s.pendingPick[index]);
  // Chosen face up: no need to reveal it again.
  gains = [];
  s.pendingPick = null;
  save(); emit();
}

// ---- Pack -----------------------------------------------------------------------

export function equip(uid: number): void {
  const s = game();
  if (s.view === 'combat') return;
  const p = s.player;
  const ix = p.pack.findIndex(i => i.uid === uid);
  if (ix < 0) return;
  const it = p.pack[ix];
  const slot = baseById[it.base].slot;
  if (!isGearSlot(slot)) return;
  p.pack.splice(ix, 1);
  const old = p[slot];
  p[slot] = it;
  if (old) p.pack.push(old);
  p.hp = Math.min(p.hp, stats(p).maxHp);
  save(); emit();
}
export function unequip(slot: GearSlot): void {
  const s = game();
  if (s.view === 'combat') return;
  const p = s.player;
  const it = p[slot];
  if (!it) return;
  p[slot] = null;
  p.pack.push(it);
  p.hp = Math.min(p.hp, stats(p).maxHp);
  save(); emit();
}
export function useFromPack(uid: number): void {
  const s = game();
  if (s.view === 'combat') return;
  const p = s.player;
  const it = p.pack.find(i => i.uid === uid);
  const use = it && baseById[it.base].use;
  if (!it || !use?.heal) return;
  p.hp = Math.min(stats(p).maxHp, p.hp + use.heal + (stats(p).mods.mend ?? 0));
  removeFromPack(p, it.base);
  save(); emit();
}
export function drop(uid: number): void {
  const s = game();
  const p = s.player;
  const ix = p.pack.findIndex(i => i.uid === uid);
  if (ix < 0 || baseById[p.pack[ix].base].slot === 'key') return;
  p.pack.splice(ix, 1);
  save(); emit();
}
export function levelUp(stat: Stat): void {
  const s = game();
  const p = s.player;
  if (p.pendingLevels <= 0) return;
  p.pendingLevels--;
  p[stat]++;
  if (stat === 'might') p.hp += 2;
  save(); emit();
}

/** Skills you could learn now: not yet known, and the stat high enough. */
export function learnable(p: Player): Skill[] {
  return SKILLS.filter(k => !p.skills?.includes(k.id) && p[k.stat] >= TIER_NEED[k.tier]);
}
export function learnSkill(id: string): void {
  const s = game();
  const p = s.player;
  const k = skillById[id];
  if (!k || (p.pendingSkills ?? 0) <= 0 || !learnable(p).includes(k)) return;
  p.pendingSkills = (p.pendingSkills ?? 0) - 1;
  (p.skills ??= []).push(id);
  p.hp = Math.min(p.hp + (k.mods?.maxHp ?? 0), stats(p).maxHp);
  save(); emit();
}

/** Saves from before the new gear slots and skills: fill the gaps, and give back a skill for each level already gained. */
function upgradeSave(s: GameState): void {
  const p = s.player;
  if (!p.skills) {
    p.skills = [ORIGIN_SKILL[p.origin]];
    p.pendingSkills = p.level - 1;
  }
  for (const sl of GEAR_SLOTS) if (p[sl] === undefined) p[sl] = null;
}

// ---- Shops ----------------------------------------------------------------------

export function buy(uid: number): void {
  const s = game();
  if (s.view !== 'shop' || !s.shopId) return;
  const shop = s.shops[s.shopId];
  const ix = shop.stock.findIndex(i => i.uid === uid);
  if (ix < 0) return;
  const price = buyPrice(s.shopId, shop.stock[ix]);
  if (s.player.gold < price) return;
  s.player.gold -= price;
  const [it] = shop.stock.splice(ix, 1);
  addToPack(s.player, it);
  save(); emit();
}
export function sell(uid: number): void {
  const s = game();
  if (s.view !== 'shop' || !s.shopId) return;
  const p = s.player;
  const it = p.pack.find(i => i.uid === uid);
  if (!it || baseById[it.base].slot === 'key') return;
  p.gold += sellPrice({ ...it, qty: 1 });
  if ((it.qty ?? 1) > 1) it.qty = it.qty! - 1;
  else {
    p.pack.splice(p.pack.indexOf(it), 1);
    s.shops[s.shopId].stock.push(it);
  }
  save(); emit();
}
export function leaveShop(): void {
  const s = game();
  if (s.view !== 'shop') return;
  s.shopId = null;
  s.view = 'scene';
  s.notes = [];
  save(); emit();
}

export { ENDINGS, ORIGINS, SECRETS, FACTION_NAMES };
