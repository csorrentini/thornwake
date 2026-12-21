import { SHOPS } from '../content/items';
import { LOCATIONS } from '../content/world';
import { ONCE, SKILLS, TIER_NEED, skillById, type Skill } from '../content/skills';
import { DIST_NAMES, type ActionInfo, actions, baseAttack, currentMove, enemyById, intent, weaponOf } from '../engine/combat';
import {
  ENDINGS, FACTION_NAMES, ORIGINS, SECRETS,
  buy, camp, check, choose, combatAct, currentScene, dayOf, drop, enterLocation, equip, game, getMeta, getSnapshots,
  daysAllowed, hasGame, hasSave, isLost, lastDay, leaveShop, lostDay, tell, levelUp, loadSave, locById, locVisible, newGame, quitToTitle, rewind, routes,
  sell, type ShownChoice, shownChoices, lastRoll, takeGains, learnSkill, learnable, takePick, timeLabel, travel, unequip, useFromPack, visibleEdges, watchesLeft, xpForNext,
} from '../engine/game';
import { BASES } from '../content/items';
import { baseById, buyPrice, cap, countOf, itemLines, itemName, sellPrice, stats } from '../engine/items';
import { PACES, WATCHES_PER_DAY, GEAR_SLOTS, SLOT_NAMES, isGearSlot, type GearSlot, type Choice, type Faction, type GameState, type Item, type ModKey, type Origin, type Pace, type Player, type Scene, type Stat } from '../engine/types';
import { figureKeys, figureOnly, placeKeys, sceneArt } from './art';
import { quests, questsAt } from '../engine/quests';
import { afterRender, endTurnBeat, fxBusy } from './fx';
import { sfx, soundOn, toggleSound } from './sound';

// ---- Tiny DOM helpers -----------------------------------------------------------

type Kid = Node | string | number | null | undefined | false | Kid[];
function build(el: Element, attrs: Record<string, unknown> | null, kids: Kid[]): void {
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === false || v == null) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') el.setAttribute('class', String(v));
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  const add = (kid: Kid) => {
    if (Array.isArray(kid)) kid.forEach(add);
    else if (kid !== null && kid !== undefined && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
  };
  kids.forEach(add);
}
function h(tag: string, attrs: Record<string, unknown> | null = null, ...kids: Kid[]): HTMLElement {
  const el = document.createElement(tag);
  build(el, attrs, kids);
  return el;
}
function svg(tag: string, attrs: Record<string, unknown> | null = null, ...kids: Kid[]): SVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  build(el, attrs, kids);
  return el;
}
const btn = (label: Kid, onclick: () => void, cls = '', disabled = false) =>
  h('button', { class: `btn ${cls}`, onclick, disabled }, label);
const prose = (text: string, cls = '') => h('div', { class: `prose ${cls}` }, text.split('\n\n').map(p => h('p', null, p)));
const orn = () => h('div', { class: 'orn' }, h('span', null, '❖'));
// Painted art is optional. Drop image files into src/assets/art/ and they replace the drawn art:
//   place-<locationId>   background for a location            (e.g. place-ford.webp)
//   figure-<figureKey>   a character or enemy, transparent    (e.g. figure-wolf_pack.png)
//   scene-<sceneId>      whole banner for one scene           (e.g. scene-thornwood_stag.webp)
//   ending-<endingId>    whole banner for an ending           (e.g. ending-relit.webp)
//   title                the title screen
// focus.json in the same folder may give a crop focus per image, e.g. { "place-ford": "50% 35%" }.
const ART: Record<string, string> = {};
for (const [path, url] of Object.entries(import.meta.glob('../assets/art/*.{webp,png,jpg,jpeg,avif}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>)) {
  ART[path.split('/').pop()!.replace(/\.\w+$/, '')] = url;
}
const FOCUS = (Object.values(import.meta.glob('../assets/art/focus.json', { eager: true, import: 'default' }))[0] ?? {}) as Record<string, string>;
/** Every painted image, so the whole set can be kept for offline play. */
export const artUrls = () => Object.values(ART);

// Images are reused between renders (the page is rebuilt on every change) so they never flicker,
// and fade in only the first time they load.
const loadedUrls = new Set<string>();
const figRatio = new Map<string, number>();
const imgPool = new Map<string, HTMLImageElement>();
function pic(url: string, cls: string, slot: string): HTMLImageElement {
  const key = `${slot}|${cls}|${url}`;
  let el = imgPool.get(key);
  if (!el) {
    el = h('img', { class: cls, src: url, alt: '', decoding: 'async', draggable: 'false' }) as HTMLImageElement;
    const img = el;
    if (!loadedUrls.has(url)) {
      img.classList.add('loading');
      img.addEventListener('load', () => {
        loadedUrls.add(url);
        img.classList.remove('loading');
        if (cls === 'figimg') {
          figRatio.set(url, img.naturalWidth / img.naturalHeight);
          const host = img.closest<HTMLElement>('.banner, .thumb');
          host?.style.setProperty('--figr', String(figRatio.get(url)));
          host?.classList.toggle('wide', figRatio.get(url)! > 1.8);
        }
      }, { once: true });
    }
    imgPool.set(key, el);
  }
  return el;
}

/** Where each figure is usually met: used by the codex and the gallery. */
const FIGURE_HOME: Record<string, string> = {
  lone_wolf: 'thornwood', wolf_pack: 'thornwood', stag: 'thornwood', kate: 'thornwood',
  deserter: 'mill', hand_enforcer: 'quarry', deserter_captain: 'tower', toll_keeper: 'toll', serjeant: 'keep',
  reed_champion: 'reedwater', ioweth: 'reedwater', wenna: 'reedwater', hand_knife: 'beacon',
  marrin: 'ford', innkeeper: 'ford', soldier: 'ford', nan: 'oak', osk: 'ferry', river_wretch: 'ferry',
  pell: 'downs', pilgrim: 'shrine', marn: 'farm', night_wretches: 'farm', maren: 'barrow', barrow_guardian: 'barrow',
  grey_alpha: 'thornwood', pall_reaver: 'downs', collector: 'toll', drowned_host: 'ferry',
  fog_wretch: 'sink', bog_wight: 'sink', drowned_priest: 'chapel', pall_shade: 'stair', ember_wisp: 'kiln', hanged_man: 'gallows',
};

/** A foe's picture: its own painting if there is one, else the creature it borrows from. */
const foeFigure = (e: { id: string; art?: string }) => (ART[`figure-${e.id}`] ? e.id : e.art ?? e.id);

interface ArtOpts { lost?: boolean; danger?: boolean; figure?: string; full?: string; slot?: string }
interface Painted { bg?: string; fig?: string }
/** The picture layers for a place, with an optional figure. Painted files win over drawings. */
function artLayers(key: string, opts: ArtOpts, host: HTMLElement): Painted {
  const slot = opts.slot ?? 'main';
  const fullKey = opts.full && ART[opts.full] ? opts.full : undefined;
  const bgKey = fullKey ?? (ART[`place-${key}`] ? `place-${key}` : undefined);
  const figUrl = !fullKey && opts.figure ? ART[`figure-${opts.figure}`] : undefined;
  const drawFigure = !fullKey && !figUrl ? opts.figure : undefined;
  if (bgKey) {
    const img = pic(ART[bgKey], 'art photo', slot);
    img.style.objectPosition = FOCUS[bgKey] ?? '';
    host.append(img);
    // With a painted background, a drawn figure still needs its own layer.
    if (drawFigure) host.append(figureOnly(drawFigure, !!opts.danger));
  } else host.append(sceneArt(key, { lost: opts.lost, danger: opts.danger, figure: drawFigure }));
  if (figUrl) {
    host.append(pic(figUrl, 'figimg', slot));
    host.classList.add('painted-fig');
    if (figRatio.has(figUrl)) { host.style.setProperty('--figr', String(figRatio.get(figUrl))); host.classList.toggle('wide', figRatio.get(figUrl)! > 1.8); }
  }
  return { bg: bgKey ? ART[bgKey] : undefined, fig: figUrl };
}

interface BannerOpts extends ArtOpts { sub?: string; tall?: boolean; time?: number; cls?: string }
function banner(key: string, title: string, opts: BannerOpts = {}): HTMLElement {
  const watch = opts.time === undefined ? '' : `t-${opts.time % WATCHES_PER_DAY}`;
  const el = h('div', { class: `banner ${opts.cls ?? ''} ${opts.tall ? 'tall' : ''} ${opts.danger ? 'danger' : ''} ${opts.lost ? 'lost' : ''} ${opts.figure ? `hasfig fig-${opts.figure}` : ''} ${watch}` });
  // The Pall thickens a little every day.
  if (opts.time !== undefined) {
    // How far the fog has come: with no deadline it sits at a steady low haze.
    const end = hasGame() ? lastDay(game()) : Infinity;
    el.style.setProperty('--pall', String(end === Infinity ? 0.2 : Math.min(1, (dayOf(opts.time) - 1) / (end - 1))));
  }
  const painted = artLayers(key, opts, el);
  el.append(h('div', { class: 'atmo' }));
  el.append(h('div', { class: 'banner-text' }, opts.sub && h('div', { class: 'kicker' }, opts.sub), h('h2', null, title)));
  if (painted.bg) {
    el.append(h('button', { class: 'expand', 'aria-label': `View the full illustration: ${title}`, onclick: () => { ui.lightbox = { ...painted, title }; render(); } },
      h('span', { 'aria-hidden': 'true' }, '⤢')));
  }
  return el;
}

/** A small picture for the codex. Unknown entries stay dark. */
function thumb(place: string, label: string, known: boolean, figure?: string, sub?: string): HTMLElement {
  if (!known) return h('div', { class: 'thumb unknown' }, h('div', { class: 'thumb-art' }, h('span', null, '?')), h('div', { class: 'thumb-label' }, label));
  const art = h('div', { class: 'thumb-art' });
  const el = h('div', { class: 'thumb' }, art, h('div', { class: 'thumb-label' }, label, sub && h('span', null, sub)));
  artLayers(place, { figure, slot: `thumb-${figure ?? ''}` }, art);
  return el;
}

function lightboxOverlay(): HTMLElement {
  const lb = ui.lightbox!;
  const close = () => { ui.lightbox = null; render(); };
  return h('div', { class: 'overlay lightbox', role: 'dialog', 'aria-label': lb.title, onclick: close },
    lb.bg && pic(lb.bg, 'lb-img', 'lightbox'),
    lb.fig && pic(lb.fig, 'lb-fig', 'lightbox'),
    h('div', { class: 'lb-caption' }, lb.title),
    h('button', { class: 'btn tiny', autofocus: true, onclick: close }, 'Close'));
}

const SCENE_FIGURES: Record<string, string> = {
  ford_hand: 'marrin', ford_ledger: 'marrin', ford_sell: 'marrin', ford_blackmail: 'marrin',
  ford_inn: 'innkeeper', ford_rumors: 'innkeeper', ford_brakka: 'soldier',
  mill_inside: 'deserter', mill_talk: 'deserter',
  shrine_pilgrim: 'pilgrim', shrine_blessing: 'pilgrim',
  thornwood_camp: 'kate', thornwood_camp_stag: 'kate', thornwood_stag: 'stag', thornwood_stag_spared: 'stag',
  oak: 'nan', oak_pall: 'nan', oak_truth: 'nan', oak_lamp: 'nan',
  quarry_guard: 'hand_enforcer',
  reed_elder: 'ioweth', reed_truth: 'ioweth', reed_bond: 'ioweth', reed_wenna: 'wenna',
  chapel_crypt: 'drowned_priest', chapel_rite: 'drowned_priest',
  keep_serjeant: 'serjeant', keep_oath: 'serjeant', keep_view: 'serjeant', keep_ledger: 'serjeant', keep_pardon: 'serjeant',
  downs_pell: 'pell', barrow_pass: 'barrow_guardian',
  barrow_vault: 'maren', barrow_page: 'maren', barrow_heart: 'maren',
  ambush_wolf: 'lone_wolf', ambush_fog: 'fog_wretch',
  ferry_osk: 'osk', ferry_talk: 'osk', ferry_weir: 'river_wretch',
  farm_buy: 'marn', farm_cured: 'marn', farm_night_won: 'marn', farm_night: 'night_wretches',
  kiln_ysa: 'pell', kiln_wisp: 'ember_wisp', kiln_caught: 'ember_wisp', kiln_joined: 'ember_wisp',
  tower_parley: 'deserter_captain', tower_talk: 'deserter_captain', tower_pardon: 'deserter_captain',
  gallows_talk: 'hanged_man', gallows_factor: 'hanged_man', gallows_dunmore: 'hanged_man',
  toll_inside: 'toll_keeper',
};
function sceneFigure(s: GameState, id: string): string | undefined {
  const f = s.flags;
  if (id === 'stair' && !f.stair_clear) return 'pall_shade';
  if (id === 'barrow' && !f.guardian_down) return 'barrow_guardian';
  if (id === 'quarry' && !f.quarry_open) return 'hand_enforcer';
  if (id === 'toll' && !f.toll_open) return 'toll_keeper';
  if (id === 'gallows' && !f.gallows_done) return 'hanged_man';
  if (id === 'tower' && !f.tower_done) return 'deserter_captain';
  if (id === 'beacon_relight' || id === 'beacon_unbind' || id === 'beacon_keeper') {
    if (f.hand_contract) return 'hand_knife';
    if (f.mire_bond && id !== 'beacon_unbind') return 'reed_champion';
    if (f.warden_oath && id !== 'beacon_relight') return 'serjeant';
    return undefined;
  }
  return SCENE_FIGURES[id];
}

const ICONS: Record<string, string> = {
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M9 8h6"/>',
  rewind: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 7v5l3 2"/>',
  star: '<path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.4l6-.8z"/>',
  door: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>',
};
function icon(name: string): SVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 24 24');
  el.setAttribute('class', 'icon');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = ICONS[name];
  return el;
}

// ---- UI-only state --------------------------------------------------------------

type Panel = 'pack' | 'journal' | 'rewind' | 'codex' | null;
const ui = { lightbox: null as (Painted & { title: string }) | null, panel: null as Panel, creating: false, origin: 'sellsword' as Origin, pace: 'standard' as Pace, name: '', confirmRewind: -1, lastKey: '' };
const setPanel = (p: Panel) => { ui.panel = p; ui.confirmRewind = -1; render(); };

/** Slots for whole-banner pictures that are worth painting. */
const KEY_SCENES: [string, string][] = [
  ['title', 'Title screen'],
  ...Object.entries(ENDINGS).map(([id, e]) => [`ending-${id}`, `Ending: ${e.title}`] as [string, string]),
  ['scene-thornwood_stag', 'The white stag'], ['scene-barrow_vault', 'Maren Vosk in the Deep Barrow'], ['scene-beacon', 'The Beacon, at the choice'],
  ['scene-farm_night', 'The night at Witherfield'], ['scene-kiln_wisp', 'The Ember-Wisp in the kiln'],
];

/** Art review page: open the game with #art on the end of the address. */
function gallery(): HTMLElement {
  // Drawn figures, plus any painted-only ones that have no drawn stand-in.
  const drawn = figureKeys();
  const figures = [...drawn, ...Object.keys(ART).filter(k => k.startsWith('figure-')).map(k => k.slice(7)).filter(k => !drawn.includes(k))];
  const places = placeKeys();
  const have = (keys: string[]) => keys.filter(k => ART[k]).length;
  const badge = (key: string) => h('span', { class: `tag ${ART[key] ? 'ok' : 'no'}` }, ART[key] ? 'painted' : 'placeholder');
  const crops = (place: string, title: string, figure?: string, danger = false) => [
    h('div', { class: 'croplabel' }, 'Phone'),
    banner(place, title, { figure, danger, cls: 'crop phone', slot: `g-phone-${figure ?? ''}` }),
    h('div', { class: 'croplabel' }, 'Desktop'),
    banner(place, title, { figure, danger, cls: 'crop desk', slot: `g-desk-${figure ?? ''}` }),
  ];
  const figName = (k: string) => enemyById[k]?.name ?? cap(k.replace(/_/g, ' '));
  return h('div', { class: 'gallery' },
    h('h2', null, 'Art gallery'),
    h('p', { class: 'muted' }, `Painted so far: ${have(places.map(k => `place-${k}`))} of ${places.length} places, ${have(figures.map(k => `figure-${k}`))} of ${figures.length} figures, ${have(KEY_SCENES.map(([k]) => k))} of ${KEY_SCENES.length} key scenes. Each picture is shown as the game crops it. Tap a painted picture to see it whole.`),
    h('h3', null, 'Figures, each where you meet them'),
    figures.map(k => h('div', { class: 'gcard' },
      h('div', { class: 'ghead' }, h('code', null, `figure-${k}`), badge(`figure-${k}`), h('span', { class: 'muted small' }, `at place-${FIGURE_HOME[k] ?? 'road'}`)),
      crops(FIGURE_HOME[k] ?? 'road', figName(k), k, !!enemyById[k]))),
    h('h3', null, 'Places'),
    places.map(k => h('div', { class: 'gcard' },
      h('div', { class: 'ghead' }, h('code', null, `place-${k}`), badge(`place-${k}`)),
      crops(k, locById[k]?.name ?? 'The road'))),
    h('h3', null, 'Key scenes (optional whole-banner pictures)'),
    KEY_SCENES.map(([k, name]) => h('div', { class: 'gcard' },
      h('div', { class: 'ghead' }, h('code', null, k), badge(k), h('span', { class: 'muted small' }, name)),
      ART[k] ? banner('beacon', name, { full: k, cls: 'crop desk', slot: 'g-key' }) : null)),
  );
}

export function render(): void {
  const root = document.getElementById('app')!;
  if (location.hash === '#art') { root.replaceChildren(...flat([gallery(), ui.lightbox ? lightboxOverlay() : null])); return; }
  const kids: Kid[] = [];
  if (!hasGame()) kids.push(titleView());
  else {
    const s = game();
    kids.push(hud(s));
    if (s.view === 'scene') kids.push(sceneView(s));
    else if (s.view === 'map') kids.push(mapView(s));
    else if (s.view === 'combat') kids.push(combatView(s));
    else if (s.view === 'shop') kids.push(shopView(s));
    else if (s.view === 'dead') kids.push(deadView());
    else if (s.view === 'ending') kids.push(endingView(s));
    if (s.view !== 'combat') { kids.push(bottomNav(s)); fight.tray = false; fight.log = false; fight.hint = ''; }
    if (s.pendingPick) kids.push(pickOverlay(s));
    if (s.view !== 'combat') {
      const found = takeGains().filter(i => isGearItem(i) || i.rarity === 'unique');
      if (found.length) { moment.reveal.push(...found); moment.played = false; }
    }
    if (lastRoll && lastRoll.id !== moment.rollSeen) { moment.rollSeen = lastRoll.id; moment.rollEl = diceOverlay(lastRoll); }
    const key = `${s.view}:${s.sceneId}:${s.location}`;
    if (key !== ui.lastKey) { ui.lastKey = key; window.scrollTo(0, 0); }
  }
  if (ui.panel) kids.push(panelOverlay());
  if (hasGame() && (ui.panel === 'pack' || game().view === 'shop')) kids.push(detailSheet(game()));
  else inv.sel = null;
  if (hasGame() && moment.rollEl) kids.push(moment.rollEl);
  else if (hasGame() && moment.reveal.length) kids.push(revealOverlay(game()));
  if (ui.lightbox) kids.push(lightboxOverlay());
  root.classList.toggle('in-fight', hasGame() && game().view === 'combat');
  root.replaceChildren(...flat(kids));
  fitFight();
  centerMap();
  afterRender(hasGame() ? game() : null);
}
/** In a fight the picture takes whatever height is left, so the whole fight fits above the action bar. */
function fitFight(): void {
  const pic = document.querySelector<HTMLElement>('.fight .banner.fightpic');
  const bar = document.querySelector<HTMLElement>('.fightbar');
  const root = document.getElementById('app')!;
  if (!pic || !bar) { root.style.paddingBottom = ''; return; }
  // Leave exactly the action bar's height free at the foot of the page.
  root.style.paddingBottom = `${Math.ceil(bar.getBoundingClientRect().height) + 8}px`;
  pic.style.height = '';
  const spare = bar.getBoundingClientRect().top - (document.querySelector<HTMLElement>('.fight')!.getBoundingClientRect().bottom + window.scrollY) - 10;
  const h = Math.round(Math.max(140, Math.min(380, pic.getBoundingClientRect().height + spare)));
  pic.style.height = `${h}px`;
}
window.addEventListener('resize', () => fitFight());

/** On a narrow screen the map scrolls sideways; start it centred on where you are. */
function centerMap(): void {
  const wrap = document.querySelector<HTMLElement>('.mapwrap');
  const here = document.querySelector<SVGGraphicsElement>('.map-node.here circle');
  if (!wrap || !here || wrap.scrollWidth <= wrap.clientWidth) return;
  const w = wrap.getBoundingClientRect(), n = here.getBoundingClientRect();
  wrap.scrollLeft += n.left + n.width / 2 - (w.left + w.width / 2);
}
function flat(kids: Kid[]): Node[] {
  const out: Node[] = [];
  const add = (k: Kid) => { if (Array.isArray(k)) k.forEach(add); else if (k instanceof Node) out.push(k); };
  kids.forEach(add);
  return out;
}

// ---- Title ----------------------------------------------------------------------

function titleView(): HTMLElement {
  const meta = getMeta();
  const box = h('div', null,
    h('div', { class: 'title' },
      ART.title ? pic(ART.title, 'art photo', 'title') : sceneArt('stair'),
      h('div', { class: 'title-text' },
        h('h1', null, 'Thornwake'),
        h('div', { class: 'orn' }, h('span', null, '❖')),
        h('p', null, 'A dark beacon, a rising fog, and not long to decide what the light was for.'),
      ),
    ),
  );
  if (!ui.creating) {
    box.append(h('div', { class: 'menu' },
      hasSave() && btn('Continue your journey', () => { loadSave(); }, 'primary'),
      btn(hasSave() ? 'Begin a new journey (replaces the saved one)' : 'Begin a new journey', () => { ui.creating = true; render(); }, hasSave() ? '' : 'primary'),
      btn(`Codex: ${meta.endings.length} of ${Object.keys(ENDINGS).length} endings found`, () => setPanel('codex'), 'ghost'),
      btn(soundOn() ? 'Sound: on' : 'Sound: off', () => { toggleSound(); render(); }, 'ghost'),
      h('div', { class: 'muted small', style: 'margin-top:14px;text-align:center;opacity:.6' }, `Version ${__BUILD__}`),
    ));
    if (meta.echoes.length) {
      box.append(h('p', { class: 'echoline', style: 'text-align:center' }, `✦ You carry ${meta.echoes.length} echo${meta.echoes.length > 1 ? 'es' : ''} from past lives. New choices will be open to you.`));
    }
    return box;
  }
  box.append(
    h('h3', null, 'Who were you, before the valley?'),
    h('div', { class: 'origins' }, (Object.keys(ORIGINS) as Origin[]).map(id => {
      const o = ORIGINS[id];
      return h('button', { class: `origin ${ui.origin === id ? 'sel' : ''}`, onclick: () => { ui.origin = id; render(); } },
        h('h3', null, o.name),
        h('div', { class: 'muted' }, o.blurb),
        h('div', { class: 'small' }, o.detail),
        h('div', { class: 'small muted' }, `Might ${o.stats.might} · Finesse ${o.stats.finesse} · Wits ${o.stats.wits}`),
        h('div', { class: 'small muted' }, `Starts with ${baseById[o.weapon].name}, ${baseById[o.armor].name}, ${o.gold} gold`),
        meta.origins.includes(id) && h('div', { class: 'played' }, '✓ You have finished a journey this way'),
      );
    })),
    h('h3', null, 'How long does the valley have?'),
    h('div', { class: 'origins paces' }, (Object.keys(PACES) as Pace[]).map(id => {
      const pc = PACES[id];
      return h('button', { class: `origin ${ui.pace === id ? 'sel' : ''}`, onclick: () => { ui.pace = id; render(); } },
        h('h3', null, pc.name),
        h('div', { class: 'small' }, pc.blurb),
      );
    })),
    h('input', { type: 'text', placeholder: 'Your name', value: ui.name, maxlength: 24, oninput: (e: Event) => { ui.name = (e.target as HTMLInputElement).value; } }),
    h('div', { class: 'row', style: 'margin-top:14px' },
      btn('Take the road in', () => { ui.creating = false; newGame(ui.origin, ui.name, Date.now(), ui.pace); }, 'primary'),
      btn('Back', () => { ui.creating = false; render(); }, 'ghost'),
    ),
  );
  return box;
}

// ---- Header ---------------------------------------------------------------------

function hud(s: GameState): HTMLElement {
  const p = s.player;
  const st = stats(p);
  const left = watchesLeft(s);
  const days = daysAllowed(s);
  // One mark per watch on short journeys; one per day on long ones, so the bar stays readable.
  const byDay = days !== null && days > 14;
  const marks = days === null ? 0 : byDay ? days : days * WATCHES_PER_DAY;
  const at = byDay ? dayOf(s.time) - 1 : s.time;
  return h('div', { class: 'hud' },
    h('div', { class: 'hud-row' },
      h('div', { class: 'who' }, p.name, h('span', null, `${ORIGINS[p.origin].name} · level ${p.level}`)),
      h('div', { class: 'vital', title: 'Health' },
        icon('heart'),
        h('div', { class: 'bar' }, h('div', { style: `width:${Math.max(0, (p.hp / st.maxHp) * 100)}%` })),
        h('b', null, `${p.hp}/${st.maxHp}`)),
      h('div', { class: 'coin', title: 'Gold' }, icon('coin'), h('b', null, p.gold)),
      h('button', { class: 'soundbtn', title: soundOn() ? 'Sound is on' : 'Sound is off', 'aria-label': soundOn() ? 'Turn sound off' : 'Turn sound on', onclick: () => { toggleSound(); render(); } }, icon(soundOn() ? 'sound' : 'mute')),
    ),
    !s.ending && h('div', { class: `doom ${left <= 6 ? 'near' : ''}`, title: days === null ? 'No deadline: the fog waits.' : `Each mark is one ${byDay ? 'day' : 'watch'}. When they run out, the Pall takes the valley.` },
      h('span', { class: 'when' }, timeLabel(s.time)),
      h('div', { class: `track ${byDay ? 'days' : ''}` }, Array.from({ length: marks }, (_, i) =>
        h('i', { class: i < at ? 'gone' : i === at ? 'now' : '' }))),
      h('span', { class: 'left' }, days === null ? 'No deadline' : left > 0 ? `${left} watch${left === 1 ? '' : 'es'} left` : 'The Pall is here'),
    ),
  );
}

function bottomNav(s: GameState): HTMLElement {
  const item = (ic: string, label: string, fn: () => void, dot = false) =>
    h('button', { class: 'navbtn', onclick: fn }, icon(ic), h('span', null, label), dot && h('em', null));
  return h('nav', { class: 'bottomnav' },
    item('person', 'Character', () => setPanel('pack'), s.player.pendingLevels > 0),
    item('book', 'Journal', () => setPanel('journal')),
    item('rewind', 'Rewind', () => setPanel('rewind')),
    item('star', 'Codex', () => setPanel('codex')),
    item('door', 'Quit', () => quitToTitle()),
  );
}

function notesBox(s: GameState): Kid {
  return s.notes.length ? h('div', { class: 'notes' }, s.notes.map(n => h('div', null, n))) : null;
}

const STAT_HELP: Record<Stat, string> = {
  might: 'Heavier blows with swords, axes, spears and maces. +2 health.',
  finesse: 'Better with bows, daggers and rapiers. Opens quiet ways in.',
  wits: 'Stronger staves. Opens lore, riddles and talk.',
};
function levelUpBox(s: GameState, inPanel = false): Kid {
  const p = s.player;
  const skillsDue = p.pendingSkills ?? 0;
  if (p.pendingLevels <= 0 && skillsDue <= 0) return null;
  if (p.pendingLevels > 0) {
    return h('div', { class: 'levelup' },
      h('div', null, h('b', null, 'You have grown.'), ' First, choose what to strengthen:'),
      h('div', { class: 'row', style: 'margin-top:8px' }, (['might', 'finesse', 'wits'] as Stat[]).map(k =>
        h('button', { class: 'btn', title: STAT_HELP[k], onclick: () => levelUp(k) }, `+1 ${cap(k)}`, h('div', { class: 'small muted' }, STAT_HELP[k])))),
    );
  }
  if (!learnable(p).length) return null;
  if (inPanel) return h('div', { class: 'levelup' }, h('b', null, skillsDue > 1 ? `Learn ${skillsDue} skills.` : 'Learn a skill.'), ' Tap a glowing skill in the tree below.');
  return h('div', { class: 'levelup row spread' },
    h('div', null, h('b', null, skillsDue > 1 ? `${skillsDue} skills to learn.` : 'A skill to learn.')),
    btn('Open the skill tree', () => setPanel('pack'), 'primary tiny'));
}

const tree = { sel: null as string | null };
/** Three branches, three tiers each: what you know is lit, what you could learn glows. */
function skillTree(s: GameState): Kid {
  const p = s.player;
  const st = stats(p);
  const can = new Set(learnable(p).map(k => k.id));
  const due = (p.pendingSkills ?? 0) > 0;
  const sel = tree.sel ? skillById[tree.sel] : null;
  const node = (k: Skill) => {
    const known = !!p.skills?.includes(k.id);
    const state = known ? 'known' : can.has(k.id) ? (due ? 'open' : 'ready') : 'locked';
    return h('button', { class: `snode ${state} ${tree.sel === k.id ? 'sel' : ''}`, onclick: () => { tree.sel = tree.sel === k.id ? null : k.id; render(); } },
      h('span', { class: 'snode-kind' }, k.ap != null ? '✦' : '●'), h('span', { class: 'snode-name' }, k.name));
  };
  const known = !!sel && !!p.skills?.includes(sel.id);
  return [
    h('h3', null, 'Skills'),
    h('div', { class: 'stree' }, (['might', 'finesse', 'wits'] as Stat[]).map(stat =>
      h('div', { class: `scol st-${stat}` },
        h('div', { class: 'scol-head' }, cap(stat), h('b', null, st[stat])),
        ([1, 2, 3] as const).map(tier => h('div', { class: `stier ${st[stat] >= TIER_NEED[tier] ? 'reached' : ''}` },
          h('span', { class: 'stier-need' }, `${TIER_NEED[tier]}+`),
          SKILLS.filter(k => k.stat === stat && k.tier === tier).map(node)))))),
    sel ? h('div', { class: `sdetail st-${sel.stat}` },
      h('div', { class: 'sk-top' }, h('b', null, sel.name), h('span', { class: 'sk-tag' }, `${cap(sel.stat)} ${'I'.repeat(sel.tier)} · ${sel.ap != null ? `${sel.ap} AP${sel.cd === ONCE ? ', once a fight' : sel.cd ? `, every ${sel.cd + 1} turns` : ''}` : 'always on'}`)),
      h('div', { class: 'sk-desc' }, sel.desc),
      known ? h('div', { class: 'small', style: 'color:var(--good)' }, 'Learned.')
        : can.has(sel.id) ? (due ? btn(`Learn ${sel.name}`, () => { learnSkill(sel.id); tree.sel = null; }, 'primary') : h('div', { class: 'small muted' }, 'You can learn this at your next level.'))
        : h('div', { class: 'small muted' }, `Needs ${cap(sel.stat)} ${TIER_NEED[sel.tier]} (you have ${st[sel.stat]}).`),
    ) : h('p', { class: 'muted small' }, '✦ fighting skill (on the Skills button in fights) · ● always on. Tap one for details.'),
  ];
}

// ---- Scene ----------------------------------------------------------------------

// ---- Choices by kind: each gets an icon, and places lay them out as a hub of tiles ----

type ChoiceKind = 'leave' | 'trade' | 'fight' | 'rest' | 'train' | 'work' | 'forge' | 'read' | 'search' | 'talk' | 'echo' | 'go';
const KIND_ICONS: Record<ChoiceKind, string> = {
  leave: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
  trade: '<path d="M6 8h12l-1 12H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  fight: '<path d="M4 4l9 9M13 13l2 2M15 15l3-3M15 15l-3 3M20 4l-9 9M11 13l-2 2M9 15l-3-3M9 15l3 3"/>',
  rest: '<path d="M20 15a8 8 0 1 1-9-11 6.5 6.5 0 0 0 9 11z"/>',
  train: '<path d="M4 10v4M20 10v4M7 7v10M17 7v10M7 12h10"/>',
  work: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>',
  forge: '<path d="M4 14h11c0 3-2 5-5 5H8M7 19v2M14 21v-2"/><path d="M14 10l6-6M16 4l4 4"/>',
  read: '<path d="M6 3h11a2 2 0 0 1 2 2v14l-3-2-3 2-3-2-3 2V5"/><path d="M9 8h6M9 12h6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  talk: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  echo: '<path d="M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z"/>',
  go: '<path d="M6 21V9a6 6 0 0 1 12 0v12"/><path d="M3 21h18M14.5 14v1"/>',
};
function kindIcon(kind: ChoiceKind): SVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 24 24');
  el.setAttribute('class', 'icon');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = KIND_ICONS[kind];
  return el;
}
function choiceKind(ch: Choice, shownText: string, echo: boolean): ChoiceKind {
  const t = shownText;
  const effects = (ch.do ?? []).map(e => Object.keys(e)[0]);
  if (echo) return 'echo';
  if (ch.goto === 'map') return 'leave';
  if (ch.shop) return 'trade';
  if (ch.combat) return 'fight';
  if (effects.includes('healFull')) return 'rest';
  if (effects.includes('stat')) return 'train';
  if (/forge/i.test(t)) return 'forge';
  if (/^Read\b/.test(t)) return 'read';
  if (effects.includes('time') && effects.includes('gold') && !effects.some(e => ['loot', 'pickLoot', 'give'].includes(e))) return 'work';
  if (effects.some(e => ['loot', 'pickLoot'].includes(e)) || /^(Search|Dig|Forage|Gather|Pick|Break|Haul|Climb to|Lift|Reach|Look for|Sound|Find the|Knock)\b/.test(t)) return 'search';
  if (/^(Ask|Talk|Speak|Call|Find|Sit with|Give|Bring|Hold up|Answer|Show|Make the|Let the|Say|Have (her|him)|Pay Nan|Claim)\b/.test(t) || /^"/.test(t)) return 'talk';
  return 'go';
}

/** Places whose long description has been read once, so later visits open short. */
const SEEN_KEY = 'thornwake.seen';
const seenHubs = new Set<string>((() => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as string[]; } catch { return []; } })());
const hubOpen = new Set<string>();

// ---- Moments: dice for a stretch, and a reveal for what you find ----------------

const moment = { rollSeen: 0, rollEl: null as HTMLElement | null, reveal: [] as Item[], played: false };

function dieIcon(): SVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 24 24'); el.setAttribute('class', 'icon die-ico'); el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="9" cy="15" r="1.2"/>';
  return el;
}
const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function setFace(die: HTMLElement, n: number): void {
  die.replaceChildren(...Array.from({ length: 9 }, (_, i) => h('i', { class: PIPS[n].includes(i) ? 'on' : '' })));
}

/** Two dice tumble, land, and say whether it was enough. Built once and kept, so re-renders do not restart it. */
function diceOverlay(r: NonNullable<typeof lastRoll>): HTMLElement {
  const dice = [h('div', { class: 'die tumble' }), h('div', { class: 'die tumble d2' })] as HTMLElement[];
  dice.forEach(d => setFace(d, 1 + Math.floor(Math.random() * 6)));
  const sum = h('div', { class: 'dice-sum' }, `${cap(r.stat)} ${r.have} + two dice. You need ${r.target}.`);
  const verdict = h('div', { class: 'dice-verdict' });
  const close = () => { if (moment.rollEl === el) { moment.rollEl = null; render(); } };
  const el = h('div', { class: 'dice-wrap', onclick: () => { if (el.classList.contains('landed')) close(); } },
    h('div', { class: 'dice-box' }, h('div', { class: 'dice-row' }, dice), sum, verdict));
  sfx('dice');
  const spin = setInterval(() => dice.forEach(d => setFace(d, 1 + Math.floor(Math.random() * 6))), 75);
  setTimeout(() => {
    clearInterval(spin);
    dice.forEach((d, i) => { setFace(d, r.dice[i]); d.classList.remove('tumble'); d.classList.add('land'); });
    const total = r.dice[0] + r.dice[1] + r.have;
    sum.textContent = `${r.dice[0]} + ${r.dice[1]} + ${r.have} ${cap(r.stat)} = ${total}  (needed ${r.target})`;
    verdict.textContent = r.ok ? 'Success' : 'Not enough';
    verdict.className = `dice-verdict ${r.ok ? 'ok' : 'bad'}`;
    el.classList.add('landed', r.ok ? 'won' : 'lost');
    sfx('land'); setTimeout(() => sfx(r.ok ? 'win' : 'fail'), 120);
    setTimeout(close, 2200);
  }, 900);
  return el;
}

/** What you found, dealt face down and turned over one by one. */
function revealOverlay(s: GameState): HTMLElement {
  const p = s.player;
  const first = !moment.played;
  if (first) {
    moment.played = true;
    sfx('reveal');
    const best = moment.reveal.some(i => i.rarity === 'relic' || i.rarity === 'unique' || i.rarity === 'rare');
    moment.reveal.forEach((_, i) => setTimeout(() => sfx(i === moment.reveal.length - 1 && best ? 'rare' : 'item'), 350 + i * 320));
  }
  const close = () => { moment.reveal = []; render(); };
  return h('div', { class: 'reveal-wrap', onclick: (e: Event) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: 'reveal-box' },
      h('div', { class: 'reveal-title' }, 'You found'),
      h('div', { class: 'reveal-cards' }, moment.reveal.map((item, i) => {
        const held = p.pack.find(x => x.uid === item.uid);
        const v = held ? verdict(p, held) : null;
        const b = baseById[item.base];
        return h('div', { class: `rv-card r-${item.rarity} ${first ? 'deal' : ''}`, style: `animation-delay:${i * 320}ms` },
          h('div', { class: 'rv-face' },
            h('span', { class: 'rv-icon' }, itemIcon(item)),
            h('div', { class: `rv-name r-${item.rarity}` }, itemName(item)),
            h('div', { class: 'rv-grade' }, `${item.rarity === 'common' ? '' : item.rarity + ' '}${isGearSlot(b.slot) ? SLOT_NAMES[b.slot].toLowerCase() : b.slot}`),
            h('div', { class: 'rv-lines' }, itemLines(item).slice(0, 3).map(l => h('div', null, l.replace(/ \(.*\)$/, '')))),
            v === 'up' ? h('div', { class: 'rv-up' }, '▲ Better than yours') : v === 'mixed' ? h('div', { class: 'rv-mixed' }, '◆ A trade-off') : null,
            held && isGearItem(held) && h('button', { class: `btn tiny ${v === 'up' ? 'primary' : ''}`, onclick: () => { moment.reveal = moment.reveal.filter(x => x.uid !== held.uid); equip(held.uid); } }, 'Equip'),
          ));
      })),
      h('button', { class: 'btn reveal-done', onclick: close }, 'Into the pack'),
    ));
}

function choiceButton(s: GameState, scene: Scene, c: ShownChoice, tileMode: boolean): HTMLElement {
  const ch = scene.choices[c.index];
  const text = tell(s, c.echo ? c.text.replace(/^✦\s*/, '') : c.text);
  const kind = choiceKind(ch, text, c.echo);
  return h('button', { class: `${tileMode ? 'hubtile' : 'choice'} k-${kind} ${c.echo ? 'echo' : ''} ${kind === 'leave' ? 'leave' : ''}`, disabled: !!c.locked, onclick: () => choose(c.index) },
    h('span', { class: 'mark' }, kindIcon(kind)),
    h('span', { class: 'ctext' }, text,
      c.locked ? h('span', { class: 'tag no' }, c.locked)
        : c.roll ? h('span', { class: 'tag roll' }, dieIcon(), ` ${cap(c.roll.stat)} ${c.roll.need} (you ${c.roll.have}): ${Math.round(c.roll.chance * 100)}% roll`)
        : c.tags.map(t => h('span', { class: 'tag ok' }, t))),
  );
}

function sceneView(s: GameState): HTMLElement {
  const scene = currentScene()!;
  const extra = (scene.also ?? []).filter(a => a.if.every(c => check(s, c))).map(a => tell(s, a.text));
  const loc = locById[s.location];
  const road = scene.id === 'intro' || scene.id.startsWith('ambush');
  // A place's own scene is a hub: a short description, and its options as tiles.
  const hub = scene.id === loc.scene;
  const shown = shownChoices(s, scene);
  const pic = banner(scene.id === 'intro' ? 'road' : s.location, scene.title ?? loc.name, {
    lost: isLost(s, loc), danger: scene.id.startsWith('ambush'), sub: road ? undefined : loc.name !== scene.title ? loc.name : undefined,
    figure: sceneFigure(s, scene.id), full: `scene-${scene.id}`, time: s.time,
  });
  if (!hub) {
    return h('div', { class: 'scene' }, pic, levelUpBox(s),
      prose([tell(s, scene.text), ...extra].join('\n\n'), 'dropcap'),
      notesBox(s), orn(),
      h('div', { class: 'choices' }, shown.map(c => choiceButton(s, scene, c, false))));
  }
  const firstTime = !seenHubs.has(scene.id);
  if (firstTime) { seenHubs.add(scene.id); try { localStorage.setItem(SEEN_KEY, JSON.stringify([...seenHubs])); } catch { /* private mode */ } }
  const open = firstTime || hubOpen.has(scene.id);
  const main = shown.filter(c => scene.choices[c.index].goto !== 'map');
  const leave = shown.filter(c => scene.choices[c.index].goto === 'map');
  const todo = questsAt(s)[loc.id] ?? [];
  return h('div', { class: 'scene hub' }, pic, levelUpBox(s),
    open ? prose(tell(s, scene.text), 'dropcap') : h('div', { class: 'prose hubline' }, h('p', null, tell(s, scene.text).split('\n\n')[0])),
    !firstTime && h('button', { class: 'morebtn', onclick: () => { if (hubOpen.has(scene.id)) hubOpen.delete(scene.id); else hubOpen.add(scene.id); render(); } }, open ? 'Show less' : 'Read the whole description'),
    extra.length > 0 && h('div', { class: 'hubnow' }, extra.map(x => h('p', null, x))),
    notesBox(s),
    todo.length > 0 && h('div', { class: 'hubtodo' }, todo.map(q => h('div', null, h('span', { class: 'qmark' }, '◆'), q.text))),
    h('div', { class: 'hubgrid' }, main.map(c => choiceButton(s, scene, c, true))),
    leave.map(c => choiceButton(s, scene, c, false)),
  );
}

// ---- Map ------------------------------------------------------------------------

const watches = (n: number) => `${n} watch${n === 1 ? '' : 'es'}`;

function mapView(s: GameState): HTMLElement {
  const rs = routes(s);
  const reach = new Map(rs.map(r => [r.to.id, r]));
  const edges = visibleEdges(s).map(e => {
    const a = locById[e.a], b = locById[e.b];
    const live = (e.a === s.location && reach.has(e.b)) || (e.b === s.location && reach.has(e.a));
    return svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: `map-edge ${e.ambush ? 'risky' : ''} ${live ? 'live' : ''} ${e.needsFlag && !s.flags[e.needsFlag] ? 'closed' : ''}` });
  });
  const todo = questsAt(s);
  const nodes = LOCATIONS.filter(l => locVisible(s, l)).map(l => {
    const here = l.id === s.location;
    const lost = isLost(s, l);
    const r = reach.get(l.id);
    const cls = ['map-node', here && 'here', lost && 'lost', r && 'reach', s.visited[l.id] && 'seen', todo[l.id] && 'quest'].filter(Boolean).join(' ');
    const goes = lostDay(s, l);
    const sub = lost ? 'taken by the Pall' : goes ? `the Pall arrives day ${goes}` : '';
    return svg('g', { class: cls, onclick: r ? () => travel(l.id) : null },
      svg('title', null, `${l.name}: ${l.blurb}`),
      svg('circle', { cx: l.x, cy: l.y, r: here ? 2.6 : 2.1 }),
      todo[l.id] && svg('path', { class: 'qpin', d: `M${l.x + 3.4} ${l.y - 5.4} l1.9 1.9 l-1.9 1.9 l-1.9 -1.9 z` }),
      svg('text', { x: l.x, y: l.y + 5.6 }, l.name),
      sub && svg('text', { x: l.x, y: l.y + 8.4, class: 'sub' }, sub),
    );
  });
  const here = locById[s.location];
  return h('div', null,
    h('div', { class: 'maphead' }, h('h2', null, 'The Valley'), h('span', { class: 'muted small' }, `You are at ${locById[s.location].name}`)),
    notesBox(s),
    h('div', { class: 'mapwrap' }, svg('svg', { viewBox: '0 0 120 100', role: 'img', 'aria-label': 'Map of the valley' }, edges, nodes)),
    h('div', { class: 'legend' }, 'Solid roads are safe. Dashed roads are dangerous: you may be set upon. A gold diamond marks a place where you have something to do. Tap a lit place, or pick a road below.'),
    h('div', { class: 'routes' },
      h('button', { class: 'route', onclick: () => enterLocation() },
        h('span', { class: 'name' }, `Enter ${here.name}`), h('span', { class: 'muted small' }, 'You are here. No time passes.'),
        (todo[here.id] ?? []).map(q => h('span', { class: 'qline' }, h('span', { class: 'qmark' }, '◆'), q.text))),
      rs.map(r => h('button', { class: 'route', onclick: () => travel(r.to.id) },
        h('span', { class: 'name' }, r.to.name),
        h('span', { class: 'tag' }, watches(r.cost)),
        r.risky && h('span', { class: 'tag no' }, 'dangerous road'),
        r.lost && h('span', { class: 'tag no' }, 'taken by the Pall'),
        !r.lost && lostDay(s, r.to) && h('span', { class: 'tag' }, `lost on day ${lostDay(s, r.to)}`),
        h('span', { class: 'muted small', style: 'flex-basis:100%' }, r.to.blurb),
        (todo[r.to.id] ?? []).map(q => h('span', { class: 'qline' }, h('span', { class: 'qmark' }, '◆'), q.text)),
      )),
      h('button', { class: 'route', onclick: () => camp() },
        h('span', { class: 'name' }, 'Make camp'), h('span', { class: 'tag' }, watches(1)),
        h('span', { class: 'muted small', style: 'flex-basis:100%' }, 'Recover 40% of your health. The Pall does not wait.')),
    ),
  );
}

// ---- Combat ---------------------------------------------------------------------

/** What each weapon's special does, in a few words for the action bar. */
const SPECIAL_SHORT: Record<string, string> = {
  blade: 'Halve the next blow, strike back', axe: 'Heavy blow, ignores armour', spear: 'Strike and push back',
  dagger: 'Strike, 3 bleeding', bow: 'Strike, it cannot move', staff: 'Strike, it hits softer', mace: 'Strike, it loses a turn',
};
const ACT_ICONS: Record<string, string> = {
  attack: '<path d="M14.5 3.5l6 6-9 9-4 1 1-4z"/><path d="M4 20l3.5-3.5M12.5 5.5l6 6"/>',
  special: '<path d="M12 2l2.2 6.8H21l-5.5 4 2.1 6.7L12 15.6l-5.6 3.9 2.1-6.7L3 8.8h6.8z"/>',
  guard: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/>',
  advance: '<path d="M5 12h12M13 6l6 6-6 6"/>',
  retreat: '<path d="M19 12H7M11 6l-6 6 6 6"/>',
  flee: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
  items: '<path d="M9 3h6M10 3v4.5L5.5 18a2 2 0 0 0 1.8 3h9.4a2 2 0 0 0 1.8-3L14 7.5V3"/><path d="M7.5 14h9"/>',
  end: '<path d="M6 4l12 8-12 8z"/>',
};
function actIcon(name: string): SVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 24 24');
  el.setAttribute('class', 'icon');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = ACT_ICONS[name] ?? '';
  return el;
}

/** Fight UI state that lives only for the screen: the item tray, the full log, and why a tap did nothing. */
const fight = { tray: false as false | 'items' | 'skills', log: false, hint: '' };

function combatTap(s: GameState, id: string): void {
  if (fxBusy()) return;
  const a = actions(s).find(x => x.id === id);
  if (!a) return;
  if (a.disabled) { fight.hint = a.disabled; render(); return; }
  fight.hint = '';
  fight.tray = false;
  if (id === 'end') endTurnBeat(() => combatAct('end'));
  else combatAct(id);
}

function combatView(s: GameState): HTMLElement {
  const c = s.combat!;
  const e = enemyById[c.enemy];
  const p = s.player;
  const st = stats(p);
  const it = intent(s);
  const acts = actions(s);
  const byId = (id: string) => acts.find(a => a.id === id);
  const chips = (pairs: [string, number][], cls = '') => pairs.filter(([, n]) => n > 0).map(([t, n]) => h('span', { class: `status ${cls}` }, `${t} ${n}`));
  const maxAp = Math.max(3, c.ap);
  // What the picture shows: a heavy blow being wound up, and whatever is eating at the enemy.
  const charging = !!currentMove(c).windup && c.es.stagger === 0;
  const mood = [charging && 'charging', c.es.bleed > 0 && 'st-bleed', c.es.burn > 0 && 'st-burn', c.es.poison > 0 && 'st-poison', c.es.stagger > 0 && 'st-stagger'].filter(Boolean).join(' ');
  const pic = banner(s.location, e.name, { danger: true, sub: 'Combat', figure: foeFigure(e), time: s.time, cls: `${mood} fightpic` });
  // Tap the enemy to strike.
  pic.addEventListener('click', ev => { if (!(ev.target as Element).closest('.expand')) combatTap(s, 'attack'); });

  const special = byId('special');
  const back = c.flee && c.dist === 2 ? byId('flee') : byId('retreat');
  const items = acts.filter(a => a.id.startsWith('use:'));
  const seen = new Set<string>();
  const uniqueItems = items.filter(a => !seen.has(a.id) && seen.add(a.id));
  const skills = acts.filter(a => a.id.startsWith('skill:'));
  const readySkills = skills.filter(a => !a.disabled).length;
  // Nothing left worth doing: light up End turn.
  const outOfAp = acts.every(a => a.id === 'end' || a.id === 'flee' || !!a.disabled);

  const btn = (key: string, a: ActionInfo | undefined, label: string, sub: string, cls = '') => {
    const off = !a || !!a.disabled;
    return h('button', {
      class: `fbtn ${cls} ${off ? 'off' : ''}`, 'aria-disabled': off ? 'true' : null, title: a?.disabled ?? a?.detail ?? '',
      onclick: () => (a ? combatTap(s, a.id) : null),
    },
      h('span', { class: 'fbtn-top' }, actIcon(key), h('span', { class: 'fbtn-label' }, label)),
      h('span', { class: 'fbtn-sub' }, sub),
      a && a.ap > 0 && h('span', { class: 'fbtn-ap' }, Array.from({ length: a.ap }, () => h('i', null))),
    );
  };
  const atk = byId('attack');
  const atkSub = (atk?.detail ?? '').replace(/^Deals (\d+).*/, 'Deals $1');
  const spSub = special ? (special.disabled?.startsWith('Ready in') ? special.disabled : SPECIAL_SHORT[weaponOf(p).kind] ?? '') : '';
  const guard = byId('guard');

  const bar = h('div', { class: 'fightbar' },
    fight.hint && h('div', { class: 'fhint' }, fight.hint),
    h('div', { class: 'fightbar-row three' },
      btn('attack', atk, 'Attack', atkSub, 'primary'),
      special ? btn('special', special, special.label, spSub) : null,
      btn('guard', guard, 'Guard', guard ? `Block ${3 + (st.mods.guard ?? 0)}` : ''),
    ),
    h('div', { class: 'fightbar-row five' },
      btn('advance', byId('advance'), 'Advance', byId('advance')?.ap === 0 ? 'Free step' : 'One step in'),
      back?.id === 'flee' ? btn('flee', back, 'Flee', 'Run for it') : btn('retreat', back, 'Back off', 'One step out'),
      h('button', { class: `fbtn skillbtn ${skills.length ? '' : 'off'} ${fight.tray === 'skills' ? 'open' : ''} ${readySkills ? 'has' : ''}`, onclick: () => { if (fxBusy()) return; if (!skills.length) { fight.hint = 'You have no fighting skills yet. Learn them as you level up.'; render(); return; } fight.tray = fight.tray === 'skills' ? false : 'skills'; fight.hint = ''; render(); } },
        h('span', { class: 'fbtn-top' }, actIcon('special'), h('span', { class: 'fbtn-label' }, 'Skills')),
        h('span', { class: 'fbtn-sub' }, skills.length ? `${readySkills} ready` : 'None')),
      h('button', { class: `fbtn ${uniqueItems.length ? '' : 'off'} ${fight.tray === 'items' ? 'open' : ''}`, onclick: () => { if (fxBusy()) return; if (!uniqueItems.length) { fight.hint = 'Nothing usable in your pack.'; render(); return; } fight.tray = fight.tray === 'items' ? false : 'items'; fight.hint = ''; render(); } },
        h('span', { class: 'fbtn-top' }, actIcon('items'), h('span', { class: 'fbtn-label' }, 'Items')),
        h('span', { class: 'fbtn-sub' }, uniqueItems.length ? `${uniqueItems.length} kind${uniqueItems.length === 1 ? '' : 's'}` : 'None')),
      h('button', { class: `fbtn end ${outOfAp ? 'ready' : ''}`, onclick: () => combatTap(s, 'end') },
        h('span', { class: 'fbtn-top' }, actIcon('end'), h('span', { class: 'fbtn-label' }, 'End turn')),
        h('span', { class: 'fbtn-sub' }, outOfAp ? 'Nothing left to do' : 'Let it act')),
    ),
  );

  const skillTray = fight.tray === 'skills' && skills.length ? h('div', { class: 'ftray' },
    h('div', { class: 'ftray-head' }, h('span', null, 'Skills'), h('button', { class: 'ghostx', onclick: () => { fight.tray = false; render(); } }, 'Close')),
    skills.map(a => h('button', { class: `trayitem ${a.disabled ? 'off' : ''}`, onclick: () => combatTap(s, a.id) },
      h('span', { class: 'ti-name' }, a.label, h('em', null, ` ${a.ap} AP`)),
      h('span', { class: 'ti-detail' }, a.disabled ?? a.detail))),
  ) : null;
  const tray = skillTray ?? (fight.tray === 'items' && uniqueItems.length ? h('div', { class: 'ftray' },
    h('div', { class: 'ftray-head' }, h('span', null, uniqueItems.some(a => a.ap === 0) ? 'Use an item: your first this turn is free' : 'Use an item: 1 action point'), h('button', { class: 'ghostx', onclick: () => { fight.tray = false; render(); } }, 'Close')),
    uniqueItems.map(a => {
      const base = a.id.slice(4);
      const n = countOf(p, base);
      return h('button', { class: `trayitem ${a.disabled ? 'off' : ''}`, onclick: () => combatTap(s, a.id) },
        h('span', { class: 'ti-name' }, a.label.replace(/^Use /, ''), n > 1 && h('em', null, ` ×${n}`)),
        h('span', { class: 'ti-detail' }, a.disabled ?? a.detail));
    }),
  ) : null);

  const lines = fight.log ? c.log : c.log.slice(-3);
  return h('div', { class: 'fight' },
    pic,
    h('div', { class: 'foebar' },
      h('div', { class: 'bar enemy' }, h('div', { style: `width:${(c.ehp / (c.emax ?? e.hp)) * 100}%` }), h('span', { class: 'barnum' }, `${c.ehp} / ${c.emax ?? e.hp}`)),
      h('div', { class: 'row tight' },
        c.earmor > 0 && h('span', { class: 'status' }, `Armour ${c.earmor}`),
        c.eblock > 0 && h('span', { class: 'status' }, `Braced ${c.eblock}`),
        chips([['Bleeding', c.es.bleed], ['Burning', c.es.burn], ['Poisoned', c.es.poison], ['Weakened', c.es.weak], ['Staggered', c.es.stagger], ['Pinned', c.es.pinned]], 'bad'),
        e.tags.map(t => h('span', { class: 'status dim' }, t)),
      ),
    ),
    h('div', { class: 'range' }, DIST_NAMES.map((n, i) => h('span', { class: i === c.dist ? 'on' : '' }, n))),
    h('div', { class: `intent ${it.danger ? 'danger' : ''} ${charging ? 'charging' : ''}` },
      h('div', { class: 'intent-head' }, h('span', { class: 'slotlabel' }, 'Next'), h('b', null, it.name), h('span', { class: 'effect' }, it.effect)),
      h('div', { class: 'tell' }, it.tell),
    ),
    h('div', { class: `clog ${fight.log ? 'open' : ''}`, onclick: () => { fight.log = !fight.log; render(); }, title: fight.log ? 'Show less' : 'Show the whole fight' },
      lines.map((l, i) => h('div', { class: i === lines.length - 1 ? 'latest' : '' }, l))),
    h('div', { class: 'mebar' },
      h('span', { class: 'pips big' }, Array.from({ length: maxAp }, (_, i) => h('span', { class: `pip ${i < c.ap ? 'on' : ''}` }))),
      h('span', { class: 'aplabel' }, `${c.ap} action point${c.ap === 1 ? '' : 's'}`),
      st.armor > 0 && h('span', { class: 'status' }, `Armour ${st.armor}`),
      c.block > 0 && h('span', { class: 'status good' }, `Guard ${c.block}`),
      c.riposte && h('span', { class: 'status good' }, 'Riposte ready'),
      chips([['Bleeding', c.ps.bleed], ['Poisoned', c.ps.poison]], 'bad'),
      c.oil > 0 && h('span', { class: 'status good' }, `Oiled +${c.oil}`),
    ),
    tray,
    bar,
  );
}

// ---- Items ----------------------------------------------------------------------

const MOD_NAMES: Partial<Record<ModKey, string>> = {
  bleed: 'bleeding on hit', burn: 'burning on hit', poison: 'poison on hit', leech: 'healing per hit', thorns: 'thorns',
  regen: 'healing per turn', startAp: 'first-turn action points', opening: 'first-attack damage', guard: 'Guard',
  vsBeast: 'damage to beasts', vsUndead: 'damage to the dead', vsHuman: 'damage to people', pierce: 'armour ignored',
  stride: 'cheaper first step', mend: 'healing from items',
};

/** What changes if you equip this instead of what you are wearing. */
function compare(p: Player, item: Item): { text: string; up: boolean }[] {
  const slot = baseById[item.base].slot;
  if (!isGearSlot(slot)) return [];
  const q: Player = { ...p, [slot]: item };
  const a = stats(p), b = stats(q);
  const out: { text: string; up: boolean }[] = [];
  const diff = (name: string, x: number, y: number, lowerIsBetter = false) => {
    if (x !== y) out.push({ text: `${name} ${x} → ${y}`, up: lowerIsBetter ? y < x : y > x });
  };
  diff('Attack', baseAttack(p), baseAttack(q));
  diff('Attack cost (AP)', weaponOf(p).ap, weaponOf(q).ap, true);
  if (weaponOf(p).range !== weaponOf(q).range) out.push({ text: `Reach: ${['melee', 'reach', 'ranged'][weaponOf(q).range]}`, up: weaponOf(q).range > weaponOf(p).range });
  diff('Armour', a.armor, b.armor);
  diff('Max health', a.maxHp, b.maxHp);
  diff('Might', a.might, b.might);
  diff('Finesse', a.finesse, b.finesse);
  diff('Wits', a.wits, b.wits);
  for (const [k, name] of Object.entries(MOD_NAMES) as [ModKey, string][]) {
    const x = a.mods[k] ?? 0, y = b.mods[k] ?? 0;
    if (x !== y) out.push({ text: `${y > x ? '+' : '−'}${Math.abs(y - x)} ${name}`, up: y > x });
  }
  return out;
}

function itemCard(s: GameState, item: Item, opts: { compare?: boolean; buttons?: Kid } = {}): HTMLElement {
  const base = baseById[item.base];
  const cmp = opts.compare ? compare(s.player, item) : [];
  const isGear = isGearSlot(base.slot);
  return h('div', { class: 'item' },
    h('div', { class: 'row spread' },
      h('div', null,
        h('span', { class: `name r-${item.rarity}` }, itemName(item)),
        h('span', { class: 'tag' }, item.rarity === 'common' ? base.slot : `${item.rarity} ${base.slot}`),
      ),
      h('div', { class: 'row' }, opts.buttons),
    ),
    h('div', { class: 'lines' }, itemLines(item).map(l => h('div', null, l))),
    opts.compare && isGear && h('div', { class: 'cmp' },
      h('span', { class: 'muted' }, 'If equipped: '),
      cmp.length ? cmp.map((d, i) => [i ? ' · ' : '', h('span', { class: d.up ? 'up' : 'down' }, d.text)]) : h('span', { class: 'muted' }, 'no change'),
    ),
  );
}

function pickOverlay(s: GameState): HTMLElement {
  return h('div', { class: 'overlay' }, h('div', { class: 'sheetbox' },
    h('h2', null, 'Choose one'),
    h('p', { class: 'muted' }, 'You can only carry one of these away.'),
    s.pendingPick!.map((it, i) => itemCard(s, it, { compare: true, buttons: btn('Take this', () => takePick(i), 'tiny primary') })),
    btn('Leave them all', () => takePick(null), 'ghost'),
  ));
}

// ---- Shop -----------------------------------------------------------------------

function shopView(s: GameState): HTMLElement {
  const id = s.shopId!;
  const def = SHOPS[id];
  const p = s.player;
  const stock = sortItems(s.shops[id].stock);
  const mine = sortItems(p.pack.filter(it => baseById[it.base].slot !== 'key'));
  const junk = junkOf(p);
  const junkGold = junk.reduce((n, it) => n + sellPrice({ ...it, qty: 1 }) * (it.qty ?? 1), 0);
  const list = inv.shopTab === 'buy' ? stock : mine;
  if (inv.tab !== 'all' && !list.some(i => tabOf(i) === inv.tab)) inv.tab = 'all';
  const sellAllJunk = () => {
    for (const it of junkOf(p)) for (let n = it.qty ?? 1; n > 0; n--) sell(it.uid);
    inv.junkAsk = false; render();
  };
  return h('div', { class: 'scene' },
    banner(s.location, def.name, { sub: 'Trade', time: s.time }),
    prose(def.keeper),
    h('div', { class: 'shopbar' },
      h('div', { class: 'seg' },
        h('button', { class: inv.shopTab === 'buy' ? 'on' : '', onclick: () => { inv.shopTab = 'buy'; inv.tab = 'all'; inv.sel = null; render(); } }, `Buy (${stock.length})`),
        h('button', { class: inv.shopTab === 'sell' ? 'on' : '', onclick: () => { inv.shopTab = 'sell'; inv.tab = 'all'; inv.sel = null; render(); } }, `Sell (${mine.length})`),
      ),
      h('div', { class: 'purse' }, icon('coin'), `${p.gold} gold`),
    ),
    list.length === 0 ? h('p', { class: 'muted' }, inv.shopTab === 'buy' ? 'Nothing left.' : 'Nothing to sell.') : [
      invTabs(list),
      h('div', { class: 'grid' }, inTab(list).map(it => inv.shopTab === 'buy'
        ? tile(s, it, 'shop', h('span', { class: `tprice ${p.gold < buyPrice(id, it) ? 'dear' : ''}` }, buyPrice(id, it)))
        : tile(s, it, 'pack', h('span', { class: 'tprice' }, sellPrice({ ...it, qty: 1 }))))),
    ],
    inv.shopTab === 'sell' && junk.length > 0 && h('div', { class: 'junk' },
      inv.junkAsk
        ? [h('span', null, `Sell ${junk.length} plain piece${junk.length === 1 ? '' : 's'} of gear no better than yours, for ${junkGold} gold? Rare and better are kept.`), btn('Sell them', sellAllJunk, 'tiny primary'), btn('Cancel', () => { inv.junkAsk = false; render(); }, 'tiny ghost')]
        : btn(`Sell outgrown gear (${junk.length}): ${junkGold} gold`, () => { inv.junkAsk = true; render(); }, 'tiny')),
    h('div', { class: 'choices' }, h('button', { class: 'choice', onclick: () => { inv.sel = null; leaveShop(); } }, 'Done trading')),
  );
}

// ---- Death and endings ----------------------------------------------------------

function snapshotList(): HTMLElement {
  const snaps = getSnapshots();
  return h('div', null, snaps.map((sn, i) => ({ sn, i })).reverse().map(({ sn, i }) =>
    h('div', { class: 'snap' },
      h('span', null, sn.label),
      ui.confirmRewind === i
        ? btn('Confirm: undo everything after this', () => { ui.panel = null; ui.confirmRewind = -1; rewind(i); }, 'tiny primary')
        : btn('Return here', () => { ui.confirmRewind = i; render(); }, 'tiny'),
    )));
}

function deadView(): HTMLElement {
  return h('div', { class: 'scene' },
    banner(game().location, 'You have fallen', { lost: true }),
    prose('The valley goes on without you, for a little while.\n\nBut you remember every road that brought you here. Choose a moment, and walk it differently.'),
    snapshotList(),
  );
}

function endingView(s: GameState): HTMLElement {
  const e = ENDINGS[s.ending!];
  const meta = getMeta();
  const total = Object.keys(ENDINGS).length;
  return h('div', { class: 'ending' },
    banner('beacon', e.title, { sub: 'An ending', tall: true, lost: s.ending === 'swallowed', full: `ending-${s.ending}` }),
    prose(e.text, 'dropcap'),
    orn(),
    h('div', { class: 'echoline' }, `✦ ${e.echo}`),
    h('p', { class: 'muted' }, `Endings found: ${meta.endings.length} of ${total} · Secrets found: ${meta.secrets.length} of ${Object.keys(SECRETS).length}`),
    h('div', { class: 'row', style: 'justify-content:center;margin-top:16px' },
      btn('Begin a new journey', () => quitToTitle(), 'primary'),
      btn('Rewind and choose differently', () => setPanel('rewind')),
      btn('Open the codex', () => setPanel('codex'), 'ghost'),
    ),
  );
}

// ---- Panels ---------------------------------------------------------------------

function panelOverlay(): HTMLElement {
  const close = btn('Close', () => setPanel(null), 'tiny');
  let body: Kid;
  let title = '';
  if (ui.panel === 'codex') { title = 'Codex'; body = codexBody(); }
  else {
    const s = game();
    if (ui.panel === 'pack') { title = 'Pack & character'; body = packBody(s); }
    else if (ui.panel === 'journal') { title = 'Journal'; body = journalBody(s); }
    else {
      title = 'Rewind';
      body = [h('p', { class: 'muted' }, 'Return to any place you have arrived at. Everything after that moment is undone, but what you have learned across lives (secrets, endings, echoes) stays with you.'), snapshotList()];
    }
  }
  return h('div', { class: 'overlay', onclick: (e: Event) => { if (e.target === e.currentTarget) setPanel(null); } },
    h('div', { class: 'sheetbox' }, h('div', { class: 'row spread' }, h('h2', null, title), close), body));
}

// ---- Inventory: equipped slots, a tabbed grid of tiles, and a detail card on tap ----

type InvTab = 'all' | 'weapon' | 'armor' | 'charm' | 'supply' | 'other';
const INV_TABS: [InvTab, string][] = [['all', 'All'], ['weapon', 'Weapons'], ['armor', 'Armour'], ['charm', 'Jewellery'], ['supply', 'Supplies'], ['other', 'Other']];
const inv = { tab: 'all' as InvTab, sel: null as { where: 'pack' | 'worn' | 'shop'; uid: number } | null, shopTab: 'buy' as 'buy' | 'sell', junkAsk: false };

const ITEM_ICONS: Record<string, string> = {
  blade: '<path d="M15 3h6v6L10 20l-3-3z"/><path d="M5 15l4 4M4 20l2-2"/>',
  axe: '<path d="M6 21L16 7"/><path d="M13 4c4-1 7 2 7 6-3 0-5-1-6-2"/>',
  spear: '<path d="M4 20L16 8"/><path d="M14 4h6v6l-4-2z"/>',
  dagger: '<path d="M17 3l4 4-7 7-4-4z"/><path d="M8 12l4 4M10 14l-6 6"/>',
  bow: '<path d="M6 3c9 3 9 15 0 18"/><path d="M6 3v18M3 12h15M15 9l3 3-3 3"/>',
  staff: '<path d="M6 21l9-14"/><circle cx="17" cy="5" r="2.5"/>',
  mace: '<path d="M5 19l8-8"/><circle cx="15.5" cy="8.5" r="3.5"/><path d="M15.5 3v2M21 8.5h-2M19.5 4.5l-1.5 1.5"/>',
  fist: '<path d="M7 11V7a2 2 0 0 1 4 0v4M11 9a2 2 0 0 1 4 0v3M15 11a2 2 0 0 1 4 0v3c0 4-3 7-7 7s-6-3-6-6v-3"/>',
  armor: '<path d="M8 3L3 6l2 5 3-1v11h8V10l3 1 2-5-5-3c0 2-2 3-4 3S8 5 8 3z"/>',
  charm: '<path d="M7 3l5 6 5-6"/><circle cx="12" cy="15" r="5"/><circle cx="12" cy="15" r="1.5"/>',
  consumable: '<path d="M9 3h6M10 3v4.5L5.5 18a2 2 0 0 0 1.8 3h9.4a2 2 0 0 0 1.8-3L14 7.5V3"/><path d="M7.5 14h9"/>',
  material: '<path d="M6 9l6-6 6 6-6 12z"/><path d="M6 9h12M12 3v18"/>',
  key: '<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M16 16l2-2M18 18l2-2"/>',
  head: '<path d="M5 15a7 7 0 0 1 14 0v3H5z"/><path d="M12 8v4M3 18h18"/>',
  hands: '<path d="M8 21v-6l-3-4a1.5 1.5 0 0 1 2.4-1.8L9 11V5a1.5 1.5 0 0 1 3 0v5-6a1.5 1.5 0 0 1 3 0v6-4a1.5 1.5 0 0 1 3 0v8c0 3-2 5-4 7z"/>',
  legs: '<path d="M7 3h10l-1 18h-4l-0.5-10L11 21H7z"/>',
  feet: '<path d="M7 3h5v10l7 3c1.2.5 2 1.5 2 3v1H5V13z"/><path d="M5 17h16"/>',
  ring: '<circle cx="12" cy="14" r="6"/><path d="M9 6l3-3 3 3-3 2z"/>',
};
function itemIcon(item: Item): SVGElement {
  const b = baseById[item.base];
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 24 24');
  el.setAttribute('class', 'icon');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = ITEM_ICONS[b.weapon?.kind ?? b.slot] ?? ITEM_ICONS.material;
  return el;
}
const tabOf = (item: Item): InvTab => {
  const slot = baseById[item.base].slot;
  return slot === 'weapon' ? 'weapon' : slot === 'charm' || slot === 'ring' ? 'charm' : isGearSlot(slot) ? 'armor' : slot === 'consumable' ? 'supply' : 'other';
};
const isGearItem = (item: Item) => isGearSlot(baseById[item.base].slot);
/** Damage over a whole turn: a slow weapon swings once, a quick one may swing more. */
const turnDamage = (p: Player) => {
  const m = stats(p).mods;
  // Each point of bleeding, burning, poison or armour-piercing is worth roughly a point of damage per hit.
  return Math.floor(3 / weaponOf(p).ap) * (baseAttack(p) + (m.bleed ?? 0) + (m.burn ?? 0) + (m.poison ?? 0) + (m.pierce ?? 0));
};
/** Better, worse, or a trade-off. Weapons go by damage over a turn, armour by armour; the rest must be better in every way. */
function verdict(p: Player, item: Item): 'up' | 'down' | 'mixed' | null {
  if (!isGearItem(item)) return null;
  const slot = baseById[item.base].slot as GearSlot;
  const q: Player = { ...p, [slot]: item };
  if (slot === 'weapon') { const a = turnDamage(p), b = turnDamage(q); if (a !== b) return b > a ? 'up' : 'down'; }
  if (slot === 'armor') { const a = stats(p).armor, b = stats(q).armor; if (a !== b) return b > a ? 'up' : 'down'; }
  const d = compare(p, item);
  if (!d.length) return 'down';
  const ups = d.filter(x => x.up).length;
  return ups === d.length ? 'up' : ups === 0 ? 'down' : 'mixed';
}
/** Plain gear (Common or Fine) that would make you no better: safe to sell. Rare and better are never swept up. */
const junkOf = (p: Player) => p.pack.filter(it => isGearItem(it) && (it.rarity === 'common' || it.rarity === 'fine') && verdict(p, it) === 'down');

function tile(s: GameState, item: Item, where: 'pack' | 'worn' | 'shop', extra?: Kid): HTMLElement {
  const v = where === 'pack' || where === 'shop' ? verdict(s.player, item) : null;
  const on = inv.sel?.uid === item.uid && inv.sel.where === where;
  return h('button', { class: `tile r-${item.rarity} ${on ? 'on' : ''}`, title: itemName(item), onclick: () => { inv.sel = { where, uid: item.uid }; inv.junkAsk = false; render(); } },
    itemIcon(item),
    h('span', { class: 'tname' }, itemName(item).replace(/ ×\d+$/, '')),
    (item.qty ?? 1) > 1 && h('span', { class: 'tqty' }, `×${item.qty}`),
    v === 'up' && h('span', { class: 'tup', title: 'Better than what you wear' }, '▲'),
    v === 'mixed' && h('span', { class: 'tup mixed', title: 'Better in some ways, worse in others' }, '◆'),
    extra,
  );
}

function slotTile(s: GameState, slot: GearSlot, label: string): HTMLElement {
  const it = s.player[slot];
  if (!it) return h('div', { class: 'tile empty' }, h('span', { class: 'tslot' }, label), h('span', { class: 'tname muted' }, 'Nothing'));
  const el = tile(s, it, 'worn');
  el.prepend(h('span', { class: 'tslot' }, label));
  return el;
}

/** The card that opens when a tile is tapped. */
function detailSheet(s: GameState): HTMLElement | null {
  const sel = inv.sel;
  if (!sel) return null;
  const p = s.player;
  const inFight = s.view === 'combat';
  const item = sel.where === 'worn' ? GEAR_SLOTS.map(sl => p[sl]).find(i => i?.uid === sel.uid)
    : sel.where === 'pack' ? p.pack.find(i => i.uid === sel.uid)
    : s.shopId ? s.shops[s.shopId].stock.find(i => i.uid === sel.uid) : undefined;
  if (!item) { inv.sel = null; return null; }
  const b = baseById[item.base];
  const st = stats(p);
  const close = () => { inv.sel = null; render(); };
  const buttons: Kid[] = [];
  if (sel.where === 'shop') {
    const price = buyPrice(s.shopId!, item);
    buttons.push(btn(`Buy for ${price} gold`, () => { buy(item.uid); inv.sel = null; }, 'primary', p.gold < price));
  } else if (sel.where === 'worn') {
    buttons.push(btn('Take off', () => { unequip(b.slot as GearSlot); inv.sel = null; }, '', inFight));
  } else {
    if (s.view === 'shop' && b.slot !== 'key') buttons.push(btn(`Sell for ${sellPrice({ ...item, qty: 1 })} gold`, () => { sell(item.uid); if (!p.pack.includes(item)) inv.sel = null; }, 'primary'));
    if (isGearItem(item)) buttons.push(btn('Equip', () => { equip(item.uid); inv.sel = null; }, s.view === 'shop' ? '' : 'primary', inFight));
    if (b.use?.heal) buttons.push(btn(`Use: +${b.use.heal} health`, () => { useFromPack(item.uid); if (!p.pack.includes(item)) inv.sel = null; }, 'primary', inFight || p.hp >= st.maxHp));
    if (b.slot !== 'key' && s.view !== 'shop') buttons.push(btn('Drop', () => { drop(item.uid); inv.sel = null; }, 'ghost', inFight));
  }
  const cmp = sel.where !== 'worn' && isGearItem(item) ? compare(p, item) : [];
  return h('div', { class: 'detail-wrap', onclick: (e: Event) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: `detail r-${item.rarity}` },
      h('div', { class: 'detail-head' },
        h('span', { class: 'dicon' }, itemIcon(item)),
        h('div', null,
          h('div', { class: `name r-${item.rarity}` }, itemName(item), (item.qty ?? 1) > 1 && h('span', { class: 'muted' }, ` ×${item.qty}`)),
          h('div', { class: 'tag' }, (() => { const kind = isGearSlot(b.slot) ? SLOT_NAMES[b.slot].toLowerCase() : b.slot; return item.rarity === 'common' ? kind : `${item.rarity} ${kind}`; })(), sel.where === 'worn' ? ' · equipped' : ''),
        ),
        h('button', { class: 'ghostx', onclick: close }, 'Close'),
      ),
      h('div', { class: 'lines' }, itemLines(item).map(l => h('div', { class: l === b.desc ? 'desc' : '' }, l))),
      isGearItem(item) && sel.where !== 'worn' && h('div', { class: 'cmp' },
        h('div', { class: 'slotlabel' }, `Compared with ${p[b.slot as GearSlot] ? itemName(p[b.slot as GearSlot]!) : 'nothing'}`),
        cmp.length ? cmp.map(d => h('div', { class: d.up ? 'up' : 'down' }, `${d.up ? '▲' : '▼'} ${d.text}`)) : h('div', { class: 'muted' }, 'No change'),
      ),
      inFight && sel.where !== 'shop' && h('p', { class: 'muted small' }, 'You cannot change equipment in the middle of a fight.'),
      h('div', { class: 'detail-btns' }, buttons),
    ));
}

function invTabs(items: Item[]): HTMLElement {
  return h('div', { class: 'invtabs' }, INV_TABS.map(([id, label]) => {
    const n = id === 'all' ? items.length : items.filter(i => tabOf(i) === id).length;
    if (id !== 'all' && n === 0) return null;
    return h('button', { class: inv.tab === id ? 'on' : '', onclick: () => { inv.tab = id; render(); } }, label, h('em', null, n));
  }));
}
const inTab = (items: Item[]) => (inv.tab === 'all' ? items : items.filter(i => tabOf(i) === inv.tab));
const sortItems = (items: Item[]) => {
  const order = [...GEAR_SLOTS, 'consumable', 'material', 'key'];
  const rank = ['unique', 'relic', 'rare', 'fine', 'common'];
  return [...items].sort((x, y) => order.indexOf(baseById[x.base].slot) - order.indexOf(baseById[y.base].slot) || rank.indexOf(x.rarity) - rank.indexOf(y.rarity) || itemName(x).localeCompare(itemName(y)));
};

function packBody(s: GameState): Kid {
  const p = s.player;
  const st = stats(p);
  const wp = weaponOf(p);
  const next = xpForNext(s);
  const items = sortItems(p.pack);
  if (inv.tab !== 'all' && !items.some(i => tabOf(i) === inv.tab)) inv.tab = 'all';
  const shown = inTab(items);
  return [
    levelUpBox(s, true),
    h('div', { class: 'statline' },
      h('span', null, h('b', null, st.might), ' Might'), h('span', null, h('b', null, st.finesse), ' Finesse'), h('span', null, h('b', null, st.wits), ' Wits'),
      h('span', null, h('b', null, `${p.hp}/${st.maxHp}`), ' Health'), h('span', null, h('b', null, st.armor), ' Armour'),
      h('span', null, h('b', null, baseAttack(p)), ` Damage (${wp.ap} AP)`),
    ),
    h('div', { class: 'small muted', style: 'margin:-2px 0 10px' }, next ? `Level ${p.level} · ${p.xp} / ${next} experience to the next` : `Level ${p.level}`),
    h('div', { class: 'slots eight' }, GEAR_SLOTS.map(sl => slotTile(s, sl, SLOT_NAMES[sl]))),
    skillTree(s),
    h('h3', null, 'Pack'),
    items.length === 0 ? h('p', { class: 'muted' }, 'Empty.') : [
      invTabs(items),
      h('div', { class: 'grid' }, shown.map(it => tile(s, it, 'pack'))),
      h('p', { class: 'muted small' }, '▲ marks gear that beats what you wear: for weapons, more damage a turn (counting bleeding, burning, poison and armour-piercing); for armour, more armour. ◆ is a trade-off. Tap anything for details.'),
    ],
  ];
}

const standing = (n: number) => (n >= 3 ? 'sworn ally' : n >= 1 ? 'trusted' : n <= -2 ? 'enemy' : n < 0 ? 'distrusted' : 'stranger');

function questList(s: GameState): Kid {
  const qs = quests(s);
  if (!qs.length) return h('p', { class: 'muted' }, 'Nothing in hand. Talk to people, and read what is posted.');
  return qs.map(q => h('div', { class: `quest k-${q.kind}` },
    h('div', { class: 'qname' }, q.name, q.kind !== 'task' && h('span', { class: 'tag' }, { story: 'main story', hunt: 'legendary hunt', bounty: 'bounty' }[q.kind])),
    q.goals.map(g => h('div', { class: `qgoal ${g.lost ? 'lost' : ''}` },
      h('span', { class: 'qmark' }, '◆'), h('span', null, g.text, ' ', h('b', null, locById[g.at].name), g.lost && h('span', { class: 'tag no' }, 'taken by the Pall'))))));
}

function journalBody(s: GameState): Kid {
  return [
    h('h3', null, 'Quests'),
    questList(s),
    h('h3', null, 'Where you stand'),
    h('div', { class: 'sheet' }, (Object.keys(FACTION_NAMES) as Faction[]).map(f =>
      h('div', null, h('b', { style: 'font-size:16px' }, FACTION_NAMES[f]), h('span', null, standing(s.rep[f]))))),
    h('h3', null, 'What you know'),
    [...s.journal].reverse().map(j => h('div', { class: 'jentry' }, h('div', { class: 'small muted' }, timeLabel(j.time)), j.text)),
  ];
}

function codexBody(): Kid {
  const meta = getMeta();
  const endings = Object.entries(ENDINGS);
  const secrets = Object.entries(SECRETS);
  const uniques = BASES.filter(b => b.unique);
  const origins = Object.entries(ORIGINS);
  const grid = (cells: Kid[]) => h('div', { class: 'codex-grid' }, cells);
  // Places count from every life, including the one in progress.
  const placesSeen = new Set([...meta.places, ...(hasGame() ? Object.keys(game().visited) : [])]);
  const foes = Object.values(enemyById);
  return [
    h('p', { class: 'muted' }, `Journeys finished: ${meta.runs}. The codex survives rewinds and new journeys. Nobody sees all of it in one life.`),
    h('h3', null, `Endings: ${meta.endings.length} of ${endings.length}`),
    grid(endings.map(([id, e]) => meta.endings.includes(id) ? h('div', null, e.title) : h('div', { class: 'unknown' }, 'An ending not yet reached'))),
    h('h3', null, `Places walked: ${placesSeen.size} of ${LOCATIONS.length}`),
    h('div', { class: 'thumbs' }, LOCATIONS.map(l => thumb(l.id, placesSeen.has(l.id) ? l.name : 'Somewhere not yet walked', placesSeen.has(l.id)))),
    h('h3', null, `Bestiary: ${foes.filter(f => meta.foes.includes(f.id)).length} of ${foes.length}`),
    h('div', { class: 'thumbs' }, foes.map(f => thumb(FIGURE_HOME[f.id] ?? 'road', meta.foes.includes(f.id) ? f.name : 'Not yet faced', meta.foes.includes(f.id), foeFigure(f), f.tags.join(', ')))),
    h('h3', null, `Echoes carried into new lives: ${meta.echoes.length}`),
    meta.echoes.length === 0
      ? h('p', { class: 'muted' }, 'Reach an ending and you will remember something in your next life. Choices marked ✦ open only to those who remember.')
      : meta.echoes.map(id => h('div', { class: 'echoline', style: 'margin:6px 0' }, `✦ ${ENDINGS[id].echo}`)),
    h('h3', null, `Secrets: ${meta.secrets.length} of ${secrets.length}`),
    grid(secrets.map(([id, name]) => meta.secrets.includes(id) ? h('div', null, name) : h('div', { class: 'unknown' }, 'Undiscovered'))),
    h('h3', null, `Singular items: ${meta.uniques.length} of ${uniques.length}`),
    h('p', { class: 'muted small' }, 'The strongest things in the valley are not for sale. Each of these is somewhere, waiting on a choice.'),
    grid(uniques.map(b => meta.uniques.includes(b.id)
      ? h('div', { class: 'armoury' }, h('b', { class: 'r-unique' }, b.name), h('span', null, b.desc ?? ''))
      : h('div', { class: 'armoury unknown' }, h('b', null, 'Not yet found'), h('span', null, b.hint ?? '')))),
    h('h3', null, `Origins finished: ${meta.origins.length} of ${origins.length}`),
    grid(origins.map(([id, o]) => h('div', { class: meta.origins.includes(id) ? '' : 'unknown' }, meta.origins.includes(id) ? `✓ ${o.name}` : o.name))),
  ];
}

// Escape closes whatever is open on top.
// In a fight, keys for the action bar: A attack, S special, G guard, W/D advance, Q back off or flee, K skills, I items, E or Enter end turn.
const FIGHT_KEYS: Record<string, string> = { a: 'attack', s: 'special', g: 'guard', w: 'advance', d: 'advance', q: 'back', e: 'end', enter: 'end' };
window.addEventListener('keydown', e => {
  if (!hasGame() || game().view !== 'combat' || ui.panel || ui.lightbox || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'i') { fight.tray = fight.tray === 'items' ? false : 'items'; render(); return; }
  if (k === 'k') { fight.tray = fight.tray === 'skills' ? false : 'skills'; render(); return; }
  if (/^[1-9]$/.test(k) && fight.tray) {
    const pre = fight.tray === 'skills' ? 'skill:' : 'use:';
    const items = [...new Set(actions(game()).filter(a => a.id.startsWith(pre)).map(a => a.id))];
    if (items[+k - 1]) combatTap(game(), items[+k - 1]);
    return;
  }
  let id = FIGHT_KEYS[k];
  if (!id) return;
  if (id === 'back') id = game().combat!.flee && game().combat!.dist === 2 ? 'flee' : 'retreat';
  e.preventDefault();
  combatTap(game(), id);
});

window.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (ui.lightbox) { ui.lightbox = null; render(); }
  else if (ui.panel) setPanel(null);
});
