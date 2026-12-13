// campaign-maps.js — three ember-terrace battlefields, each a map that ends.
// Legend: . terrace  R road  F cinderwood  H hill  ~ ashwater  = bridge  S shrine  V ember vent
export const MAPS = [
  {
    name: 'Map 1 · Ember Terraces',
    objective: 'Defeat all 7 Ashen',
    roundLimit: 18,
    rows: [
      '..FF...H..F.',
      '.F....~~..H.',
      '....F.~~.FF.',
      '.H....~~....',
      '.RRR======R.',
      '....F.~~..V.',
      '.S....~~.FF.',
      '..F.H.~~....',
      '....F...H.F.',
    ],
    players: [[1, 3], [1, 5], [2, 6], [2, 2], [0, 4]],
    enemies: [
      ['husk', 9, 3], ['husk', 10, 5], ['stinger', 11, 2], ['brute', 9, 4],
      ['hexer', 11, 6], ['husk', 8, 7], ['stinger', 10, 1],
    ],
  },
  {
    name: 'Map 2 · The Ashen Ford',
    objective: 'Defeat all 9 Ashen — mind the vents',
    roundLimit: 18,
    rows: [
      '.F..H.~~.F..',
      '...F..~~..H.',
      '.H....==..F.',
      '..FF..~~.V..',
      '.S.RR.~~..F.',
      '....V.==....',
      '.F....~~.H..',
      '..H.F.~~..V.',
      '...F..~~.FF.',
    ],
    players: [[1, 4], [0, 3], [1, 6], [2, 2], [0, 5]],
    enemies: [
      ['husk', 9, 2], ['husk', 10, 4], ['stinger', 11, 1], ['brute', 8, 5],
      ['hexer', 11, 7], ['husk', 9, 7], ['stinger', 10, 3], ['husk', 11, 5], ['hexer', 8, 0],
    ],
  },
  {
    name: 'Map 3 · Beacon of Last Light',
    objective: 'Defeat all 11 Ashen in 16 rounds — hold the shrine',
    roundLimit: 16,
    rows: [
      'F..V..H..V.F',
      '.H.F....F.H.',
      '..F..SS..F..',
      '.V...FF...V.',
      '..H.F..F.H..',
      '.F...VV...F.',
      '..F..SS..F..',
      '.H.F....F.H.',
      'F..V..H..V.F',
    ],
    players: [[5, 4], [4, 3], [6, 4], [3, 4], [5, 6]],
    enemies: [
      ['husk', 1, 1], ['husk', 10, 1], ['stinger', 0, 4], ['stinger', 11, 4],
      ['brute', 5, 0], ['husk', 6, 8], ['hexer', 2, 7], ['hexer', 9, 1],
      ['husk', 1, 7], ['husk', 10, 7], ['stinger', 11, 8],
    ],
  },
];
