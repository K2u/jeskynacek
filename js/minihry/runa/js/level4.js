'use strict';
/* 4. kolo: pláž s přílivem > obří kostra > korálová jeskyně s bublinami > útes a Medura */
function level4() {
  LW = 247; LH = 40; ARENA = 222;
  LV = {
    id: 4, name: LEVEL_NAMES[4], floor: 21, bossName: 'MEDURA', winTitle: 'MOŘE JE KLIDNÉ!', bossSong: 'boss4',
    lifeStep: 15000, // život navíc až za tolik bodů nasbíraných v tomhle kole
    zones: [{ to: 120, th: 'beach', song: 'sea', wx: 'spore' }, { to: 184, th: 'coral', dark: .6, song: 'deep' }, { to: 999, th: 'beach', song: 'sea', wx: 'rain' }],
    skies: [[0, 'sea'], [150, 'deepsea']], backs: [[121, 184, 5, 39]],
    tides: [{ x0: 10, x1: 52, lo: 27 * T, hi: 23 * T + 2, spd: .0105 }, { x0: 164, x1: 176, lo: 29 * T, hi: 25 * T + 2, spd: .0125 }]
  };
  const { g, e, fill, add, food, plat, crumb } = builder();
  for (const [a, b, r] of [[0, 9, 21], [10, 52, 25], [14, 15, 23], [19, 20, 23], [21, 23, 21], [29, 30, 23], [35, 36, 23], [37, 41, 21], [46, 47, 23], [51, 52, 23], [53, 62, 21], [73, 77, 20], [81, 84, 18], [95, 99, 17], [108, 120, 16], [185, 189, 26], [201, 204, 22], [215, 245, 21], [246, 246, 0]]) fill(a, b, r, LH - 1, EARTH);
  for (const [a, b, r] of [[24, 27, 18], [30, 32, 15], [39, 41, 18], [56, 58, 18], [102, 103, 15], [106, 107, 14], [111, 114, 13], [225, 228, 18], [232, 235, 18], [239, 242, 18]]) fill(a, b, r, r, PLANK);
  // korálová jeskyně
  for (let x = 121; x <= 184; x++) fill(x, x, Math.max(0, 4 - Math.min(x - 121, 184 - x)), LH - 1, EARTH);
  fill(121, 127, 12, 15, AIR); fill(128, 146, 7, 31, AIR); fill(128, 146, 32, 33, WATER); fill(147, 158, 8, 11, AIR); fill(159, 163, 8, 27, AIR); fill(164, 176, 20, 27, AIR); fill(177, 184, 22, 25, AIR);
  fill(150, 151, 8, 11, CRACK); fill(154, 155, 11, 11, SPIKE); fill(128, 129, 10, 10, PLANK);
  for (const [a, b, r] of [[166, 167, 25], [170, 171, 25], [174, 175, 25], [161, 163, 17], [159, 160, 21]]) fill(a, b, r, r, PLANK);
  fill(152, 161, 30, 33, AIR); fill(160, 161, 29, 29, AIR); fill(160, 161, 28, 28, CRACK); fill(160, 160, 29, 33, VINE);

  food(0, 6, 21, 22, 21, 54, 21, 76, 20, 110, 16, 186, 26); food(1, 17, 25, 24, 18, 27, 18, 45, 25, 102, 15, 103, 15, 123, 16);
  food(2, 12, 25, 26, 25, 33, 25, 49, 25, 68, 17, 90, 13, 131, 20, 136, 18, 141, 16, 210, 17); food(3, 40, 18, 57, 18, 83, 18, 107, 14, 112, 13, 113, 13, 162, 17, 167, 25, 171, 25);
  food(4, 39, 21, 98, 17, 145, 14, 153, 34, 157, 12, 175, 25, 203, 22); food(5, 60, 21, 119, 16, 155, 34, 163, 28, 183, 26, 220, 21);
  add('idol', 31, 15); add('idol', 128, 10); add('idol', 153, 34);
  for (const [x, y] of [[8, 21], [56, 21], [96, 17], [109, 16], [188, 26]]) add('bush', x, y);
  for (const [x, y] of [[41, 21], [74, 20], [115, 16], [148, 12], [181, 26], [219, 21], [226, 18], [241, 18]]) add('flint', x, y);
  for (const [x, y] of [[118, 16], [216, 21]]) add('heart', x, y);
  for (const [x, y] of [[59, 21], [116, 16], [179, 26], [218, 21]]) add('fire', x, y);
  add('sign', 3, 21, { msg: ['MOŘE SE ZBLÁZNILO', 'NĚCO V HLUBINĚ HO BUDÍ'] });
  add('sign', 9, 21, { msg: ['PŘÍLIV PŘICHÁZÍ A ODCHÁZÍ', 'PŘEČKEJ HO NA KAMENECH'] });
  add('sign', 62, 21, { msg: ['KOLA Z KOSTÍ SE TOČÍ', 'NASKOČ, KDYŽ JSOU DOLE'] });
  add('sign', 125, 16, { msg: ['BUBLINA TĚ VYNESE NAHORU', 'PRASKNE ALE U STROPU'] });
  add('sign', 182, 26, { msg: ['JEŽOVKA STŘÍLÍ OSTNY', 'DRTIVÝ DOPAD JI ROZBIJE'] });
  add('sign', 220, 21, { msg: ['MEDURA SE VYBIJE A KLESNE', 'PŘI PŘÍLIVU VYLEZ NA LÁVKU'] });
  for (const [t, x, y] of [['poustevnik', 17, 25], ['poustevnik', 32, 25], ['buren', 33, 19], ['jezovka', 39, 21], ['poustevnik', 49, 25], ['buren', 54, 16], ['jezovka', 76, 20], ['buren', 80, 15], ['poustevnik', 83, 18], ['jezovka', 97, 17], ['buren', 104, 11],
    ['poustevnik', 112, 16], ['medujka', 133, 15], ['medujka', 142, 13], ['netopyr', 148, 9], ['poustevnik', 157, 12], ['medujka', 161, 24], ['medujka', 169, 22], ['medujka', 173, 23], ['jezovka', 155, 34], ['buren', 195, 19], ['jezovka', 203, 22], ['poustevnik', 187, 26]]) add(t, x, y);
  // kola z kostí: dvě protilehlé plošiny
  for (const [x, y, s] of [[68, 20, .021], [90, 17, -.023], [210, 20, .025]]) for (const ph of [0, Math.PI]) plat(x - 1.5, y, { r: 46, spd: s, ph, hx: x * T, hy: y * T });
  for (const [x, ph] of [[130, 0], [134.5, 60], [139, 120], [143.5, 30]]) for (let k = 0; k < 3; k++) e.push({ type: 'bub', x: x * T, y: 32 * T, w: 32, len: 360, spd: .9, ph: ph + k * 400 / 3 });
  crumb(191, 25); crumb(195, 24); crumb(198, 23);
  const crystals = []; for (const [x, y] of [[122, 16], [127, 16], [147, 12], [157, 12], [163, 28], [168, 28], [176, 28], [184, 26], [157, 34]]) crystals.push({ x: x * T + 8, y: y * T });
  return { g, e, crystals, start: { x: 40, y: 21 * T } };
}
