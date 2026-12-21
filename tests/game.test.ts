import { describe, expect, it } from 'vitest';
import { ENEMIES } from '../src/content/enemies';
import { AFFIXES, BASES, LOOT, SHOPS } from '../src/content/items';
import { SCENES } from '../src/content/scenes';
import { EDGES, ENDINGS, LOCATIONS, SECRETS } from '../src/content/world';
import { actions } from '../src/engine/combat';
import {
  choose, combatAct, currentScene, equip, game, isLost, lastDay, leaveShop, lostDay, getSnapshots, newGame, rewind, routes, setMeta, shownChoices,
  locById, takePick, tell, travel,
} from '../src/engine/game';
import { itemName, makeItem } from '../src/engine/items';
import { QUEST_PLACES, quests, questsAt } from '../src/engine/quests';
import type { Cond, Effect } from '../src/engine/types';

const sceneIds = new Set(SCENES.map(s => s.id));
const baseIds = new Set(BASES.map(b => b.id));
const enemyIds = new Set(ENEMIES.map(e => e.id));
const locIds = new Set(LOCATIONS.map(l => l.id));

describe('content integrity', () => {
  it('has unique ids', () => {
    expect(sceneIds.size).toBe(SCENES.length);
    expect(baseIds.size).toBe(BASES.length);
    expect(new Set(AFFIXES.map(a => a.id)).size).toBe(AFFIXES.length);
  });

  it('every scene reference resolves', () => {
    const problems: string[] = [];
    const flagsSet = new Set<string>();
    const flagsRead = new Set<string>();
    const okScene = (id: string | undefined) => !id || id === 'map' || id === '@loc' || sceneIds.has(id);
    const walkCond = (c: Cond, where: string) => {
      if ('flag' in c) flagsRead.add(c.flag);
      if ('notFlag' in c) flagsRead.add(c.notFlag);
      if ('has' in c && !baseIds.has(c.has)) problems.push(`${where}: unknown item ${c.has}`);
      if ('echo' in c && !ENDINGS[c.echo]) problems.push(`${where}: unknown echo ${c.echo}`);
      if ('any' in c) c.any.forEach(x => walkCond(x, where));
      if ('not' in c) walkCond(c.not, where);
    };
    const walkEffect = (e: Effect, where: string) => {
      if ('setFlag' in e) flagsSet.add(e.setFlag);
      if ('give' in e && !baseIds.has(e.give)) problems.push(`${where}: unknown item ${e.give}`);
      if ('take' in e && !baseIds.has(e.take)) problems.push(`${where}: unknown item ${e.take}`);
      if ('loot' in e && !LOOT[e.loot]) problems.push(`${where}: unknown loot ${e.loot}`);
      if ('pickLoot' in e && !LOOT[e.pickLoot]) problems.push(`${where}: unknown loot ${e.pickLoot}`);
      if ('secret' in e && !SECRETS[e.secret]) problems.push(`${where}: unknown secret ${e.secret}`);
      if ('reveal' in e && !locIds.has(e.reveal)) problems.push(`${where}: unknown location ${e.reveal}`);
    };
    for (const s of SCENES) {
      if (s.choices.length === 0) problems.push(`${s.id}: no choices`);
      s.also?.forEach(a => a.if.forEach(c => walkCond(c, s.id)));
      s.choices.forEach((ch, i) => {
        const where = `${s.id}[${i}]`;
        if (!okScene(ch.goto)) problems.push(`${where}: unknown goto ${ch.goto}`);
        if (ch.once) flagsSet.add(ch.once);
        if (ch.shop && !SHOPS[ch.shop]) problems.push(`${where}: unknown shop ${ch.shop}`);
        if (ch.ending && !ENDINGS[ch.ending]) problems.push(`${where}: unknown ending ${ch.ending}`);
        if (ch.combat) {
          if (!enemyIds.has(ch.combat.enemy)) problems.push(`${where}: unknown enemy ${ch.combat.enemy}`);
          if (!okScene(ch.combat.win)) problems.push(`${where}: unknown win scene`);
          if (!okScene(ch.combat.flee)) problems.push(`${where}: unknown flee scene`);
        }
        ch.if?.forEach(c => walkCond(c, where));
        ch.do?.forEach(e => walkEffect(e, where));
      });
    }
    for (const l of LOCATIONS) {
      if (!sceneIds.has(l.scene)) problems.push(`location ${l.id}: unknown scene`);
      if (l.lostScene && !sceneIds.has(l.lostScene)) problems.push(`location ${l.id}: unknown lost scene`);
    }
    for (const e of EDGES) {
      if (!locIds.has(e.a) || !locIds.has(e.b)) problems.push(`edge ${e.a}-${e.b}: unknown location`);
      if (e.ambush && !sceneIds.has(e.ambush)) problems.push(`edge ${e.a}-${e.b}: unknown ambush`);
      if (e.needsFlag) flagsRead.add(e.needsFlag);
    }
    for (const f of flagsRead) if (!flagsSet.has(f)) problems.push(`flag "${f}" is read but never set`);
    for (const [id, t] of Object.entries(LOOT)) {
      for (const en of t.entries) if (Array.isArray(en.pool)) for (const b of en.pool) if (!baseIds.has(b)) problems.push(`loot ${id}: unknown ${b}`);
    }
    for (const [id, sh] of Object.entries(SHOPS)) for (const b of sh.fixed) if (!baseIds.has(b)) problems.push(`shop ${id}: unknown ${b}`);
    for (const e of ENEMIES) if (e.loot && !LOOT[e.loot]) problems.push(`enemy ${e.id}: unknown loot`);
    expect(problems).toEqual([]);
  });

  it('every ending and secret is reachable from some scene', () => {
    const endings = new Set(SCENES.flatMap(s => s.choices.map(c => c.ending).filter(Boolean)));
    for (const id of Object.keys(ENDINGS)) if (id !== 'swallowed') expect(endings.has(id), `ending ${id}`).toBe(true);
    const secrets = new Set(SCENES.flatMap(s => s.choices.flatMap(c => (c.do ?? []).map(e => ('secret' in e ? e.secret : null)))));
    for (const id of Object.keys(SECRETS)) expect(secrets.has(id), `secret ${id}`).toBe(true);
  });
});

// ---- Scripted play ----------------------------------------------------------------

function pick(text: string) {
  const s = game();
  const scene = currentScene();
  if (!scene) throw new Error(`No scene (view ${s.view}) while looking for "${text}"`);
  const shown = shownChoices(s, scene);
  const c = shown.find(x => x.text === text) ?? shown.find(x => x.text.includes(text));
  if (!c) throw new Error(`No choice "${text}" in ${scene.id}. Have: ${shown.map(x => x.text).join(' | ')}`);
  if (c.locked) throw new Error(`Choice "${text}" is locked: ${c.locked}`);
  choose(c.index);
}
function go(to: string) {
  const s = game();
  if (s.view !== 'map') throw new Error(`Cannot travel from view ${s.view} (scene ${s.sceneId})`);
  if (!routes(s).some(r => r.to.id === to)) throw new Error(`No route ${s.location} -> ${to}`);
  travel(to);
  // Deal with anything met on the road.
  // A chance meeting: take the free way onward, which is always the last choice.
  while (game().view === 'scene' && game().sceneId?.startsWith('road_')) choose(currentScene()!.choices.length - 1);
  if (game().sceneId?.startsWith('ambush')) {
    const sc = currentScene()!;
    const fightIx = sc.choices.findIndex(c => c.combat);
    choose(fightIx);
    fight();
  }
}
function fight() {
  let guard = 0;
  while (game().view === 'combat') {
    if (++guard > 500) throw new Error('Fight did not end');
    const acts = actions(game()).filter(a => !a.disabled);
    const has = (id: string) => acts.some(a => a.id === id);
    if (has('attack')) combatAct('attack');
    else if (has('advance')) combatAct('advance');
    else if (has('guard')) combatAct('guard');
    else combatAct('end');
  }
}

describe('playthrough', () => {
  it('a sworn Warden can relight the Beacon', () => {
    setMeta({});
    newGame('sellsword', 'Test', 12345);
    pick('Walk into');
    pick('Leave town');
    go('mill'); pick('Leave');
    go('shrine'); pick('Leave an offering'); pick('Take the token'); pick('Leave');
    go('reedwater'); pick('Leave');
    go('chapel'); pick('Dive'); pick("Show him the Lantern Saint's token"); pick('Take the sigil'); pick('Leave');
    go('reedwater'); pick('Leave');
    go('shrine'); pick('Leave');
    go('keep'); pick('Ask for the Serjeant'); pick("Swear the Warden's oath"); pick('Put on the grey');
    const tabard = game().player.pack.find(i => i.base === 'warden_tabard')!;
    equip(tabard.uid);
    expect(game().player.armor?.base).toBe('warden_tabard');
    pick('Leave');
    go('downs'); pick('Turn the Barrow Key'); pick('Leave');
    go('barrow'); pick('Hold up the Chapel Sigil'); pick('Go through');
    pick("Take the Keeper's sword");
    equip(game().player.pack.find(i => i.base === 'marens_brand')!.uid);
    pick('Take the Ember Heart'); pick('Climb'); pick('Climb back to daylight');
    go('downs'); pick('Leave');
    go('keep'); pick('Leave');
    go('stair'); pick('Fight it'); fight();
    expect(game().view, 'survived the shade').toBe('scene');
    pick('Catch your breath'); pick('Leave');
    go('beacon'); pick('relight the Beacon'); pick('Light it');
    expect(game().view).toBe('ending');
    expect(game().ending).toBe('relit');
  });

  it('rewind restores an earlier moment exactly', () => {
    setMeta({});
    newGame('poacher', 'Test', 7);
    pick('Walk into'); pick('Leave town');
    go('mill');
    const goldAtMill = game().player.gold;
    const snaps = getSnapshots().length;
    pick('Slip in through the grain chute'); pick('Search the strongbox'); takePick(0); pick('Climb back up'); pick('Leave');
    go('shrine');
    expect(game().player.gold).toBeGreaterThan(goldAtMill);
    rewind(snaps - 1);
    expect(game().location).toBe('mill');
    expect(game().player.gold).toBe(goldAtMill);
    expect(game().flags.mill_box).toBeUndefined();
    expect(getSnapshots().length).toBe(snaps);
  });

  it('echoes from past endings unlock new choices', () => {
    setMeta({});
    newGame('scholar', 'Test', 3);
    const intro = () => shownChoices(game(), currentScene()!);
    // First journey: no hints of other lives at all.
    expect(intro().some(c => c.echo)).toBe(false);
    // After any finished journey, locked hints appear.
    setMeta({ runs: 1 });
    expect(intro().some(c => c.echo)).toBe(true);
    expect(intro().filter(c => c.echo).every(c => c.locked)).toBe(true);
    setMeta({ runs: 1, echoes: ['swallowed'] });
    const open = intro().find(c => c.echo && !c.locked);
    expect(open?.text).toContain('Open your hand');
  });

  it('second-wave places work: the weir opens the river road, the ledger reaches the Factor', () => {
    setMeta({});
    newGame('scholar', 'Test', 21);
    pick('Walk into'); pick('Leave town');
    go('ferry');
    expect(routes(game()).some(r => r.to.id === 'reedwater')).toBe(false);
    pick('Walk out along the weir'); pick('Open the sluice'); pick('Pull the pole free');
    expect(game().player.pack.some(i => i.base === 'ferry_pole')).toBe(true);
    pick('Leave');
    expect(routes(game()).some(r => r.to.id === 'reedwater')).toBe(true);
    go('ford'); pick('Leave town');
    go('mill'); pick('Leave');
    go('shrine'); pick('Leave');
    go('quarry'); pick('Leave');
    go('toll'); pick('Pay the toll'); pick('Tell him his relief'); pick('Read the ledger'); pick('Take the ledger'); pick('Leave the office'); pick('Leave');
    go('quarry'); pick('Leave'); go('shrine'); pick('Leave'); go('mill'); pick('Leave'); go('ford');
    const gold = game().player.gold;
    pick('The counting-house'); pick('Lay the green ledger'); pick('Name a price');
    expect(game().player.gold).toBe(gold + 80);
  });

  it('a legendary hunt can be finished, and the smith reforges gear', () => {
    setMeta({});
    newGame('scholar', 'Test', 5);
    pick('Walk into'); pick('Leave town');
    go('ferry'); pick('Leave'); go('kiln');
    pick('Ask Ysa where the kilns'); pick('Ask where such things');
    pick('Leave'); go('oak');
    pick('Buy a split of the lightning heartwood'); pick('Leave');
    go('thornwood'); pick('Leave'); go('shrine');
    game().player.gold += 200;
    pick('Leave an offering and ask the lantern'); pick('Leave');
    go('mill'); pick('Knock the pin out'); pick('Leave');
    go('shrine'); pick('Leave'); go('thornwood'); pick('Leave'); go('kiln');
    pick('Give Ysa the heartwood'); pick('Take it up');
    expect(game().player.pack.some(i => i.base === 'emberwake')).toBe(true);

    // The forge: a common weapon climbs one grade at a time, and a worn item can be given away.
    const s = game();
    s.player.weapon = makeItem(s, 'ash_staff');
    s.player.pack.push({ ...makeItem(s, 'ore'), qty: 4 }, { ...makeItem(s, 'pall_glass'), qty: 3 });
    pick('Leave'); go('thornwood'); pick('Leave'); go('tower'); pick('Leave'); go('keep');
    pick('Visit the forge');
    pick('Have him work on your weapon');
    pick('Reforge it to Fine'); expect(game().player.weapon!.rarity).toBe('fine');
    pick('Reforge it to Rare'); expect(game().player.weapon!.rarity).toBe('rare');
    pick('Reforge it to Relic'); expect(game().player.weapon!.rarity).toBe('relic');
    expect(game().player.weapon!.prefix && game().player.weapon!.suffix).toBeTruthy();
    expect(shownChoices(game(), currentScene()!).some(c => c.text.startsWith('Reforge it'))).toBe(false);
    // Any worn piece can go on the anvil: the boots every journey starts in.
    pick('Back to the forge'); pick('Have him work on something you wear');
    expect(shownChoices(game(), currentScene()!).some(c => c.text === 'The hands piece')).toBe(false);
    pick('The feet piece'); pick('Temper it');
    expect(game().player.feet!.extra?.length).toBe(1);
  });

  it('the Pall ends the run when time runs out', () => {
    setMeta({});
    newGame('sellsword', 'Test', 99);
    pick('Walk into'); pick('Leave town');
    let hops = 0;
    while (game().view !== 'ending' && hops++ < 60) {
      go(game().location === 'ford' ? 'mill' : 'ford');
      if (game().view === 'scene') pick(game().location === 'ford' ? 'Leave town' : game().sceneId === 'mill_lost' ? 'Turn back' : 'Leave');
    }
    expect(game().ending).toBe('swallowed');
  });
});

describe('items', () => {
  it('pace stretches the deadline, and Free to explore has none', () => {
    setMeta({});
    const mill = LOCATIONS.find(l => l.id === 'mill')!;
    newGame('sellsword', 'Test', 3, 'standard');
    expect(lastDay(game())).toBe(15);
    expect(lostDay(game(), mill)).toBe(12);
    newGame('sellsword', 'Test', 3, 'free');
    const s = game();
    expect(lostDay(s, mill)).toBe(null);
    s.time = 400;
    pick('Walk into'); pick('Leave town');
    expect(s.view).toBe('map');
    expect(isLost(s, mill)).toBe(false);
    expect(s.ending).toBe(null);
  });

  it('the road has chance meetings, and a bounty can be taken, earned and claimed again', () => {
    setMeta({});
    newGame('sellsword', 'Test', 11, 'free');
    const s = game();
    s.player.baseMaxHp = 400; s.player.hp = 400; s.player.might = 12;
    pick('Walk into'); pick('Leave town');
    const met = new Set<string>();
    for (let i = 0; i < 120; i++) {
      travel(i % 2 ? 'ford' : 'mill');
      if (game().sceneId?.startsWith('road_')) {
        met.add(game().sceneId!);
        const sc = currentScene()!;
        // Take the first open choice half the time, to exercise fights, shops and rewards; else walk on.
        const open = shownChoices(game(), sc).filter(c => !c.locked);
        choose(i % 4 === 1 ? open[0].index : sc.choices.length - 1);
        if (game().view === 'combat') fight();
        if (game().view === 'shop') leaveShop();
        if (game().pendingPick) takePick(0);
        let guard = 0;
        while (game().view === 'scene' && game().sceneId?.startsWith('road_') && ++guard < 6) {
          choose(currentScene()!.choices.length - 1);
          if (game().pendingPick) takePick(0);
        }
      }
      expect(game().view).not.toBe('dead');
      pick(game().location === 'ford' ? 'Leave town' : 'Leave');
    }
    expect(met.size).toBeGreaterThan(6);

    go('mill'); pick('Leave'); go('shrine'); pick('Leave'); go('keep');
    for (let round = 0; round < 2; round++) {
      const gold = game().player.gold;
      pick('Read the bounty board'); pick('Deserters robbing carts'); pick('Back to the yard'); pick('Leave');
      go('shrine'); pick('Leave'); go('quarry');
      pick('Bounty: flush the deserters'); fight(); pick('Take proof');
      pick('Leave'); go('shrine'); pick('Leave'); go('keep');
      pick('Read the bounty board'); pick('Claim the bounty');
      expect(game().player.gold).toBeGreaterThanOrEqual(gold + 30);
      pick('Back to the yard');
    }
  });

  it('story text about time follows the chosen pace', () => {
    setMeta({});
    const board = (pace: 'short' | 'standard' | 'long' | 'free') => {
      newGame('sellsword', 'Test', 3, pace);
      return tell(game(), SCENES.find(x => x.id === 'ford_board')!.text);
    };
    expect(board('short')).toContain('under by the fourth day');
    expect(board('standard')).toContain('under by the sixth day');
    expect(board('long')).toContain('under by the ninth day');
    expect(board('free')).toContain('stopped rising');
    // What the board says must match the day the map takes the place away.
    newGame('sellsword', 'Test', 3, 'long');
    expect(lostDay(game(), locById.chapel)).toBe(9);
    // Every token is well formed, names a real place, and leaves no braces behind at any pace.
    const texts = SCENES.flatMap(x => [x.text, ...(x.also ?? []).map(a => a.text), ...x.choices.flatMap(c => [c.text, ...(c.do ?? []).flatMap(e => ('journal' in e ? [e.journal] : []))])]);
    for (const pace of ['short', 'standard', 'long', 'free'] as const) {
      newGame('sellsword', 'Test', 3, pace);
      for (const text of texts) {
        for (const m of text.matchAll(/\{(\w+)\|/g)) expect(m[1] === 'deadline' || !!locById[m[1]]?.lostFromDay, text).toBe(true);
        expect(tell(game(), text), text).not.toMatch(/[{}#@^]/);
      }
    }
    // No passage states a day or a count of days to come outright.
    const fixed = /\b(by|on|before|until) the \w+ day\b|\bin (a few|two|three|four|five|six|seven|eight|nine) days\b|\b(two|three|four|five|six|seven|eight|nine) days,? (maybe|left|more)\b|within days/i;
    for (const text of texts) expect(text.replace(/\{[^}]*\}/g, ''), text).not.toMatch(fixed);
  });

  it('quests show what is in hand, where, and clear when done', () => {
    setMeta({});
    for (const at of QUEST_PLACES) expect(locById[at], at).toBeTruthy();
    newGame('sellsword', 'Test', 11, 'free');
    const s = game();
    s.player.baseMaxHp = 400; s.player.hp = 400; s.player.might = 12;
    pick('Walk into');
    const names = () => quests(game()).map(q => q.name);
    expect(names()).toEqual(['The Dark Beacon']);
    expect(questsAt(game()).keep?.[0].text).toContain('Serjeant Brann');
    pick('Read the notice board'); pick('Back to the square');
    expect(names()).toEqual(expect.arrayContaining(['The Wolf Bounty', 'The Missing Miller']));
    expect(questsAt(game()).thornwood?.some(g => g.text.includes('Thornwood pack'))).toBe(true);
    // A bounty moves from its target to the Keep once earned, and goes when paid.
    s.flags.bounty_on = true; s.flags.bounty_3_on = true;
    expect(questsAt(game()).thornwood?.some(g => g.text.includes('Grey Alpha'))).toBe(true);
    s.flags.bounty_3_done = true;
    expect(questsAt(game()).keep?.some(g => g.text.includes('Claim your pay'))).toBe(true);
    delete s.flags.bounty_3_on;
    expect(names()).not.toContain('Bounty');
    // A hunt lists every missing piece, then the maker.
    s.flags.hunt_staff = true;
    expect(quests(game()).find(q => q.id === 'hunt_staff')!.goals.map(g => g.at).sort()).toEqual(['mill', 'oak', 'shrine']);
    s.flags.staff_made = true;
    expect(names()).not.toContain('Emberwake');
    s.flags.bounty_paid = true;
    expect(names()).not.toContain('The Wolf Bounty');
  });

  it('generates affixed names', () => {
    newGame('sellsword', 'Test', 1);
    const names = new Set<string>();
    for (let i = 0; i < 200; i++) names.add(itemName(makeItem(game(), 'falchion', 'rare')));
    expect(names.size).toBeGreaterThan(50);
  });

  it('eight gear slots, skills learned on levelling, and skills in a fight', async () => {
    const { actions, act, startCombat } = await import('../src/engine/combat');
    const { equip, learnSkill, learnable } = await import('../src/engine/game');
    const { addToPack, stats, makeItem: mk } = await import('../src/engine/items');
    setMeta({});
    newGame('sellsword', 'Test', 7);
    const s = game(); const p = s.player;
    // Every journey starts in boots, knowing one skill.
    expect(p.feet?.base).toBe('worn_boots');
    expect(p.skills).toEqual(['bash']);
    // A ring and gloves go to their own slots.
    const ring = mk(s, 'garnet_ring'); const gloves = mk(s, 'gauntlets');
    addToPack(p, ring); addToPack(p, gloves);
    const dmg0 = stats(p).mods.dmg ?? 0;
    equip(ring.uid); equip(gloves.uid);
    expect(p.ring?.uid).toBe(ring.uid); expect(p.hands?.uid).toBe(gloves.uid);
    expect(stats(p).mods.dmg).toBe(dmg0 + 2);
    // A level brings a stat and a skill; tier 2 needs the stat at 5.
    p.pendingLevels = 1; p.pendingSkills = 1;
    expect(learnable(p).some(k => k.id === 'second_wind')).toBe(false);
    p.might = 5;
    learnSkill('second_wind');
    expect(p.skills).toContain('second_wind'); expect(p.pendingSkills).toBe(0);
    // In a fight: Shoulder Charge staggers, Second Wind heals once a fight.
    startCombat(s, 'deserter', 'ford', undefined, 0);
    act(s, 'skill:bash');
    expect(s.combat!.es.stagger).toBe(1);
    expect(actions(s).find(a => a.id === 'skill:bash')!.disabled).toMatch(/Ready in/);
    p.hp = 5; act(s, 'skill:second_wind');
    expect(p.hp).toBeGreaterThan(5);
    expect(actions(s).find(a => a.id === 'skill:second_wind')!.disabled).toBe('Used this fight');
  });

  it('armour stops at most half a blow, and enemies grow with your level', async () => {
    const { intent, startCombat } = await import('../src/engine/combat');
    setMeta({});
    newGame('sellsword', 'Test', 8);
    const s = game();
    startCombat(s, 'deserter', 'ford', undefined, 0);
    const lvl1 = s.combat!.emax!;
    s.player.armor = makeItem(s, 'plate_cuirass', 'relic');
    s.player.level = 5;
    startCombat(s, 'deserter', 'ford', undefined, 0);
    expect(s.combat!.emax!).toBeGreaterThan(lvl1);
    // Even relic plate leaves a blow landing.
    s.combat!.moveIx = ENEMIES.find(e => e.id === 'deserter')!.moves.findIndex(m => m.dmg);
    expect(intent(s).effect).toMatch(/You will take [1-9]/);
  });

  it('a choice a little out of reach can be tried on two dice, once a day', async () => {
    const { chanceAtLeast, choose: pickIx, lastRoll: _unused } = await import('../src/engine/game');
    void _unused;
    expect(chanceAtLeast(7)).toBeCloseTo(21 / 36);
    setMeta({});
    newGame('sellsword', 'Test', 11);
    const s = game();
    s.view = 'scene'; s.sceneId = 'thornwood'; s.location = 'thornwood';
    const scene = currentScene()!;
    const shown = shownChoices(s, scene).find(c => c.text.startsWith('Follow the white shape'))!;
    // Finesse 5 needed, a Sellsword has 2: three short, a 1 in 6 chance.
    expect(shown.roll).toMatchObject({ stat: 'finesse', need: 5, have: 2 });
    expect(shown.roll!.chance).toBeCloseTo(6 / 36);
    let tries = 0;
    while (game().sceneId === 'thornwood' && tries++ < 40) {
      const hp = game().player.hp;
      pickIx(shown.index);
      if (game().sceneId !== 'thornwood') break;
      // Failed: it hurts, and it is closed until tomorrow.
      expect(game().player.hp).toBeLessThan(hp);
      expect(shownChoices(game(), scene).find(c => c.index === shown.index)!.locked).toMatch(/tried today/);
      game().time += 3;
    }
    expect(game().sceneId).not.toBe('thornwood');
  });
});

