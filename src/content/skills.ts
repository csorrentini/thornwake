import type { Mods, Origin, Stat, WeaponKind } from '../engine/types';

/**
 * Skills: one is learned at every level, alongside the stat point.
 * Each belongs to a stat and needs that stat at a level: tier 1 at 3, tier 2 at 5, tier 3 at 7.
 * Active skills are fight actions with a cooldown; passive ones are always on.
 */
export interface Skill {
  id: string;
  name: string;
  stat: Stat;
  tier: 1 | 2 | 3;
  desc: string;
  /** Active skills: action points, and turns before it can be used again (99: once a fight). */
  ap?: number;
  cd?: number;
  /** Needs the enemy within your weapon's reach. */
  reach?: boolean;
  /** Passive bonuses, added like gear. */
  mods?: Mods;
  /** Passive: extra damage with these weapons. */
  kinds?: WeaponKind[];
  kindDmg?: number;
}

export const TIER_NEED = { 1: 3, 2: 5, 3: 7 } as const;
export const ONCE = 99;

export const SKILLS: Skill[] = [
  // ---- Might
  { id: 'bash', name: 'Shoulder Charge', stat: 'might', tier: 1, ap: 2, cd: 3, reach: true, desc: 'Half a blow, but it reels and loses its next action.' },
  { id: 'iron_hide', name: 'Iron Hide', stat: 'might', tier: 1, mods: { armor: 1, maxHp: 6 }, desc: '+1 armour and +6 max health.' },
  { id: 'second_wind', name: 'Second Wind', stat: 'might', tier: 2, ap: 1, cd: ONCE, desc: 'Once a fight: recover a third of your health and shake off bleeding and poison.' },
  { id: 'heavy_hand', name: 'Heavy Hand', stat: 'might', tier: 2, kinds: ['axe', 'mace', 'fist'], kindDmg: 3, desc: '+3 damage with axes, maces and bare fists.' },
  { id: 'crush', name: 'Crushing Blow', stat: 'might', tier: 3, ap: 3, cd: 4, reach: true, desc: 'A double-damage blow.' },
  { id: 'unbroken', name: 'Unbroken', stat: 'might', tier: 3, desc: 'Once a fight, a blow that would kill you leaves you standing on 1 health.' },

  // ---- Finesse
  { id: 'hamstring', name: 'Hamstring', stat: 'finesse', tier: 1, ap: 1, cd: 3, reach: true, desc: 'Half a blow, and it cannot move on its next turn.' },
  { id: 'quick_hands', name: 'Quick Hands', stat: 'finesse', tier: 1, desc: 'The first item you use each turn costs no action points.' },
  { id: 'feint', name: 'Feint', stat: 'finesse', tier: 2, ap: 1, cd: 2, desc: 'Your next hit this turn ignores its armour and its guard.' },
  { id: 'light_step', name: 'Light Step', stat: 'finesse', tier: 2, mods: { stride: 1, finesse: 1 }, desc: '+1 Finesse, and your first step each turn costs 1 action point less.' },
  { id: 'vital', name: 'Vital Strike', stat: 'finesse', tier: 3, ap: 2, cd: 3, reach: true, desc: 'A blow that also causes 4 bleeding (4 burning on the bloodless).' },
  { id: 'cutthroat', name: 'Cutthroat', stat: 'finesse', tier: 3, mods: { opening: 4, bleed: 1 }, desc: '+4 damage on your first attack, and every hit causes 1 bleeding.' },

  // ---- Wits
  { id: 'mark', name: 'Mark Prey', stat: 'wits', tier: 1, ap: 1, cd: ONCE, desc: 'Once a fight: every hit deals 2 more for the rest of the fight.' },
  { id: 'field_medic', name: 'Field Medic', stat: 'wits', tier: 1, mods: { mend: 5 }, desc: 'Healing items heal 5 more.' },
  { id: 'ward', name: 'Ward', stat: 'wits', tier: 2, ap: 1, cd: 2, desc: 'Block 4 plus your Wits this turn.' },
  { id: 'old_lore', name: 'Old Lore', stat: 'wits', tier: 2, mods: { vsUndead: 2, vsBeast: 2, wits: 1 }, desc: '+1 Wits, and +2 damage to beasts, the dead and the fog.' },
  { id: 'kindle', name: 'Kindle', stat: 'wits', tier: 3, ap: 2, cd: 3, desc: 'At any distance: set it alight for 3 plus half your Wits in burning.' },
  { id: 'foresight', name: 'Foresight', stat: 'wits', tier: 3, mods: { startAp: 1, guard: 2, regen: 1 }, desc: '+1 action point on the first turn, +2 to Guard, and heal 1 each turn.' },
];

export const skillById: Record<string, Skill> = Object.fromEntries(SKILLS.map(k => [k.id, k]));
export const isActive = (k: Skill) => k.ap != null;

/** Each walk of life starts knowing one skill. */
export const ORIGIN_SKILL: Record<Origin, string> = { sellsword: 'bash', poacher: 'hamstring', scholar: 'mark' };
