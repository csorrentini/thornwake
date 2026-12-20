import type { Enemy } from '../engine/types';

export const ENEMIES: Enemy[] = [
  {
    id: 'lone_wolf', name: 'Lean Wolf', hp: 14, armor: 0, speed: 2, tags: ['beast'], xp: 6, gold: [2, 5], loot: 'wolf',
    desc: 'Ribs like barrel hoops. Hunger has made it brave.',
    moves: [
      { name: 'Snap', tell: 'It darts in low, testing you.', dmg: 4, range: 0 },
      { name: 'Circle', tell: 'It paces a slow half-circle, looking for your blind side.', retreat: 1 },
      { name: 'Lunge', tell: 'Its haunches bunch. Its eyes are fixed on your throat.', dmg: 8, range: 0, windup: true },
    ],
  },
  {
    id: 'wolf_pack', name: 'Thornwood Pack', hp: 28, armor: 0, speed: 2, tags: ['beast'], xp: 16, gold: [6, 12], loot: 'wolves',
    desc: 'Four of them, working together like fingers on a hand.',
    moves: [
      { name: 'Harry', tell: 'Two break left, two right. They mean to worry at your legs.', dmg: 5, range: 0, bleed: 1 },
      { name: 'Harry', tell: 'They come again from both sides, snapping.', dmg: 5, range: 0 },
      { name: 'Drag down', tell: 'The big grey one hangs back, then gathers itself to spring.', dmg: 10, range: 0, windup: true },
    ],
  },
  {
    id: 'deserter', name: 'Deserters', hp: 24, armor: 1, speed: 1, tags: ['human'], xp: 12, gold: [10, 18], loot: 'deserter',
    desc: 'Three men in the rags of Warden grey. They fight like people with nowhere left to run.',
    moves: [
      { name: 'Shields up', tell: 'They lock what shields they have and edge toward you.', block: 3 },
      { name: 'Hack', tell: 'The one with the billhook draws back for a plain, ugly swing.', dmg: 6, range: 0 },
      { name: 'Hack', tell: 'Another steps past his friend, blade low.', dmg: 6, range: 0 },
      { name: 'Rush', tell: 'They trade a look. All three set their feet to charge together.', dmg: 10, range: 0, windup: true },
    ],
  },
  {
    id: 'hand_enforcer', name: 'Gilded Hand Enforcer', hp: 30, armor: 2, speed: 1, tags: ['human'], xp: 18, gold: [16, 26], loot: 'enforcer',
    desc: 'Good boots, good mail, a crossbow kept dry under oilcloth. Someone pays this one well.',
    moves: [
      { name: 'Bolt', tell: 'The crossbow comes up, steady, and finds your chest.', dmg: 7, range: 2 },
      { name: 'Reload', tell: 'A boot in the stirrup, both hands hauling the string back.', block: 1 },
      { name: 'Bolt', tell: 'The crossbow levels again.', dmg: 7, range: 2 },
      { name: 'Close in', tell: 'The crossbow is slung. A broad-bladed knife takes its place.', dmg: 8, range: 0 },
    ],
  },
  {
    id: 'fog_wretch', name: 'Fog-Wretch', hp: 18, armor: 0, speed: 1, tags: ['fog'], xp: 10, gold: [4, 9], loot: 'wretch',
    desc: 'It was a person once. The Pall has kept the shape and little else.',
    moves: [
      { name: 'Grasp', tell: 'Its hands open and close, reaching for your warmth.', dmg: 4, range: 0, poison: 1 },
      { name: 'Wail', tell: 'Its jaw unhinges around a sound like wind in a well. The fog thickens to it.', heal: 4 },
      { name: 'Grasp', tell: 'It shuffles forward, arms wide.', dmg: 5, range: 0, poison: 1 },
    ],
  },
  {
    id: 'bog_wight', name: 'Bog-Wight', hp: 40, armor: 1, speed: 1, tags: ['undead'], xp: 26, gold: [20, 30],
    desc: 'Peat-black and root-bound, wearing a torc older than the Keep.',
    moves: [
      { name: 'Root-lash', tell: 'Roots uncoil from its forearms, whipping across the water.', dmg: 6, range: 1 },
      { name: 'Drag under', tell: 'It spreads its arms wide and the mire around your feet begins to pull.', dmg: 12, range: 0, windup: true },
      { name: 'Sink', tell: 'It lowers itself into the black water up to the eyes.', heal: 6, block: 2 },
      { name: 'Root-lash', tell: 'The roots rise again, dripping.', dmg: 6, range: 1, bleed: 1 },
    ],
  },
  {
    id: 'drowned_priest', name: 'The Drowned Priest', hp: 36, armor: 1, speed: 1, tags: ['undead'], xp: 24, gold: [20, 30], loot: 'priest',
    desc: 'Vestments billow around him as if the air were water. The censer in his fist still smokes.',
    moves: [
      { name: 'Censer', tell: 'He swings the censer in a slow, widening arc.', dmg: 7, range: 0 },
      { name: 'Litany', tell: 'His mouth moves. Bubbles rise from it, and the words arrive a moment later.', block: 4 },
      { name: 'Black water', tell: 'He tips his head back. Water climbs the walls toward the ceiling.', dmg: 10, range: 1, windup: true, poison: 2 },
    ],
  },
  {
    id: 'barrow_guardian', name: 'Barrow Guardian', hp: 54, armor: 3, speed: 1, tags: ['undead'], xp: 36, gold: [30, 45], loot: 'guardian',
    desc: 'A king\'s shield-bearer, still at his post. Bronze scales, a long axe, no face behind the helm.',
    moves: [
      { name: 'Shield wall', tell: 'The great shield grinds forward across the flagstones.', block: 4 },
      { name: 'Sweep', tell: 'The long axe swings out wide, hip height.', dmg: 9, range: 1 },
      { name: 'Overhead', tell: 'The axe rises, slowly, all the way above the helm.', dmg: 15, range: 0, windup: true },
    ],
  },
  {
    id: 'pall_shade', name: 'Shade of the Pall', hp: 46, armor: 0, speed: 2, tags: ['fog'], xp: 32, gold: [25, 35], loot: 'shade',
    desc: 'The fog standing up. Where its face should be, yours looks back.',
    moves: [
      { name: 'Cold touch', tell: 'It drifts closer, one long hand extended, almost gently.', dmg: 6, range: 0 },
      { name: 'Engulf', tell: 'It spreads, thinning, until it is on every side of you at once.', dmg: 11, range: 1, windup: true, poison: 2 },
      { name: 'Thin', tell: 'It unravels at the edges, drawing itself back into the mist.', retreat: 1, heal: 5 },
    ],
  },
  {
    id: 'serjeant', name: 'Serjeant Odila Brann', hp: 58, armor: 3, speed: 1, tags: ['human'], xp: 40, gold: [15, 25],
    desc: 'Thirty years on this wall. She has buried everyone who stood beside her, and she will bury you.',
    moves: [
      { name: 'Shield', tell: 'She settles behind her shield, watching your shoulders, not your eyes.', block: 4 },
      { name: 'Cut', tell: 'A short step. The sword comes round tight and fast.', dmg: 8, range: 0 },
      { name: 'Cut', tell: 'She presses, giving you no room to breathe.', dmg: 8, range: 0, bleed: 1 },
      { name: 'Bash and thrust', tell: 'The shield drops an inch. She is about to put her whole weight behind it.', dmg: 13, range: 0, windup: true },
    ],
  },
  {
    id: 'reed_champion', name: 'Harl Eelspear', hp: 50, armor: 1, speed: 2, tags: ['human'], xp: 40, gold: [12, 20],
    desc: 'The Sedge-Mother\'s champion. He moves on the wet stone as if it were dry.',
    moves: [
      { name: 'Thrust', tell: 'The barbed spear flicks out, quick as a heron.', dmg: 7, range: 1, bleed: 1 },
      { name: 'Fade', tell: 'He steps back, light on his feet, spear held crosswise.', retreat: 1, block: 2 },
      { name: 'Leaping thrust', tell: 'He drops into a crouch, spear couched along his arm.', dmg: 12, range: 1, windup: true },
    ],
  },
  {
    id: 'hand_knife', name: 'Varric the Quiet', hp: 46, armor: 1, speed: 2, tags: ['human'], xp: 40, gold: [35, 50],
    desc: 'The Factor\'s other pen. He has not blinked since he stepped out of the dark.',
    moves: [
      { name: 'Knife', tell: 'A flicker of the wrist. The blade has something green along its edge.', dmg: 5, range: 0, poison: 2 },
      { name: 'Thrown knives', tell: 'His off hand dips to the bandolier across his chest.', dmg: 6, range: 2 },
      { name: 'Knife', tell: 'He slides in sideways, close enough to smell.', dmg: 5, range: 0, bleed: 1 },
      { name: 'Throat-cut', tell: 'He goes very still. Then his weight shifts to his back foot.', dmg: 12, range: 0, windup: true },
    ],
  },
  {
    id: 'river_wretch', name: 'The Weir-Thing', hp: 30, armor: 0, speed: 1, tags: ['undead'], xp: 18, gold: [14, 22], loot: 'river',
    desc: 'It has been caught in the weir so long that the weir has become part of it: stakes, netting, a ferryman\'s lost pole.',
    moves: [
      { name: 'Net-drag', tell: 'Sodden netting flops across the planks toward your ankles.', dmg: 5, range: 1 },
      { name: 'Drown', tell: 'It heaves its whole weight up out of the water and leans over you.', dmg: 11, range: 0, windup: true },
      { name: 'Submerge', tell: 'It slides back under. The river closes without a ripple.', heal: 5, block: 2 },
    ],
  },
  {
    id: 'deserter_captain', name: 'Captain Renn Halvard', hp: 44, armor: 2, speed: 1, tags: ['human'], xp: 30, gold: [18, 28], loot: 'captain',
    desc: 'He kept his badge when the others cut theirs off. He keeps the crossbow cleaner than himself.',
    moves: [
      { name: 'Bolt', tell: 'He sights along the stock without hurry, as if at the butts.', dmg: 8, range: 2 },
      { name: 'Reload', tell: 'He steps behind the broken parapet, working the windlass.', block: 2 },
      { name: 'Bolt', tell: 'The crossbow comes up over the stones again.', dmg: 8, range: 2 },
      { name: 'Buckler rush', tell: 'He drops the crossbow on its sling and slips a buckler onto his fist.', dmg: 11, range: 0, windup: true },
    ],
  },
  {
    id: 'ember_wisp', name: 'Ember-Wisp', hp: 24, armor: 0, speed: 2, tags: ['fog'], xp: 20, gold: [10, 16], loot: 'wisp',
    desc: 'A knot of white fire the size of a wren, darting between the kilns. Where it rests, stone glows.',
    moves: [
      { name: 'Scorch', tell: 'It zips toward you in a bright, erratic line.', dmg: 5, range: 1 },
      { name: 'Flare', tell: 'It stops dead in the air and begins to swell, brightening.', dmg: 12, range: 1, windup: true },
      { name: 'Gutter', tell: 'It dims and sinks toward the nearest kiln mouth, feeding.', heal: 6, retreat: 1 },
    ],
  },
  {
    id: 'hanged_man', name: 'The Hanged Man', hp: 38, armor: 0, speed: 1, tags: ['undead'], xp: 26, gold: [16, 26], loot: 'hanged',
    desc: 'He lands on his feet. The rope comes with him, trailing, and it moves like something that has opinions.',
    moves: [
      { name: 'Rope-lash', tell: 'The rope rises off the ground behind him like a snake smelling the air.', dmg: 6, range: 1, bleed: 1 },
      { name: 'Whisper', tell: 'He is telling you something. You find you have stopped to listen.', block: 3 },
      { name: 'Throttle', tell: 'He spreads the noose wide in both hands and walks toward you, smiling.', dmg: 12, range: 0, windup: true },
    ],
  },
  {
    id: 'toll_keeper', name: 'Toll-Keeper Brask', hp: 36, armor: 3, speed: 1, tags: ['human'], xp: 26, gold: [25, 40], loot: 'tollman',
    desc: 'Plate from neck to knee, bought with other people\'s pennies. He fights like a man who has never been hit.',
    moves: [
      { name: 'Halberd', tell: 'The halberd swings round in a flat, contemptuous arc.', dmg: 8, range: 1 },
      { name: 'Brace', tell: 'He plants the butt of the halberd and squares up behind it.', block: 3 },
      { name: 'Halberd', tell: 'He jabs with the spike, keeping you at the end of it.', dmg: 8, range: 1 },
      { name: 'Chop', tell: 'He lifts the halberd high, both hands at the very end of the shaft.', dmg: 13, range: 1, windup: true },
    ],
  },
  {
    id: 'night_wretches', name: 'Things at the Door', hp: 36, armor: 0, speed: 1, tags: ['fog'], xp: 24, gold: [10, 18], loot: 'wretch',
    desc: 'Three or four of them, or one in several places. They knock before they come in. That is the worst of it.',
    moves: [
      { name: 'Scratch', tell: 'Fingers come through the gap under the door, feeling along the floor.', dmg: 5, range: 0, poison: 1 },
      { name: 'Press', tell: 'The door bows inward. All of them are leaning on it at once.', dmg: 10, range: 0, windup: true },
      { name: 'Scratch', tell: 'One is at the shutter now, working at the latch.', dmg: 5, range: 0 },
    ],
  },
];

// ---- Tougher quarry for the bounty board and the open road -------------------
import { ELITES } from './roads';
ENEMIES.push(...ELITES);
