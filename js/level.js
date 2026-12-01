/* MazeQuest Mini – Level 1 "The Sunken Vault"
 *
 * Legend
 *   #  wall            .  floor           S  start          E  exit portal
 *   ^  spike trap      K  gold key        D  locked door    L  lever
 *   G  gate (lever)    B  crate           P  pressure plate F  force field (plate)
 *   *  gem             H  heart
 *
 * Intended route
 *   Start Hall → Spike Run (timed traps) → Key Cellar → Locked Door
 *   → Lever Room (opens the gate) → Crate Chamber (push crate onto plate)
 *   → Force field drops → Exit Portal
 */
(function (root) {
  root.MQ = root.MQ || {};
  root.MQ.LEVELS = [
    {
      id: 1,
      name: "The Sunken Vault",
      hearts: 3,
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
      hints: {
        start: "Find a way to the glowing portal in the top-left!",
        spikes: "Spikes rise and fall together – run when they drop!",
        key: "A gold key! It opens one locked door.",
        door: "The door creaks open.",
        locked: "Locked. You need a gold key.",
        lever: "You pulled the lever – the iron gate rises.",
        leverOff: "Lever reset – the gate slams shut.",
        gate: "An iron gate blocks the way. Maybe a lever opens it?",
        field: "A force field hums. Something heavy must press the plate.",
        plateOn: "Click! The plate is pressed – the force field is down.",
        plateOff: "The plate lifts – the force field is back up.",
        crateStuck: "The crate won't budge that way.",
      },
    },
  ];
})(typeof window !== "undefined" ? window : globalThis);
