import type { Scene } from '../engine/types';

// Authoring notes
// - goto: scene id, 'map' to leave, '@loc' for the entry scene of where you are.
// - A choice whose stat / item / gold / origin / trust / echo requirement fails is shown locked.
//   A choice whose story-flag or day requirement fails is hidden.
// - once: the choice disappears after being taken.

export const SCENES: Scene[] = [
  // ---------------------------------------------------------------- Opening
  {
    id: 'intro', title: 'The Road In',
    text: `For three hundred years a fire has burned on the crag above Greywatch, and for three hundred years the fog they call the Pall has stayed in the marsh where it belongs.

Forty nights ago the fire went out.

You come down the south road at dusk, against a tide of carts going the other way.`,
    also: [
      { if: [{ origin: 'sellsword' }], text: 'A Warden recruiter paid your passage and promised steady coin. Nobody mentioned the light.' },
      { if: [{ origin: 'poacher' }], text: 'You came back because the Thornwood is the only country you know, and because the price on your head is higher everywhere else.' },
      { if: [{ origin: 'scholar' }], text: 'You came because of a footnote. A Keeper named Maren Vosk wrote that the beacon "does not ward the fog, but feeds upon its maker". Then her letters stopped.' },
    ],
    choices: [
      { text: '✦ Open your hand. There is something in it.', if: [{ echo: 'swallowed' }], once: 'echo_fog_gift', do: [{ give: 'hare_foot', rarity: 'rare' }, { secret: 'fog_gift' }] },
      { text: '✦ You took the south road once. Not this time.', if: [{ echo: 'walked' }], once: 'echo_walked', do: [{ xp: 20 }] },
      { text: "Walk into Harrow's Ford", goto: 'ford' },
    ],
  },

  // ---------------------------------------------------------------- Harrow's Ford
  {
    id: 'ford', title: "Harrow's Ford",
    text: `The Ford is the first place to hear when something goes wrong in the valley, and lately it has heard plenty. Carts stand loaded in the square, pointed south. Above the roofs, where the light should be, there is only a darker piece of dark.`,
    choices: [
      { text: 'The Gull & Lantern', goto: 'ford_inn' },
      { text: 'Browse the market', shop: 'ford_market' },
      { text: 'The counting-house of the Gilded Hand', goto: 'ford_hand' },
      { text: 'Read the notice board', goto: 'ford_board', do: [{ setFlag: 'bounty_wolves' }, { journal: 'Wolf bounty: 25 gold a pack, paid at Greywatch Keep.' }, { journal: '{chapel|The Drowned Chapel will be under water by the # day.|The Drowned Chapel is half under water, but the water has stopped rising.}' }, { journal: 'Aldous Fenn, miller, is missing. His daughter Wenna asks after him at Reedwater.' }] },
      { text: 'Take the south road out of the valley, for good', if: [{ fromDay: 2 }], goto: 'ford_leave' },
      { text: 'Leave town', goto: 'map' },
    ],
  },
  {
    id: 'ford_inn', title: 'The Gull & Lantern',
    text: `Low beams, peat smoke, and a silence that lifts when you come in and settles again once you have been looked at. Dessa the innkeeper is polishing a mug that is already clean.`,
    choices: [
      { text: 'Take a bed: rest one watch, recover fully (5 gold)', if: [{ gold: 5 }], do: [{ gold: -5 }, { time: 1 }, { healFull: true }] },
      { text: 'Buy a round and listen (3 gold)', if: [{ gold: 3 }], once: 'ford_round', do: [{ gold: -3 }], goto: 'ford_rumors' },
      { text: 'Sit with the one-armed woman in Warden grey', if: [{ origin: 'sellsword' }], once: 'ford_brakka', goto: 'ford_brakka' },
      { text: 'Back to the square', goto: 'ford' },
    ],
  },
  {
    id: 'ford_rumors', title: 'Talk at the Bar',
    text: `Drink loosens what fear had tied.

"The Serjeant's got a key to the Deep Barrow," says a carter. "Sends her people down with it. They don't come up."

"The priests' silver sign is still in the Drowned Chapel," says another. "Opens what the old kings shut, so they say. {chapel|Water'll have it in @.|Water's at the lintel, and holding there.}"

"Old Nan at the Hollow Oak walks in the fog and comes home," says Dessa, quietly. "Ask her how."

In the corner a marsh-man in a reed cloak drinks alone. "Three hundred years you burned it," he says to nobody. "Now you want to know what it was."`,
    choices: [
      {
        text: 'Finish your drink', goto: 'ford_inn',
        do: [
          { journal: 'Serjeant Brann at the Keep holds a key to the Deep Barrow.' },
          { journal: 'A silver sigil in the Drowned Chapel "opens what the old kings shut".' },
          { journal: 'Nan Hesper at the Hollow Oak can walk in the fog.' },
        ],
      },
    ],
  },
  {
    id: 'ford_brakka', title: 'Brakka',
    text: `She knows what you are before you sit. Soldiers always do.

"Lost it on the wall, the night the light went," she says, of the arm. "Something came up the Stair in the fog wearing my brother's face." She drinks. "Odila Brann won't trust you. She doesn't trust anyone still breathing. But tell her Brakka says you can hold a line, and she'll at least hear you out."`,
    choices: [
      { text: '"I\'ll tell her."', do: [{ setFlag: 'brakka_word' }, { rep: 'wardens', by: 1 }, { journal: 'Brakka has vouched for you to the Serjeant.' }], goto: 'ford_inn' },
    ],
  },
  {
    id: 'ford_hand', title: 'The Counting-House',
    text: `The only building in the Ford with glass in every window. Factor Ysolde Marrin does not look up from her ledger until she has finished the line.`,
    also: [
      { if: [{ notFlag: 'sworn' }], text: `"The light is out," she says. "Lights can be relit, by whoever owns the means. The means is a stone called the Ember Heart, last seen with a Keeper who no longer answers letters. Bring it to me, not to the Wardens, and I will pay three hundred in gold. Thirty now, as a courtesy, and my seal to open doors."` },
      { if: [{ flag: 'hand_contract' }], text: '"Our courier," she says. "Do you have it?"' },
      { if: [{ flag: 'sworn' }, { notFlag: 'hand_contract' }], text: '"You have made other arrangements, I hear." She dips her pen. "My offer for the stone itself stands. I do not care whose oath it arrives under."' },
    ],
    choices: [
      { text: 'Sign the contract', if: [{ notFlag: 'sworn' }], do: [{ setFlag: 'hand_contract' }, { setFlag: 'sworn' }, { gold: 30 }, { give: 'hand_signet' }, { rep: 'hand', by: 2 }, { journal: 'You are contracted to bring the Ember Heart to Factor Marrin. The Wardens and the Mireborn will not have you now.' }] },
      { text: 'Ask what else the Hand knows', if: [{ flag: 'hand_contract' }, { stat: 'wits', gte: 4 }], once: 'hand_word', do: [{ gold: 20 }, { setFlag: 'quarry_word' }, { journal: 'The Hand keeps a cache at the quarry. Marrin gave you the pass-phrase.' }] },
      { text: '✦ Quote the third line of her private ledger', if: [{ echo: 'sold' }], once: 'hand_ledger', goto: 'ford_ledger' },
      { text: 'Put the Ember Heart on her desk', if: [{ has: 'ember_heart' }], goto: 'ford_sell' },
      { text: 'Leave', goto: 'ford' },
    ],
  },
  {
    id: 'ford_ledger', title: 'The Third Line',
    text: `You say the figure, the name beside it, and the date. You have never seen the book. You have seen it in another life, turned toward you across this desk.

The Factor's pen stops. It is the first time you have seen her hands be still.

"I do not know who you are," she says at last, and slides a purse across the wood. "I would like it to stay that way."`,
    choices: [{ text: 'Take the purse', do: [{ gold: 45 }, { secret: 'ledger' }], goto: 'ford_hand' }],
  },
  {
    id: 'ford_sell', title: 'A Fair Price',
    text: `The Ember Heart sits on the blotter between you, beating, lighting the underside of her face.

"Once I close this ledger," says the Factor, "it is closed."`,
    choices: [
      { text: 'Take the gold', ending: 'sold' },
      { text: 'Take the Heart back', goto: 'ford_hand' },
    ],
  },
  {
    id: 'ford_board', title: 'The Notice Board',
    text: `Most of the notices are for things lost. A few are for things wanted.

WOLVES in the Thornwood. 25 gold the pack, paid at the Keep. — O. Brann, Serjeant.

MISSING: Aldous Fenn, miller. His daughter asks at Reedwater.

{chapel|The Drowned Chapel will be under by the # day. What the priests left, the water keeps.|The water at the Drowned Chapel has stopped rising. Nobody knows why. Nobody is asked to go and look.}`,
    choices: [{ text: 'Back to the square', goto: 'ford' }],
  },
  {
    id: 'ford_leave', title: 'The South Road',
    text: `The road is open. The carts are leaving. Nobody would blame you, and nobody here would remember you long enough to try.`,
    choices: [
      { text: 'Go. Leave the valley to its dark.', ending: 'walked' },
      { text: 'Not yet.', goto: 'ford' },
    ],
  },

  // ---------------------------------------------------------------- The Old Mill
  {
    id: 'mill', title: 'The Old Mill',
    text: `The mill stands where the race used to run. The race is dry. The wheel is turning anyway, slow and steady, with a sound like someone breathing through their teeth.`,
    also: [
      { if: [{ notFlag: 'mill_cleared' }], text: 'Smoke rises from the chimney. Someone has hung washing on the sack hoist.' },
      { if: [{ flag: 'mill_cleared' }], text: 'Nobody will trouble you here now.' },
    ],
    choices: [
      { text: 'Go in by the front door', if: [{ notFlag: 'mill_cleared' }], goto: 'mill_inside' },
      { text: 'Slip in through the grain chute', if: [{ notFlag: 'mill_cleared' }, { stat: 'finesse', gte: 4 }], do: [{ setFlag: 'mill_cleared' }], goto: 'mill_cellar' },
      { text: 'Study the wheel', if: [{ stat: 'wits', gte: 3 }], once: 'mill_wheel', goto: 'mill_wheel' },
      { text: 'Go down to the cellar', if: [{ flag: 'mill_cleared' }], goto: 'mill_cellar' },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'mill_inside', title: 'The Milling Floor',
    text: `Three men sit around a fire built of the miller's furniture. Warden grey, the badges cut off. The nearest has a billhook across his knees.

"Mill's closed," he says.`,
    choices: [
      { text: 'Draw your weapon', combat: { enemy: 'deserter', win: 'mill_won', flee: 'mill', distance: 1 } },
      { text: '"Which company? I\'ve carried a pike for worse than Brann."', if: [{ origin: 'sellsword' }], goto: 'mill_talk' },
      { text: 'Pay them to look the other way (10 gold)', if: [{ gold: 10 }], do: [{ gold: -10 }, { setFlag: 'mill_cleared' }], goto: 'mill_cellar' },
      { text: 'Back out slowly', goto: 'mill' },
    ],
  },
  {
    id: 'mill_talk', title: 'Third Lantern',
    text: `"Third Lantern," says the one with the billhook, after a while. He moves over on the bench.

They walked off the wall the night the light went. They are not proud of it. They share what they have, which is a little bread and a lot of talk.

"Brann sends people down the Barrow with that key of hers. Four so far. There's a badger sett on the north mound comes out in the same passage, if you'd rather not owe her." He hands you a stoppered flask. "For the road. Don't tell her you saw us."`,
    choices: [
      { text: 'Thank them', do: [{ setFlag: 'mill_cleared' }, { setFlag: 'knows_sett' }, { give: 'draught' }, { xp: 8 }, { journal: 'A badger sett on the north mound of the Downs leads into the Deep Barrow.' }], goto: 'mill' },
    ],
  },
  {
    id: 'mill_won', title: 'The Milling Floor',
    text: `It is over quickly, and badly. The last of them looks more relieved than afraid.

The fire is still burning. A chair leg. A cradle rail.`,
    choices: [
      { text: 'Search the cellar', do: [{ setFlag: 'mill_cleared' }], goto: 'mill_cellar' },
      { text: 'Leave', do: [{ setFlag: 'mill_cleared' }], goto: 'map' },
    ],
  },
  {
    id: 'mill_wheel', title: 'The Wheel',
    text: `There is no water. You follow the axle down to where the paddles dip into the dry race, and find a crack in the bedrock a hand wide. Fog is coming up out of it in slow pulses, each one giving the wheel a push.

In. Out. In. Out.

The Pall is not drifting into the valley. It is being breathed.`,
    choices: [{ text: 'Step back from the crack', do: [{ secret: 'wheel' }, { xp: 8 }, { journal: 'The fog rises from under the ground in pulses, like breath.' }], goto: 'mill' }],
  },
  {
    id: 'mill_cellar', title: 'The Cellar',
    text: `Dry and cold. Aldous Fenn sits against the far wall, where he has been sitting for some weeks. There is a letter folded in his hand and a strongbox open beside him, as though he had been deciding what to carry.`,
    choices: [
      { text: 'Take the letter', once: 'mill_letter', do: [{ give: 'miller_letter' }, { journal: 'The miller is dead. His letter is addressed to Wenna, at Reedwater.' }] },
      { text: 'Search the strongbox', once: 'mill_box', do: [{ gold: 12 }, { pickLoot: 'cache_small' }] },
      { text: 'Climb back up', goto: 'mill' },
    ],
  },
  {
    id: 'mill_lost', title: 'The Old Mill',
    text: `The mill is a grey shape in grey. The wheel has stopped. Whatever was breathing here has finished.`,
    choices: [{ text: 'Turn back', goto: 'map' }],
  },

  // ---------------------------------------------------------------- Crossroads Shrine
  {
    id: 'shrine', title: 'Crossroads Shrine',
    text: `Four roads meet at a stone lantern taller than a man. Someone has kept a candle alight in it. A pilgrim sits beneath, shoes off, feet bound in rags.`,
    choices: [
      { text: 'Leave an offering (5 gold)', if: [{ gold: 5 }], once: 'shrine_offer', do: [{ gold: -5 }], goto: 'shrine_blessing' },
      { text: 'Talk to the pilgrim', goto: 'shrine_pilgrim' },
      { text: 'Read the waystones', if: [{ stat: 'wits', gte: 3 }], once: 'shrine_stones', do: [{ setFlag: 'marsh_road' }, { xp: 6 }, { journal: 'The waystones mark an old causeway from the Sink to the Beacon Stair.' }] },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'shrine_blessing', title: 'The Stone Lantern',
    text: `You set the coins on the sill. The candle flame leans toward you, though there is no wind.

The pilgrim watches, then unpins something from his collar and presses it into your palm: a pewter lantern on a cord. "She likes those who pay for what they can't see," he says.`,
    choices: [{ text: 'Take the token', do: [{ give: 'saint_token' }, { setFlag: 'blessed' }], goto: 'shrine' }],
  },
  {
    id: 'shrine_pilgrim', title: 'Tobren',
    text: `"I was walking to the Drowned Chapel," says the pilgrim. "My feet had other ideas."

"The priests kept a silver sign in the reliquary, the Lantern Saint's own. The door-warden of the old kings will bow to it. But the water's at the lintel, and one of the brothers is still down there at his prayers. Drowned or not, he'll want to see you carry the Saint's mark before he lets you near the altar."

He looks north, where the fog is. {chapel|"^, maybe. Then it's the marsh's."|"It's stopped coming, these last days. Like something holding its breath. I don't find that a comfort."}`,
    choices: [
      { text: 'Thank him', do: [{ journal: 'The Chapel Sigil makes the Barrow\'s door-warden bow. The drowned priest respects the Lantern Saint\'s token.' }], goto: 'shrine' },
    ],
  },

  // ---------------------------------------------------------------- The Thornwood
  {
    id: 'thornwood', title: 'The Thornwood',
    text: `The wood closes over the road like a hand. Blackthorn, mostly, and oaks old enough to have opinions.`,
    also: [
      { if: [{ notFlag: 'wolves_dead' }], text: 'Paw prints cross the path, many and recent.' },
      { if: [{ flag: 'wolves_dead' }], text: 'The wood is quieter without the pack. Not safer. Quieter.' },
    ],
    choices: [
      { text: 'Track the wolf pack', if: [{ notFlag: 'wolves_dead' }], combat: { enemy: 'wolf_pack', win: 'thornwood_wolves', flee: 'thornwood', distance: 2 } },
      { text: "Look for the poachers' camp", goto: 'thornwood_camp' },
      { text: 'Forage: one watch', if: [{ stat: 'wits', gte: 3 }], once: 'thorn_forage', do: [{ time: 1 }, { loot: 'herbs' }, { give: 'bandage' }] },
      { text: 'Follow the white shape between the trees', if: [{ notFlag: 'stag_met' }, { stat: 'finesse', gte: 5 }], goto: 'thornwood_stag' },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'thornwood_wolves', title: 'The Thornwood',
    text: `The last of them drags itself into the blackthorn and does not come out. You take what proof the Serjeant will want.`,
    choices: [{ text: 'Clean your weapon', do: [{ setFlag: 'wolves_dead' }, { journal: 'The Thornwood pack is dead.' }], goto: 'thornwood' }],
  },
  {
    id: 'thornwood_camp', title: "The Poachers' Camp",
    text: `A lean-to, a smokeless fire, and four people who were not there until they chose to be.`,
    also: [
      { if: [{ origin: 'poacher' }], text: '"Well," says Marrow Kate, lowering her bow. "Look what the lowlands spat back."' },
      { if: [{ not: { origin: 'poacher' } }], text: 'A woman with a strung bow looks you over. "Buying or lost?"' },
    ],
    choices: [
      { text: 'Trade', shop: 'poachers' },
      { text: '"Kate. I need the old kit."', if: [{ origin: 'poacher' }], once: 'camp_kit', do: [{ give: 'hunting_bow', rarity: 'fine' }, { give: 'smoke_bomb' }, { setFlag: 'knows_sett' }, { journal: 'Kate reminded you of the badger sett on the north mound of the Downs.' }] },
      { text: 'Ask about the white shape in the trees', once: 'camp_stag', do: [{ journal: 'The Pale One shows itself only to those who walk quietly enough (Finesse 5). The Mireborn hold it sacred.' }], goto: 'thornwood_camp_stag' },
      { text: 'Leave them', goto: 'thornwood' },
    ],
  },
  {
    id: 'thornwood_camp_stag', title: "The Poachers' Camp",
    text: `Nobody answers at first. One of the men makes a sign against bad luck.

"The Pale One," says the woman with the bow. "A stag, white as a tooth. Been in this wood longer than the wood has. It only lets itself be seen by those who walk quiet enough, and I've met three in my life who could."

She pokes the fire. "Marsh-folk say it's theirs, a piece of what sleeps under the Sink, up walking. Kill it and you'd have a bow-string like no other and every reed-cutter in the valley for an enemy. Let it be and, well. I let it be. I couldn't tell you what I got for it, but I've never once been lost in fog."`,
    choices: [{ text: 'Thank her', goto: 'thornwood_camp' }],
  },
  {
    id: 'thornwood_stag', title: 'The Pale One',
    text: `It stands in a clearing the colour of milk: a stag, white from hoof to tine, with the fog parted around it as around a lamp.

It has seen you. It does not run.`,
    choices: [
      { text: 'Take the shot. An animal like that is worth a lord\'s ransom.', do: [{ setFlag: 'stag_met' }, { setFlag: 'stag_slain' }, { give: 'stagheart_bow' }, { rep: 'mireborn', by: -3 }, { secret: 'stag_slain' }], goto: 'thornwood_stag_slain' },
      { text: 'Lower your weapon, and wait.', do: [{ setFlag: 'stag_met' }, { setFlag: 'stag_spared' }, { give: 'antler_charm' }, { rep: 'mireborn', by: 1 }, { secret: 'stag_spared' }], goto: 'thornwood_stag_spared' },
    ],
  },
  {
    id: 'thornwood_stag_slain', title: 'The Pale One',
    text: `It falls without a sound. The fog rushes into the clearing as if it had been waiting behind a door.

You take the sinew and the best of the antler. By the time you have strung the bow, the body is gone, and the grass where it lay is black.`,
    choices: [{ text: 'Go', goto: 'thornwood' }],
  },
  {
    id: 'thornwood_stag_spared', title: 'The Pale One',
    text: `You stand until your legs ache. The stag lowers its head, scrapes one antler against an oak, and walks away into trees that seem to make room for it.

A single white tine lies in the leaf-mould, shed clean.`,
    choices: [{ text: 'Take it', goto: 'thornwood' }],
  },

  // ---------------------------------------------------------------- The Hollow Oak
  {
    id: 'oak', title: 'The Hollow Oak',
    text: `Lightning split this oak before the Keep was built, and it has been leafing out of spite ever since. A door is set into the split. Nan Hesper is very old, or finds it useful to seem so.`,
    choices: [
      { text: 'Browse her shelf', shop: 'nan' },
      { text: 'Ask about the Pall', goto: 'oak_pall' },
      { text: 'Have her line your armour with wolf pelts (2 pelts)', if: [{ has: 'pelt', n: 2 }], do: [{ take: 'pelt', qty: 2 }, { upgrade: 'armor' }] },
      { text: 'Have her brew what you gathered (2 pallbloom)', if: [{ has: 'herb', n: 2 }], do: [{ take: 'herb', qty: 2 }, { give: 'strong_draught' }] },
      { text: 'Ask how she walks in the fog', if: [{ notFlag: 'lamp_quest' }], do: [{ setFlag: 'lamp_quest' }, { journal: 'Nan Hesper will make a Witch-Lamp in exchange for a bog-wight\'s heart, from the Sink.' }], goto: 'oak_lamp' },
      { text: "Give her the bog-wight's heart", if: [{ flag: 'lamp_quest' }, { has: 'wight_heart' }], once: 'lamp_made', do: [{ take: 'wight_heart' }, { give: 'witch_lamp' }, { secret: 'lamp' }, { xp: 12 }] },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'oak_pall', title: 'Nan Hesper',
    text: `"Fog's weather," she says. "This isn't weather. Weather doesn't come and go like a chest rising."

She pokes the fire. "Something's under the marsh. Was there before the kings in the Barrow, before the marsh-folk, before the marsh. The Wardens lit their fire and the fog stayed back, and nobody asked why a fire would frighten fog. Fire doesn't frighten fog."`,
    choices: [
      { text: '"The beacon feeds upon its maker." Maren Vosk wrote that.', if: [{ stat: 'wits', gte: 4 }], once: 'oak_truth', do: [{ setFlag: 'knows_sleeper' }, { secret: 'sleeper' }, { xp: 10 }, { journal: 'The Ember Heart burns the breath of the Sleeper under the marsh. The Pall is what is left over: three centuries of pain.' }], goto: 'oak_truth' },
      { text: 'Let her talk', goto: 'oak' },
    ],
  },
  {
    id: 'oak_truth', title: 'Nan Hesper',
    text: `She looks at you properly for the first time.

"So somebody read it. Yes. The Heart's a piece of the thing itself, cut out when the first Keeper found it sleeping. It burns the Sleeper's breath as fast as the Sleeper breathes. Three hundred years of that. You'd scream too. The fog is the screaming."

"Light it again and the valley's safe and the thing suffers. Break it and the thing rests and the valley's the marsh's. Maren couldn't choose. I don't envy whoever has to."`,
    choices: [{ text: 'Sit with that for a while', goto: 'oak' }],
  },
  {
    id: 'oak_lamp', title: 'Nan Hesper',
    text: `She nods at a lamp on the lintel, burning with a small green flame that gives no heat.

"Wight-heart, rendered down. The fog knows its own dead and leans away. There's a wight in the Sink wearing a torc, been there since before the Barrow. Bring me its heart and I'll make you a lamp. Mind, the Sink won't be there to walk into much longer."`,
    choices: [{ text: 'Remember it', goto: 'oak' }],
  },

  // ---------------------------------------------------------------- Greywatch Quarry
  {
    id: 'quarry', title: 'Greywatch Quarry',
    text: `The quarry that built the Keep is a grey bite out of the hillside. One hut still has its roof.`,
    also: [
      { if: [{ notFlag: 'quarry_open' }], text: 'Outside it, a figure in good mail sits on a crate with a crossbow across their knees.' },
      { if: [{ flag: 'quarry_open' }], text: 'The hut stands unguarded.' },
    ],
    choices: [
      { text: 'Walk up openly', if: [{ notFlag: 'quarry_open' }], goto: 'quarry_guard' },
      { text: 'Circle round through the scree', if: [{ notFlag: 'quarry_open' }, { stat: 'finesse', gte: 4 }], do: [{ setFlag: 'quarry_open' }], goto: 'quarry_cache' },
      { text: 'Enter the hut', if: [{ flag: 'quarry_open' }], goto: 'quarry_cache' },
      { text: 'Break ore from the old face: one watch, 2 ore', if: [{ stat: 'might', gte: 4 }], do: [{ time: 1 }, { loot: 'ore' }] },
      { text: 'Pick through the spoil heaps: one watch, 1 ore', do: [{ time: 1 }, { give: 'ore' }] },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'quarry_guard', title: 'The Hut',
    text: `"Private stock," says the enforcer, not unpleasantly. The crossbow has not moved, but it is pointing at you now.`,
    choices: [
      { text: 'Show the Gilded Signet', if: [{ has: 'hand_signet' }], do: [{ setFlag: 'quarry_open' }], goto: 'quarry_cache' },
      { text: 'Give the pass-phrase the Factor taught you', if: [{ flag: 'quarry_word' }], do: [{ setFlag: 'quarry_open' }], goto: 'quarry_cache' },
      { text: '✦ "The tide pays its debts."', if: [{ echo: 'sold' }], do: [{ setFlag: 'quarry_open' }, { secret: 'password' }], goto: 'quarry_cache' },
      { text: 'Take it by force', do: [{ rep: 'hand', by: -2 }], combat: { enemy: 'hand_enforcer', win: 'quarry_won', flee: 'quarry', distance: 2 } },
      { text: 'Walk away', goto: 'quarry' },
    ],
  },
  {
    id: 'quarry_won', title: 'The Hut',
    text: `The enforcer's boots are better than yours. You leave them; the Hand will know who to look for soon enough without that.`,
    choices: [{ text: 'Go inside', do: [{ setFlag: 'quarry_open' }], goto: 'quarry_cache' }],
  },
  {
    id: 'quarry_cache', title: 'The Cache',
    text: `Crates stamped with a gilded hand: lamp oil, crossbow bolts, salt pork. At the back, under sacking, a long case with a better lock than the door.`,
    choices: [
      { text: 'Open the long case', once: 'quarry_case', do: [{ pickLoot: 'cache_good' }] },
      { text: 'Help yourself to supplies', once: 'quarry_supplies', do: [{ give: 'firepot' }, { give: 'blade_oil' }, { gold: 15 }] },
      { text: 'Leave the hut', goto: 'quarry' },
    ],
  },

  // ---------------------------------------------------------------- Reedwater
  {
    id: 'reedwater', title: 'Reedwater',
    text: `Reedwater has no ground. Houses on stilts, walkways of lashed reed, and beneath it all the slow brown water. People watch you from doorways and do not hide that they are watching.`,
    also: [{ if: [{ flag: 'mire_bond' }], text: 'A child touches the knot at your wrist and runs off laughing.' }],
    choices: [
      { text: 'Ask to speak with the Sedge-Mother', goto: 'reed_elder' },
      { text: 'Find Wenna Fenn', if: [{ has: 'miller_letter' }], goto: 'reed_wenna' },
      { text: 'Trade at the rafts', shop: 'reed_market' },
      { text: 'Sleep in the longhouse: one watch, recover fully', if: [{ flag: 'mire_bond' }], do: [{ time: 1 }, { healFull: true }] },
      { text: 'Pay for a hammock: one watch, recover fully (4 gold)', if: [{ notFlag: 'mire_bond' }, { gold: 4 }], do: [{ gold: -4 }, { time: 1 }, { healFull: true }] },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'reed_wenna', title: 'Wenna Fenn',
    text: `She is mending a net and knows what the letter is before you have it out of your coat.

She reads it twice. "He was going to come. He says so. He was just deciding what to bring." She folds it small. "Uplanders don't carry letters for marsh wives. I'll see the Sedge-Mother hears that one did."

She takes a knot of braided reed from her own wrist and ties it on yours.`,
    choices: [
      { text: 'Leave her to her grief', do: [{ take: 'miller_letter' }, { setFlag: 'letter_delivered' }, { rep: 'mireborn', by: 2 }, { give: 'reed_knot', rarity: 'rare' }, { secret: 'wenna' }, { xp: 12 }], goto: 'reedwater' },
    ],
  },
  {
    id: 'reed_elder', title: 'The Sedge-Mother',
    text: `Ioweth, the Sedge-Mother, is weaving when you are brought to her and does not stop.

"Uplander. You've come about the light. Everyone comes about the light. No one comes about what it was burning."`,
    also: [
      { if: [{ flag: 'stag_slain' }], text: 'Her eyes go to the white sinew on your bow, and her hands stop. "You killed the Pale One. Say what you came to say, and then go."' },
      { if: [{ flag: 'stag_spared' }], text: 'She sees the white tine at your belt. Something in the room eases. "It let you look at it. Sit, then."' },
    ],
    choices: [
      { text: '"What was it burning?"', once: 'reed_truth', do: [{ setFlag: 'knows_sleeper' }, { secret: 'sleeper' }, { journal: 'The Mireborn say the Beacon burns the breath of the Sleeper, and the Pall is its pain.' }], goto: 'reed_truth' },
      { text: 'Ask to be bound to the marsh', if: [{ notFlag: 'sworn' }, { notFlag: 'stag_slain' }, { rep: 'mireborn', gte: 1 }], goto: 'reed_bond' },
      { text: 'Leave her to her weaving', goto: 'reedwater' },
    ],
  },
  {
    id: 'reed_truth', title: 'The Sedge-Mother',
    text: `"Our mother's mother's mother," says Ioweth. "The one who sleeps under the Sink, whose dreaming made the marsh. Your first Keeper cut a piece out of her while she slept and set it alight, and it has burned her breath for three hundred years."

"You call the fog a curse. It is a woman screaming. Put out the fire for good, let her breathe, and she will sleep quiet. The valley will be wet. That is all. It was always meant to be wet."`,
    choices: [{ text: 'Say nothing', goto: 'reed_elder' }],
  },
  {
    id: 'reed_bond', title: 'The Binding',
    text: `They take you out on the water at dusk. Ioweth braids the knot wet and ties it wet, and says words in a language that is mostly vowels.

"The marsh knows you now. The old causeway from the Sink to the Stair will hold under your feet, and there is a sinkhole on the Downs our dead used before the kings shut the door. The fog-things will let you by. The Wardens will not."

"Bring her heart home to her," she says. "Break it where the fire was."`,
    choices: [
      { text: 'Accept the knot', do: [{ setFlag: 'mire_bond' }, { setFlag: 'sworn' }, { setFlag: 'marsh_road' }, { give: 'reed_charm' }, { rep: 'mireborn', by: 2 }, { journal: 'You are bound to the Mireborn. They want the Ember Heart broken at the Beacon. The Wardens and the Hand will not have you now.' }], goto: 'reedwater' },
    ],
  },

  // ---------------------------------------------------------------- The Sink
  {
    id: 'sink', title: 'The Sink',
    text: `The Sink is where the marsh stops pretending to be land. Black pools, standing stones leaning like drunks, and the fog lying on everything like a hand over a mouth.`,
    also: [
      { if: [{ notFlag: 'wight_dead' }], text: 'Out in the peat, something gold catches what light there is.' },
    ],
    choices: [
      { text: 'Wade toward the gleam of gold', if: [{ notFlag: 'wight_dead' }], combat: { enemy: 'bog_wight', win: 'sink_wight', flee: 'sink', distance: 1 } },
      { text: 'Gather pallbloom: one watch', if: [{ stat: 'wits', gte: 3 }], once: 'sink_herbs', do: [{ time: 1 }, { loot: 'herbs' }, { loot: 'herbs' }] },
      { text: 'Listen at the leaning stones', if: [{ flag: 'knows_sleeper' }], once: 'sink_stones', goto: 'sink_listen' },
      { text: '✦ Sing the reed-song', if: [{ echo: 'unbound' }], once: 'sink_song', goto: 'sink_song' },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'sink_wight', title: 'The Sink',
    text: `The wight comes apart like wet rope. What is left in the water is a torc of twisted gold and a knot of black root the size of a fist, which is not quite still.`,
    choices: [{ text: 'Take both', do: [{ setFlag: 'wight_dead' }, { give: 'wight_heart' }, { gold: 30 }], goto: 'sink' }],
  },
  {
    id: 'sink_listen', title: 'The Leaning Stones',
    text: `You put your ear to the cold stone, feeling foolish, and then not.

Far down, something is breathing. Each breath ends in a sound that might be the start of a word. You stay until you are sure of it: one syllable, over and over, the first half of something.

You will not forget it. You could not if you tried.`,
    choices: [{ text: 'Stand up, slowly', do: [{ secret: 'name' }, { setFlag: 'name_heard' }, { xp: 12 }], goto: 'sink' }],
  },
  {
    id: 'sink_song', title: 'The Reed-Song',
    text: `You have never been taught it. You sing it anyway, the way you once heard it sung over drowned rooftops, and the black water in front of you goes smooth as glass.

Something rises through it, offered up hilt first: a sliver of pale bone, sharp along one edge.`,
    choices: [{ text: 'Take what the marsh gives', do: [{ give: 'wight_fang' }, { secret: 'reed_song' }], goto: 'sink' }],
  },
  {
    id: 'sink_lost', title: 'The Sink',
    text: `There is no Sink any more. There is only the Pall, floor to sky, and a sound inside it you would rather not have heard. You cannot go in there and come out the same.`,
    choices: [{ text: 'Turn back', goto: 'map' }],
  },

  // ---------------------------------------------------------------- The Drowned Chapel
  {
    id: 'chapel', title: 'The Drowned Chapel',
    text: `The chapel earned its name early. Water stands to the lintel of the west door, and the bell tower leans out over the marsh like a man looking for something he dropped.`,
    also: [{ if: [{ flag: 'chapel_done' }], text: 'There is nothing left here for you.' }],
    choices: [
      { text: 'Dive for the reliquary door', if: [{ notFlag: 'chapel_done' }, { stat: 'might', gte: 4 }], goto: 'chapel_crypt' },
      { text: 'Climb in through the bell tower', if: [{ notFlag: 'chapel_done' }, { stat: 'finesse', gte: 4 }], goto: 'chapel_crypt' },
      { text: 'Force your way in through the flood, whatever it costs (lose 8 health)', if: [{ notFlag: 'chapel_done' }], do: [{ hp: -8 }], goto: 'chapel_crypt' },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'chapel_crypt', title: 'The Reliquary',
    text: `A stone room with a foot of air left in it. On the altar, a silver lantern-sign. Between you and it, standing in water to his chest, a priest who drowned at his prayers and has not stopped saying them.`,
    choices: [
      { text: "Show him the Lantern Saint's token", if: [{ has: 'saint_token' }], goto: 'chapel_rite' },
      { text: 'Speak the Rite of Quiet Water', if: [{ stat: 'wits', gte: 5 }], goto: 'chapel_rite' },
      { text: 'Fight your way to the altar', combat: { enemy: 'drowned_priest', win: 'chapel_won', distance: 1 } },
      { text: 'Back out while you can', goto: 'chapel' },
    ],
  },
  {
    id: 'chapel_rite', title: 'The Reliquary',
    text: `The praying stops.

The priest turns his ruined face to you, and then, slowly, inclines his head, the way one servant of a house nods to another. He sets his censer on the altar beside the sigil, folds his hands, and lets the water close over him.`,
    choices: [{ text: 'Take the sigil, and what he left', do: [{ setFlag: 'chapel_done' }, { give: 'chapel_sigil' }, { give: 'priest_censer' }, { secret: 'rite' }, { xp: 20 }, { journal: 'You have the Chapel Sigil.' }], goto: 'chapel' }],
  },
  {
    id: 'chapel_won', title: 'The Reliquary',
    text: `He goes under still praying. The water is at your chin by the time you reach the altar.`,
    choices: [{ text: 'Take the sigil and swim', do: [{ setFlag: 'chapel_done' }, { give: 'chapel_sigil' }, { pickLoot: 'cache_good' }, { journal: 'You have the Chapel Sigil.' }], goto: 'chapel' }],
  },
  {
    id: 'chapel_lost', title: 'The Drowned Chapel',
    text: `Only the tip of the bell tower shows above grey water, and the fog is thick around it. Whatever the priests left, the marsh keeps now.`,
    choices: [{ text: 'Turn back', goto: 'map' }],
  },

  // ---------------------------------------------------------------- Greywatch Keep
  {
    id: 'keep', title: 'Greywatch Keep',
    text: `The Keep was built for three hundred Wardens. Eleven are left, and they have closed every gate but one. Behind the walls the Beacon Stair climbs into fog.`,
    choices: [
      { text: 'Ask for the Serjeant', goto: 'keep_serjeant' },
      { text: 'Visit the forge', goto: 'keep_forge' },
      { text: 'Search the archive', if: [{ stat: 'wits', gte: 4 }], once: 'keep_archive', goto: 'keep_archive' },
      { text: 'Claim the wolf bounty', if: [{ flag: 'wolves_dead' }, { flag: 'bounty_wolves' }], once: 'bounty_paid', do: [{ gold: 25 }, { rep: 'wardens', by: 1 }, { xp: 8 }] },
      { text: '✦ Lift the loose flagstone in the chapel-of-arms', if: [{ echo: 'relit' }], once: 'keep_flagstone', do: [{ give: 'barrow_key' }, { secret: 'flagstone' }] },
      { text: 'Rest in the infirmary: one watch, recover fully', if: [{ flag: 'warden_oath' }], do: [{ time: 1 }, { healFull: true }] },
      { text: 'Pay for a cot: one watch, recover fully (4 gold)', if: [{ notFlag: 'warden_oath' }, { gold: 4 }], do: [{ gold: -4 }, { time: 1 }, { healFull: true }] },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'keep_serjeant', title: 'The Wall',
    text: `Serjeant Odila Brann receives you on the wall, because she will not leave it.

"The Heart's gone. Keeper Vosk took it down the Deep Barrow forty nights back and neither came up. I've sent four of mine after her. I have a key, and nobody left I can spare to carry it."`,
    also: [
      { if: [{ flag: 'brakka_word' }], text: '"Brakka vouches for you? Brakka never vouched for anyone." Something in her face unlocks a notch.' },
      { if: [{ flag: 'warden_oath' }], text: '"Warden," she says. It is the warmest word she has.' },
    ],
    choices: [
      { text: "Swear the Warden's oath", if: [{ notFlag: 'sworn' }], goto: 'keep_oath' },
      { text: '"Lend me the key. No oaths."', if: [{ notFlag: 'warden_oath' }, { rep: 'wardens', gte: 1 }], once: 'keep_key', do: [{ give: 'barrow_key' }, { journal: 'The Serjeant has lent you the Barrow Key.' }] },
      { text: 'Ask what she thinks the Pall is', goto: 'keep_view' },
      { text: 'Leave her to her watch', goto: 'keep' },
    ],
  },
  {
    id: 'keep_oath', title: 'The Oath',
    text: `There is no ceremony. She says the words; you say them back. A light against the dark. A wall against the water. Until relieved.

She takes a grey tabard from a peg, one of many, and holds it out with the key.

"Bring the Heart back and set it in the iron. Whatever you hear down there, whatever anyone tells you it is. Light it."`,
    choices: [
      { text: 'Put on the grey', do: [{ setFlag: 'warden_oath' }, { setFlag: 'sworn' }, { give: 'barrow_key' }, { give: 'warden_tabard' }, { rep: 'wardens', by: 2 }, { journal: 'You are sworn to the Wardens. They want the Beacon relit. The Mireborn and the Hand will not have you now.' }], goto: 'keep' },
      { text: '"I need to think."', goto: 'keep_serjeant' },
    ],
  },
  {
    id: 'keep_view', title: 'The Wall',
    text: `"An enemy," says Brann. "I don't need to know more. It takes people. It took my Wardens one at a time off this wall and sent some of them back wrong."

"The marsh-folk will tell you it's their grandmother weeping. Maybe. I've buried two hundred and eighty-nine people. Let her weep."`,
    choices: [{ text: 'Nod', goto: 'keep_serjeant' }],
  },
  {
    id: 'keep_archive', title: 'The Archive',
    text: `The Keepers' records fill a room nobody has dusted in a generation. You find Maren Vosk's journal wedged behind the tide tables, where someone who wanted it found by the right person would put it.

The early pages are oil measures and weather. The later ones are not.

"It is alive. The Heart is a piece of a living thing and the Beacon burns its breath. I have kept a torturer's fire for twenty years and called it a lamp. I cannot light it again. I cannot give it to those who would break it and drown the valley. There may be a third way: a small flame, a careful hand. If I am not back, I did not find it."`,
    choices: [{ text: 'Take the journal', do: [{ give: 'maren_journal' }, { setFlag: 'knows_sleeper' }, { secret: 'archive' }, { secret: 'sleeper' }, { xp: 12 }, { journal: 'Maren Vosk believed in a third way: a small flame, carefully tended.' }], goto: 'keep' }],
  },

  // ---------------------------------------------------------------- The Barrow Downs
  {
    id: 'downs', title: 'The Barrow Downs',
    text: `A dozen green mounds and one great one, crowned with a slab the size of a barn door. A bronze lock is sunk in its centre. On a lesser mound, a man is digging with the calm of long practice.`,
    also: [{ if: [{ flag: 'barrow_open' }], text: 'The way down stands open, breathing cold. The Deep Barrow is marked on your map.' }],
    choices: [
      { text: 'Turn the Barrow Key', if: [{ notFlag: 'barrow_open' }, { has: 'barrow_key' }], do: [{ setFlag: 'barrow_open' }, { reveal: 'barrow' }] },
      { text: 'Heave the slab aside (lose 3 health)', if: [{ notFlag: 'barrow_open' }, { stat: 'might', gte: 5 }], do: [{ hp: -3 }, { setFlag: 'barrow_open' }, { reveal: 'barrow' }] },
      { text: 'Squeeze down the badger sett on the north mound', if: [{ notFlag: 'barrow_open' }, { stat: 'finesse', gte: 5 }], do: [{ setFlag: 'barrow_open' }, { reveal: 'barrow' }] },
      { text: 'Find the sett you were told about (lose 4 health)', if: [{ notFlag: 'barrow_open' }, { flag: 'knows_sett' }], hideIfLocked: true, do: [{ hp: -4 }, { setFlag: 'barrow_open' }, { reveal: 'barrow' }] },
      { text: 'Take the sinkhole the Mireborn showed you', if: [{ notFlag: 'barrow_open' }, { flag: 'mire_bond' }], do: [{ setFlag: 'barrow_open' }, { reveal: 'barrow' }] },
      { text: 'Speak with the man digging', goto: 'downs_pell' },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'downs_pell', title: 'Pell',
    text: `"Grave-robber," says Pell, before you can ask. "No sense dressing it up. The small mounds are safe enough. The big one I leave alone."

"There's a door-warden down there in bronze. Lets nothing by that isn't carrying the lantern-sign, or isn't clever enough to answer what's cut over the door. Everything else, it kills. I've heard it doing it."`,
    choices: [
      { text: 'See what he has dug up', shop: 'pell' },
      { text: 'Leave him to it', do: [{ journal: 'The Barrow\'s door-warden lets by those who carry the Chapel Sigil, or who answer the riddle over the door.' }], goto: 'downs' },
    ],
  },

  // ---------------------------------------------------------------- The Deep Barrow
  {
    id: 'barrow', title: 'The Deep Barrow',
    text: `The stair goes down further than the hill is tall. At the bottom, a hall of stone kings on stone thrones, and at its far end a door of black oak bound in bronze, with words cut above it.`,
    also: [
      { if: [{ notFlag: 'guardian_down' }], text: 'Before the door, something in bronze scales turns its helm toward you.' },
      { if: [{ flag: 'guardian_down' }], text: 'The door-warden is still. The oak door stands ajar.' },
    ],
    choices: [
      { text: 'Hold up the Chapel Sigil', if: [{ notFlag: 'guardian_down' }, { has: 'chapel_sigil' }], do: [{ setFlag: 'guardian_down' }, { secret: 'sigil_pass' }, { xp: 20 }], goto: 'barrow_pass' },
      { text: 'Answer the riddle cut above the door', if: [{ notFlag: 'guardian_down' }, { stat: 'wits', gte: 5 }], do: [{ setFlag: 'guardian_down' }, { secret: 'riddle' }, { xp: 20 }], goto: 'barrow_pass' },
      { text: '✦ You have read these words before. Say the answer.', if: [{ notFlag: 'guardian_down' }, { echo: 'keeper' }], do: [{ setFlag: 'guardian_down' }, { secret: 'riddle' }], goto: 'barrow_pass' },
      { text: 'Fight your way through', if: [{ notFlag: 'guardian_down' }], combat: { enemy: 'barrow_guardian', win: 'barrow_won', flee: 'barrow', distance: 2 } },
      { text: 'Go through the oak door', if: [{ flag: 'guardian_down' }], goto: 'barrow_vault' },
      { text: 'Search the side crypts', if: [{ flag: 'guardian_down' }], once: 'barrow_crypts', do: [{ pickLoot: 'cache_great' }] },
      { text: 'Climb back to daylight', goto: 'map' },
    ],
  },
  {
    id: 'barrow_pass', title: 'The Door-Warden',
    text: `The helm dips. The long axe grounds, butt first, with a sound that rolls the length of the hall. The door-warden steps aside, and does not move again.

Above the door, the cut words say: I am given once and kept forever, broken by a word, and worth a kingdom. The answer was always an oath.`,
    choices: [{ text: 'Go through', goto: 'barrow_vault' }],
  },
  {
    id: 'barrow_won', title: 'The Door-Warden',
    text: `The bronze figure folds at the waist and comes apart, scale by scale. There was nothing inside it but dust and duty.`,
    choices: [{ text: 'Step over what is left', do: [{ setFlag: 'guardian_down' }], goto: 'barrow' }],
  },
  {
    id: 'barrow_vault', title: 'The Vault',
    text: `Maren Vosk sits at the foot of an empty bier, wrapped in her Keeper's cloak, forty nights dead. Her sword leans beside her.`,
    also: [
      { if: [{ notFlag: 'heart_taken' }], text: 'In her lap, held in both hands, is a stone the size of a heart and the colour of the last coal in a fire. It is beating.' },
      { if: [{ flag: 'heart_taken' }], text: 'Her hands are empty now. She looks, if anything, relieved.' },
    ],
    choices: [
      { text: 'Take the Ember Heart', once: 'heart_taken', do: [{ give: 'ember_heart' }, { xp: 20 }, { journal: 'You carry the Ember Heart. The Beacon is at the top of the Stair, past the Keep.' }], goto: 'barrow_heart' },
      { text: 'Read the page under her hand', once: 'vault_page', do: [{ setFlag: 'knows_sleeper' }, { secret: 'sleeper' }], goto: 'barrow_page' },
      { text: "Take the Keeper's sword", once: 'vault_sword', do: [{ give: 'marens_brand' }] },
      { text: 'Return to the hall', goto: 'barrow' },
    ],
  },
  {
    id: 'barrow_page', title: 'The Last Page',
    text: `"I could not light it again, knowing what it burns. I could not break it, knowing what drowns. So I have brought it where neither wall nor marsh can reach, and I will sit with it until I think of something better.

It is beating against my hands as I write. It is afraid. So am I.

Whoever you are: it is alive. Whatever you do with it, do it knowing that."`,
    choices: [{ text: 'Fold the page back under her hand', goto: 'barrow_vault' }],
  },
  {
    id: 'barrow_heart', title: 'The Ember Heart',
    text: `It is warm, and heavier than it looks, and it quickens when you lift it as though it knows it is being moved again.

As you climb toward daylight you understand two things. Everyone in this valley wants what you are carrying. {deadline|And the day the Pall takes the valley has not moved.|And the Pall, which has stood still all this while, has been waiting for exactly this.}`,
    choices: [{ text: 'Climb', goto: 'barrow' }],
  },

  // ---------------------------------------------------------------- The Beacon Stair
  {
    id: 'stair', title: 'The Beacon Stair',
    text: `A thousand steps cut into the crag, and the Pall lying on every one of them.`,
    also: [
      { if: [{ notFlag: 'stair_clear' }], text: 'Halfway up, the fog stands and takes a shape. Where its face should be, yours looks back at you.' },
      { if: [{ flag: 'stair_clear' }], text: 'The steps are clear. There is wind, for the first time in days. The Beacon is open to you.' },
    ],
    choices: [
      { text: 'Raise the Witch-Lamp', if: [{ notFlag: 'stair_clear' }, { has: 'witch_lamp' }], do: [{ setFlag: 'stair_clear' }, { secret: 'lamp_stair' }, { xp: 20 }] },
      { text: "Let the Sedge-Mother's knot speak for you", if: [{ notFlag: 'stair_clear' }, { flag: 'mire_bond' }], do: [{ setFlag: 'stair_clear' }, { xp: 20 }] },
      { text: 'Fight it', if: [{ notFlag: 'stair_clear' }], combat: { enemy: 'pall_shade', win: 'stair_won', flee: 'stair', distance: 1 } },
      { text: 'Leave', goto: 'map' },
    ],
  },
  {
    id: 'stair_won', title: 'The Beacon Stair',
    text: `It comes apart in your hands like wet wool. For a moment it has your voice, too. Then there is only wind on the steps.`,
    choices: [{ text: 'Catch your breath', do: [{ setFlag: 'stair_clear' }], goto: 'stair' }],
  },

  // ---------------------------------------------------------------- The Beacon
  {
    id: 'beacon', title: 'The Beacon',
    text: `A bowl of black iron wide as a threshing floor, cold for forty nights. From the rim you could once see the whole valley. The Pall has it now, from the marsh to the edge of the Thornwood, {deadline|and it is still coming|and it stands there, waiting}.`,
    also: [
      { if: [{ has: 'ember_heart' }], text: 'Against your ribs the Ember Heart beats faster, like something that knows it is home, or knows what is about to be done to it.' },
      { if: [{ not: { has: 'ember_heart' } }], text: 'Without the Ember Heart there is nothing to do here but look.' },
    ],
    choices: [
      { text: 'Set the Heart in the iron and relight the Beacon', if: [{ has: 'ember_heart' }], hideIfLocked: true, goto: 'beacon_relight' },
      { text: 'Break the Heart, and let the Sleeper breathe', if: [{ has: 'ember_heart' }, { flag: 'knows_sleeper' }], hideIfLocked: true, goto: 'beacon_unbind' },
      { text: "Take up the Keeper's watch yourself", if: [{ flag: 'heart_taken' }, { has: 'maren_journal' }, { stat: 'wits', gte: 5 }], goto: 'beacon_keeper' },
      { text: "✦ Speak the Sleeper's name", if: [{ flag: 'heart_taken' }, { echo: 'relit' }, { echo: 'unbound' }], goto: 'beacon_wake' },
      { text: 'Go back down', goto: 'map' },
    ],
  },
  {
    id: 'beacon_relight', title: 'The Iron',
    text: `You lift the Heart toward the cold iron. It is beating very fast now.`,
    also: [
      { if: [{ flag: 'mire_bond' }], text: 'A barbed spear rings against the rim. Harl Eelspear has followed you up the Stair. "You wear her knot," he says. "Take it off before you do that."' },
      { if: [{ flag: 'hand_contract' }], text: '"That is not yours to spend." Varric the Quiet is standing where a moment ago there was only shadow. "The Factor has a contract with your name on it."' },
    ],
    choices: [
      { text: 'Fight him', if: [{ flag: 'mire_bond' }], combat: { enemy: 'reed_champion', win: 'beacon_relight_clear', distance: 1 } },
      { text: 'Fight him', if: [{ flag: 'hand_contract' }], combat: { enemy: 'hand_knife', win: 'beacon_relight_clear', distance: 1 } },
      { text: 'Light it', if: [{ notFlag: 'mire_bond' }, { notFlag: 'hand_contract' }], ending: 'relit' },
      { text: 'Lower the Heart', goto: 'beacon' },
    ],
  },
  {
    id: 'beacon_relight_clear', title: 'The Iron',
    text: `He goes over the rim without a sound. You are alone with the iron, and the Heart, and what you swore to someone else.`,
    choices: [{ text: 'Light it', ending: 'relit' }],
  },
  {
    id: 'beacon_unbind', title: 'The Rim',
    text: `You hold the Heart over the stone lip of the bowl. It would only take opening your hands.`,
    also: [
      { if: [{ flag: 'warden_oath' }], text: 'Boots on the last step. Serjeant Brann, shield on her arm, breathing hard from the climb. "You said the words," she says. "Until relieved. I do not relieve you."' },
      { if: [{ flag: 'hand_contract' }], text: '"That is worth three hundred in gold whole, and nothing in pieces." Varric the Quiet steps out of the shadow of the iron.' },
    ],
    choices: [
      { text: 'Fight her', if: [{ flag: 'warden_oath' }], combat: { enemy: 'serjeant', win: 'beacon_unbind_clear', distance: 1 } },
      { text: 'Fight him', if: [{ flag: 'hand_contract' }], combat: { enemy: 'hand_knife', win: 'beacon_unbind_clear', distance: 1 } },
      { text: 'Let it fall', if: [{ notFlag: 'warden_oath' }, { notFlag: 'hand_contract' }], ending: 'unbound' },
      { text: 'Close your hands', goto: 'beacon' },
    ],
  },
  {
    id: 'beacon_unbind_clear', title: 'The Rim',
    text: `It is done, and there is no one left on the crag to tell you that you are wrong. The Heart beats in your hands, waiting.`,
    choices: [{ text: 'Let it fall', ending: 'unbound' }],
  },
  {
    id: 'beacon_keeper', title: 'The Third Way',
    text: `You open Maren's journal to the last written page and read what she was working toward: not a beacon, a lantern. Not a wall of fire, a single careful flame.

It would mean staying. Every dusk, for as long as you live.`,
    also: [
      { if: [{ flag: 'warden_oath' }], text: '"That is not what you swore." Serjeant Brann stands at the head of the Stair. "A light, not a candle."' },
      { if: [{ flag: 'mire_bond' }], text: '"Less fire is still fire." Harl Eelspear\'s spear is already levelled. "She asked you to break it."' },
      { if: [{ flag: 'hand_contract' }], text: '"A lantern cannot be tolled." Varric the Quiet sounds almost sorry.' },
    ],
    choices: [
      { text: 'Fight her', if: [{ flag: 'warden_oath' }], combat: { enemy: 'serjeant', win: 'beacon_keeper_clear', distance: 1 } },
      { text: 'Fight him', if: [{ flag: 'mire_bond' }], combat: { enemy: 'reed_champion', win: 'beacon_keeper_clear', distance: 1 } },
      { text: 'Fight him', if: [{ flag: 'hand_contract' }], combat: { enemy: 'hand_knife', win: 'beacon_keeper_clear', distance: 1 } },
      { text: 'Light the small flame', if: [{ notFlag: 'sworn' }], ending: 'keeper' },
      { text: 'Close the journal', goto: 'beacon' },
    ],
  },
  {
    id: 'beacon_keeper_clear', title: 'The Third Way',
    text: `Nobody else is coming up the Stair tonight. You find a lantern in the Keeper's lodge, no bigger than a bucket, and trim the wick.`,
    choices: [{ text: 'Light the small flame', ending: 'keeper' }],
  },
  {
    id: 'beacon_wake', title: 'The Name',
    text: `One half you heard through fire. The other you heard through water. You have carried them across more than one life, and they fit together in your mouth like two halves of a broken coin.

Nobody has followed you up the Stair. In this life, somehow, nobody could.`,
    choices: [
      { text: 'Say it', ending: 'wake' },
      { text: 'Not yet', goto: 'beacon' },
    ],
  },

  // ---------------------------------------------------------------- Road encounters
  {
    id: 'ambush_wolf', title: 'On the Road',
    text: `Something has been keeping pace with you through the trees for the last mile. Now it steps out onto the path ahead: a wolf, lean as a rake, alone.`,
    choices: [
      { text: 'Stand and fight', combat: { enemy: 'lone_wolf', win: '@loc', distance: 2 } },
      { text: 'Slip downwind and lose it', if: [{ stat: 'finesse', gte: 4 }], do: [{ xp: 4 }], goto: '@loc' },
      { text: 'Climb a tree and wait it out (one watch)', do: [{ time: 1 }], goto: '@loc' },
    ],
  },
  {
    id: 'ambush_fog', title: 'On the Causeway',
    text: `The fog thickens until the causeway is a grey plank laid over nothing. Ahead, something is standing on it, swaying, arms a little out from its sides like a child learning to walk.`,
    choices: [
      { text: 'Cut it down', combat: { enemy: 'fog_wretch', win: '@loc', distance: 1 } },
      { text: 'Raise the Witch-Lamp', if: [{ has: 'witch_lamp' }], do: [{ xp: 4 }], goto: '@loc' },
      { text: 'Speak the marsh-words', if: [{ flag: 'mire_bond' }], goto: '@loc' },
      { text: 'Run past it blind (lose 5 health)', do: [{ hp: -5 }], goto: '@loc' },
    ],
  },
];

// ---- Second wave -------------------------------------------------------------
import { EXTRA_CHOICES, MORE_SCENES } from './scenes_more';
import { HUNT_CHOICES, HUNT_SCENES } from './hunts';
import { ROAD_CHOICES, ROAD_SCENES } from './roads';
SCENES.push(...MORE_SCENES, ...HUNT_SCENES, ...ROAD_SCENES);
for (const [id, extra] of [...Object.entries(EXTRA_CHOICES), ...Object.entries(HUNT_CHOICES), ...Object.entries(ROAD_CHOICES)]) {
  const scene = SCENES.find(s => s.id === id);
  if (!scene) throw new Error(`EXTRA_CHOICES: unknown scene ${id}`);
  scene.choices.splice(scene.choices.length - 1, 0, ...extra);
}
