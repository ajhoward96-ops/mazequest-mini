/* MazeQuest Mini – levels
 *
 * Legend
 *   #  wall            .  floor           S  start          E  exit portal
 *   ^  spike trap      K  gold key        D  locked door    L  lever
 *   G  gate (lever)    B  crate           P  pressure plate F  force field (all plates)
 *   *  gem             H  heart
 *
 * Every level is 21 × 14. Difficulty rises gently: each level adds one new
 * twist and the spike "safe window" (time the spikes stay down) gets a little shorter.
 * spikes.period = full up/down cycle in ms, spikes.up = ms the spikes are raised.
 */
(function (root) {
  root.MQ = root.MQ || {};

  const HINTS = {
    key: "A gold key! It opens one locked door.",
    door: "The door creaks open.",
    locked: "Locked. You need a gold key.",
    lever: "You pulled the lever – the iron gate rises.",
    leverOff: "Lever reset – the gate slams shut.",
    gate: "An iron gate blocks the way. Maybe a lever opens it?",
    field: "A force field hums. Every pressure plate needs a crate on it.",
    plateOn: "Click! Every plate is pressed – the force field is down.",
    plateOne: "Click! One plate pressed – keep going.",
    plateOff: "A plate lifts – the force field is back up.",
    crateStuck: "The crate won't budge that way.",
    spikes: "Spikes rise and fall together – run when they drop!",
  };

  root.MQ.LEVELS = [
    {
      id: 1,
      name: "The Sunken Vault",
      intro: "Find a way to the glowing portal in the top-left!",
      spikes: { period: 2600, up: 900 }, // safe window 1.7 s
      map: [
        "#####################",
        "#E..#.......*#.....*#",
        "#...#..P.....#......#",
        "#*..F........G...L..#",
        "#...#.....B..#......#",
        "#####........#....*.#",
        "################D####",
        "#*........######....#",
        "#.######..#.........#",
        "#.#..*.#..#.####.##.#",
        "#.#....#..#...K#..*.#",
        "#...##.^^^^^..##..H.#",
        "#S..##.#####....#...#",
        "#####################",
      ],
    },
    {
      id: 2,
      name: "Crystal Cellars",
      intro: "Two locked doors this time – you'll need two keys.",
      spikes: { period: 2500, up: 950 }, // safe window 1.55 s
      map: [
        "#####################",
        "#...........#....#.E#",
        "#..B....P...F....D..#",
        "#...........#..*.#..#",
        "#G###################",
        "#..*...#......#...L.#",
        "#......#..K...#.....#",
        "#...........*.......#",
        "###################D#",
        "#*.........#####....#",
        "#..........#####.K..#",
        "#..........^^^^^....#",
        "#S.........#####...H#",
        "#####################",
      ],
    },
    {
      id: 3,
      name: "Twin Plates",
      intro: "Two plates power this force field. One crate has to turn a corner.",
      spikes: { period: 2400, up: 1000 }, // safe window 1.4 s
      map: [
        "#####################",
        "#.....#....*........#",
        "#E....D.............#",
        "#*....#.............#",
        "###################F#",
        "#..*............P...#",
        "#....B...P...B......#",
        "#.........K.......*.#",
        "#G###################",
        "#.*...#####........*#",
        "#.L...^^^^^.........#",
        "#.....#####.........#",
        "#..H..#####........S#",
        "#####################",
      ],
    },
    {
      id: 4,
      name: "Spike Gallery",
      intro: "Two spike runs, two keys and two plates. Stay sharp!",
      spikes: { period: 2300, up: 1000 }, // safe window 1.3 s
      map: [
        "#####################",
        "#.....#####.*.K.....#",
        "#S....^^^^^.........#",
        "#..*..#####......L..#",
        "###################D#",
        "#...#.P.........*...#",
        "#...G....B..P..B....#",
        "#*..#...............#",
        "#F###################",
        "#.......#####..#....#",
        "#..*....#####..D....#",
        "#.......^^^^^..#.E..#",
        "#..H....#####.K#...*#",
        "#####################",
      ],
    },
    {
      id: 5,
      name: "Heart of the Vault",
      intro: "The final vault. Every trick you've learned – and the crates must go in the right order.",
      spikes: { period: 2200, up: 1050 }, // safe window 1.15 s
      map: [
        "#####################",
        "#.....####......#..*#",
        "#.....^^^^......D..E#",
        "#..*..####...*..#...#",
        "#F###################",
        "#*.P......#.....K...#",
        "#......B..G...*.....#",
        "#.P...B...#.........#",
        "###################D#",
        "#....####.....L.....#",
        "#.*..^^^^...........#",
        "#....####......*....#",
        "#S...####..K.....H..#",
        "#####################",
      ],
    },
  ];

  root.MQ.LEVELS.forEach((l) => { l.hints = HINTS; l.hearts = l.hearts || 3; });
})(typeof window !== "undefined" ? window : globalThis);
