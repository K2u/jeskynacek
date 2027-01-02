'use strict';
/* 2. kolo: zamrzlé jezero > údolí gejzírů > lávové tunely > stoupající láva > kráter a Škvár */
function level2() {
  LW = 236; LH = 44; ARENA = 211;
  LV = {
    id: 2, name: 'OHNIVÁ HORA', floor: 12, bossName: 'ŠKVÁR', winTitle: 'OHEŇ JE NÁŠ!', bossSong: 'boss2', vents: [214, 222, 230],
    zones: [{ to: 60, th: 'snow', song: 'ice', wx: 'snow' }, { to: 118, th: 'moss', song: 'hot', wx: 'spore' }, { to: 181, th: 'ash', dark: .5, song: 'lava' }, { to: 999, th: 'ash', song: 'lava', wx: 'ash' }],
    skies: [[0, 'winter'], [52, 'volcano']], backs: [[94, 102, 31, 36], [119, 181, 6, 43]],
    rise: { x0: 161, x1: 174, from: 33 * T, stop: 12 * T + 8, trig: 29 * T, gx: 160, gy: [28, 31] }
  };
  const { g, e, fill, add, food, plat, crumb } = builder();
  for (const [a, b, r] of [[0, 9, 36], [10, 16, 35], [17, 33, 37], [34, 38, 34], [39, 41, 38], [42, 50, 35], [54, 60, 33], [61, 79, 36], [80, 86, 30], [87, 92, 36], [93, 99, 31], [100, 104, 29], [108, 118, 32], [182, 190, 11], [191, 197, 10], [198, 203, 15], [204, 234, 12], [235, 235, 0]]) fill(a, b, r, LH - 1, EARTH);
  // jezero
  fill(17, 33, 37, 37, ICE); fill(42, 50, 35, 35, ICE); fill(39, 41, 37, 37, SPIKE);
  for (const [a, b] of [[22, 24], [29, 30]]) { fill(a, b, 37, 39, WATER); }
  for (const [a, b, r] of [[18, 21, 34], [24, 27, 31], [29, 32, 28], [45, 48, 32], [56, 59, 30]]) fill(a, b, r, r, PLANK);
  // gejzíry a tajná komora
  fill(87, 92, 33, 35, WATER); fill(95, 101, 33, 35, AIR); fill(96, 97, 32, 32, AIR); fill(96, 97, 31, 31, CRACK); fill(96, 96, 32, 35, VINE);
  for (const [a, b, r] of [[69, 72, 33], [73, 74, 28], [82, 85, 27], [112, 115, 29]]) fill(a, b, r, r, PLANK);
  // nitro hory
  for (let x = 119; x <= 181; x++) fill(x, x, Math.max(0, 6 - (x - 119)), LH - 1, EARTH);
  fill(119, 126, 28, 31, AIR); fill(127, 150, 24, 31, AIR); fill(151, 160, 28, 31, AIR);
  for (const [a, b] of [[130, 132], [136, 138], [142, 148]]) { fill(a, b, 32, 33, AIR); fill(a, b, 34, 35, LAVA); }
  fill(139, 141, 31, 31, EARTH); fill(153, 154, 28, 31, CRACK);
  fill(161, 174, 7, 31, AIR); fill(157, 160, 17, 19, AIR); fill(175, 181, 8, 10, AIR);
  for (const [a, b, r] of [[164, 167, 29], [169, 172, 26], [163, 166, 23], [169, 172, 20], [164, 167, 17], [170, 173, 14], [133, 135, 29]]) fill(a, b, r, r, PLANK);
  // okraj kráteru
  fill(187, 189, 11, 11, AIR); fill(187, 189, 12, 13, LAVA); fill(198, 203, 13, 14, LAVA);
  fill(193, 195, 7, 7, PLANK); fill(216, 219, 9, 9, PLANK); fill(225, 228, 9, 9, PLANK);
  for (const v of LV.vents) fill(v, v + 1, 12, 14, LAVA);

  food(0, 6, 36, 13, 35, 64, 36, 103, 29, 116, 32); food(1, 20, 34, 26, 37, 46, 32, 47, 32, 71, 33, 84, 27);
  food(2, 23, 35, 32, 37, 49, 35, 88, 30, 91, 30); food(3, 25, 31, 26, 31, 57, 30, 58, 30, 73, 28, 74, 28, 83, 27, 134, 29, 194, 7);
  food(4, 36, 34, 98, 36, 100, 36, 113, 29, 150, 32, 165, 23, 171, 14, 201, 9); food(5, 53, 33, 95, 36, 122, 32, 140, 31, 171, 26, 165, 17, 179, 11, 185, 11);
  add('idol', 31, 28); add('idol', 101, 36); add('idol', 158, 20);
  for (const [x, y] of [[8, 36], [37, 34], [66, 36], [102, 29], [115, 32]]) add('bush', x, y);
  for (const [x, y] of [[15, 35], [60, 33], [114, 29], [152, 32], [195, 10], [207, 12], [217, 9], [227, 9]]) add('flint', x, y);
  for (const [x, y] of [[59, 33], [111, 32], [157, 32], [205, 12]]) add('heart', x, y);
  for (const [x, y] of [[63, 36], [110, 32], [158, 32], [206, 12]]) add('fire', x, y);
  add('sign', 4, 36, { msg: ['KMENI VYHASL OHEŇ', 'VEZMI HO Z OHNIVÉ HORY!'] });
  add('sign', 16, 35, { msg: ['LED KLOUŽE,', 'BRZDI S PŘEDSTIHEM'] });
  add('sign', 70, 36, { msg: ['GEJZÍR TĚ VYNESE NAHORU', 'POČKEJ, AŽ VYTRYSKNE'] });
  add('sign', 117, 32, { msg: ['ŽHAVÉHO KRABA PALICE NEZRANÍ', 'POČKEJ, AŽ VYCHLADNE'] });
  add('sign', 155, 32, { msg: ['V KOMÍNĚ SE NEOHLÍŽEJ', 'A LEZ, CO TO DÁ!'] });
  add('sign', 208, 12, { msg: ['ŠKVÁR PO VÝPADU UVÁZNE', 'TEHDY DO NĚJ BUŠ!'] });
  for (const [t, x, y] of [['kluzoun', 20, 37], ['kluzoun', 27, 37], ['hrebenac', 36, 28], ['kluzoun', 47, 35], ['rohal', 57, 33],
    ['plivnik', 84, 30], ['ostnac', 68, 36], ['skokan', 73, 36], ['plivnik', 98, 31], ['siskar', 104, 29], ['jiskra', 106, 27], ['skokan', 114, 32],
    ['netopyr', 124, 29], ['jiskra', 137, 28], ['skvarek', 151, 32], ['jiskra', 145, 27], ['netopyr', 178, 9], ['skvarek', 184, 11], ['skvarek', 194, 10], ['hrebenac', 200, 5]]) add(t, x, y);
  add('stala', 122, 28); add('stala', 156, 28);
  for (const x of [131, 137, 188]) add('fball', x, x > 180 ? 12 : 34, { ph: x * 37 });
  add('geyser', 74, 36, { ph: 0 }); add('geyser', 78, 36, { ph: 90 });
  plat(87, 31, { ax: 48, spd: .013 }); plat(142, 31, { ax: 64, spd: .013 }); plat(198, 11, { ax: 48, spd: .014 });
  crumb(51, 35); crumb(105, 30);
  const crystals = []; for (const [x, y] of [[121, 32], [127, 32], [140, 31], [152, 32], [160, 32], [159, 20], [176, 11], [180, 11], [99, 36]]) crystals.push({ x: x * T + 8, y: y * T });
  return { g, e, crystals, start: { x: 40, y: 36 * T } };
}
