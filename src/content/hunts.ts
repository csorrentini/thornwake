// Legendary hunts and the Keep forge. Merged into the item and scene lists by items.ts and scenes.ts.
// Each hunt is three pieces in three places and a maker to join them, with a choice about what to do with the result.
import { GEAR_SLOTS, SLOT_NAMES, type BaseItem, type Choice, type GearSlot, type Scene } from '../engine/types';

const key = (id: string, name: string, desc: string): BaseItem => ({ id, name, slot: 'key', value: 0, desc });

export const HUNT_BASES: BaseItem[] = [
  { id: 'pall_glass', name: 'Pall-Glass', slot: 'material', value: 30, desc: 'Fog set hard as glass where something strong died. A smith can reforge with it.' },

  key('crown_band', 'Crown Band', 'A bronze brow-band, green with age. Two sockets stand empty.'),
  key('crown_points', 'Crown Points', 'Three bronze tines on a bar, tagged with a Gilded Hand pledge number.'),
  key('crown_stone', 'Crown Stone', 'A dull red stone the size of a thumb joint. Warm, underground.'),
  key('spear_head', 'Heron Spearhead', 'A long barbed head of black bog-iron, still mortared at the socket.'),
  key('spear_shaft', 'Bog-Oak Shaft', 'Seven feet of oak the marsh has turned to something like stone.'),
  key('harness_plate', 'Lantern Breastplate', 'Dented steel with a lantern chased over the heart.'),
  key('harness_pauldrons', 'Gnawed Pauldrons', 'A pair of shoulder plates. Something has been at the straps.'),
  key('harness_clasp', 'Lantern Clasp', 'A badge-clasp of the First Lantern, left where the climb begins.'),
  key('staff_heartwood', 'Lightning Heartwood', 'A split of oak from where the bolt went in. It hums against the teeth.'),
  key('staff_pin', 'Axle Pin', 'The iron pin of a wheel that turns with no water. It is turning now, slightly, in your hand.'),
  key('staff_coal', 'Shrine Coal', 'A coal from the crossroads lantern. It has not gone out in your pocket.'),

  { id: 'ninth_crown', name: 'Crown of the Ninth King', slot: 'charm', value: 220, unique: true, mods: { startAp: 1, guard: 3, maxHp: 8 }, desc: 'Made for a king who was never crowned. It fits.' },
  { id: 'herons_reach', name: "Heron's Reach", slot: 'weapon', value: 220, unique: true, weapon: { kind: 'spear', dmg: 7, ap: 2, range: 1, scale: 'finesse' }, mods: { poison: 2, opening: 4, pierce: 2 }, desc: 'The first Sedge-Mother fished with it. Not for fish.' },
  { id: 'lantern_harness', name: 'First Lantern Harness', slot: 'armor', value: 220, unique: true, mods: { armor: 4, thorns: 2, regen: 1 }, desc: 'Its captain was hanged in it. It has not let anyone down since.' },
  { id: 'emberwake', name: 'Emberwake', slot: 'weapon', value: 220, unique: true, weapon: { kind: 'staff', dmg: 7, ap: 2, range: 2, scale: 'wits' }, mods: { burn: 3, vsUndead: 2, regen: 1 }, desc: 'Oak, iron and one coal that remembers the Beacon.' },
];

/** Loot tables of the valley's strongest foes: each also leaves a piece of Pall-glass. */
export const GLASS_FROM = ['guardian', 'shade', 'priest', 'captain', 'tollman', 'hanged', 'river'];

/** Codex hints for one-of-a-kind items not yet found. */
export const UNIQUE_HINTS: Record<string, string> = {
  marens_brand: 'Lies with the last Keeper, in the Deep Barrow.',
  priest_censer: 'Carried by what still prays in the Drowned Chapel.',
  stagheart_bow: 'Made from the Pale One of the Thornwood. It has to die first.',
  wight_fang: 'Given by the marsh, in the Sink, to someone who settles with the Bog-Wight.',
  antler_charm: 'Left by the Pale One of the Thornwood, for someone who lowers their weapon.',
  witch_lamp: "The hedge-witch's own light. It turns up on the fog roads.",
  warden_tabard: 'Worn by those who take the Warden oath at Greywatch Keep.',
  reed_charm: 'Tied on by the Sedge-Mother, for those Reedwater calls kin.',
  hand_signet: 'Given by the Gilded Hand to people it finds useful.',
  kiln_spark: 'Stays with whoever makes peace with the seventh kiln.',
  last_light: 'Hangs on the wall of the Broken Tower, with the Third Lantern.',
  dunmore_knife: 'In the boot of a man on Gallows Hill who keeps his promises.',
  ferry_pole: 'Wedged in the weir at the Ferry Landing.',
  witherfield_quilt: 'Given at Witherfield Farm, to whoever is still there in the morning.',
  hanged_coin: 'Under the tongue of the Hanged Man.',
  ninth_crown: 'In three pieces. Ask Hod, the smith at Greywatch Keep.',
  herons_reach: 'In three pieces. Ask the net-menders at Reedwater, before the chapel drowns.',
  lantern_harness: 'In three pieces. Read the gallows post on Gallows Hill.',
  emberwake: 'Not yet made. Ask the burners at the Charcoal Kilns about their first fire.',
};

const J = {
  crown: 'The Ninth Crown: a band under the ring-stones of the Barrow Downs (the right stone only shows at night), points pledged at the Tollhouse, a stone in the Deep Barrow. Hod at the Keep forge will join them.',
  spear: "Heron's Reach: the head is walled into the altar of the Drowned Chapel, the shaft marks the old channel in the Sink. {sink|Both will be under the Pall by the # day.|Both lie at the edge of the Pall.} Reedwater's net-menders will bind them.",
  harness: 'The First Lantern Harness: breastplate in the flooded cut at Greywatch Quarry, pauldrons dragged to a wolf den in the Thornwood, clasp left at the foot of the Beacon Stair. Hod at the Keep forge will rivet them.',
  staff: 'Emberwake: lightning heartwood from the Hollow Oak, the axle pin of the Old Mill, a coal from the Crossroads Shrine. Ysa will fire it in the seventh kiln.',
};

const FORGE_WORDS: Record<GearSlot, [string, string]> = {
  weapon: ['your weapon', 'He sights down it, then tests the edge with his thumb.'],
  head: ['your helm or hood', 'He turns it on his fist like a head.'],
  armor: ['your body armour', 'He hangs it on the dummy by the bellows and walks round it twice.'],
  hands: ['your gloves', 'He works the fingers one by one.'],
  legs: ['your leg-pieces', 'He lays them across the anvil and grunts.'],
  feet: ['your boots', 'He knocks the heels together and listens.'],
  charm: ['what you wear at your neck', 'He holds it to the light and says nothing for a while.'],
  ring: ['your ring', 'He rolls it across his palm. "Small work. Fiddly work."'],
};
/** One bench per piece you can wear: temper it, or reforge it a grade higher. */
function forgeScene(sl: GearSlot): Scene {
  const [what, look] = FORGE_WORDS[sl];
  return {
    id: `forge_${sl}`, title: 'At the Anvil',
    text: `You hand Hod ${what}. ${look}\n\n"Temper it and it gains a property. Reforge it and it becomes a better thing than it was. Not both at once, and not for free."`,
    choices: [
      { text: 'Temper it: a new property (1 ore, 15 gold)', if: [{ worn: sl }, { has: 'ore' }, { gold: 15 }], do: [{ take: 'ore' }, { gold: -15 }, { upgrade: sl }] },
      { text: 'Reforge it to Fine (2 ore, 20 gold)', if: [{ grade: sl, is: 'common' }, { has: 'ore', n: 2 }, { gold: 20 }], do: [{ take: 'ore', qty: 2 }, { gold: -20 }, { regrade: sl }] },
      { text: 'Reforge it to Rare (1 Pall-glass, 40 gold)', if: [{ grade: sl, is: 'fine' }, { has: 'pall_glass' }, { gold: 40 }], do: [{ take: 'pall_glass' }, { gold: -40 }, { regrade: sl }] },
      { text: 'Reforge it to Relic (2 Pall-glass, 80 gold)', if: [{ grade: sl, is: 'rare' }, { has: 'pall_glass', n: 2 }, { gold: 80 }], do: [{ take: 'pall_glass', qty: 2 }, { gold: -80 }, { regrade: sl }] },
      { text: 'Back to the forge', goto: 'keep_forge' },
    ],
  };
}

export const HUNT_SCENES: Scene[] = [
  ...GEAR_SLOTS.map(forgeScene),
  {
    id: 'keep_forge_gear', title: 'The Keep Forge',
    text: 'Hod wipes his hand on his apron. "Show me, then. One piece at a time."',
    choices: [
      ...GEAR_SLOTS.filter(sl => sl !== 'weapon').map(sl => ({ text: `The ${SLOT_NAMES[sl].toLowerCase()} piece`, if: [{ worn: sl }], goto: `forge_${sl}` })),
      { text: 'Back to the forge', goto: 'keep_forge' },
    ],
  },
  // ------------------------------------------------------------------ The Keep forge
  {
    id: 'keep_forge', title: 'The Keep Forge',
    text: `Hod the smith works one-handed; the other sleeve is pinned. The forge is the only warm room in the Keep. "Tempering puts an edge on what you have," he says. "Reforging makes it a better thing than it was. That takes Pall-glass, and Pall-glass takes killing something that mattered."`,
    also: [
      { if: [{ flag: 'hunt_crown' }, { notFlag: 'crown_made' }], text: 'A space on his bench has been cleared and left empty, the size of a crown.' },
    ],
    choices: [
      { text: 'Look over what he has for sale', shop: 'keep_smith' },
      { text: 'Have him work on your weapon', goto: 'forge_weapon' },
      { text: 'Have him work on something you wear', goto: 'keep_forge_gear' },
      { text: 'Ask what he would make, if he could make anything', once: 'hod_asked', goto: 'hunt_hod' },
      { text: 'Have him join the Ninth Crown (1 Pall-glass, 30 gold)', if: [{ flag: 'hunt_crown' }, { notFlag: 'crown_made' }, { has: 'crown_band' }, { has: 'crown_points' }, { has: 'crown_stone' }, { has: 'pall_glass' }, { gold: 30 }], goto: 'hunt_crown_made' },
      { text: 'Have him rivet the First Lantern Harness (2 ore, 30 gold)', if: [{ flag: 'hunt_harness' }, { notFlag: 'harness_made' }, { has: 'harness_plate' }, { has: 'harness_pauldrons' }, { has: 'harness_clasp' }, { has: 'ore', n: 2 }, { gold: 30 }], goto: 'hunt_harness_made' },
      { text: 'Back to the yard', goto: 'keep' },
    ],
  },
  {
    id: 'hunt_hod', title: 'What Hod Would Make',
    text: `He puts the hammer down, which he has not done for anyone else. "The stone kings had nine thrones and eight crowns. The ninth was made and never worn: broken in three the night before the crowning, and the pieces sent three ways so no one could finish what was started. A band, the points, the stone." He looks at his one hand. "I could join it. I have always known I could."

He tells you where the stories put the pieces. Then, because you listened, he tells you the other things worth a smith's envy: a spear the Mireborn lost to the chapel-builders, a hanged captain's harness, and a fire the charcoal-burners will not talk about to strangers.`,
    choices: [
      { text: 'Remember all of it', do: [{ setFlag: 'hunt_crown' }, { journal: J.crown }, { journal: 'Hod named three more things worth finding: ask the net-menders at Reedwater, read the post on Gallows Hill, and ask the burners at the Charcoal Kilns about their first fire.' }], goto: 'keep_forge' },
    ],
  },

  // ------------------------------------------------------------------ The Ninth Crown
  {
    id: 'hunt_crown_downs', title: 'The Ring-Stones',
    text: `Every mound on the Downs wears a ring of stones, and by the stories the band lies under one stone of one ring.`,
    also: [
      { if: [{ not: { watch: 2 } }], text: 'By daylight they are all alike: grey, lichened, leaning. You could dig for a year. The stories say the right stone shows itself at night.' },
      { if: [{ watch: 2 }], text: 'In the dark, one stone on the third mound is not dark. A line of green light, thin as a hair, runs round its foot where bronze lies close under the turf.' },
    ],
    choices: [
      { text: 'Dig at the foot of the lit stone', if: [{ watch: 2 }], do: [{ setFlag: 'crown_band_found' }, { give: 'crown_band' }, { xp: 8 }], goto: 'downs' },
      { text: 'Wait here for nightfall: one watch', if: [{ not: { watch: 2 } }], do: [{ time: 1 }] },
      { text: 'Leave it for now', goto: 'downs' },
    ],
  },
  {
    id: 'hunt_crown_toll', title: 'Pledge Number Forty',
    text: `The clerk finds it in the pledge book without looking up. "Bronze, three tines on a bar, pledged by a Warden quartermaster against lamp oil, never redeemed. Forty-five gold clears the pledge." The box is on the shelf behind the grille, an arm's length away.`,
    choices: [
      { text: 'Pay the pledge (45 gold)', if: [{ gold: 45 }], do: [{ gold: -45 }, { setFlag: 'crown_points_found' }, { give: 'crown_points' }], goto: 'toll' },
      { text: 'Have it released on the Hand\'s own account', if: [{ rep: 'hand', gte: 2 }], do: [{ setFlag: 'crown_points_found' }, { give: 'crown_points' }], goto: 'toll' },
      { text: 'Lift it through the grille while the clerk writes', if: [{ stat: 'finesse', gte: 5 }], do: [{ setFlag: 'crown_points_found' }, { give: 'crown_points' }, { rep: 'hand', by: -1 }], goto: 'toll' },
      { text: 'Leave it on the shelf', goto: 'toll' },
    ],
  },
  {
    id: 'hunt_crown_barrow', title: 'The Ninth Throne',
    text: `Eight kings sit crowned in their niches. The ninth niche holds a throne and a stone hand resting on its arm, closed, with nothing above the wrist: the king was never carved. Something red shows between the fingers.`,
    choices: [
      { text: 'Prise the fingers open', if: [{ stat: 'might', gte: 4 }], do: [{ setFlag: 'crown_stone_found' }, { give: 'crown_stone' }, { xp: 8 }], goto: 'barrow' },
      { text: 'Work it out past the edges of the stone, and bleed for it', do: [{ hp: -6 }, { setFlag: 'crown_stone_found' }, { give: 'crown_stone' }, { xp: 8 }], goto: 'barrow' },
      { text: 'Leave the hand closed', goto: 'barrow' },
    ],
  },
  {
    id: 'hunt_crown_made', title: 'The Ninth Crown',
    text: `Hod works through the night and lets no one hold the tongs for him. The band takes the points as if it had been waiting. The stone goes in last, and when it seats, the forge fire leans toward it.

He holds the crown out at arm's length. "Made for a king who never was. I'd not tell the Serjeant you have it. And I'd think about whose it is before you get used to the weight."`,
    choices: [
      { text: 'Take the crown', do: [{ take: 'crown_band' }, { take: 'crown_points' }, { take: 'crown_stone' }, { take: 'pall_glass' }, { gold: -30 }, { setFlag: 'crown_made' }, { give: 'ninth_crown' }, { xp: 20 }, { journal: 'Hod joined the Ninth Crown. He wondered aloud whose it is. There is an empty throne in the Deep Barrow.' }], goto: 'keep_forge' },
    ],
  },
  {
    id: 'hunt_crown_given', title: 'Nine Crowned',
    text: `You set the crown on the arm of the ninth throne, beside the open stone hand. Nothing moves. But the hall's cold changes, the way a room changes when someone who was standing sits down, and eight stone heads are, you would swear, a finger's width lower than they were.

You walk out lighter, and not only by the weight of bronze.`,
    choices: [
      { text: 'Leave them to their hall', do: [{ stat: 'might', by: 1 }, { stat: 'finesse', by: 1 }, { stat: 'wits', by: 1 }, { xp: 30 }, { journal: 'You gave the Ninth Crown back to the empty throne. The kings were grateful, in their way.' }], goto: 'barrow' },
    ],
  },

  // ------------------------------------------------------------------ Heron's Reach
  {
    id: 'hunt_spear_start', title: 'The Net-Menders',
    text: `Three old women mend nets on the lowest walkway and talk without looking up. When you ask what Reedwater has lost, the needles stop.

"The Reach," says the eldest. "First Mother's spear. When the lantern-priests built on our water they broke it, so we'd have nothing to raise against the building. The head they walled into their altar. The shaft they drove into the Sink to mark the channel for their boats." She bites off a thread. {sink|"The water is taking the chapel back. By the # day the fog has the Sink. Then it's gone for good, and we're a people who used to have a spear."|"The water has the chapel to its lintel and the fog sits on the Sink. Nobody goes to either. So we're a people who used to have a spear."}`,
    choices: [
      { text: 'Say you will look for it', do: [{ setFlag: 'hunt_spear' }, { journal: J.spear }], goto: 'reedwater' },
      { text: 'Say nothing, and go', goto: 'reedwater' },
    ],
  },
  {
    id: 'hunt_spear_chapel', title: 'The Altar',
    text: `The altar is a block of dressed stone under two feet of water. On its eastern face, one course of mortar is a different colour, and behind it something long and black shows where the damp has opened a seam.`,
    choices: [
      { text: 'Break the mortar out with whatever you have: one watch', do: [{ time: 1 }, { setFlag: 'spear_head_found' }, { give: 'spear_head' }, { xp: 8 }], goto: 'chapel' },
      { text: 'Lever the whole course away at once', if: [{ stat: 'might', gte: 5 }], do: [{ setFlag: 'spear_head_found' }, { give: 'spear_head' }, { xp: 8 }], goto: 'chapel' },
      { text: 'Leave the altar whole', goto: 'chapel' },
    ],
  },
  {
    id: 'hunt_spear_sink', title: 'The Channel Marker',
    text: `Among the leaning stones stands one post that is not stone: black oak, seven feet clear of the water, straight where everything else has slumped. The marsh has closed round its foot like a fist.`,
    choices: [
      { text: 'Rock it loose, a hand\'s width at a time: one watch', do: [{ time: 1 }, { setFlag: 'spear_shaft_found' }, { give: 'spear_shaft' }, { xp: 8 }], goto: 'sink' },
      { text: 'Read how the mud lies, and draw it out along the old channel', if: [{ stat: 'wits', gte: 5 }], do: [{ setFlag: 'spear_shaft_found' }, { give: 'spear_shaft' }, { xp: 8 }], goto: 'sink' },
      { text: 'Leave the marker standing', goto: 'sink' },
    ],
  },
  {
    id: 'hunt_spear_bind', title: 'The Binding',
    text: `The net-menders take head and shaft without a word and bind them with eel-skin cord, wet, in a pattern you cannot follow. By the time the cord has dried the whole walkway is full of people, standing quietly.

The eldest holds the spear across both palms. "It's ours. You found it. Both of those are true." She does not hold it out, and she does not draw it back.`,
    choices: [
      { text: 'Take the spear: you will need it more than they will', do: [{ take: 'spear_head' }, { take: 'spear_shaft' }, { setFlag: 'spear_made' }, { give: 'herons_reach' }, { xp: 20 }, { journal: "You carry Heron's Reach. Reedwater watched you take it." }], goto: 'reedwater' },
      { text: 'Leave it with Reedwater, where it belongs', do: [{ take: 'spear_head' }, { take: 'spear_shaft' }, { setFlag: 'spear_made' }, { rep: 'mireborn', by: 3 }, { xp: 30 }, { pickLoot: 'cache_great' }, { journal: "You gave Heron's Reach back to Reedwater. They opened the longhouse chests for you." }], goto: 'reedwater' },
    ],
  },

  // ------------------------------------------------------------------ The First Lantern Harness
  {
    id: 'hunt_harness_start', title: 'The Gallows Post',
    text: `Under the Wardens' board, older cuts run down the upright: names, most worn smooth. One is deeper than the rest and has been recut by someone, more than once.

CAPT. ALDER VANCE, FIRST LANTERN. HANGED IN HIS HARNESS FOR HOLDING THE STAIR AGAINST ORDERS. Below, smaller, three lines in three different hands: the breast to the quarrymaster for his debt. The shoulders the wolves had, Thornwood side. The clasp I put back where he stood. Forgive us.`,
    choices: [
      { text: 'Copy the lines down', do: [{ setFlag: 'hunt_harness' }, { journal: J.harness }], goto: 'gallows' },
      { text: 'Leave the dead their post', goto: 'gallows' },
    ],
  },
  {
    id: 'hunt_harness_quarry', title: 'The Flooded Cut',
    text: `The deepest cut of the quarry has filled with green water. On a ledge a yard under the surface sits an iron-strapped chest, where a quarrymaster once kept what he was owed.`,
    choices: [
      { text: 'Haul the chest up onto the bank', if: [{ stat: 'might', gte: 4 }], do: [{ setFlag: 'harness_plate_found' }, { give: 'harness_plate' }, { xp: 8 }], goto: 'quarry' },
      { text: 'Go in after it, and work the straps loose under water', do: [{ hp: -5 }, { setFlag: 'harness_plate_found' }, { give: 'harness_plate' }, { xp: 8 }], goto: 'quarry' },
      { text: 'Leave it on its ledge', goto: 'quarry' },
    ],
  },
  {
    id: 'hunt_harness_den', title: 'The Den',
    text: `The den is under a fallen oak on the Thornwood's northern edge, and it stinks. Among the bones at the back are two steel shoulder plates, the straps chewed to rags, the lantern on each still plain.`,
    choices: [
      { text: 'Take the pauldrons', do: [{ setFlag: 'harness_pauldrons_found' }, { give: 'harness_pauldrons' }, { loot: 'wolves' }], goto: 'thornwood' },
    ],
  },
  {
    id: 'hunt_harness_made', title: 'The First Lantern Harness',
    text: `Hod lays the pieces out and is quiet for a while. "Vance's. My father fitted it." He replaces every strap, beats out the dent over the heart and then, after thinking about it, puts the dent back.

"The Serjeant would give a great deal to have this hang in the hall again," he says. "It would also keep you alive. I'll not tell you which matters more."`,
    choices: [
      { text: 'Take the harness', do: [{ take: 'harness_plate' }, { take: 'harness_pauldrons' }, { take: 'harness_clasp' }, { take: 'ore', qty: 2 }, { gold: -30 }, { setFlag: 'harness_made' }, { give: 'lantern_harness' }, { xp: 20 }, { journal: 'Hod rebuilt the First Lantern Harness. The Serjeant would want it for the hall.' }], goto: 'keep_forge' },
    ],
  },

  // ------------------------------------------------------------------ Emberwake
  {
    id: 'hunt_staff_start', title: 'The First Fire',
    text: `Ysa looks at you for a long moment, then at the seventh kiln. "Every burn here was lit from the burn before. Back and back. The first was lit from the Beacon, the year it was kindled, and carried down in a clay pot." She wipes her hands, which does nothing. "So what's in these kilns is the Beacon's fire, the only piece of it still burning anywhere. We don't say so. People would come."

"You could carry it, if you had the right thing to carry it in. Oak the lightning chose. Iron that moves by itself. And a coal that was given, not struck, to wake it. Bring me those and I'll fire them together. One night."`,
    choices: [
      { text: 'Ask where such things are found', do: [{ setFlag: 'hunt_staff' }, { journal: J.staff }], goto: 'kiln' },
      { text: 'Tell her the secret is safe, and leave it there', goto: 'kiln' },
    ],
  },
  {
    id: 'hunt_staff_made', title: 'Emberwake',
    text: `Ysa opens the seventh kiln's cold mouth, lays the heartwood in with the pin driven through its head, and sets the shrine coal against it. Then she bricks it up and sits down with her back to the warmth, and so do you.

At dawn she breaks the seal. The staff is black, hard and unburnt, and at its head the pin turns slowly round a point of light that is not quite a flame.`,
    choices: [
      { text: 'Take it up', do: [{ take: 'staff_heartwood' }, { take: 'staff_pin' }, { take: 'staff_coal' }, { time: 1 }, { setFlag: 'staff_made' }, { give: 'emberwake' }, { xp: 20 }, { journal: "Ysa fired Emberwake in the seventh kiln. It carries a piece of the Beacon's first fire." }], goto: 'kiln' },
    ],
  },
];

const hid = (flag: string, found: string) => [{ flag }, { notFlag: found }];

/** Extra choices slotted into existing scenes, just above each scene's last choice. */
export const HUNT_CHOICES: Record<string, Choice[]> = {
  // Starts
  reedwater: [
    { text: 'Sit with the net-menders', if: [{ notFlag: 'hunt_spear' }], goto: 'hunt_spear_start' },
    { text: 'Bring the spearhead and shaft to the net-menders', if: [{ flag: 'hunt_spear' }, { notFlag: 'spear_made' }, { has: 'spear_head' }, { has: 'spear_shaft' }], goto: 'hunt_spear_bind' },
  ],
  gallows: [
    { text: 'Read the names cut into the gallows post', if: [{ notFlag: 'hunt_harness' }], goto: 'hunt_harness_start' },
  ],
  kiln: [
    { text: 'Ask Ysa where the kilns got their first fire', if: [{ notFlag: 'hunt_staff' }], goto: 'hunt_staff_start' },
    { text: 'Give Ysa the heartwood, the pin and the coal: one watch', if: [{ flag: 'hunt_staff' }, { notFlag: 'staff_made' }, { has: 'staff_heartwood' }, { has: 'staff_pin' }, { has: 'staff_coal' }], goto: 'hunt_staff_made' },
  ],
  // The Ninth Crown
  downs: [{ text: 'Search the ring-stones for the crown band', if: hid('hunt_crown', 'crown_band_found'), goto: 'hunt_crown_downs' }],
  toll: [{ text: 'Ask the clerk about an unredeemed pledge of bronze', if: hid('hunt_crown', 'crown_points_found'), goto: 'hunt_crown_toll' }],
  barrow: [
    { text: 'Look at the ninth throne', if: hid('hunt_crown', 'crown_stone_found'), goto: 'hunt_crown_barrow' },
    { text: 'Set the Ninth Crown on the empty throne', if: [{ flag: 'crown_made' }, { has: 'ninth_crown' }], hideIfLocked: true, once: 'crown_given', do: [{ take: 'ninth_crown' }], goto: 'hunt_crown_given' },
  ],
  // Heron's Reach
  chapel: [{ text: 'Wade to the altar and look for the walled-in spearhead', if: hid('hunt_spear', 'spear_head_found'), goto: 'hunt_spear_chapel' }],
  sink: [{ text: 'Find the old channel marker', if: hid('hunt_spear', 'spear_shaft_found'), goto: 'hunt_spear_sink' }],
  // The First Lantern Harness
  quarry: [{ text: 'Climb down to the flooded cut', if: hid('hunt_harness', 'harness_plate_found'), goto: 'hunt_harness_quarry' }],
  thornwood: [{ text: 'Track the wolves to their den, Thornwood side', if: hid('hunt_harness', 'harness_pauldrons_found'), combat: { enemy: 'wolf_pack', win: 'hunt_harness_den', distance: 2 } }],
  stair: [{ text: 'Search the first landing, where a captain once stood: one watch', if: hid('hunt_harness', 'harness_clasp_found'), do: [{ time: 1 }, { setFlag: 'harness_clasp_found' }, { give: 'harness_clasp' }, { xp: 8 }] }],
  keep: [
    { text: 'Stand a watch on the wall for pay: one watch (15 gold)', do: [{ time: 1 }, { gold: 15 }] },
  ],
  ford: [
    { text: 'Load carts for the families leaving: one watch (12 gold)', do: [{ time: 1 }, { gold: 12 }] },
  ],
  keep_serjeant: [
    { text: "Give her Captain Vance's harness, for the hall", if: [{ flag: 'harness_made' }, { has: 'lantern_harness' }], hideIfLocked: true, once: 'harness_given', do: [{ take: 'lantern_harness' }, { rep: 'wardens', by: 3 }, { gold: 60 }, { xp: 30 }, { journal: 'The First Lantern Harness hangs in the hall at Greywatch again. The Wardens will not forget it.' }] },
  ],
  // Emberwake
  oak: [
    { text: 'Ask Nan for a split of the lightning heartwood (2 Pallbloom)', if: [...hid('hunt_staff', 'staff_heartwood_found'), { has: 'herb', n: 2 }], do: [{ take: 'herb', qty: 2 }, { setFlag: 'staff_heartwood_found' }, { give: 'staff_heartwood' }] },
    { text: 'Buy a split of the lightning heartwood (15 gold)', if: [...hid('hunt_staff', 'staff_heartwood_found'), { gold: 15 }], do: [{ gold: -15 }, { setFlag: 'staff_heartwood_found' }, { give: 'staff_heartwood' }] },
  ],
  mill: [{ text: 'Knock the pin out of the turning wheel: one watch', if: hid('hunt_staff', 'staff_pin_found'), do: [{ time: 1 }, { setFlag: 'staff_pin_found' }, { give: 'staff_pin' }, { xp: 8 }] }],
  shrine: [
    { text: 'Leave an offering and ask the lantern for a coal (10 gold)', if: [...hid('hunt_staff', 'staff_coal_found'), { gold: 10 }], do: [{ gold: -10 }, { setFlag: 'staff_coal_found' }, { give: 'staff_coal' }] },
    { text: 'Take a coal from the shrine lantern without asking', if: hid('hunt_staff', 'staff_coal_found'), do: [{ setFlag: 'staff_coal_found' }, { give: 'staff_coal' }, { rep: 'wardens', by: -1 }] },
  ],
};
