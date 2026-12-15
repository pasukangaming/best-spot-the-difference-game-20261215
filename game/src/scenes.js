// scenes.js — the five scenes and every registered difference.
// Coordinates live in the 560x420 picture space the painters draw in.
// `r` is the click radius that counts as finding the change; the first
// five differences are the easy set, seven the normal set, all nine hard.

export const SCENES = [
  {
    id: 'market',
    name: 'Night Market',
    blurb: 'Lanterns, stalls and one very smug cat.',
    swatch: '#8e44ad',
    diffs: [
      { id: 'moon',    x: 492, y: 52,  r: 34, label: 'the moon filled in' },
      { id: 'lantern', x: 300, y: 96,  r: 30, label: 'a lantern changed colour' },
      { id: 'sign',    x: 415, y: 229, r: 38, label: 'the stall sign was rewritten' },
      { id: 'cat',     x: 472, y: 330, r: 38, label: 'the market cat wandered off' },
      { id: 'fruit',   x: 148, y: 340, r: 40, label: 'oranges became green apples' },
      { id: 'cabin',   x: 96,  y: 72,  r: 32, label: 'a ferris cabin vanished' },
      { id: 'balloon', x: 530, y: 172, r: 34, label: 'a balloon floated away' },
      { id: 'awning',  x: 255, y: 214, r: 44, label: 'an awning changed colour' },
      { id: 'window',  x: 355, y: 138, r: 28, label: 'a window went dark' },
    ],
  },
  {
    id: 'harbor',
    name: 'Harbor Dawn',
    blurb: 'First light, tall sails and gulls on patrol.',
    swatch: '#2e8fa3',
    diffs: [
      { id: 'beam',   x: 150, y: 92,  r: 46, label: 'the lighthouse beam switched off' },
      { id: 'sail',   x: 316, y: 216, r: 38, label: 'the sail lost its star' },
      { id: 'boat',   x: 452, y: 302, r: 46, label: 'the little boat sailed away' },
      { id: 'buoy',   x: 168, y: 344, r: 34, label: 'the buoy was repainted' },
      { id: 'gull',   x: 352, y: 96,  r: 34, label: 'a gull left the flock' },
      { id: 'stripe', x: 82,  y: 214, r: 42, label: 'the lighthouse stripes changed' },
      { id: 'flag',   x: 300, y: 116, r: 30, label: 'the mast flag changed colour' },
      { id: 'barrel', x: 457, y: 362, r: 34, label: 'a barrel rolled away' },
      { id: 'house',  x: 485, y: 217, r: 28, label: 'a harbor window lit up' },
      { id: 'cloud',  x: 196, y: 118, r: 44, label: 'a small cloud drifted in' },
    ],
  },
  {
    id: 'space',
    name: 'Moonbase Picnic',
    blurb: 'A rocket, a ringed planet and one proud astronaut.',
    swatch: '#3b4a9e',
    diffs: [
      { id: 'ring',    x: 448, y: 100, r: 52, label: 'the planet lost its ring' },
      { id: 'fin',     x: 138, y: 322, r: 52, label: 'the rocket fins changed colour' },
      { id: 'panel',   x: 276, y: 118, r: 42, label: 'a solar panel folded away' },
      { id: 'flagstar',x: 296, y: 280, r: 34, label: 'the flag lost its star' },
      { id: 'plant',   x: 526, y: 322, r: 34, label: 'the alien flower vanished' },
      { id: 'comet',   x: 518, y: 148, r: 46, label: 'the comet streaked off' },
      { id: 'domewin', x: 392, y: 319, r: 32, label: 'a dome window went dark' },
      { id: 'star',    x: 88,  y: 66,  r: 30, label: 'the bright star winked out' },
      { id: 'beacon',  x: 322, y: 68,  r: 28, label: 'the satellite beacon changed colour' },
    ],
  },
  {
    id: 'kitchen',
    name: 'Cozy Kitchen',
    blurb: 'Steam, jam jars and two cats with opinions.',
    swatch: '#c0392b',
    diffs: [
      { id: 'clock',     x: 512, y: 76,  r: 40, label: 'the clock jumped to a new time' },
      { id: 'kettle',    x: 146, y: 224, r: 40, label: 'the kettle changed colour' },
      { id: 'windowcat', x: 104, y: 192, r: 38, label: 'the window cat slipped away' },
      { id: 'chaircat',  x: 396, y: 318, r: 40, label: 'the chair cat left its seat' },
      { id: 'fruit',     x: 316, y: 240, r: 32, label: 'someone ate an orange' },
      { id: 'jar',       x: 420, y: 112, r: 32, label: 'a jam jar was taken down' },
      { id: 'picture',   x: 262, y: 74,  r: 32, label: 'the picture turned to night' },
      { id: 'rug',       x: 280, y: 382, r: 52, label: 'the rug stripe changed colour' },
      { id: 'hangplant', x: 492, y: 134, r: 32, label: 'the hanging plant lost its flower' },
    ],
  },
  {
    id: 'garden',
    name: 'Garden Park',
    blurb: 'A fountain, a kite and a very busy duck.',
    swatch: '#57b368',
    diffs: [
      { id: 'kite',      x: 470, y: 82,  r: 46, label: 'the kite flew away' },
      { id: 'apples',    x: 94,  y: 196, r: 52, label: 'the apples were picked' },
      { id: 'fountain',  x: 296, y: 216, r: 38, label: 'the fountain star became a ball' },
      { id: 'duck',      x: 182, y: 390, r: 40, label: 'the duck paddled off' },
      { id: 'basket',    x: 454, y: 372, r: 42, label: 'the picnic basket vanished' },
      { id: 'book',      x: 137, y: 346, r: 34, label: 'someone took the bench book' },
      { id: 'butterfly', x: 386, y: 158, r: 36, label: 'the butterfly changed colour' },
      { id: 'tulips',    x: 444, y: 322, r: 48, label: 'the tulips changed colour' },
      { id: 'lamp',      x: 528, y: 225, r: 36, label: 'the park lamp lit up early' },
    ],
  },
];

export const DIFFICULTIES = {
  easy:   { label: 'Easy',   count: 5, seconds: 240, hints: 3 },
  normal: { label: 'Normal', count: 7, seconds: 210, hints: 2 },
  hard:   { label: 'Hard',   count: 9, seconds: 180, hints: 1 },
};
