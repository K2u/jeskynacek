'use strict';
/* ===== Příšery a patra =====
   Nová příšera: přidej záznam do MON a její klíč do některého patra ve FLOORS.
     n = jméno, hp = zdraví, atk = útok, kresli(a) = obrázek 48×48,
     koruna = výška koruny, když je příšera boss (bez ní se nekreslí), leti = vznáší se.
   Nové patro: přidej záznam na konec FLOORS, zbytek hry se přizpůsobí.
     hue = barva skály, zar = světlo vzadu, ozdoba = výzdoba jeskyně (OZDOBY v kresleni.js). */
const MON = {
  sliz: {
    n: 'Sliz',
    hp: 24,
    atk: 7,
    koruna: 7,
    kresli(a) {
      a.blob(24, 34, 19, 12, '#4fa36b')
        .blob(24, 27, 14, 14, '#5cb87a')
        .box(5, 42, 38, 3, '#357a50')
        .blob(17, 21, 3, 3, '#c9f2cf')
        .blob(37, 32, 2, 2, '#c9f2cf')
        .blob(18, 29, 4, 5, '#fff')
        .blob(30, 29, 4, 5, '#fff')
        .box(18, 29, 3, 4, '#1c101f')
        .box(29, 29, 3, 4, '#1c101f')
        .box(18, 37, 13, 3, '#1f4d36')
        .box(20, 37, 2, 2, '#fff')
        .box(26, 37, 2, 2, '#fff');
    },
  },
  netopyr: {
    n: 'Netopýr',
    hp: 20,
    atk: 8.5,
    koruna: 4,
    leti: true,
    kresli(a) {
      a.poly('#5d3f74', 18, 22, 2, 8, 1, 28, 6, 25, 9, 32, 13, 27, 18, 33)
        .poly('#5d3f74', 30, 22, 46, 8, 47, 28, 42, 25, 39, 32, 35, 27, 30, 33)
        .poly('#8b64a5', 18, 24, 4, 12, 5, 22, 10, 22, 13, 25);
      a.poly('#8b64a5', 15, 16, 14, 4, 22, 12)
        .poly('#8b64a5', 33, 16, 34, 4, 26, 12)
        .blob(24, 23, 11, 12, '#7a5494')
        .blob(24, 28, 6, 6, '#a884bd')
        .blob(19, 20, 3, 3, '#f7dc5a')
        .blob(29, 20, 3, 3, '#f7dc5a')
        .box(19, 20, 1, 2, '#1c101f')
        .box(28, 20, 1, 2, '#1c101f')
        .box(19, 27, 10, 1, '#2d1a3a')
        .box(20, 28, 2, 3, '#fff')
        .box(26, 28, 2, 3, '#fff');
    },
  },
  krysa: {
    n: 'Krysa',
    hp: 23,
    atk: 8,
    kresli(a) {
      a.poly('#d98f8f', 36, 40, 46, 36, 47, 24, 44, 24, 44, 34, 36, 37)
        .blob(28, 34, 14, 11, '#8a7260')
        .blob(12, 13, 5, 5, '#8a7260')
        .blob(12, 13, 3, 3, '#d98f8f')
        .blob(28, 13, 5, 5, '#8a7260')
        .blob(28, 13, 3, 3, '#d98f8f')
        .blob(19, 22, 12, 10, '#9d8470')
        .blob(15, 27, 7, 5, '#c4ab93')
        .blob(13, 25, 2, 1.6, '#d9626b')
        .box(13, 18, 3, 3, '#e23d28')
        .box(23, 18, 3, 3, '#e23d28')
        .box(13, 30, 2, 4, '#fff')
        .box(16, 30, 2, 4, '#fff')
        .box(3, 25, 6, 1, '#e3d3c0')
        .box(3, 28, 6, 1, '#e3d3c0')
        .blob(20, 44, 5, 2, '#d98f8f')
        .blob(34, 44, 5, 2, '#d98f8f');
    },
  },
  pavouk: {
    n: 'Pavouk',
    hp: 26,
    atk: 8,
    koruna: 19,
    kresli(a) {
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const y = 20 + i * 5,
            X = t => 24 + s * t;
          a.poly(
            '#4b3a35',
            X(8),
            y + 4,
            X(18),
            y - 9 + i * 2,
            X(23),
            y + 10 + i * 2,
            X(21),
            y + 10 + i * 2,
            X(17),
            y - 5 + i * 2,
            X(9),
            y + 7,
          );
        }
      a.blob(24, 18, 13, 12, '#6b4a42').poly('#d65a34', 24, 10, 28, 16, 24, 22, 20, 16).blob(24, 32, 10, 8, '#7d584e');
      for (const [x, y] of [
        [19, 30],
        [26, 30],
      ])
        a.box(x, y, 3, 3, '#f4513a').box(x, y, 1, 1, '#fff');
      for (const x of [16, 22, 25, 31]) a.box(x, 27, 1, 2, '#f4513a');
      a.poly('#f3e3bf', 20, 37, 22, 43, 23, 37).poly('#f3e3bf', 25, 37, 26, 43, 28, 37);
    },
  },
  kostra: {
    n: 'Kostlivec',
    hp: 28,
    atk: 8,
    koruna: 0,
    kresli(a) {
      const b = '#e9dfc6';
      a.box(18, 38, 3, 8, b)
        .box(27, 38, 3, 8, b)
        .box(16, 45, 5, 2, b)
        .box(27, 45, 5, 2, b)
        .box(17, 36, 14, 3, b)
        .box(23, 22, 3, 15, tone(b, 0.8));
      for (let i = 0; i < 4; i++) a.box(16 + i * 0.5, 24 + i * 3, 16 - i, 2, b);
      a.box(11, 23, 3, 11, b)
        .box(34, 23, 3, 11, b)
        .box(8, 33, 5, 3, b)
        .box(35, 33, 5, 3, b)
        .poly('#9fb0b8', 37, 34, 38, 8, 41, 4, 43, 8, 41, 34)
        .box(34, 32, 11, 2, '#8a5a2e');
      a.blob(24, 13, 11, 10, b)
        .rock(18, 18, 12, 6, b)
        .blob(19, 13, 3.4, 3.6, '#2a1a2c')
        .blob(29, 13, 3.4, 3.6, '#2a1a2c')
        .box(19, 13, 1, 2, '#ff7a3d')
        .box(29, 13, 1, 2, '#ff7a3d')
        .box(23, 17, 2, 2, '#2a1a2c');
      for (const x of [20, 23, 26]) a.box(x, 21, 1, 3, '#2a1a2c');
    },
  },
  skret: {
    n: 'Skřet',
    hp: 30,
    atk: 8.5,
    kresli(a) {
      const g = '#8fa04a';
      a.box(17, 38, 5, 7, g)
        .box(26, 38, 5, 7, g)
        .blob(18, 45, 5, 2, '#5a3a22')
        .blob(30, 45, 5, 2, '#5a3a22')
        .blob(24, 32, 11, 9, '#8a5a34')
        .box(14, 34, 20, 2, '#4a2e1a')
        .box(23, 33, 3, 4, '#f2b63d')
        .blob(11, 31, 3, 7, g)
        .blob(37, 29, 3, 6, g);
      a.poly('#7a4d2a', 36, 34, 34, 10, 39, 6, 43, 10, 39, 34).box(33, 12, 2, 2, '#ddd').box(42, 14, 2, 2, '#ddd');
      a.poly(g, 14, 16, 1, 9, 13, 24)
        .poly(g, 34, 16, 47, 9, 35, 24)
        .blob(24, 17, 12, 11, g)
        .box(16, 13, 6, 3, '#f7e06a')
        .box(26, 13, 6, 3, '#f7e06a')
        .box(19, 13, 2, 3, '#1c101f')
        .box(27, 13, 2, 3, '#1c101f')
        .box(15, 11, 7, 2, tone(g, 0.6))
        .box(26, 11, 7, 2, tone(g, 0.6))
        .blob(24, 19, 2.5, 3, tone(g, 0.85))
        .box(18, 23, 13, 2, '#3a2316')
        .box(19, 21, 2, 3, '#fff')
        .box(28, 21, 2, 3, '#fff');
    },
  },
  drakb: {
    n: 'Kamenný drak',
    hp: 30,
    atk: 8.8,
    kresli(a) {
      const g = '#77707f';
      a.poly('#4c4656', 16, 26, 1, 4, 2, 30, 7, 27, 10, 36)
        .poly('#4c4656', 32, 26, 47, 4, 46, 30, 41, 27, 38, 36)
        .blob(24, 34, 13, 12, g)
        .blob(24, 36, 8, 9, '#c9633a')
        .box(17, 34, 14, 1, '#7c2413')
        .box(17, 38, 14, 1, '#7c2413')
        .blob(15, 44, 6, 3, g)
        .blob(33, 44, 6, 3, g);
      a.poly('#e9dfc6', 14, 10, 7, 0, 19, 5)
        .poly('#e9dfc6', 34, 10, 41, 0, 29, 5)
        .blob(24, 14, 13, 9, g)
        .blob(24, 20, 9, 6, '#8d8696')
        .poly('#ffb13d', 15, 10, 21, 13, 16, 15)
        .poly('#ffb13d', 33, 10, 27, 13, 32, 15)
        .box(18, 12, 1, 2, '#1c101f')
        .box(29, 12, 1, 2, '#1c101f')
        .box(20, 18, 2, 1, '#1c101f')
        .box(26, 18, 2, 1, '#1c101f')
        .box(17, 22, 14, 2, '#3a1420');
      for (const x of [18, 22, 26, 29]) a.box(x, 22, 1, 2, '#fff');
    },
  },
};
const FLOORS = [
  { n: 'Slizká jeskyně', hue: '#4f8272', zar: '#c8f0b4', ozdoba: 'houby', mon: ['sliz', 'krysa'], boss: ['sliz', 'Král slizů'] },
  {
    n: 'Netopýří jeskyně',
    hue: '#70558f',
    zar: '#e6b8f0',
    ozdoba: 'krystaly',
    mon: ['netopyr', 'sliz', 'krysa'],
    boss: ['netopyr', 'Netopýří hrabě'],
  },
  {
    n: 'Pavoučí jeskyně',
    hue: '#94713f',
    zar: '#ffe3a0',
    ozdoba: 'pavuciny',
    mon: ['pavouk', 'netopyr', 'krysa'],
    boss: ['pavouk', 'Pavoučí královna'],
  },
  {
    n: 'Jeskyně kostlivců',
    hue: '#56709a',
    zar: '#bfe6f5',
    ozdoba: 'kosti',
    mon: ['kostra', 'pavouk', 'skret'],
    boss: ['kostra', 'Kostlivý rytíř'],
  },
  {
    n: 'Dračí jeskyně',
    hue: '#94483c',
    zar: '#ffc069',
    ozdoba: 'lava',
    mon: ['skret', 'kostra', 'pavouk'],
    boss: ['drakb', 'Kamenný drak'],
  },
];
