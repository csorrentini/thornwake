// Deterministic combat. No dice: every number shown to the player is the number that happens.
import { ENEMIES } from '../content/enemies';
import { ONCE, SKILLS, skillById, type Skill } from '../content/skills';
import { baseById, hasSkill, itemName, removeFromPack, stats } from './items';
import type { CombatState, Enemy, EnemyMove, GameState, Player, WeaponKind } from './types';

export const enemyById: Record<string, Enemy> = Object.fromEntries(ENEMIES.map(e => [e.id, e]));

const FIST = { kind: 'fist' as WeaponKind, dmg: 2, ap: 1, range: 0 as 0 | 1 | 2, scale: 'might' as const };
export const weaponOf = (p: Player) => (p.weapon ? baseById[p.weapon.base].weapon! : FIST);

export const DIST_NAMES = ['Toe to toe', 'A few paces', 'Far apart'];
const WEAK_PENALTY = 3;
const DOT_CAP = 9;

/**
 * Enemy toughness. Enemies grow a little with your level, so the gear and skills you collect keep mattering
 * without every fight going soft; armour never stops more than part of a blow.
 */
// Settled by simulating every enemy against each walk of life at levels 1, 3 and 6, with and without the full
// eight-slot gear and skills: bosses end about as hard as they were with three slots, bounty elites harder.
export const TUNE = { hp: 1.2, dmg: 1.2, hpPerLevel: 0.18, dmgPerLevel: 0.15, armorCap: 0.5 };
const enemyMax = (c: CombatState, e: Enemy) => c.emax ?? e.hp;

interface Special { name: string; ap: number; desc: string }
export const SPECIALS: Record<WeaponKind, Special | null> = {
  blade: { name: 'Riposte', ap: 1, desc: 'Halve the next melee blow against you and strike back.' },
  axe: { name: 'Cleave', ap: 3, desc: 'A heavy blow that ignores armour.' },
  spear: { name: 'Fend', ap: 2, desc: 'Strike and drive the enemy back a step.' },
  dagger: { name: 'Open Vein', ap: 2, desc: 'Strike and cause 3 bleeding.' },
  bow: { name: 'Pinning Shot', ap: 2, desc: 'Strike and stop the enemy moving on its next turn.' },
  staff: { name: 'Hex', ap: 2, desc: `Strike and weaken the enemy: its blows deal ${WEAK_PENALTY} less for 2 turns.` },
  mace: { name: 'Stagger', ap: 3, desc: 'Strike and make the enemy lose its next action.' },
  fist: null,
};

export function startCombat(s: GameState, enemyId: string, win: string, flee?: string, dist = 1): void {
  const e = enemyById[enemyId];
  if (!e) throw new Error(`Unknown enemy: ${enemyId}`);
  const lv = s.player.level - 1;
  const emax = Math.round(e.hp * TUNE.hp * (1 + TUNE.hpPerLevel * lv));
  s.combat = {
    enemy: enemyId, ehp: emax, emax, edmg: TUNE.dmg * (1 + TUNE.dmgPerLevel * lv), earmor: e.armor, eblock: 0, dist, ap: 0, turn: 0, block: 0, moveIx: 0,
    cooldown: 0, oil: 0, opened: false, riposte: false,
    es: { bleed: 0, burn: 0, poison: 0, weak: 0, stagger: 0, pinned: 0 },
    ps: { bleed: 0, poison: 0 },
    log: [e.desc], win, flee,
  };
  s.view = 'combat';
  beginPlayerTurn(s);
}

function say(c: CombatState, line: string) {
  c.log.push(line);
  if (c.log.length > 9) c.log.splice(0, c.log.length - 9);
}

function beginPlayerTurn(s: GameState): void {
  const c = s.combat!;
  const p = s.player;
  const st = stats(p);
  c.turn++;
  c.ap = 3 + (c.turn === 1 ? st.mods.startAp ?? 0 : 0);
  c.block = 0;
  c.riposte = false;
  c.stepped = false;
  c.freeItem = false;
  if (c.cooldown > 0) c.cooldown--;
  if (c.sk) for (const k of Object.keys(c.sk)) if (c.sk[k] > 0 && c.sk[k] < ONCE) c.sk[k]--;
  if (c.turn > 1 && st.mods.regen && p.hp < st.maxHp) {
    p.hp = Math.min(st.maxHp, p.hp + st.mods.regen);
    say(c, `You recover ${st.mods.regen}.`);
  }
  const dot = c.ps.bleed + c.ps.poison;
  if (dot > 0) {
    p.hp -= dot;
    say(c, `Your wounds cost you ${dot}.`);
    if (c.ps.bleed > 0) c.ps.bleed--;
    if (c.ps.poison > 0) c.ps.poison--;
    if (p.hp <= 0) holdOn(s);
    if (p.hp <= 0) { p.hp = 0; c.over = 'lose'; }
  }
}

const immuneToBlood = (e: Enemy) => e.tags.includes('undead') || e.tags.includes('fog');

/** Damage one attack would do right now. */
export function hitDamage(s: GameState, mult = 1, ignoreArmor = false): number {
  const c = s.combat!;
  const e = enemyById[c.enemy];
  const st = stats(s.player);
  const wp = weaponOf(s.player);
  const m = st.mods;
  let d = wp.dmg + Math.floor((st[wp.scale] * wp.ap) / 4) + (m.dmg ?? 0) + kindBonus(s.player) + c.oil + (c.mark ?? 0);
  if (!c.opened) d += m.opening ?? 0;
  if (e.tags.includes('beast')) d += m.vsBeast ?? 0;
  if (e.tags.includes('undead') || e.tags.includes('fog')) d += m.vsUndead ?? 0;
  if (e.tags.includes('human')) d += m.vsHuman ?? 0;
  d = Math.floor(d * mult);
  if (wp.kind === 'bow' && c.dist === 0) d = Math.ceil(d / 2);
  if (c.feint) return Math.max(1, d);
  const armor = ignoreArmor ? 0 : Math.max(0, c.earmor - (m.pierce ?? 0));
  return Math.max(1, d - armor - c.eblock);
}

function strike(s: GameState, verb: string, mult = 1, ignoreArmor = false): void {
  const c = s.combat!;
  const e = enemyById[c.enemy];
  const p = s.player;
  const st = stats(p);
  const d = hitDamage(s, mult, ignoreArmor);
  c.ehp -= d;
  c.opened = true;
  if (c.feint) { c.feint = false; verb += ', past its guard,'; }
  say(c, `${verb} for ${d}.`);
  const m = st.mods;
  if (!immuneToBlood(e)) {
    if (m.bleed) c.es.bleed = Math.min(DOT_CAP, c.es.bleed + m.bleed);
    if (m.poison) c.es.poison = Math.min(DOT_CAP, c.es.poison + m.poison);
  }
  if (m.burn) c.es.burn = Math.min(DOT_CAP, c.es.burn + m.burn);
  if (m.leech && p.hp < st.maxHp) p.hp = Math.min(st.maxHp, p.hp + m.leech);
  if (c.ehp <= 0) { c.ehp = 0; c.over = 'win'; }
}

export interface ActionInfo { id: string; label: string; ap: number; detail: string; disabled?: string }

export function actions(s: GameState): ActionInfo[] {
  const c = s.combat!;
  const p = s.player;
  const st = stats(p);
  const wp = weaponOf(p);
  const reach = c.dist <= wp.range;
  const need = (ap: number, other?: string) => other ?? (c.ap < ap ? 'Not enough action points' : undefined);
  const out: ActionInfo[] = [];
  const wname = p.weapon ? baseById[p.weapon.base].name : 'Fists';
  const cramped = wp.kind === 'bow' && c.dist === 0 ? ' (halved: too close for a bow)' : '';

  out.push({
    id: 'attack', label: `Attack with ${wname}`, ap: wp.ap,
    detail: reach ? `Deals ${hitDamage(s)}${cramped}` : 'Out of reach',
    disabled: need(wp.ap, reach ? undefined : 'Out of reach: advance first'),
  });
  const sp = SPECIALS[wp.kind];
  if (sp) {
    const dmg = wp.kind === 'axe' ? hitDamage(s, 1.5, true) : hitDamage(s);
    const needsReach = wp.kind !== 'blade';
    const lead = wp.kind === 'blade' ? '' : `Deals ${dmg}. `;
    out.push({
      id: 'special', label: sp.name, ap: sp.ap, detail: lead + sp.desc,
      disabled: c.cooldown > 0 ? `Ready in ${c.cooldown} turn${c.cooldown > 1 ? 's' : ''}`
        : need(sp.ap, needsReach && !reach ? 'Out of reach: advance first' : undefined),
    });
  }
  for (const k of activeSkills(p)) {
    const left = c.sk?.[k.id] ?? 0;
    const lead = k.id === 'bash' || k.id === 'hamstring' ? `Deals ${hitDamage(s, 0.5)}. ` : k.id === 'crush' ? `Deals ${hitDamage(s, 2)}. ` : k.id === 'vital' ? `Deals ${hitDamage(s)}. ` : '';
    out.push({
      id: `skill:${k.id}`, label: k.name, ap: k.ap!, detail: lead + k.desc,
      disabled: left >= ONCE ? 'Used this fight' : left > 0 ? `Ready in ${left} turn${left > 1 ? 's' : ''}`
        : need(k.ap!, k.reach && !reach ? 'Out of reach: advance first' : undefined),
    });
  }
  out.push({ id: 'guard', label: 'Guard', ap: 1, detail: `Block ${3 + (st.mods.guard ?? 0)} damage this turn`, disabled: need(1) });
  const free = st.mods.stride && !c.stepped ? 1 : 0;
  out.push({ id: 'advance', label: 'Advance', ap: 1 - free, detail: 'Close the distance by one step', disabled: need(1 - free, c.dist === 0 ? 'Already toe to toe' : undefined) });
  out.push({ id: 'retreat', label: 'Fall back', ap: 2 - free, detail: 'Open the distance by one step', disabled: need(2 - free, c.dist === 2 ? 'No further to go' : undefined) });
  const itemAp = hasSkill(p, 'quick_hands') && !c.freeItem ? 0 : 1;
  for (const it of p.pack) {
    const b = baseById[it.base];
    if (b.slot !== 'consumable') continue;
    out.push({ id: `use:${it.base}`, label: `Use ${itemName(it)}`, ap: itemAp, detail: b.desc ?? '', disabled: need(itemAp) });
  }
  if (c.flee) {
    out.push({ id: 'flee', label: 'Flee', ap: 0, detail: 'Break away and run', disabled: c.dist < 2 ? 'Get far apart first' : undefined });
  }
  out.push({ id: 'end', label: 'End turn', ap: 0, detail: 'Let the enemy act' });
  return out;
}

export function act(s: GameState, id: string): void {
  const c = s.combat;
  if (!c || c.over) return;
  const info = actions(s).find(a => a.id === id);
  if (!info || info.disabled) return;
  const p = s.player;
  const st = stats(p);
  const wp = weaponOf(p);
  c.ap -= info.ap;

  if (id === 'attack') strike(s, 'You strike');
  else if (id === 'special') {
    c.cooldown = 3;
    switch (wp.kind) {
      case 'blade': c.riposte = true; say(c, 'You settle into a guard, blade angled to turn the next blow.'); break;
      case 'axe': strike(s, 'You cleave through its guard', 1.5, true); break;
      case 'spear': strike(s, 'You fend it off'); c.dist = Math.min(2, c.dist + 1); break;
      case 'dagger':
        strike(s, 'You open a vein');
        if (!immuneToBlood(enemyById[c.enemy])) c.es.bleed = Math.min(DOT_CAP, c.es.bleed + 3);
        else say(c, 'There is no blood in it to spill.');
        break;
      case 'bow': strike(s, 'Your shot pins it'); c.es.pinned = 1; break;
      case 'staff': strike(s, 'Your hex bites'); c.es.weak = 2; break;
      case 'mace': strike(s, 'You stagger it'); c.es.stagger = 1; break;
    }
  } else if (id === 'guard') { c.block += 3 + (st.mods.guard ?? 0); say(c, 'You raise your guard.'); }
  else if (id === 'advance') { c.dist--; c.stepped = true; say(c, 'You close in.'); }
  else if (id === 'retreat') { c.dist++; c.stepped = true; say(c, 'You give ground.'); }
  else if (id.startsWith('skill:')) useSkill(s, skillById[id.slice(6)]);
  else if (id === 'flee') { c.over = 'fled'; }
  else if (id === 'end') { enemyTurn(s); }
  else if (id.startsWith('use:')) { c.freeItem = true; useInCombat(s, id.slice(4)); }
}

const activeSkills = (p: Player): Skill[] => SKILLS.filter(k => k.ap != null && hasSkill(p, k.id));
/** Extra damage from skills that favour the weapon in hand. */
function kindBonus(p: Player): number {
  const kind = weaponOf(p).kind;
  return (p.skills ?? []).reduce((n, id) => n + (skillById[id]?.kinds?.includes(kind) ? skillById[id].kindDmg ?? 0 : 0), 0);
}
/** Unbroken: once a fight, a killing blow leaves you on 1. */
function holdOn(s: GameState): void {
  const c = s.combat!;
  if (s.player.hp > 0 || c.unbroken || !hasSkill(s.player, 'unbroken')) return;
  s.player.hp = 1;
  c.unbroken = true;
  say(c, 'It should have finished you. It does not.');
}

function useSkill(s: GameState, k: Skill): void {
  const c = s.combat!;
  const p = s.player;
  const st = stats(p);
  (c.sk ??= {})[k.id] = k.cd ?? 0;
  const e = enemyById[c.enemy];
  switch (k.id) {
    case 'bash': strike(s, 'You drive your shoulder into it', 0.5); c.es.stagger = 1; break;
    case 'second_wind': {
      const n = Math.ceil(st.maxHp / 3);
      p.hp = Math.min(st.maxHp, p.hp + n); c.ps.bleed = 0; c.ps.poison = 0;
      say(c, `You find your second wind and recover ${n}.`); break;
    }
    case 'crush': strike(s, 'You bring down a crushing blow', 2); break;
    case 'hamstring': strike(s, 'You cut low', 0.5); c.es.pinned = 1; break;
    case 'feint': c.feint = true; say(c, 'You show it one blow and ready another.'); break;
    case 'vital':
      strike(s, 'You strike for something vital');
      if (!immuneToBlood(e)) c.es.bleed = Math.min(DOT_CAP, c.es.bleed + 4);
      else c.es.burn = Math.min(DOT_CAP, c.es.burn + 4);
      break;
    case 'mark': c.mark = (c.mark ?? 0) + 2; say(c, 'You study it, and find where it is weak.'); break;
    case 'ward': c.block += 4 + st.wits; say(c, `You raise a ward: block ${4 + st.wits}.`); break;
    case 'kindle': {
      const n = 3 + Math.floor(st.wits / 2);
      c.es.burn = Math.min(DOT_CAP, c.es.burn + n);
      say(c, `Fire takes hold of it: ${n} burning.`); break;
    }
  }
  if (c.ehp <= 0) { c.ehp = 0; c.over = 'win'; }
}

function useInCombat(s: GameState, baseId: string): void {
  const c = s.combat!;
  const p = s.player;
  const use = baseById[baseId].use;
  if (!use || !removeFromPack(p, baseId)) return;
  const name = baseById[baseId].name;
  if (use.heal) { const n = use.heal + (stats(p).mods.mend ?? 0); p.hp = Math.min(stats(p).maxHp, p.hp + n); say(c, `You use the ${name} and recover ${n}.`); }
  if (use.cure) { c.ps.bleed = 0; c.ps.poison = 0; }
  if (use.dmg) {
    c.ehp -= use.dmg;
    say(c, `The ${name} bursts across it for ${use.dmg}.`);
    if (use.burn) c.es.burn = Math.min(DOT_CAP, c.es.burn + use.burn);
    if (c.ehp <= 0) { c.ehp = 0; c.over = 'win'; }
  }
  if (use.oil) { c.oil += use.oil; say(c, 'Your weapon gleams with oil.'); }
  if (use.smoke) { c.dist = 2; c.es.stagger = 1; say(c, 'Smoke rolls between you. You are far apart, and it is reeling.'); }
}

// ---- Enemy side --------------------------------------------------------------

export const currentMove = (c: CombatState): EnemyMove => {
  const e = enemyById[c.enemy];
  return e.moves[c.moveIx % e.moves.length];
};

/** Can the enemy land this move from where it stands? Fast enemies strike from a step further. */
function canLand(c: CombatState, e: Enemy, m: EnemyMove): boolean {
  const range = m.range ?? 0;
  if (c.dist <= range) return true;
  return c.es.pinned === 0 && c.dist <= range + e.speed - 1;
}

function damageTaken(s: GameState, m: EnemyMove, distAfter: number): { raw: number; taken: number } {
  const c = s.combat!;
  let raw = Math.max(0, Math.round((m.dmg ?? 0) * (c.edmg ?? 1)) - (c.es.weak > 0 ? WEAK_PENALTY : 0));
  if (c.riposte && distAfter === 0) raw = Math.ceil(raw / 2);
  const armour = Math.min(stats(s.player).armor, Math.floor(raw * TUNE.armorCap));
  return { raw, taken: Math.max(0, raw - armour - c.block) };
}

/** What the enemy is about to do, in exact terms, given where you stand right now. */
export function intent(s: GameState): { name: string; tell: string; effect: string; danger: boolean } {
  const c = s.combat!;
  const e = enemyById[c.enemy];
  const m = currentMove(c);
  const base = { name: m.name, tell: m.tell };
  if (c.es.stagger > 0) return { ...base, effect: 'It is staggered and will lose this action.', danger: false };
  if (m.dmg != null) {
    if (canLand(c, e, m)) {
      const distAfter = Math.min(c.dist, m.range ?? 0);
      const { taken } = damageTaken(s, m, distAfter);
      const extra = [m.bleed ? `${m.bleed} bleeding` : '', m.poison ? `${m.poison} poison` : ''].filter(Boolean).join(' and ');
      const also = extra && taken > 0 ? `, plus ${extra}` : '';
      return { ...base, effect: taken > 0 ? `You will take ${taken}${also}.` : 'You will take nothing: your guard and armour hold.', danger: taken > 0 };
    }
    if (m.windup) return { ...base, effect: 'You are out of reach. The blow will miss and be wasted.', danger: false };
    return { ...base, effect: c.es.pinned > 0 ? 'It is pinned and cannot reach you this turn.' : 'You are out of reach. It will close in instead.', danger: false };
  }
  const bits: string[] = [];
  if (m.block) bits.push(`your hits will deal ${m.block} less next turn`);
  if (m.heal) bits.push(`it will recover ${Math.round(m.heal * enemyMax(c, e) / e.hp)}`);
  if (m.retreat) bits.push('it will back away a step');
  return { ...base, effect: cap(bits.join(', ')) + '.', danger: false };
}
const cap = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t);

function enemyTurn(s: GameState): void {
  const c = s.combat!;
  const e = enemyById[c.enemy];
  const p = s.player;
  c.log = [];
  c.eblock = 0;

  const dot = c.es.bleed + c.es.burn + c.es.poison;
  if (dot > 0) {
    c.ehp -= dot;
    say(c, `${e.name} suffers ${dot} from its wounds.`);
    for (const k of ['bleed', 'burn', 'poison'] as const) if (c.es[k] > 0) c.es[k]--;
    if (c.ehp <= 0) { c.ehp = 0; c.over = 'win'; return; }
  }

  const m = currentMove(c);
  if (c.es.stagger > 0) {
    c.es.stagger--;
    say(c, `${e.name} reels and loses its action.`);
    if (m.windup) c.moveIx++;
  } else if (m.dmg != null) {
    if (canLand(c, e, m)) {
      c.dist = Math.min(c.dist, m.range ?? 0);
      const { taken } = damageTaken(s, m, c.dist);
      if (taken > 0) {
        p.hp -= taken;
        holdOn(s);
        say(c, `${m.name}: you take ${taken}.`);
        if (m.bleed) c.ps.bleed += m.bleed;
        if (m.poison) c.ps.poison += m.poison;
      } else say(c, `${m.name}: it glances off your guard.`);
      if (c.dist === 0) {
        const thorns = stats(p).mods.thorns ?? 0;
        if (thorns) { c.ehp -= thorns; say(c, `It tears itself on your thorns for ${thorns}.`); }
        if (c.riposte) { c.riposte = false; strike(s, 'You answer the blow'); }
      }
      c.moveIx++;
    } else {
      if (c.es.pinned === 0) {
        c.dist = Math.max(m.range ?? 0, c.dist - e.speed);
        say(c, m.windup ? `${m.name}: it strikes at empty air, and stumbles closer.` : `${e.name} closes in.`);
      } else say(c, `${e.name} strains against the shot that pins it.`);
      if (m.windup) c.moveIx++;
    }
  } else {
    if (m.block) c.eblock = m.block;
    if (m.heal) c.ehp = Math.min(enemyMax(c, e), c.ehp + Math.round(m.heal * enemyMax(c, e) / e.hp));
    if (m.retreat && c.es.pinned === 0) c.dist = Math.min(2, c.dist + m.retreat);
    say(c, `${e.name}: ${m.name.toLowerCase()}.`);
    c.moveIx++;
  }

  if (c.es.pinned > 0) c.es.pinned--;
  if (c.es.weak > 0) c.es.weak--;
  if (c.ehp <= 0) { c.ehp = 0; c.over = 'win'; return; }
  if (p.hp <= 0) { p.hp = 0; c.over = 'lose'; return; }
  beginPlayerTurn(s);
}

/** Damage of a plain attack before the enemy's armour: used on the character sheet and in comparisons. */
export function baseAttack(p: Player): number {
  const st = stats(p);
  const wp = weaponOf(p);
  return wp.dmg + Math.floor((st[wp.scale] * wp.ap) / 4) + (st.mods.dmg ?? 0) + kindBonus(p);
}
