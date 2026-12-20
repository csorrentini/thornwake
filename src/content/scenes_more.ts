// Second wave: six new places, trainers, and threads that cross the three factions.
// Merged into SCENES at the bottom of scenes.ts.
import type { Choice, Scene } from '../engine/types';

export const MORE_SCENES: Scene[] = [
  // ---------------------------------------------------------------- The Ferry Landing
  {
    id: 'ferry', title: 'The Ferry Landing',
    text: `A plank jetty, a flat-bottomed boat on a chain, and a ferryman who looks carved from the same wood as both. The river runs the colour of strong tea.`,
    also: [
      { if: [{ notFlag: 'weir_done' }], text: 'Downstream the old weir sags under the weight of something caught in it. The current breaks around the shape and cannot move it.' },
      { if: [{ flag: 'ferry_pass' }], text: '"Reedwater when you like," says Osk. "Two watches by water, and nothing on the river but us." The river road is open on your map.' },
    ],
    choices: [
      { text: 'Talk to the ferryman', goto: 'ferry_osk' },
      { text: 'See what the river brought down', shop: 'ferry' },
      { text: 'Walk out along the weir', if: [{ notFlag: 'weir_done' }], goto: 'ferry_weir' },
      { text: 'Haul up the strongbox sunk beside the jetty', if: [{ stat: 'might', gte: 4 }], once: 'ferry_box', do: [{ gold: 18 }, { pickLoot: 'cache_small' }] },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'ferry_osk', title: 'Osk',
    text: `"Used to run to Reedwater twice a day," says Osk. "Then that came down in the spring flood and stuck in the weir. Took my pole. Near enough took me."

He spits in the river, politely, downstream. "Shift it and I'll carry you free as long as there's a river. Or pay me eight for the fright and I'll risk the crossing whenever you ask."`,
    choices: [
      { text: 'Pay for passage (8 gold)', if: [{ notFlag: 'ferry_pass' }, { gold: 8 }], do: [{ gold: -8 }, { setFlag: 'ferry_pass' }, { journal: 'Osk will ferry you between the Landing and Reedwater.' }] },
      { text: 'Show him the Gilded Signet', if: [{ notFlag: 'ferry_pass' }, { has: 'hand_signet' }], hideIfLocked: true, do: [{ setFlag: 'ferry_pass' }, { journal: 'Osk will ferry you between the Landing and Reedwater.' }] },
      { text: 'Ask what he has seen on the river', once: 'ferry_talk', goto: 'ferry_talk' },
      { text: 'Give him back his pole', if: [{ has: 'ferry_pole' }], once: 'ferry_return', do: [{ take: 'ferry_pole' }, { give: 'river_pearl', rarity: 'relic' }, { xp: 12 }] },
      { text: 'Back to the jetty', goto: 'ferry' },
    ],
  },
  {
    id: 'ferry_talk', title: 'Osk',
    text: `"Barges," he says. "Gilded Hand barges, low in the water, going up to the Tollhouse by night. Lamp oil. You could smell it."

"Nothing odd in that, you'd say, with the light out and everyone wanting lamps. Only I counted back. They went up the night before the Beacon died. Not after. Before."

He looks at you sidelong. "I don't know what that means. I'm a ferryman. But the Tollhouse keeps books."`,
    choices: [{ text: 'Remember it', do: [{ setFlag: 'knows_ledger' }, { journal: 'Hand barges carried lamp oil to the Tollhouse the night BEFORE the Beacon went out. The Tollhouse keeps a ledger.' }], goto: 'ferry_osk' }],
  },
  {
    id: 'ferry_weir', title: 'The Weir',
    text: `The stakes are slick and the planking is mostly gone. Halfway out you can see what is caught: netting, timber, a ferryman's pole, and inside all of it something that used to be a person and has been growing.

It opens. You could not say which part.`,
    choices: [
      { text: 'Fight it on the planks', combat: { enemy: 'river_wretch', win: 'ferry_weir_won', flee: 'ferry', distance: 1 } },
      { text: 'Open the sluice and let the river do the work', if: [{ stat: 'wits', gte: 4 }], do: [{ xp: 18 }], goto: 'ferry_weir_won' },
      { text: 'Go back while it is still deciding', goto: 'ferry' },
    ],
  },
  {
    id: 'ferry_weir_won', title: 'The Weir',
    text: `What is left of it goes downstream in pieces, turning slowly. The weir groans and settles, lighter.

The pole is still wedged in the stakes: ash, iron-shod, worn pale where forty years of hands have held it.`,
    choices: [{ text: 'Pull the pole free', do: [{ setFlag: 'weir_done' }, { setFlag: 'ferry_pass' }, { give: 'ferry_pole' }, { secret: 'weir' }, { journal: 'The weir is clear. Osk will ferry you to Reedwater for nothing.' }], goto: 'ferry' }],
  },

  // ---------------------------------------------------------------- Witherfield Farm
  {
    id: 'farm', title: 'Witherfield Farm',
    text: `Forty acres of barley gone grey at the tips. The carts in the yard are loaded, and have been loaded for a week. Nobody has hitched the horse.`,
    also: [
      { if: [{ notFlag: 'farm_helped' }, { notFlag: 'farm_sold' }], text: 'Goodwife Marn meets you at the gate with a hayfork. "If you\'re from the Factor, the answer\'s still no. If you\'re a healer, come in."' },
      { if: [{ flag: 'farm_helped' }], text: 'Marn waves from the door. There is bread, and a dog that has decided you belong here.' },
      { if: [{ flag: 'farm_sold' }], text: 'The gate hangs open. The carts are gone. Someone has already painted a gilded hand on the barn door.' },
    ],
    choices: [
      { text: 'Look at the boy', if: [{ notFlag: 'farm_helped' }, { notFlag: 'farm_sold' }], goto: 'farm_boy' },
      { text: "Make the Factor's offer for the land", if: [{ flag: 'hand_contract' }, { notFlag: 'farm_helped' }, { notFlag: 'farm_sold' }], goto: 'farm_buy' },
      { text: 'Trade for provisions', if: [{ flag: 'farm_helped' }], shop: 'farm' },
      { text: 'Sleep by the hearth: one watch, recover fully', if: [{ flag: 'farm_helped' }], do: [{ time: 1 }, { healFull: true }] },
      { text: 'Stand watch with them through the night', if: [{ flag: 'farm_helped' }], once: 'farm_night', goto: 'farm_night' },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'farm_boy', title: 'The Back Room',
    text: `Tam is twelve and has been asleep for nine days. His breath fogs, though the room is warm. When he breathes out, the mist hangs over the bed and does not thin.

"He went looking for the dog," says Marn. "Dog came home."`,
    choices: [
      { text: 'Brew pallbloom for him (2 pallbloom)', if: [{ has: 'herb', n: 2 }], do: [{ take: 'herb', qty: 2 }], goto: 'farm_cured' },
      { text: 'Give him Pallbloom Tea', if: [{ has: 'pall_tea' }], do: [{ take: 'pall_tea' }], goto: 'farm_cured' },
      { text: 'Sit with him and work out what the fog wants', if: [{ stat: 'wits', gte: 5 }], goto: 'farm_cured' },
      { text: '"I can do nothing for him. I am sorry."', goto: 'farm' },
    ],
  },
  {
    id: 'farm_cured', title: 'The Back Room',
    text: `He coughs for a long time. What comes out of him drifts to the window like smoke looking for a chimney, and is gone.

Then he opens his eyes and asks, in a perfectly ordinary voice, whether anyone has fed the dog.

Marn does not cry. She sits down on the floor, very suddenly, and stays there.`,
    choices: [{ text: 'Leave them to it', do: [{ setFlag: 'farm_helped' }, { xp: 16 }, { journal: 'Tam of Witherfield is awake. The family will shelter and trade with you.' }], goto: 'farm' }],
  },
  {
    id: 'farm_buy', title: 'The Gate',
    text: `You name the Factor's price. It is an insult, and you both know it: the cost of one good cart.

Marn looks at the house, where her son is not waking up, and at the road south, where a cart could be by nightfall.

"Give me the pen," she says.`,
    choices: [
      { text: 'Hand her the pen', do: [{ setFlag: 'farm_sold' }, { give: 'farm_deed' }, { gold: -10 }, { rep: 'hand', by: 1 }, { journal: 'You bought Witherfield for the Hand. Factor Marrin will pay well for the deed.' }], goto: 'farm' },
      { text: 'Put the pen away', goto: 'farm' },
    ],
  },
  {
    id: 'farm_night', title: 'The Night Watch',
    text: `They come an hour after moonset.

They knock first. Three slow knocks, the way a neighbour would, and a voice that is almost Tam's asks to be let in out of the cold. In the back room the real Tam pulls the blanket over his head.

Marn hands you a lantern and takes up the hayfork. The door begins to bow.`,
    choices: [{ text: 'Hold the door', combat: { enemy: 'night_wretches', win: 'farm_night_won', distance: 1 } }],
  },
  {
    id: 'farm_night_won', title: 'Morning at Witherfield',
    text: `Dawn finds the door in splinters and everybody alive.

Marn takes the quilt off her own bed, three generations of patches, and puts it round your shoulders before you can say no. "We're going south today," she says. "I wasn't going to leave it for the fog, and I'm not giving it to the Factor."`,
    choices: [{ text: 'Keep the quilt', do: [{ time: 1 }, { give: 'witherfield_quilt' }, { secret: 'witherfield' }], goto: 'farm' }],
  },
  {
    id: 'farm_lost', title: 'Witherfield Farm',
    text: `The Pall lies across the barley like a second, taller crop. You can make out the roof of the barn, and nothing else, and nothing moves.`,
    choices: [{ text: 'Turn back', goto: 'map' }],
  },

  // ---------------------------------------------------------------- The Charcoal Kilns
  {
    id: 'kiln', title: 'The Charcoal Kilns',
    text: `Six beehive kilns smoulder in a clearing of stumps, tended by people black to the eyes.`,
    also: [
      { if: [{ notFlag: 'kiln_done' }], text: 'A seventh stands apart, cracked from crown to footing and glowing white at every seam. Nobody goes near it.' },
      { if: [{ flag: 'kiln_done' }], text: 'The seventh kiln is cold and dark. The burners have started, cautiously, to stack it again.' },
    ],
    choices: [
      { text: 'Talk to Ysa, the master burner', goto: 'kiln_ysa' },
      { text: 'Buy from her stock', shop: 'kiln' },
      { text: "Haul charcoal for a day's wage: one watch", if: [{ stat: 'might', gte: 4 }], once: 'kiln_work', do: [{ time: 1 }, { gold: 14 }] },
      { text: 'Approach the cracked kiln', if: [{ notFlag: 'kiln_done' }], goto: 'kiln_wisp' },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'kiln_ysa', title: 'Ysa',
    text: `"Came down off the crag the night the Beacon died," says Ysa. "Like a falling star, only it turned in the air. Went into number seven and it's been eating my charcoal since."

She wipes her hands, which changes nothing about them. "It's a piece of the fire, isn't it. The Wardens' fire. Got loose when the rest went out. Take it away or put it out, I don't mind which, and I'll pay you for the trouble. It's not right, a fire that looks back at you."`,
    choices: [{ text: 'Look toward the seventh kiln', goto: 'kiln' }],
  },
  {
    id: 'kiln_wisp', title: 'The Seventh Kiln',
    text: `Up close the heat tightens the skin of your face. Through the widest crack you can see it: something small and white, turning over and over, like a bird that has come down a chimney and cannot find the way back up.`,
    choices: [
      { text: 'Break the kiln open and put it out', combat: { enemy: 'ember_wisp', win: 'kiln_killed', flee: 'kiln', distance: 1 } },
      { text: 'Coax it into a horn lantern', if: [{ stat: 'wits', gte: 4 }], goto: 'kiln_caught' },
      { text: 'Hold the Ember Heart out to it', if: [{ has: 'ember_heart' }], hideIfLocked: true, goto: 'kiln_joined' },
      { text: 'Step back from the heat', goto: 'kiln' },
    ],
  },
  {
    id: 'kiln_killed', title: 'The Seventh Kiln',
    text: `It goes out the way a candle does: all at once, and with a smell. The kiln ticks as it cools. Ysa counts coins into your hand without looking at what is left inside.`,
    choices: [{ text: 'Take your pay', do: [{ setFlag: 'kiln_done' }, { gold: 20 }], goto: 'kiln' }],
  },
  {
    id: 'kiln_caught', title: 'The Seventh Kiln',
    text: `You talk to it. You are never sure afterwards what you said. It drifts out through the crack, hesitates, and settles into the lantern like a wren into a hedge.

It weighs nothing. It is warm against your hip, and when you are afraid it burns a little brighter.`,
    choices: [{ text: 'Close the lantern', do: [{ setFlag: 'kiln_done' }, { give: 'kiln_spark' }, { secret: 'kiln_spark' }, { gold: 20 }, { xp: 14 }], goto: 'kiln' }],
  },
  {
    id: 'kiln_joined', title: 'The Seventh Kiln',
    text: `The Heart knows it before you do. The beat against your ribs doubles, and the wisp comes out of the kiln in one straight line and goes into the stone like a drop into water.

For a moment the Ember Heart is too hot to hold. Then it steadies, and the beat is stronger than it was, and whole.

You feel better than you have in days. You wonder, uneasily, which of you that feeling belongs to.`,
    choices: [{ text: 'Wrap the Heart again', do: [{ setFlag: 'kiln_done' }, { healFull: true }, { secret: 'kiln_spark' }, { xp: 30 }, { gold: 20 }], goto: 'kiln' }],
  },

  // ---------------------------------------------------------------- The Broken Tower
  {
    id: 'tower', title: 'The Broken Tower',
    text: `A Warden signal tower, snapped off halfway like a tooth.`,
    also: [
      { if: [{ notFlag: 'tower_done' }], text: 'A thread of smoke rises behind the parapet. Someone is up there, and has already seen you.' },
      { if: [{ flag: 'tower_done' }], text: 'The fire behind the parapet is cold. Nobody is watching the road.' },
    ],
    choices: [
      { text: 'Call up to them', if: [{ notFlag: 'tower_done' }], do: [{ setFlag: 'met_halvard' }], goto: 'tower_parley' },
      { text: 'Climb the broken face, out of sight', if: [{ stat: 'finesse', gte: 4 }], once: 'tower_climb', goto: 'tower_view' },
      { text: 'Search the empty tower', if: [{ flag: 'tower_done' }], once: 'tower_search', do: [{ pickLoot: 'cache_good' }] },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'tower_parley', title: 'The Broken Tower',
    text: `"That's close enough."

A crossbow rests on the parapet. Behind it is a man with a captain's knot still stitched to his shoulder. "Renn Halvard, Third Lantern. If Brann sent you, tell her I'll not come back to die on her wall. If she didn't, say what you want."`,
    also: [{ if: [{ origin: 'sellsword' }], text: 'He looks at how you stand, and where your hands are. The crossbow dips a finger\'s width.' }],
    choices: [
      { text: "Hold up the Serjeant's pardon", if: [{ has: 'pardon' }], hideIfLocked: true, goto: 'tower_pardon' },
      { text: '"One soldier to another. Come down and talk."', if: [{ origin: 'sellsword' }], once: 'tower_talk', goto: 'tower_talk' },
      { text: 'Fight your way up', combat: { enemy: 'deserter_captain', win: 'tower_won', flee: 'tower', distance: 2 } },
      { text: 'Leave him to his watch', goto: 'tower' },
    ],
  },
  {
    id: 'tower_talk', title: 'Halvard',
    text: `He comes down. He does not put the crossbow away, but he points it at the ground.

"We held the Stair that night. Things came up out of the fog wearing people we knew. I gave the order to fall back and I kept giving it until we were here." He rubs his face. "I'd go back. They'd go back. But Brann hangs deserters; you've seen the hill. Bring me her mark on a pardon and the Third Lantern is on that wall by nightfall."

He presses a roll of knives into your hand. "For listening."`,
    choices: [{ text: 'Take the knives', do: [{ give: 'throwing_knives', qty: 2 }, { journal: 'Captain Halvard and the Third Lantern will return to the Keep if Serjeant Brann grants a pardon.' }], goto: 'tower' }],
  },
  {
    id: 'tower_pardon', title: 'The Third Lantern',
    text: `He reads it three times. Then he reads the names aloud, and men you had not seen stand up from behind the stones as each is called.

"She wrote it herself," he says. "She can barely write."

He unslings the company crossbow, the last thing they carried off the wall, and holds it out stock first. "We'll not need to fall back again. You carry it."`,
    choices: [{ text: 'Take Last Light', do: [{ take: 'pardon' }, { setFlag: 'tower_done' }, { setFlag: 'deserters_back' }, { give: 'last_light' }, { rep: 'wardens', by: 2 }, { secret: 'pardon' }, { xp: 20 }, { journal: 'The Third Lantern has gone back to the wall.' }], goto: 'tower' }],
  },
  {
    id: 'tower_won', title: 'The Broken Tower',
    text: `He dies with the windlass half wound. The others, wherever they were watching from, do not come to bury him while you are there.

The company crossbow lies where it fell. It is a better weapon than any deserter should own.`,
    choices: [{ text: 'Take the crossbow', do: [{ setFlag: 'tower_done' }, { give: 'last_light' }], goto: 'tower' }],
  },
  {
    id: 'tower_view', title: 'The Parapet',
    text: `From the broken top you can see the whole valley, and what is happening to it.

The Pall is not a cloud. It has an edge, clean as a tide line, {deadline|and the edge is moving: the Drowned Chapel first, then the deep marsh, then the farms along the mill road. You can read the days off it like a calendar.|and the edge is standing still: at the door of the Drowned Chapel, at the lip of the deep marsh, a field short of the farms along the mill road. It is not retreating. It is waiting.}

And under the grey water between the Sink and the crag, a pale straight line: an old causeway, running to the foot of the Beacon Stair.`,
    choices: [{ text: 'Climb down', do: [{ setFlag: 'marsh_road' }, { secret: 'tower_view' }, { xp: 10 }, { journal: 'From the Broken Tower you saw an old causeway from the Sink to the Beacon Stair.' }], goto: 'tower' }],
  },

  // ---------------------------------------------------------------- Gallows Hill
  {
    id: 'gallows', title: 'Gallows Hill',
    text: `Three ropes on a bare hill, three shapes turning though there is no wind. LOOTERS, says the board nailed to the upright, in a Warden's square hand. They were hanged the week the light failed.`,
    also: [
      { if: [{ notFlag: 'gallows_done' }], text: 'The one in the middle is watching you.' },
      { if: [{ flag: 'gallows_done' }], text: 'Two ropes are occupied. The third hangs cut.' },
    ],
    choices: [
      { text: 'Speak to the one who is watching', if: [{ notFlag: 'gallows_done' }], goto: 'gallows_talk' },
      { text: 'Dig where the crows will not land: one watch', once: 'gallows_dig', do: [{ time: 1 }, { gold: 22 }, { pickLoot: 'cache_small' }] },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'gallows_talk', title: 'The Middle Rope',
    text: `"Cut me down," he says, conversationally, as if asking you to pass the salt.

"I know things. The fog tells you things, when you hang in it long enough. I know what the Factor bought, and when. I know what the Serjeant does not say about the night the light went. Cut me down and I'll tell you all of it."`,
    also: [{ if: [{ origin: 'poacher' }], text: 'You know the voice before you know the face. Dunmore. You ran snares together for six years. "There you are," he says. "I kept your knife for you."' }],
    choices: [
      { text: 'Cut him down', combat: { enemy: 'hanged_man', win: 'gallows_won', distance: 1 } },
      { text: 'Put a coin under his tongue and ask what the Factor bought (3 gold)', if: [{ gold: 3 }], once: 'gallows_factor', do: [{ gold: -3 }], goto: 'gallows_factor' },
      { text: '"Dunmore. Give me the knife, and I\'ll see you in the ground."', if: [{ origin: 'poacher' }], goto: 'gallows_dunmore' },
      { text: 'Speak the Rite of Quiet Water', if: [{ stat: 'wits', gte: 5 }], goto: 'gallows_rest' },
      { text: 'Leave him turning', goto: 'gallows' },
    ],
  },
  {
    id: 'gallows_factor', title: 'The Middle Rope',
    text: `He works the coin round his mouth like a sweet.

"Oil. Two hundred barrels of lamp oil, bought at a dark valley's price while the valley was still lit. It's written down. The Hand writes everything down; it's how they know what they own. Tollhouse, east road, the book with the green spine."

He smiles with too many teeth. "Now cut me down."`,
    choices: [{ text: 'Step back', do: [{ setFlag: 'knows_ledger' }, { secret: 'hanged' }, { journal: 'The hanged man says the Hand bought lamp oil before the Beacon failed. The proof is a green ledger in the Tollhouse.' }], goto: 'gallows_talk' }],
  },
  {
    id: 'gallows_dunmore', title: 'Dunmore',
    text: `For a moment the thing on the rope is only your friend, who was hanged for looting a house he had gone into to look for a child.

"Left boot," he says. "I told them it was mine. It was always yours."

You cut him down and he does not get up. You bury him shallow, because the ground is stone, and you say what you can remember of the words.`,
    choices: [{ text: 'Take the knife from his boot', do: [{ setFlag: 'gallows_done' }, { give: 'dunmore_knife' }, { secret: 'dunmore' }, { time: 1 }, { xp: 16 }], goto: 'gallows' }],
  },
  {
    id: 'gallows_rest', title: 'The Middle Rope',
    text: `The smile goes first. Then the watchfulness. By the last line of the rite there is only a dead man on a rope, who was, the board says, a looter, and may have been.

A coin drops from his mouth and rings on the stone. It is cold enough to hurt.`,
    choices: [{ text: 'Pick up the coin', do: [{ setFlag: 'gallows_done' }, { give: 'hanged_coin' }, { xp: 20 }], goto: 'gallows' }],
  },
  {
    id: 'gallows_won', title: 'Gallows Hill',
    text: `The rope goes slack at last and lies like rope. Under his tongue you find a coin so cold it sticks to your fingers.

Whatever he knew, he took with him. The other two keep turning.`,
    choices: [{ text: 'Take the coin', do: [{ setFlag: 'gallows_done' }, { give: 'hanged_coin' }], goto: 'gallows' }],
  },

  // ---------------------------------------------------------------- The Tollhouse
  {
    id: 'toll', title: 'The Tollhouse',
    text: `The Gilded Hand's tollhouse straddles the east road: a gate, a bar, a counting window with an iron grille.`,
    also: [
      { if: [{ notFlag: 'toll_open' }], text: 'A man in plate from neck to knee leans on a halberd, in the manner of someone paid by the hour.' },
      { if: [{ flag: 'toll_open' }], text: 'The bar is up. Nobody is collecting.' },
    ],
    choices: [
      { text: 'Pay the toll and ask to warm yourself inside (10 gold)', if: [{ notFlag: 'toll_open' }, { gold: 10 }], do: [{ gold: -10 }], goto: 'toll_inside' },
      { text: 'Show the Gilded Signet', if: [{ notFlag: 'toll_open' }, { has: 'hand_signet' }], hideIfLocked: true, do: [{ setFlag: 'toll_open' }], goto: 'toll_office' },
      { text: 'Slip in by the counting window', if: [{ notFlag: 'toll_open' }, { stat: 'finesse', gte: 4 }], do: [{ setFlag: 'toll_open' }], goto: 'toll_office' },
      { text: 'Break the bar, and the man behind it', if: [{ notFlag: 'toll_open' }], do: [{ rep: 'hand', by: -2 }], combat: { enemy: 'toll_keeper', win: 'toll_won', flee: 'toll', distance: 2 } },
      { text: 'Go inside', if: [{ flag: 'toll_open' }], goto: 'toll_office' },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'toll_inside', title: 'The Guardroom',
    text: `Brask lets you sit by the stove and watches you do it. Behind him the office door stands a hand's width open. You can see the corner of a desk, and a row of ledgers, one with a green spine.`,
    choices: [
      { text: 'Tell him his relief is asking for him at the gate', if: [{ stat: 'wits', gte: 4 }], do: [{ setFlag: 'toll_open' }], goto: 'toll_office' },
      { text: 'Thank him and go', goto: 'toll' },
    ],
  },
  {
    id: 'toll_won', title: 'The Tollhouse',
    text: `All that plate, and he had never learned to fall in it. The bar lies in two pieces across the road.`,
    choices: [{ text: 'Go inside', do: [{ setFlag: 'toll_open' }], goto: 'toll_office' }],
  },
  {
    id: 'toll_office', title: 'The Counting Office',
    text: `Ledgers, a strongbox, and on the wall a map of the valley with parcels of land inked in gold. Witherfield is one of them. So is the Keep.`,
    choices: [
      { text: 'Read the ledger with the green spine', once: 'toll_ledger', goto: 'toll_ledger' },
      { text: 'Empty the strongbox', once: 'toll_box', do: [{ gold: 35 }, { rep: 'hand', by: -1 }] },
      { text: 'Leave the office', goto: 'toll' },
    ],
  },
  {
    id: 'toll_ledger', title: 'The Green Ledger',
    text: `Forty-one nights ago: lamp oil, two hundred barrels, bought at what a dark valley would pay.

The Beacon failed forty nights ago.

Whoever kept this book knew the light was going out a full day before it did. The entry is initialled Y.M.`,
    choices: [{ text: 'Take the ledger', do: [{ give: 'toll_ledger' }, { secret: 'ledger_truth' }, { xp: 14 }, { journal: 'The Tollhouse ledger proves Factor Marrin knew the Beacon would fail. The Serjeant would want to see it. So, differently, would the Factor.' }], goto: 'toll_office' }],
  },

  // ---------------------------------------------------------------- Threads into older scenes
  {
    id: 'keep_ledger', title: 'The Wall',
    text: `Brann reads the entry twice, moving her lips.

"She knew. A day before." Her knuckles are white on the parapet. "Vosk wrote to her. Must have. Asked the price of oil for some scheme of her own, and that woman did the sum and bought the valley's darkness before it fell."

She hands the ledger back as if it were hot. "I can't hang a Factor. But I'll remember who brought me this." She takes a pike from the rack by the stair, a good one, and puts it in your hands.`,
    choices: [{ text: 'Take the pike', do: [{ rep: 'wardens', by: 2 }, { give: 'pike', rarity: 'rare' }, { xp: 14 }], goto: 'keep_serjeant' }],
  },
  {
    id: 'keep_pardon', title: 'The Wall',
    text: `"Halvard." She says it like a splinter she has been working at. "He was the best I had. He broke, and forty broke with him."

She is silent long enough that you think the answer is no. Then she takes a scrap of vellum from her belt and writes, slowly, the way a person writes who learned late. Three names. Her mark.

"Tell him the wall is short-handed. Tell him nothing else."`,
    choices: [{ text: 'Take the pardon', do: [{ give: 'pardon' }, { journal: 'You carry a pardon for the Third Lantern. Captain Halvard is at the Broken Tower.' }], goto: 'keep_serjeant' }],
  },
  {
    id: 'ford_blackmail', title: 'The Green Ledger',
    text: `You lay it open on her blotter at the right page.

Factor Marrin looks at it for some time. "Keeper Vosk wrote to ask what a single lantern's oil would cost for twenty years," she says at last. "I can do sums. I knew what she meant to do before she had decided to do it. That is not a crime. It is merely being first."

She unlocks a drawer. "It would, however, be tiresome to explain. What does the book cost?"`,
    choices: [
      { text: 'Name a price, and leave the book', do: [{ take: 'toll_ledger' }, { gold: 80 }, { rep: 'hand', by: -1 }], goto: 'ford_hand' },
      { text: 'Close the book and keep it', goto: 'ford_hand' },
    ],
  },
];

/** Choices added to scenes from the first wave. Inserted just before each scene's final "leave" choice. */
export const EXTRA_CHOICES: Record<string, Choice[]> = {
  keep: [
    { text: 'Train in the yard with the Wardens: one watch (20 gold)', if: [{ gold: 20 }], once: 'train_might', do: [{ gold: -20 }, { time: 1 }, { stat: 'might', by: 1 }] },
  ],
  thornwood_camp: [
    { text: 'Pay Kate to teach you to move quietly: one watch (20 gold)', if: [{ gold: 20 }], once: 'train_finesse', do: [{ gold: -20 }, { time: 1 }, { stat: 'finesse', by: 1 }] },
  ],
  oak: [
    { text: 'Pay Nan to teach you the old letters: one watch (20 gold)', if: [{ gold: 20 }], once: 'train_wits', do: [{ gold: -20 }, { time: 1 }, { stat: 'wits', by: 1 }] },
  ],
  keep_serjeant: [
    { text: 'Show her the Tollhouse ledger', if: [{ has: 'toll_ledger' }], hideIfLocked: true, once: 'keep_ledger', goto: 'keep_ledger' },
    { text: 'Ask her to pardon the Third Lantern', if: [{ flag: 'met_halvard' }, { notFlag: 'tower_done' }, { rep: 'wardens', gte: 2 }], once: 'keep_pardon', goto: 'keep_pardon' },
  ],
  ford_hand: [
    { text: 'Lay the green ledger open on her desk', if: [{ has: 'toll_ledger' }], hideIfLocked: true, once: 'ford_blackmail', goto: 'ford_blackmail' },
    { text: 'Hand over the Witherfield deed', if: [{ has: 'farm_deed' }], hideIfLocked: true, once: 'deed_paid', do: [{ take: 'farm_deed' }, { gold: 70 }, { rep: 'hand', by: 1 }] },
  ],
  reed_elder: [
    { text: 'Show her the Tollhouse ledger', if: [{ has: 'toll_ledger' }], hideIfLocked: true, once: 'reed_ledger', do: [{ rep: 'mireborn', by: 1 }, { xp: 8 }, { journal: 'The Sedge-Mother was not surprised by the ledger. "Uplanders always know the price. Never the cost."' }] },
  ],
};
