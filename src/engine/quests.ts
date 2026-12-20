// What the player is currently in the middle of, worked out from the story's own flags and the pack.
// Nothing here is stored: a quest appears when its story has begun and goes when it is finished,
// so it works for journeys begun before this list existed.
import { isLost, locById } from './game';
import { countOf } from './items';
import type { GameState } from './types';

export interface Goal { text: string; at: string; lost?: boolean }
export interface Quest { id: string; name: string; kind: 'story' | 'task' | 'hunt' | 'bounty'; goals: Goal[] }

type Test = (s: GameState) => boolean;
interface Step { when?: Test; text: string; at: string }
interface Def { id: string; name: string; kind: Quest['kind']; start: Test; done: Test; steps: Step[]; first?: boolean }

const f = (name: string): Test => s => !!s.flags[name];
const has = (id: string): Test => s => countOf(s.player, id) > 0;
const no = (t: Test): Test => s => !t(s);
const all = (...ts: Test[]): Test => s => ts.every(t => t(s));
const any = (...ts: Test[]): Test => s => ts.some(t => t(s));
const heard = (part: string): Test => s => s.journal.some(j => j.text.includes(part));

/** A legendary hunt: every missing piece is a goal at once; with all in hand, the maker is. */
const hunt = (id: string, name: string, made: string, pieces: [string, string, string][], maker: [string, string]): Def => ({
  id, name, kind: 'hunt', start: f(id), done: f(made),
  steps: [
    ...pieces.map(([item, text, at]): Step => ({ when: no(has(item)), text, at })),
    { when: all(...pieces.map(([item]) => has(item))), text: maker[0], at: maker[1] },
  ],
});

const BOUNTIES: [string, string][] = [
  ['Flush the deserters out of the workings', 'quarry'], ['Wait for what comes to the doors', 'gallows'], ['Track the Grey Alpha', 'thornwood'],
  ['Call out the Collector', 'toll'], ['Hunt the Pall-Reaver among the mounds', 'downs'], ['Meet the Drowned Host in the shallows', 'ferry'],
];

const DEFS: Def[] = [
  {
    id: 'heart', name: 'The Dark Beacon', kind: 'story', first: true, start: s => s.sceneId !== 'intro' || s.time > 0, done: () => false,
    steps: [
      { when: all(no(has('ember_heart')), no(f('barrow_open')), no(any(has('barrow_key'), has('chapel_sigil'), f('knows_sett')))), text: 'Find a way into the Deep Barrow. Serjeant Brann holds a key.', at: 'keep' },
      { when: all(no(has('ember_heart')), no(f('barrow_open')), any(has('barrow_key'), has('chapel_sigil'), f('knows_sett'))), text: 'Go down into the Deep Barrow, beyond the Downs.', at: 'barrow' },
      { when: all(no(has('ember_heart')), f('barrow_open'), no(f('guardian_down'))), text: 'Get past what guards the Deep Barrow.', at: 'barrow' },
      { when: all(no(has('ember_heart')), f('guardian_down')), text: 'Take the Ember Heart from the barrow.', at: 'barrow' },
      { when: all(has('ember_heart'), no(f('stair_clear'))), text: 'Carry the Ember Heart up the Beacon Stair.', at: 'stair' },
      { when: all(has('ember_heart'), f('stair_clear')), text: 'Decide what the Ember Heart is for, at the Beacon.', at: 'beacon' },
      { when: all(has('ember_heart'), f('hand_contract')), text: 'Or deliver the Ember Heart to Factor Marrin, as contracted.', at: 'ford' },
    ],
  },
  {
    id: 'sigil', name: 'The Chapel Sigil', kind: 'task', start: any(heard('silver sigil'), heard('Chapel Sigil makes'), f('blessed')), done: any(f('chapel_done'), has('chapel_sigil')),
    steps: [{ text: 'Recover the silver sigil from the Drowned Chapel.', at: 'chapel' }],
  },
  {
    id: 'wolves', name: 'The Wolf Bounty', kind: 'task', start: f('bounty_wolves'), done: f('bounty_paid'),
    steps: [
      { when: no(f('wolves_dead')), text: 'Kill the Thornwood pack.', at: 'thornwood' },
      { when: f('wolves_dead'), text: 'Claim 25 gold from the Serjeant.', at: 'keep' },
    ],
  },
  {
    id: 'miller', name: 'The Missing Miller', kind: 'task', start: any(f('bounty_wolves'), has('miller_letter')), done: f('letter_delivered'),
    steps: [
      { when: no(has('miller_letter')), text: 'Look for Aldous Fenn at his mill.', at: 'mill' },
      { when: has('miller_letter'), text: "Take the miller's letter to his daughter Wenna.", at: 'reedwater' },
    ],
  },
  {
    id: 'lamp', name: 'The Witch-Lamp', kind: 'task', start: f('lamp_quest'), done: any(f('lamp_made'), has('witch_lamp')),
    steps: [
      { when: no(has('wight_heart')), text: "Take a bog-wight's heart.", at: 'sink' },
      { when: has('wight_heart'), text: "Bring the bog-wight's heart to Nan Hesper.", at: 'oak' },
    ],
  },
  {
    id: 'lantern', name: 'The Third Lantern', kind: 'task', start: f('met_halvard'), done: f('tower_done'),
    steps: [
      { when: no(has('pardon')), text: 'Ask Serjeant Brann to pardon the deserters. She must think well of you.', at: 'keep' },
      { when: has('pardon'), text: 'Take the pardon to Captain Halvard.', at: 'tower' },
    ],
  },
  {
    id: 'ledger', name: 'The Green Ledger', kind: 'task', start: any(f('knows_ledger'), has('toll_ledger')),
    done: any(f('keep_ledger'), f('ford_blackmail'), all(f('toll_ledger'), no(has('toll_ledger')))),
    steps: [
      { when: no(has('toll_ledger')), text: "Find the Hand's green ledger.", at: 'toll' },
      { when: has('toll_ledger'), text: 'Show the ledger to Serjeant Brann.', at: 'keep' },
      { when: has('toll_ledger'), text: 'Or put the ledger in front of Factor Marrin.', at: 'ford' },
    ],
  },
  {
    id: 'cache', name: "The Hand's Cache", kind: 'task', start: f('quarry_word'), done: f('quarry_open'),
    steps: [{ text: 'Give the pass-phrase at the quarry.', at: 'quarry' }],
  },
  {
    id: 'deed', name: 'The Witherfield Deed', kind: 'task', start: has('farm_deed'), done: f('deed_paid'),
    steps: [{ text: 'Hand the deed to Factor Marrin.', at: 'ford' }],
  },
  hunt('hunt_crown', 'The Ninth Crown', 'crown_made', [
    ['crown_band', 'Find the band under the ring-stones, at night.', 'downs'],
    ['crown_points', 'Get the pledged points back.', 'toll'],
    ['crown_stone', 'Take the stone from the ninth throne.', 'barrow'],
  ], ['Bring all three pieces to Hod at the forge.', 'keep']),
  hunt('hunt_spear', "Heron's Reach", 'spear_made', [
    ['spear_head', 'Break the spearhead out of the altar.', 'chapel'],
    ['spear_shaft', 'Pull the shaft from the old channel.', 'sink'],
  ], ['Bring head and shaft to the net-menders.', 'reedwater']),
  hunt('hunt_harness', 'The First Lantern Harness', 'harness_made', [
    ['harness_plate', 'Raise the breastplate from the flooded cut.', 'quarry'],
    ['harness_pauldrons', 'Take the pauldrons from the wolf den.', 'thornwood'],
    ['harness_clasp', 'Search the first landing for the clasp.', 'stair'],
  ], ['Bring all three pieces to Hod at the forge.', 'keep']),
  hunt('hunt_staff', 'Emberwake', 'staff_made', [
    ['staff_heartwood', 'Cut heartwood from the lightning oak.', 'oak'],
    ['staff_pin', 'Knock the axle pin from the mill wheel.', 'mill'],
    ['staff_coal', 'Be given a coal from the shrine lantern.', 'shrine'],
  ], ['Bring all three to Ysa at the seventh kiln.', 'kiln']),
  ...BOUNTIES.map(([text, at], i): Def => ({
    id: `bounty_${i + 1}`, name: 'Bounty', kind: 'bounty', start: f(`bounty_${i + 1}_on`), done: () => false,
    steps: [
      { when: no(f(`bounty_${i + 1}_done`)), text: `${text}.`, at },
      { when: f(`bounty_${i + 1}_done`), text: 'Claim your pay at the bounty board.', at: 'keep' },
    ],
  })),
];

/** Quests in progress, with what to do next and where. */
export function quests(s: GameState): Quest[] {
  return DEFS.filter(d => d.start(s) && !d.done(s)).map(d => ({
    id: d.id, name: d.name, kind: d.kind,
    goals: d.steps.filter(st => !st.when || st.when(s)).map(st => ({ text: st.text, at: st.at, lost: isLost(s, locById[st.at]) || undefined })),
  })).filter(q => q.goals.length > 0);
}

/** Goals grouped by place, for the map. Places already taken by the Pall are left out. */
export function questsAt(s: GameState): Record<string, { quest: string; text: string }[]> {
  const out: Record<string, { quest: string; text: string }[]> = {};
  for (const q of quests(s)) for (const g of q.goals) if (!g.lost) (out[g.at] ??= []).push({ quest: q.name, text: g.text });
  return out;
}

export const QUEST_PLACES = [...new Set(DEFS.flatMap(d => d.steps.map(st => st.at)))];
