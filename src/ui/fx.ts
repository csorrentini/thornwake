// Fight feedback: hits land, bars drain, the enemy lunges, the fallen fall.
// The page is rebuilt on every change, so each effect is worked out after a render by comparing
// the fight as it was with the fight as it is. Nothing here changes the rules of the game.
import { enemyById } from '../engine/combat';
import { stats } from '../engine/items';
import type { GameState } from '../engine/types';
import { setAmbience, sfx, type Ambience } from './sound';

/** What each place sounds like. Anywhere not listed is open country: wind. */
const AMBIENCE: Record<string, Ambience> = {
  ford: 'town', keep: 'town', toll: 'town',
  ferry: 'water', mill: 'water', reedwater: 'water', chapel: 'water', sink: 'water',
  thornwood: 'forest', oak: 'forest', farm: 'forest',
  kiln: 'fire', barrow: 'cave',
};
interface Heard { scene: string | null; view: string; loc: string; gold: number; level: number; items: number }
let heard: Heard | null = null;

/** Sounds follow what changed, like the visuals, but play even when motion is reduced. */
function sounds(s: GameState | null, was: Snap | null, cur: Snap | null, hurt: number): void {
  setAmbience(s ? (s.sceneId === 'keep_forge' ? 'fire' : AMBIENCE[s.location] ?? 'wind') : 'wind');
  const now: Heard | null = s ? { scene: s.sceneId, view: s.view, loc: s.location, gold: s.player.gold, level: s.player.level, items: s.player.pack.reduce((n, i) => n + (i.qty ?? 1), 0) } : null;
  const old = heard;
  heard = now;
  if (!s || !now || !old) return;
  if (cur && was && was.enemy === cur.enemy) {
    if (was.ehp > cur.ehp) sfx('hit');
    if (hurt > 0) sfx('hurt');
    else if (hurt < 0) sfx('heal');
    else if (cur.log !== was.log && /glances off your guard/.test(cur.log)) sfx('block');
    return;
  }
  if (was && !cur) { sfx(s.view === 'dead' ? 'death' : s.notes[0]?.startsWith('You defeated') ? 'win' : 'page'); return; }
  if (now.level > old.level) sfx('levelup');
  else if (s.notes.some(n => n.startsWith('Reforged') || n.includes(' gained: '))) sfx('forge');
  else if (now.loc !== old.loc) sfx('travel');
  else if (now.gold > old.gold) sfx('coin');
  else if (now.items > old.items) sfx('item');
  else if (hurt < 0) sfx('heal');
  else if (now.scene !== old.scene || now.view !== old.view) sfx('page');
}

interface Snap { enemy: string; name: string; ehp: number; emax: number; dist: number; log: string }

let prev: Snap | null = null;
let prevHp: { hp: number; max: number } | null = null;
let busy = false;
let lastBanner: { html: string; cls: string; rect: DOMRect } | null = null;

const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch { /* not supported: fine */ } };
const banner = () => document.querySelector<HTMLElement>('.banner.danger');
/** The enemy's picture: the painted figure if there is one, else the whole drawn banner. */
const figure = () => document.querySelector<HTMLElement>('.banner.danger .figimg') ?? document.querySelector<HTMLElement>('.banner.danger .art');
const DIST_SCALE = ['1.14', '1', '0.8'];

/** Restart a one-shot animation class on an element. */
function play(el: Element | null, cls: string, ms: number): void {
  if (!el) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}

function floatText(host: Element | null, text: string, cls: string): void {
  if (!host) return;
  const n = document.createElement('div');
  n.className = `fx-num ${cls}`;
  n.textContent = text;
  host.append(n);
  setTimeout(() => n.remove(), 1100);
}

function screenPulse(cls: string, ms: number): void {
  const v = document.createElement('div');
  v.className = `fx-screen ${cls}`;
  document.body.append(v);
  setTimeout(() => v.remove(), ms);
}

/** Slide a health bar from its old value to its new one, leaving a pale sliver that shows the size of the hit. */
function drain(bar: HTMLElement | null, from: number, to: number): void {
  const fill = bar?.firstElementChild as HTMLElement | null;
  if (!bar || !fill || from === to) return;
  fill.style.transition = 'none';
  fill.style.width = `${from}%`;
  if (to < from) {
    const ghost = document.createElement('i');
    ghost.className = 'ghost';
    ghost.style.left = `${to}%`;
    ghost.style.width = `${from - to}%`;
    bar.append(ghost);
    setTimeout(() => ghost.remove(), 900);
  }
  void fill.offsetWidth;
  fill.style.transition = '';
  fill.style.width = `${to}%`;
}

/** True while the enemy's lunge is playing: taps are ignored so nothing double-fires. */
export const fxBusy = () => busy;

/** The enemy's turn gets a beat of its own: its figure lunges, then the blow lands. */
export function endTurnBeat(run: () => void): void {
  const fig = figure();
  if (calm() || !fig) { run(); return; }
  busy = true;
  sfx('lunge');
  play(fig, 'fx-lunge', 360);
  setTimeout(() => { busy = false; run(); }, 300);
}

/** Call after every render. */
export function afterRender(s: GameState | null): void {
  const c = s && s.view === 'combat' ? s.combat : null;
  const e = c ? enemyById[c.enemy] : null;
  const cur: Snap | null = c && e ? { enemy: c.enemy, name: e.name, ehp: c.ehp, emax: e.hp, dist: c.dist, log: c.log.join('|') } : null;
  const was = prev;
  prev = cur;

  const hp = s ? { hp: s.player.hp, max: stats(s.player).maxHp } : null;
  const hadHp = prevHp;
  prevHp = hp;
  const quiet = calm();
  sounds(s, was, cur, hadHp && hp ? hadHp.hp - hp.hp : 0);

  // Your own health bar slides wherever you are: fights, rest, potions.
  if (hp && hadHp && !quiet) drain(document.querySelector<HTMLElement>('.hud .bar'), (hadHp.hp / hadHp.max) * 100, (hp.hp / hp.max) * 100);

  // Outside a fight the figures stand at their normal size.
  if (!cur) document.querySelectorAll<HTMLElement>('.banner .figimg').forEach(f => { f.style.scale = ''; f.style.transition = ''; });

  if (cur) {
    const b = banner();
    const fig = figure();
    if (b) lastBanner = { html: b.innerHTML, cls: b.className, rect: b.getBoundingClientRect() };
    const painted = fig?.classList.contains('figimg') ? fig : null;
    const sameFight = !!was && was.enemy === cur.enemy;

    // Distance you can see: close enemies loom, far ones stand back.
    if (painted) {
      if (sameFight && was!.dist !== cur.dist && !quiet) {
        painted.style.transition = 'none';
        painted.style.scale = DIST_SCALE[was!.dist];
        void painted.offsetWidth;
        painted.style.transition = 'scale 0.45s ease';
      }
      painted.style.scale = DIST_SCALE[cur.dist];
    }
    if (quiet) return;

    if (!sameFight) { play(fig, 'fx-enter', 500); return; }

    drain(document.querySelector<HTMLElement>('.bar.enemy'), (was!.ehp / was!.emax) * 100, (cur.ehp / cur.emax) * 100);

    const dealt = was!.ehp - cur.ehp;
    if (dealt > 0) {
      play(fig, 'fx-hit', 420);
      floatText(b, `−${dealt}`, 'on-foe');
      buzz(18);
    } else if (dealt < 0) floatText(b, `+${-dealt}`, 'heal on-foe');

    const hurt = hadHp && hp ? hadHp.hp - hp.hp : 0;
    const hud = document.querySelector('.hud');
    if (hurt > 0) {
      play(b, 'fx-shake', 420);
      screenPulse('hurt', 520);
      floatText(hud, `−${hurt}`, 'on-me');
      buzz(hurt >= 8 ? [45, 40, 45] : 45);
    } else if (hurt < 0) floatText(hud, `+${-hurt}`, 'heal on-me');
    else if (cur.log !== was!.log && /glances off your guard/.test(cur.log)) {
      screenPulse('blocked', 420);
      floatText(hud, 'Blocked', 'blocked on-me');
      buzz(12);
    }
    return;
  }

  // The fight has just ended.
  if (was && s && !quiet) {
    if (s.view === 'dead') {
      play(document.getElementById('app'), 'fx-death', 1600);
      screenPulse('hurt long', 1500);
      buzz([60, 60, 120]);
    } else if (s.notes[0]?.startsWith('You defeated') && lastBanner) fall(lastBanner, was.name);
  }
  if (!cur) lastBanner = null;
}

/** The beaten enemy sinks and fades where it stood, over the top of whatever comes next. */
function fall(last: { html: string; cls: string; rect: DOMRect }, name: string): void {
  const wrap = document.createElement('div');
  wrap.className = 'fx-fall';
  wrap.style.cssText = `left:${last.rect.left}px;top:${last.rect.top}px;width:${last.rect.width}px;height:${last.rect.height}px`;
  const copy = document.createElement('div');
  copy.className = last.cls;
  copy.style.margin = '0';
  copy.style.height = '100%';
  copy.innerHTML = last.html;
  copy.querySelectorAll('.expand, .fx-num').forEach(n => n.remove());
  copy.querySelectorAll('img').forEach(i => i.classList.remove('loading', 'fx-hit', 'fx-lunge'));
  const h2 = copy.querySelector('h2');
  if (h2) h2.textContent = `${name} falls`;
  wrap.append(copy);
  document.body.append(wrap);
  setTimeout(() => wrap.remove(), 1500);
}
