// The icons of the newer charms and fusions. glyphs.js hands in its shapes, and merges these into its own list.
export default (T) => {
  const { f, l, seam, dark, at, ring, dot, points, heart, star, burst, bell, moon, flame, up, wide, person, zap, swirl, drop, ball, bird, boot, sheet, flake, feather, spear, hand, lotus, mobile, picture, fist, sun, orbit, tball, bone, paw, cat, claws, mouth, mound, rock, needle, spool, snowball, drum } = T;
  const mid = (inner, s = 1, turn = 0) => at(16, 16, inner, s, turn), TAU = Math.PI * 2;
  const round = (n, r, draw, x = 16, y = 16, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * TAU; return at(+(x + Math.sin(a) * r).toFixed(1), +(y - Math.cos(a) * r).toFixed(1), draw(i), 1, Math.round((a * 180) / Math.PI)); }).join('');
  const waves = (c, y = 22, w = 2.4) => l(c, `M2 ${y}Q6 ${y - 6} 10 ${y}Q14 ${y + 6} 18 ${y}Q22 ${y - 6} 26 ${y}Q28 ${y + 2} 30 ${y + 1}`, w);
  const pool = (c) => f(c, 'M-13 1C-13-6-4-4-1-6C4-9 14-5 12 1C11 6 4 4 0 7C-5 9-13 6-13 1Z');
  const rings = (c, n = 3) => Array.from({ length: n }, (_, i) => l(c, ring(16, 16, 12.5 - i * 4.2), 1.7)).join('');
  const bubble = (x, y, r, c = 't') => f(c, ring(x, y, r), 1.3) + dot(x - r * 0.35, y - r * 0.35, r * 0.26, 'w');
  const coin = (c = 'y') => f(c, ring(0, 0, 5.5)) + dark(ring(0, 0, 3), 1);
  const fish = (c = 'o') => f(c, 'M-6 0L-13-5.500Q-11 0-13 5.500Z') + f(c, 'M-8 0C-4-8 7-8 11 0C7 8-4 8-8 0Z') + dot(6, -1.6, 1.4);
  const radish = () => f('g', 'M-1-5L-6-13L0-9L5-14L2-5Z', 1.4) + f('r', 'M-7-1C-7-7 7-7 7-1C7 5 2 7 0 12C-2 7-7 5-7-1Z') + dot(-3, -2, 1.3, 'w');
  const cone = (c) => f(c, 'M-6 7L-2.500-5H2.500L6 7Z', 1.4) + f('k', ring(0, -5, 2.5, 1.2), 1);
  const buoy = (c = 'o') => f(c, 'M-7 6L-3.500-6H3.500L7 6Z') + f('w', 'M-5.200 0L-4.300-3H4.300L5.200 0Z', 1) + f('y', ring(0, -8.5, 2.4), 1.2) + f('k', 'M-9 6H9V9H-9Z', 1.2);
  const mine = (c = 'b') => round(8, 9, () => f('y', ring(0, 0, 1.9), 1.1), 0, 0) + f(c, ring(0, 0, 8)) + dot(-3, -3, 1.6, 'w');
  const thimble = (c = 'y') => f(c, 'M-7 9L-5-6C-4-11 4-11 5-6L7 9Z') + dot(-2, -4) + dot(2, -4) + dot(-3, 0) + dot(0, 0) + dot(3, 0) + f('w', 'M-8 7H8V10.500H-8Z', 1.2);
  const frog = (c = 'g') => f(c, 'M-11 8L-7-1L0-9L7-1L11 8L3 5H-3Z') + dark('M-7-1L0 3L7-1M0-9V3', 1.1) + dot(-3, -3.5, 1.2) + dot(3, -3.5, 1.2);
  const dash = (c = 'c') => l(c, 'M-13-5H-4M-15 0H-6M-13 5H-4', 1.6);
  const clock = (c = 'c') => f(c, ring(0, 0, 9)) + dark('M0-5.500V0L4 2.500', 1.6);
  const gear = (c = 'y', r = 9) => f(c, points(9, r * 1.25, r * 0.9, 0, 0)) + f('k', ring(0, 0, r * 0.35), 1);
  const purse = (c = 'n') => f(c, 'M-10-3C-13 11 13 11 10-3Z') + l('y', 'M-10-3H10', 2.2) + f('y', ring(-2, -6, 2), 1.1) + f('y', ring(2, -6, 2), 1.1);
  const shield = (c = 'b') => f(c, 'M-9-9Q0-13 9-9C9 2 6 8 0 12C-6 8-9 2-9-9Z');
  const cactus = () => f('g', 'M-3.500 11V-7C-3.500-12 3.500-12 3.500-7V-1H6V-5Q9-7 9-3V2Q9 4 7 4H3.500V11Z') + f('g', 'M-3.500 6H-7Q-9 6-9 3V-2Q-6-5-6-1V1.500H-3.500Z') + dot(0, -5, 0.9, 'w') + dot(0, 0, 0.9, 'w') + dot(0, 5, 0.9, 'w') + f('r', ring(0, -11, 2.2), 1.1);
  const tent = (c = 'v') => f(c, 'M-12 0L-7-2L-10-7L-4-6L-3-12L1-7L6-11L6-5L12-5L8-1L12 4L6 4L5 10L0 6L-5 10L-5 4Z');
  const cloud = (c = 'w') => f(c, 'M-12 6C-16-2-7-6-5-4C-4-11 6-11 7-4C13-6 15 4 9 6Z');
  const coral = (c = 'r') => l(c, 'M0 12V-2M0 5L-7-1V-7M0 2L7-3V-10M-7-1L-11-4M7-3L11-6M0-2L-2-10', 3);
  const log = (c = 'n') => f(c, 'M-12-4H9Q12-4 12 0Q12 4 9 4H-12Q-14 0-12-4Z') + f('c', ring(9.5, 0, 2.6, 4), 1.2) + dark('M-9-1H2M-7 2H4', 1);
  const bun = (c = 'o') => f(c, 'M-10 4C-11-9 11-9 10 4Q0 8-10 4Z') + l('w', 'M-5-2L4 3M4-3L-4 3', 1.4);
  const palm = () => l('n', 'M0 13Q-2 2 1-4', 2.4) + f('g', 'M1-4C-6-11-11-6-12-1C-7-5-4-4 1-4C8-11 12-7 13-1C8-5 5-4 1-4Z', 1.4);

  return {
    // ---- everybody's
    thickskin: () => mid(shield('n'), 1.1) + at(16, 15, shield('o'), 0.68) + seam('M12 14H20M13 18H19'),
    leftovers: () => f('w', ring(16, 21, 13, 6.5)) + f('s', ring(16, 20.5, 8, 3.6), 1) + at(12, 14, heart('r'), 0.62) + at(21, 12, heart('r'), 0.5),
    grudge: () => at(16, 17, fist('r'), 1.05) + l('y', 'M4 6L8 9M16 2V6M28 6L24 9', 1.7),
    bounceback: () => at(16, 16, l('t', ring(0, 0, 12), 1.8)) + at(16, 16, heart('r'), 0.8) + l('w', 'M16 1V4M16 28V31M1 16H4M28 16H31', 1.6),
    syrup: () => f('n', 'M11 9V4H21V9L25 15V28H7V15Z') + f('o', 'M7 19Q11 16 16 19Q21 22 25 19V28H7Z', 1.2) + f('c', 'M10 2H22V6H10Z', 1.3) + seam('M10 24H22'),
    headstart: () => at(18, 16, star('y', 11)) + l('w', 'M2 10H8M1 16H6M2 22H8', 1.6),
    lastword: () => f('c', 'M3 4H29V21H15L8 29V21H3Z') + f('r', 'M14.500 7H17.500L17 14.500H15Z', 1) + dot(16, 17.6, 1.5, 'r'),
    luckycut: () => [0, 90, 180, 270].map((q) => at(16, 14, f('g', 'M0 0C-9-2-7-11 0-8C7-11 9-2 0 0Z', 1.4), 0.95, q)).join('') + l('g', 'M17 16Q18 24 23 29', 1.8),
    untouched: () => mid(heart('r'), 1.3) + l('w', 'M9 11Q10 8 13 9', 1.6) + at(26, 7, star('y', 5)),
    giantkiller: () => at(13, 17, T.giant('v'), 0.95) + at(25, 10, f('s', 'M-1.500-8L1.500-8L2 4H-2Z', 1.2) + f('y', 'M-5 4H5V6.500H-5Z', 1.1) + f('n', 'M-1.500 6.500H1.500V11H-1.500Z', 1.1), 0.85, 215),
    lastfall: () => at(8, 13, f('c', 'M-3.500-9H3.500V9H-3.500Z') + dot(0, -4) + dot(0, 4), 1, 8) + at(16, 16, f('c', 'M-3.500-9H3.500V9H-3.500Z') + dot(0, 0), 1, 34) + at(24, 22, f('c', 'M-3.500-9H3.500V9H-3.500Z') + dot(0, -4) + dot(0, 4), 1, 64),
    hardlanding: () => at(16, 12, boot('n'), 1) + l('y', 'M5 27H27M3 21L7 23M29 21L25 23', 2),
    crowded: () => at(8, 18, person('b'), 0.72) + at(24, 18, person('g'), 0.72) + at(16, 17, person('r'), 0.95),
    secondwind: () => at(20, 11, up('t'), 0.9, 90) + at(20, 22, up('t'), 0.9, 90) + l('w', 'M2 8H10M4 14H9M2 19H10M4 25H9', 1.7),
    purse: () => at(16, 18, purse('r'), 1.15) + at(25, 7, coin(), 0.7),
    spareparts: () => at(12, 13, gear('y', 7.5)) + at(22, 23, gear('s', 5.5)),
    wellwound: () => at(16, 17, T.winder('y'), 1) + l('t', 'M5 5Q16-2 27 5M27 5L22.500 4M27 5L25.500 9', 1.7),
    unbreakable: () => mid(shield('y'), 1.2) + at(16, 15, heart('r'), 0.72) + l('w', 'M14 9L17 13L14 16L17 20', 1.2),
    comeback: () => l('t', 'M26 11A11 11 0 1 0 27 19M27 5V12H20', 2.6) + at(16, 17, heart('r'), 0.62),
    chainreaction: () => at(7, 24, burst('y', 6)) + at(16, 15, burst('o', 7)) + at(26, 7, burst('r', 6)) + l('w', 'M10 21L12 19M20 12L22 10', 1.4),
    stampede: () => at(11, 20, boot('n'), 0.75) + at(23, 13, boot('r'), 0.75) + l('c', 'M2 8H9M1 13H6M3 28H16', 1.6),
    duel: () => at(16, 16, f('s', 'M-1.600-14H1.600L2 5H-2Z', 1.3) + f('y', 'M-6 5H6V8H-6Z', 1.2) + f('n', 'M-1.600 8H1.600V13H-1.600Z', 1.2), 1, 40) + at(16, 16, f('s', 'M-1.600-14H1.600L2 5H-2Z', 1.3) + f('r', 'M-6 5H6V8H-6Z', 1.2) + f('n', 'M-1.600 8H1.600V13H-1.600Z', 1.2), 1, -40),
    clockwork: () => mid(gear('y', 11)) + mid(clock('c'), 0.72),
    fullpockets: () => f('b', 'M5 8H27V20Q27 29 16 29Q5 29 5 20Z') + seam('M8 11H24') + at(11, 7, coin(), 0.8) + at(20, 6, heart('r'), 0.58),
    perfectday: () => at(16, 18, sun('y', 7)) + f('g', 'M2 23Q16 17 30 23V29H2Z') + at(27, 6, star('w', 4)),
    // ---- The Last Night
    thimble: () => mid(thimble('y'), 1.2), loosethread: () => at(10, 20, spool('r'), 0.95) + l('y', 'M15 14C22 6 26 14 20 17C15 20 24 25 29 18', 1.9),
    needlework: () => [-50, -25, 0, 25, 50].map((q) => at(16, 26, at(0, -12, needle('s'), 0.72), 1, q)).join('') + f('y', ring(16, 26, 3.6)) + dot(16, 26, 1.3),
    doublehem: () => l('c', ring(16, 16, 13), 1.8) + l('y', ring(16, 16, 8.5), 1.8) + seam(ring(16, 16, 10.8), 'r') + dot(16, 16, 2.4, 'r'),
    papercuts: () => at(14, 17, sheet('c'), 1) + l('r', 'M20 6L27 13M23 4L29 10M17 9L25 17', 1.6), paperfrogs: () => at(16, 17, frog('g'), 1.25),
    papermill: () => [[8, 8, 20], [22, 7, -30], [15, 15, 50], [7, 22, -15], [24, 20, 12], [16, 26, -40]].map(([x, y, r], i) => at(x, y, f('cyrbgw'[i], 'M-4-3L3-4L4 2L-2 4Z', 1.3), 1, r)).join(''),
    frogchorus: () => at(8, 21, frog('g'), 0.62) + at(24, 21, frog('t'), 0.62) + at(16, 11, frog('y'), 0.72) + waves('b', 28, 1.6),
    sparks: () => at(12, 20, flame('o'), 0.8) + at(24, 8, star('y', 5)) + at(27, 19, star('y', 3.6)) + at(15, 5, star('w', 3.6)), nightlight: () => at(16, 25, f('y', ring(0, 0, 14, 5))) + at(16, 14, T.lamp('y'), 1),
    wildfire: () => at(8, 19, flame('o'), 0.75) + at(24, 19, flame('o'), 0.75) + at(16, 15, flame('r'), 1), sunrise: () => at(16, 21, sun('y', 7.5)) + f('b', 'M1 22H31V29H1Z') + l('o', 'M4 16L8 18M28 16L24 18M16 4V8', 1.7),
    riposte: () => at(12, 16, shield('b'), 0.95) + l('y', 'M18 9H28M19 16H30M18 23H28', 2), salute: () => at(13, 15, boot('k'), 0.95) + at(25, 9, up('y'), 0.8) + l('r', 'M4 28H26', 2),
    cannonade: () => at(12, 21, T.cannon(), 0.9) + f('k', ring(25, 8, 3.4)) + f('k', ring(15, 5, 2.6)) + f('k', ring(28, 18, 2.4)), honourguard: () => round(4, 10, () => f('s', 'M-1.500-6H1.500L2 4H-2Z', 1.2) + f('y', 'M-3.500 4H3.500V6H-3.500Z', 1)) + at(16, 16, star('r', 5)),
    icesplinters: () => round(6, 9.5, () => f('b', 'M-2.600 4H2.600L0-6Z', 1.3)) + mid(snowball(4.5)), blackice: () => at(16, 19, f('b', 'M-14 0L-8-8L4-7L13-3L11 6L-2 9L-11 7Z') + l('w', 'M-6-5L-2 1L-7 5M-2 1L6-2L9 3', 1.2)),
    snowday: () => at(16, 9, cloud('w'), 0.95) + f('w', ring(8, 22, 2.8)) + f('w', ring(16, 27, 3)) + f('w', ring(24, 21, 2.8)) + f('w', ring(17, 19, 2)), deepfreeze: () => f('b', 'M4 8L16 3L28 8V24L16 29L4 24Z') + mid(flake('w', 1.7), 0.85),
    applause: () => at(11, 17, hand('o'), 0.82, -18) + at(22, 17, hand('c'), 0.82, 18) + l('y', 'M16 1V4M9 2L10 5M23 2L22 5', 1.5), splinters: () => [[9, 10, 30], [22, 8, -20], [16, 18, 65], [8, 24, -35], [25, 23, 15]].map(([x, y, r]) => at(x, y, f('n', 'M0-7L2.200 0L0 7L-2.200 0Z', 1.3), 1, r)).join(''),
    ovation: () => rings('y', 2) + at(16, 17, hand('o'), 0.72), stagefire: () => f('n', 'M2 22H30V29H2Z') + at(9, 14, flame('o'), 0.68) + at(23, 14, flame('o'), 0.68) + at(16, 12, flame('r'), 0.85),
    porridge: () => f('b', 'M4 14H28Q28 27 16 27Q4 27 4 14Z') + f('c', ring(16, 14, 12, 4)) + l('n', 'M18 13L27 3', 2.2) + dot(12, 14, 1.2, 'y'), growl: () => at(11, 16, f('n', ring(-6, -7, 3)) + f('n', ring(6, -7, 3)) + f('n', ring(0, 0, 9)) + f('c', ring(0, 3, 4.5, 3.4), 1.1) + dot(-3.4, -2.4) + dot(3.4, -2.4) + dark('M-2 4Q0 2 2 4', 1.2), 0.95) + l('y', 'M23 10Q27 16 23 22M26.500 7Q32 16 26.500 25', 1.8),
    breakfast: () => at(13, 19, f('b', 'M-11-4H11Q11 8 0 8Q-11 8-11-4Z') + f('c', ring(0, -4, 11, 3.6))) + at(24, 10, f('b', 'M-7-3H7Q7 6 0 6Q-7 6-7-3Z') + f('y', ring(0, -3, 7, 2.6))), biggrowl: () => rings('n', 3) + at(16, 16, f('n', ring(-4, -5, 2.4)) + f('n', ring(4, -5, 2.4)) + f('n', ring(0, 0, 6)) + dot(-2.2, -1) + dot(2.2, -1) + dark('M-2 3Q0 1.500 2 3', 1.1)),
    // ---- The Long Way Home
    muddyball: () => at(16, 22, pool('n'), 1) + at(16, 13, tball('y', 8)) + dot(12, 17, 1.6, 'n') + dot(20, 16, 1.3, 'n'), treats: () => at(16, 12, bone('c'), 0.95, -25) + at(21, 23, heart('r'), 0.6),
    pack: () => at(9, 10, tball('y', 5.5)) + at(23, 10, tball('o', 5.5)) + at(9, 23, tball('g', 5.5)) + at(23, 23, tball('b', 5.5)), bestfriend: () => mid(heart('r'), 1.35) + at(16, 15, paw('c'), 0.62),
    hairball: () => f('n', ring(16, 17, 10)) + l('c', 'M8 15C13 7 23 11 24 18M8 20C14 14 20 27 24 21M13 9C9 17 17 22 14 27', 1.2), purring: () => at(13, 18, cat('o'), 1) + l('c', 'M24 8Q27 11 24 14M27 5Q32 11 27 17', 1.7),
    scratchingpost: () => f('n', 'M10 5H22V26H10Z') + dark('M10 9H22M10 13H22M10 17H22M10 21H22', 1) + f('r', 'M5 25H27V29H5Z') + f('b', 'M7 2H25V6H7Z') + l('w', 'M13 9L16 19M18 8L20 17', 1.2), catnap: () => at(14, 21, f('o', 'M-12 5C-13-6 13-8 13 3Q13 7 8 7H-8Q-12 7-12 5Z') + f('o', 'M-11 0L-10-7L-5-3Z', 1.3) + dark('M-9 2Q-7 3.500-5 2', 1.1)) + at(25, 8, T.zed('c', 0.9)),
    radishes: () => at(10, 17, radish(), 0.82, -12) + at(22, 18, radish(), 0.82, 14), dustcloud: () => at(16, 19, cloud('n'), 1.05) + dot(6, 8, 1.7, 'n') + dot(16, 5, 2, 'n') + dot(26, 9, 1.7, 'n'),
    kitchengarden: () => at(16, 24, mound('n'), 1.05) + at(8, 15, radish(), 0.5) + at(16, 12, T.carrot(), 0.62) + at(24, 15, radish(), 0.5), sandstorm: () => mid(swirl('y', 2.8), 1.2) + dot(4, 9, 1.5, 'n') + dot(28, 24, 1.5, 'n') + dot(26, 5, 1.2, 'n'),
    loosefeathers: () => at(11, 16, feather('g'), 0.9, -25) + at(22, 17, feather('r'), 0.8, 30), earworm: () => f('o', 'M10 27C6 18 5 4 16 4C27 4 27 15 21 18C18 20 20 29 14 29Q11 29 10 27Z') + l('r', 'M13 14Q16 7 20 12Q22 17 16 18', 1.8) + dot(12.5, 14, 1.2, 'k'),
    wholeflock: () => at(9, 10, bird('g'), 0.58) + at(23, 9, bird('r'), 0.58) + at(14, 21, bird('b'), 0.62) + at(26, 22, bird('y'), 0.45), catchytune: () => f('k', ring(9, 24, 4, 3.2), 1) + f('k', ring(23, 21, 4, 3.2), 1) + l('k', 'M12.500 23V7L26.500 4V20', 2) + l('y', 'M12.500 7L26.500 4', 2.6),
    spines: () => round(7, 8.5, () => f('g', 'M-2.400 5L0-6L2.400 5Z', 1.3)) + f('g', ring(16, 16, 6)) + dot(16, 16, 1.6, 'y'), sunbathing: () => at(23, 9, sun('y', 4.6)) + f('r', 'M2 23H30V28H2Z') + at(14, 18, T.wag('g'), 0.72, 0),
    pricklypear: () => mid(cactus(), 1.15), heatwave: () => at(16, 8, sun('o', 4.6)) + waves('o', 20, 2.2) + waves('y', 27, 2.2),
    // ---- The Way In
    vines: () => l('g', 'M6 30C2 18 14 18 12 9C11 3 20 1 22 8C24 14 16 16 20 23C22 27 27 27 28 24', 2.4) + f('g', 'M12 13C5 13 4 7 5 5C10 5 12 8 12 13ZM20 19C27 19 29 14 28 11C23 11 20 14 20 19Z', 1.3), fireflies: () => [[9, 9, 4], [22, 7, 3.2], [16, 18, 4.6], [7, 24, 3], [26, 22, 3.8]].map(([x, y, r]) => f('y', ring(x, y, r), 1.3) + dot(x, y, r * 0.4, 'w')).join(''),
    junglefloor: () => l('g', 'M2 25Q9 16 16 24Q23 31 30 22', 2.8) + [[7, 20, -20], [13, 21, 20], [20, 26, -10], [26, 25, 30]].map(([x, y, r]) => at(x, y, f('g', 'M-2 1L0-8L2 1Z', 1.2), 1, r)).join('') + at(16, 9, T.lotus('r', 'y'), 0.55), firedance: () => l('o', ring(16, 22, 13, 6), 2.2) + at(16, 13, flame('r'), 1),
    pollen: () => at(16, 18, lotus('v', 'c'), 0.9) + dot(8, 6, 1.7, 'y') + dot(16, 3.5, 1.7, 'y') + dot(24, 6, 1.7, 'y') + dot(12, 9, 1.2, 'y') + dot(21, 9.5, 1.2, 'y'), stillness: () => l('t', ring(16, 22, 13, 5), 1.6) + l('t', ring(16, 22, 7.5, 2.8), 1.5) + at(16, 11, f('s', ring(0, 7, 6, 3)) + f('s', ring(0, 1.5, 4.6, 2.5)) + f('s', ring(0, -3, 3.2, 2))),
    lotuspond: () => at(16, 21, pool('b'), 1.1) + at(15, 14, lotus('r', 'c'), 0.75), onehand: () => rings('c', 2) + at(16, 17, hand('o'), 0.7),
    likes: () => f('r', 'M5 4H27V21H18L16 26L14 21H5Z') + at(16, 13, heart('w'), 0.66), filters: () => f('r', ring(12, 12, 8)) + f('y', ring(20, 12, 8)) + f('b', ring(16, 20, 8)) + dot(16, 14.8, 2.4, 'w'),
    trending: () => f('k', 'M3 4H29V28H3Z') + l('g', 'M6 23L12 16L17 19L26 8M26 8H20M26 8V14', 2.2), blackandwhite: () => mid(picture(f('k', 'M0-8.600H7.600V5H0Z', 1) + f('w', ring(0, -2, 4), 1) + f('k', 'M0-6A4 4 0 0 1 0 2Z', 0.6), 'w'), 1.05),
    rubble: () => at(10, 21, rock('s'), 0.7) + at(23, 22, rock('n'), 0.6) + at(17, 10, rock('v'), 0.68), dreamsand: () => f('v', 'M9 11Q16 14 23 11C31 22 25 29 16 29C7 29 1 22 9 11Z') + l('y', 'M9 11Q16 14 23 11', 2) + f('v', 'M10 9L7 3L16 6L25 3L22 9Z') + at(16, 21, star('y', 5)),
    landslide: () => f('n', 'M2 29V7L12 12L18 20L30 25V29Z') + f('s', ring(20, 11, 3.4)) + f('s', ring(26, 18, 2.8)) + f('s', ring(12, 5, 2.4)), lullaby: () => at(12, 14, moon('y'), 0.9) + at(24, 9, T.zed('w', 0.9)) + at(25, 22, T.zed('c', 1.2)),
    stardust: () => at(12, 12, star('y', 8)) + [[22, 8, 1.4], [26, 14, 1.8], [20, 20, 2], [27, 23, 1.4], [13, 25, 1.7], [22, 27, 1.5], [6, 23, 1.3]].map(([x, y, r]) => dot(x, y, r, 'y')).join(''), satellites: () => mid(orbit('b'), 1) + f('v', ring(16, 16, 5.5)) + at(26, 9, f('b', 'M-6-2H-2V2H-6ZM2-2H6V2H2Z', 1.1) + f('s', 'M-2-2.500H2V2.500H-2Z', 1.1), 0.9, 30),
    nebula: () => mid(cloud('v'), 1.15) + at(16, 17, swirl('r', 1.6), 0.6) + at(8, 8, star('w', 3.4)) + at(25, 25, star('y', 3.4)), meteorshower: () => [[7, 15, 0.85], [17, 12, 0.7], [18, 25, 0.95]].map(([x, y, s]) => at(x, y, l('y', 'M3-3L10-10', 2.6) + l('o', 'M0-5L4-11M5 0L11-4', 1.3) + f('n', ring(0, 0, 4)), s)).join(''),
    // ---- The Night Shift
    drips: () => at(11, 12, drop('b'), 0.8, 60) + at(23, 11, drop('t'), 0.62, 60) + at(18, 24, drop('y'), 0.7, 60), wetpaint: () => f('w', 'M4 4H28V19H4Z') + dark('M8 9H24M8 14H19', 1.5) + f('b', 'M4 19H28V22Q26 28 24 22Q21 21 20 26Q18 30 16 24Q14 20 12 23Q9 27 8 22Q5 25 4 21Z', 1.3),
    roundabout: () => f('b', ring(16, 16, 13)) + [0, 120, 240].map((q) => at(16, 16, l('w', 'M-7-3A7.600 7.600 0 0 1 4-6.500M4-6.500L1.500-9.500M4-6.500L.500-4', 1.7), 1, q)).join(''), graffiti: () => f('r', 'M2 5H30V27H2Z') + dark('M2 12H30M2 20H30M10 5V12M22 5V12M6 12V20M16 12V20M26 12V20M10 20V27M22 20V27', 0.9) + at(16, 16, star('y', 9)),
    custard: () => f('o', 'M3 18Q3 8 16 8Q29 8 29 18Q29 25 16 25Q3 25 3 18Z') + f('y', ring(16, 16, 8, 5)) + dot(13, 15, 1.4, 'w'), flourdust: () => at(16, 21, f('w', 'M-9-6H9L11 9H-11Z') + f('n', 'M-4-1H4V5H-4Z', 1.1)) + dot(8, 7, 2, 'w') + dot(16, 4, 2.4, 'w') + dot(24, 8, 2, 'w'),
    doughnut: () => f('o', ring(16, 16, 13)) + f('r', points(11, 11.8, 9.8)) + f('k', ring(16, 16, 4)) + [[9, 11], [16, 7], [23, 12], [22, 21], [12, 23]].map(([x, y], i) => dot(x, y, 1.2, 'wytwy'[i])).join(''), bakersdozen: () => at(9, 11, bun('o'), 0.68) + at(23, 11, bun('o'), 0.68) + at(9, 23, bun('o'), 0.68) + at(23, 23, bun('y'), 0.68),
    soapbubbles: () => bubble(11, 19, 7) + bubble(23, 13, 5.5, 'b') + bubble(13, 6, 3.6, 'v') + bubble(24, 25, 3.4), bananapeel: () => f('y', 'M14 3H18L19 9C27 10 30 18 28 24C24 21 21 18 19 17L20 29C15 28 13 22 13 18C10 19 7 22 3 25C2 16 6 10 13 9Z') + dark('M16 9V16', 1.2),
    thunderstorm: () => at(16, 11, cloud('s'), 1.05) + at(10, 24, zap('y'), 0.55) + at(21, 24, zap('y'), 0.62), spincycle: () => f('w', 'M4 3H28V29H4Z') + f('b', ring(16, 18, 9)) + at(16, 18, swirl('w', 1.5), 0.62) + dot(8, 6.5, 1.3, 'r'),
    tips: () => f('s', 'M7 12H25L23 29H9Z') + f('w', 'M10 17H22V23H10Z', 1) + at(12, 8, coin(), 0.7) + at(21, 6, coin(), 0.7), skidmarks: () => l('k', 'M4 29C6 18 13 14 12 3M15 29C17 20 24 14 23 3', 3.4) + at(26, 23, flame('o'), 0.5),
    jackpot: () => f('r', 'M3 6H25V28H3Z') + f('w', 'M6 11H22V20H6Z', 1.2) + at(10, 15.5, star('y', 2.8)) + at(14.2, 15.5, star('y', 2.8)) + at(18.4, 15.5, star('y', 2.8)) + l('s', 'M25 17H28V7', 2) + f('y', ring(28, 6, 2.6), 1.2), burnout: () => at(11, 17, f('k', ring(0, 0, 9)) + f('s', ring(0, 0, 4), 1.2)) + at(24, 23, cloud('w'), 0.5) + at(24, 12, cloud('w'), 0.42),
    static: () => at(16, 16, l('b', ring(0, 0, 12), 1.5)) + mid(zap('y'), 0.95) + l('w', 'M4 5L7 8M28 5L25 8M4 27L7 24M28 27L25 24', 1.5), smalltalk: () => f('w', 'M3 4H22V16H12L7 21V16H3Z') + f('y', 'M14 14H29V25H26V29L21 25H14Z') + dot(8.5, 10, 1.2) + dot(12.5, 10, 1.2) + dot(16.5, 10, 1.2),
    overload: () => f('n', 'M5 4H27V28H5Z') + f('k', 'M8 7H24V25H8Z', 1) + at(16, 16, burst('y', 9)) + at(16, 16, zap('w'), 0.5), conference: () => f('r', ring(16, 16, 5)) + dot(16, 16, 1.8, 'w') + round(5, 11, () => f('y', ring(0, 0, 3.4)) + dot(0, 0, 1.2)) + round(5, 6.6, () => l('c', 'M0-1.500V1.500', 1.2)),
    // ---- The Tide
    foam: () => waves('b', 26, 2.2) + bubble(8, 18, 5, 'w') + bubble(17, 15, 6.5, 'w') + bubble(25, 19, 4.4, 'w') + bubble(12, 9, 3.2, 'w'), seamines: () => at(12, 18, mine('b'), 0.92) + at(25, 8, mine('t'), 0.5),
    downthedrain: () => f('s', ring(16, 16, 13)) + at(16, 16, swirl('b', 2.4), 0.95) + f('k', ring(16, 17, 2.4), 1), depthcharges: () => [[9, 9], [22, 14], [12, 23]].map(([x, y]) => at(x, y, f('k', 'M-5-3.500H5V3.500H-5Z') + l('y', 'M-2-3.500V3.500M2-3.500V3.500', 1.2), 1, -18)).join('') + bubble(26, 25, 2.4) + bubble(27, 5, 1.9),
    shoal: () => at(11, 9, fish('o'), 0.58) + at(22, 16, fish('y'), 0.58) + at(11, 24, fish('r'), 0.58), splashing: () => f('b', 'M4 24Q3 14 8 8Q9 15 12 16Q12 8 17 3Q19 12 20 15Q22 12 26 9Q28 17 28 24Q16 31 4 24Z') + dot(6, 5, 1.5, 'b') + dot(27, 5, 1.5, 'b'),
    feedingfrenzy: () => at(9, 9, fish('r'), 0.55, 35) + at(24, 10, at(0, 0, fish('o'), 1, 0), 0.55, 145) + at(16, 25, fish('y'), 0.55, -90) + dot(16, 14, 2.2, 'w'), highsea: () => f('b', 'M2 28C2 12 12 4 23 7C28 9 28 15 23 15C21 11 15 14 17 20C18 25 25 27 30 26V29H2Z') + l('w', 'M8 23C9 15 14 10 20 10', 1.5),
    buoys: () => at(16, 15, buoy('o'), 1.05) + waves('b', 26, 2), suncream: () => f('y', 'M9 8H20V26Q20 29 17 29H12Q9 29 9 26Z') + f('w', 'M11 3H18V8H11Z') + at(14.5, 18, sun('o', 2.6)) + f('w', 'M22 20Q29 17 29 23Q28 28 23 26Z', 1.2),
    beachpatrol: () => round(6, 11, () => f('o', ring(0, 0, 3)) + dot(0, 0, 1.1, 'w')) + at(16, 16, star('r', 5.5)), everybodyout: () => at(16, 11, f('r', 'M-9-7L10-3L-9 3Z')) + l('n', 'M7 3V29', 2.2) + waves('b', 25, 2),
    barnacles: () => at(10, 20, cone('c'), 0.95) + at(21, 22, cone('n'), 0.75) + at(18, 10, cone('c'), 0.7), freshpaint: () => l('n', 'M27 4L18 14', 3) + f('t', 'M12 13L19 20C15 27 9 25 3 29C6 23 5 17 12 13Z') + at(9, 7, star('y', 4)),
    reef: () => at(12, 16, coral('r'), 0.95) + at(24, 21, coral('o'), 0.6) + l('y', 'M2 29H30', 2), grandtour: () => l('c', 'M5 27Q4 17 12 18Q21 19 19 11Q18 5 27 5', 1.7) + f('r', ring(5, 27, 3)) + f('y', ring(12, 18, 3)) + f('b', ring(19, 11, 3)) + f('g', ring(27, 5, 3)),
    driftwood: () => at(16, 12, log('n'), 0.95, -14) + waves('b', 24, 2.2), seamist: () => at(18, 10, sun('c', 4.4)) + l('w', 'M3 16H25M7 21H29M3 26H22', 2.2), flashflood: () => at(16, 9, cloud('s'), 0.9) + l('b', 'M8 16L6 21M16 16L14 21M24 16L22 21', 1.8) + waves('b', 27, 2.4), fogbank: () => at(11, 13, cloud('w'), 0.72) + at(21, 21, cloud('s'), 0.78) + l('w', 'M2 28H20', 1.8),
  };
};
