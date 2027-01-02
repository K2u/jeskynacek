'use strict';
/* 3. kolo: svítící prales > stádo turoňů > ruiny předků > bouře v korunách a Vichrava */
function level3() {
  LW = 244; LH = 40; ARENA = 219;
  LV = {
    id: 3, name: LEVEL_NAMES[3], floor: 20, bossName: 'VICHRAVA', winTitle: 'KMEN JE V TEPLE!', bossSong: 'boss3',
    zones: [{ to: 126, th: 'jungle', song: 'jungle', wx: 'spore' }, { to: 184, th: 'ruin', dark: .55, song: 'ruin' }, { to: 217, th: 'storm', song: 'storm', wx: 'rain', wind: .95 }, { to: 999, th: 'storm', song: 'storm', wx: 'rain' }],
    skies: [[0, 'jungle'], [150, 'storm']], backs: [[127, 184, 5, 39]], murals: [[129, 16], [140, 14], [166, 12]],
    chase: { trig: 75 * T, from: 60 * T, end: 118 * T }
  };
  const { g, e, fill, add, food, plat, crumb } = builder();
  for (const [a, b, r] of [[0, 9, 24], [10, 14, 23], [15, 19, 21], [28, 36, 21], [37, 45, 24], [54, 56, 23], [62, 80, 23], [83, 88, 23], [89, 91, 22], [94, 99, 21], [100, 110, 23], [114, 117, 22], [118, 126, 19], [185, 190, 20], [193, 196, 18], [199, 202, 17], [205, 208, 19], [209, 242, 20], [243, 243, 0]]) fill(a, b, r, LH - 1, EARTH);
  fill(106, 106, 22, 22, EARTH); fill(97, 97, 20, 20, SPIKE);
  for (const [a, b, r] of [[4, 7, 21], [34, 37, 14], [40, 43, 21], [103, 105, 20], [121, 124, 16], [194, 196, 15], [223, 226, 17], [235, 238, 17]]) fill(a, b, r, r, PLANK);
  // ruiny
  for (let x = 127; x <= 184; x++) fill(x, x, Math.max(0, 4 - Math.min(x - 127, 184 - x)), LH - 1, EARTH);
  fill(127, 133, 15, 18, AIR); fill(134, 150, 10, 27, AIR); fill(134, 135, 19, 27, EARTH); fill(151, 158, 24, 27, AIR); fill(159, 178, 8, 29, AIR); fill(179, 184, 16, 19, AIR);
  for (const [a, b, r] of [[136, 139, 25], [141, 144, 22], [146, 149, 19], [159, 162, 18], [171, 173, 17]]) fill(a, b, r, r, PLANK);
  fill(151, 151, 24, 27, GATE); fill(179, 179, 16, 19, GATE); fill(154, 155, 27, 27, SPIKE);
  fill(159, 161, 28, 29, EARTH); fill(162, 174, 29, 29, SPIKE); fill(175, 178, 20, 29, EARTH);
  fill(138, 147, 30, 33, AIR); fill(143, 144, 29, 29, AIR); fill(143, 144, 28, 28, CRACK); fill(143, 143, 29, 33, VINE);

  food(0, 12, 23, 30, 21, 44, 24, 66, 23, 79, 23, 85, 23, 110, 23, 188, 20); food(1, 5, 21, 6, 21, 41, 21, 42, 21, 95, 21, 122, 16, 194, 18);
  food(2, 24, 21, 50, 23, 82, 20, 93, 18, 112, 19); food(3, 36, 14, 55, 23, 104, 20, 123, 16, 137, 25, 168, 21, 195, 15, 201, 17);
  food(4, 31, 21, 103, 23, 141, 22, 146, 34, 148, 28, 172, 17, 196, 15, 207, 19); food(5, 18, 21, 72, 23, 125, 19, 130, 19, 145, 34, 157, 28, 176, 20, 211, 20);
  add('idol', 35, 14); add('idol', 139, 34); add('idol', 160, 18);
  for (const [x, y] of [[8, 24], [39, 24], [69, 23], [120, 19], [187, 20]]) add('bush', x, y);
  for (const [x, y] of [[14, 23], [43, 24], [71, 23], [126, 19], [153, 28], [190, 20], [215, 20], [224, 17], [237, 17]]) add('flint', x, y);
  for (const [x, y] of [[63, 23], [119, 19], [158, 28], [189, 20], [213, 20]]) add('heart', x, y);
  for (const [x, y] of [[64, 23], [124, 19], [177, 20], [212, 20]]) add('fire', x, y);
  add('sign', 3, 24, { msg: ['OHEŇ MÁŠ, TEĎ S NÍM DOMŮ', 'PŘES PŘÍZRAČNÝ PRALES'] });
  add('sign', 17, 21, { msg: ['SKOČ K LIÁNĚ A CHYTÍŠ SE JÍ', 'DALŠÍM SKOKEM SE PUSTÍŠ'] });
  add('sign', 74, 23, { msg: ['ZEM DUNÍ...', 'BĚŽ A NEZASTAVUJ SE!'] });
  add('sign', 132, 19, { msg: ['MÁŠ OHEŇ Z HORY', 'UDEŘ DO MÍSY A OTEVŘI BRÁNU'] });
  add('sign', 160, 28, { msg: ['RUNOVÉ KAMENY MIZÍ', 'AŽ ZAČNOU BLIKAT, SKOČ'] });
  add('sign', 186, 20, { msg: ['POZOR NA PORYVY VĚTRU', 'POČKEJ, AŽ ZESLÁBNOU'] });
  add('sign', 214, 20, { msg: ['VICHRAVA PADÁ Z VÝŠKY', 'UHNI JÍ A PAK UDEŘ!'] });
  add('shroom', 32, 21);
  for (const [t, x, y] of [['krtos', 11, 23], ['srsen', 16, 17], ['pavouk', 34, 16], ['krtos', 41, 24], ['srsen', 44, 20], ['skokan', 68, 23], ['siskar', 126, 19], ['pavouk', 131, 15],
    ['maska', 140, 18], ['netopyr', 147, 11], ['krtos', 147, 28], ['maska', 157, 26], ['netopyr', 165, 9], ['skokan', 141, 34], ['maska', 182, 18], ['srsen', 195, 13], ['siskar', 202, 17], ['srsen', 206, 14], ['krtos', 210, 20]]) add(t, x, y);
  add('swing', 24, 12, { len: 112, ph: 0 }); add('swing', 50, 15, { len: 112, ph: 2 });
  crumb(58, 22);
  add('brazier', 148, 19, { gate: [151, 24, 27] }); add('brazier', 172, 17, { gate: [179, 16, 19] });
  for (const [x, y, ph] of [[163, 26, 0], [167, 24, 60], [171, 22, 120], [163, 21, 90]]) e.push({ type: 'rune', x: x * T, y: y * T, w: 48, ph });
  const crystals = []; for (const [x, y] of [[128, 19], [138, 28], [150, 28], [140, 34], [152, 28], [161, 28], [178, 20], [183, 20]]) crystals.push({ x: x * T + 8, y: y * T });
  return { g, e, crystals, start: { x: 40, y: 24 * T } };
}
