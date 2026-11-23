// Room 1: Lantern Waste. PLACEHOLDER until the kids' outline arrives.
// Lucy steps out of the wardrobe into a snowy wood with a lamp-post.
// The map is 32x22 tiles: two screens across and two down, so the view scrolls.
// Goal: chase off the White Witch's wolves; then Mr. Tumnus gives Lucy the key.
//
// Map legend: . snow  , path  T tree  R rock  L lamp-post  W wardrobe (entrance)  X exit
export default {
  id: 'lantern-waste',
  name: 'Lantern Waste',
  map: [
    'TTTTTTTWTTTTTTTTTTTTTTTTTTTTTTTT', // 0
    'TTT....,..................T...TT', // 1
    'TT.....,....TT......T..........T', // 2
    'T..T...,..................T....T', // 3
    'T.....,L,.......TT........TTTTTT', // 4
    'T......,.......................T', // 5
    'T.R....,.....R.......T.........T', // 6
    'T......,...T...................T', // 7
    'T.T....,....................T..T', // 8
    'T......,.......................T', // 9
    'T......,,,,,,,,,,,,,,,,,,......T', // 10
    'T.......................,......T', // 11
    'T.................R.....,....T.T', // 12
    'T..............T......R.,......T', // 13
    'T...TT..................,......T', // 14
    'T........R.........T....,......T', // 15
    'T.......................,..T...T', // 16
    'T.........T.............,......T', // 17
    'T.................T.....,......T', // 18
    'T..T.........T..........,...R.TT', // 19
    'TT......................,....TTT', // 20
    'TTTTTTTTTTTTTTTTTTTTTTTTXTTTTTTT', // 21
  ],
  entities: [
    {
      type: 'npc',
      id: 'tumnus',
      name: 'Mr. Tumnus',
      sprite: 'tumnus',
      x: 9,
      y: 4,
      dialogue: [
        'Oh! A Daughter of Eve, here in Narnia! I am Mr. Tumnus.',
        "Careful! The White Witch's wolves are prowling these woods. They say a sword lies along the path.",
        'If you could chase them all away, I could show you the way on.',
      ],
    },
    { type: 'wolf', x: 3, y: 6 },
    { type: 'wolf', x: 12, y: 4 },
    { type: 'wolf', x: 20, y: 7 },
    { type: 'wolf', x: 15, y: 16 },
    { type: 'wolf', x: 28, y: 13 },
    { type: 'sword', x: 15, y: 10 },
    { type: 'bow', x: 29, y: 2 },
  ],
  hooks: {
    onEnter(room) {
      if (room.attempt === 1) {
        room.say('Lucy', ['Snow? Inside a wardrobe? And a lamp-post in the middle of a wood!']);
      }
    },
    onEnemiesCleared(room) {
      room
        .npc('tumnus')
        .setDialogue([
          'You chased off the wolves! How brave you are.',
          'Here, take this key. It opens the old gate far to the south-east.',
        ])
        .onDone(() => {
          room.giveKey();
          room.npc('tumnus').setDialogue(['Hurry along now, and mind the Witch!']);
        });
    },
  },
};
