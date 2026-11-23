// Room 1: Lantern Waste. PLACEHOLDER until the kids' outline arrives.
// Lucy steps out of the wardrobe into a snowy wood with a lamp-post.
// The map is 32x22 tiles: two screens across and two down, so the view scrolls.
// Layout: the wardrobe top-left, Mr. Tumnus by the lamp-post, a sword on the path at (15,10),
// a bow in the top-right nook at (29,2), and the wolf captain Maugrim guarding the gate
// bottom-right at (22,17). The wolves wander; beating Maugrim makes him drop the key.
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
        "Careful! The White Witch's wolves are prowling these woods, and their captain, Maugrim, guards the old gate.",
        'They say a sword lies along the path. You will want it before you go near him!',
      ],
    },
    { type: 'wolf', x: 3, y: 6 },
    { type: 'wolf', x: 12, y: 4 },
    { type: 'wolf', x: 20, y: 7 },
    { type: 'wolf', x: 15, y: 16 },
    { type: 'wolf', x: 28, y: 13 },
    { type: 'maugrim', x: 22, y: 17 },
    { type: 'sword', x: 15, y: 10 },
    { type: 'bow', x: 29, y: 2 },
  ],
  hooks: {
    onEnter(room) {
      if (room.attempt === 1) {
        room.say('Lucy', ['Snow? Inside a wardrobe? And a lamp-post in the middle of a wood!']);
      }
    },
    onBossDefeated(room, boss) {
      const c = boss.center();
      room.dropItem('key', c.x, c.y);
      room.say('Lucy', ['Maugrim ran away! And he dropped a key...']);
      room.npc('tumnus').setDialogue(['You chased off Maugrim! How brave you are. Hurry along now!']);
    },
  },
};
