/* 帝尊世界 · 像素妖兽精灵（Canvas 低分辨率绘制；原创程序化像素画） */
(function () {
  'use strict';
  const DZ = window.DZ = window.DZ || {};
  const P = DZ.Pixel;
  if (!P) return;
  const Builder = P.Builder, shade = P.shade, mix = P.mix, pixelStar = P.pixelStar, pixelRing = P.pixelRing;
  const cache = new Map();
  const OUT = '#0c0a12';
  const GOLD = '#f4d17a', GOLD_L = '#fff0b4', GOLD_D = '#a67832';
  const BONE = '#eee3ca', BONE_D = '#b3a486';
  const SKIN = '#efd0ad';

  function cached(key, make) {
    if (cache.has(key)) return cache.get(key);
    const v = make();
    if (cache.size > 260) { const k = cache.keys().next().value; cache.delete(k); }
    cache.set(key, v);
    return v;
  }
  function shadow(b, cx, cy, rx) { b.direct(function (p) { p.ellipse(cx, cy, rx, 4, 'rgba(0,0,0,.44)'); }); }
  function aura(b, c, opts) {
    if (!opts.boss && !opts.elite) return;
    b.direct(function (p) {
      pixelRing(p, 46, 46, opts.boss ? 40 : 34, opts.boss ? 35 : 30, opts.boss ? c.glow : c.main, 2, 1);
      if (opts.boss) pixelRing(p, 46, 46, 43, 38, c.light, 3, 0);
    });
  }
  function crown(b, cx, y, c, gem) {
    b.part(function (p) {
      p.poly([[cx - 10, y], [cx - 11, y - 6], [cx - 5, y - 3], [cx, y - 9], [cx + 5, y - 3], [cx + 11, y - 6], [cx + 10, y]], GOLD_D);
      p.rect(cx - 9, y - 1, 18, 4, GOLD); p.line(cx - 8, y, cx + 8, y, GOLD_L, 1);
      p.rect(cx - 1, y - 4, 2, 2, gem || c.glow); p.px(cx - 1, y - 4, '#ffffff');
      p.px(cx - 7, y + 1, c.light); p.px(cx + 7, y + 1, c.light);
    }, '#1c120a');
  }
  function motes(b, c, seed) {
    b.direct(function (p) {
      const pts = [[4, 14], [87, 15], [6, 47], [86, 41], [10, 73], [82, 69], [45, 4], [70, 8]];
      for (let i = 0; i < pts.length; i++) {
        const q = pts[i];
        if ((seed >> (i % 8)) & 1) pixelStar(p, q[0], q[1], i % 2 ? c.light : c.glow, i % 3 === 0 ? 1 : 0);
        else p.px(q[0], q[1], i % 2 ? c.main : c.light);
      }
    });
  }
  function flames(b, cx, cy, c, seed) {
    b.direct(function (p) {
      const offs = [[-10, 0], [8, 3], [-3, -7]];
      for (let i = 0; i < offs.length; i++) {
        const x = cx + offs[i][0], y = cy + offs[i][1];
        p.poly([[x, y], [x - 3, y + 6], [x - 1, y + 5], [x, y + 11], [x + 2, y + 5], [x + 4, y + 7]], shade(c.glow, 0.8));
        p.poly([[x, y + 3], [x - 1, y + 7], [x + 1, y + 7]], c.light); p.px(x, y + 8, '#ffffff');
      }
    });
  }

  /* ------------------------------------------------------------------ beast */
  function beast(b, e, c, s, o) {
    const main = c.main, dark = c.dark, light = c.light, glow = c.glow;
    b.part(function (p) {
      p.line(70, 62, 80, 52, dark, 6); p.line(71, 61, 80, 51, main, 3);
      p.poly([[80, 50], [88, 37], [86, 49], [83, 55]], main); p.line(83, 47, 88, 39, light, 1);
    });
    b.part(function (p) {
      p.poly([[62, 63], [71, 65], [73, 84], [67, 86], [65, 73], [61, 74]], shade(main, 0.55));
      p.rect(66, 83, 8, 4, light); p.px(67, 86, dark); p.line(66, 83, 73, 83, shade(main, 0.7), 1);
    });
    b.part(function (p) {
      for (let i = 0; i < 4; i++) { const x = 46 + i * 8, y = 42 - i; p.poly([[x, y], [x + 4, 31 - i], [x + 7, y + 2]], shade(light, 0.88)); p.line(x + 4, 33 - i, x + 4, y - 1, shade(main, 0.7), 1); }
      p.ellipse(59, 56, 25, 19, dark); p.ellipse(58, 54, 23, 17, main); p.ellipse(55, 64, 17, 8, light);
      p.dither(42, 63, 25, 8, shade(main, 0.78), 2, 0);
      for (let i = 0; i < 3; i++) { const x = 44 + i * 9; p.poly([[x, 40], [x + 4, 45], [x + 8, 41], [x + 7, 48], [x + 2, 48]], shade(main, 0.7)); }
      p.line(44, 46, 46, 56, shade(main, 1.25), 1);
    });
    b.part(function (p) {
      p.poly([[36, 66], [44, 63], [45, 83], [38, 86], [35, 74]], dark); p.poly([[38, 66], [43, 64], [43, 80], [39, 83]], shade(main, 0.9));
      p.poly([[49, 66], [57, 64], [58, 84], [50, 87], [48, 74]], main); p.poly([[51, 68], [55, 66], [56, 82], [52, 84]], light);
      p.rect(36, 83, 8, 4, light); p.rect(50, 84, 9, 4, light); p.px(37, 86, dark); p.px(40, 86, dark); p.px(51, 87, dark); p.px(54, 87, dark);
    });
    b.part(function (p) {
      if (s % 3 === 0) { p.poly([[24, 40], [15, 26], [20, 40], [11, 24], [26, 35]], light); p.poly([[33, 36], [38, 21], [39, 36], [47, 27], [37, 41]], light); }
      else if (s % 3 === 1) { p.poly([[23, 38], [14, 24], [27, 34]], light); p.poly([[31, 36], [38, 19], [37, 36]], light); }
      else { p.poly([[23, 37], [18, 28], [23, 31], [26, 22], [28, 35]], shade(light, 0.88)); p.poly([[32, 34], [36, 22], [35, 30], [43, 25], [38, 37]], shade(light, 0.88)); }
      p.ellipse(27, 47, 14, 13, dark); p.ellipse(28, 46, 12, 11, main);
      p.ellipse(16, 54, 10, 7, dark); p.ellipse(16, 53, 9, 6, shade(main, 0.8));
      p.poly([[18, 38], [15, 31], [24, 36]], main); p.poly([[30, 35], [36, 29], [36, 38]], main);
      for (let i = 0; i < 4; i++) { const x = 33 + i * 3, y = 33 + i * 5; p.poly([[x, y], [x + 7, y + 3], [x + 2, y + 8]], shade(main, 0.6)); }
      p.ellipse(27, 39, 7, 2, shade(main, 1.3));
      p.rect(22, 43, 5, 5, '#180d16'); p.rect(23, 44, 3, 3, glow); p.px(23, 44, '#ffffff'); p.px(25, 46, shade(glow, 0.45));
      p.rect(32, 42, 3, 4, '#180d16'); p.rect(33, 43, 1, 2, glow);
      p.line(18, 40, 28, 42, '#170d15', 1); p.line(31, 40, 38, 43, '#170d15', 1);
      p.rect(7, 50, 4, 3, '#180d16'); p.line(8, 57, 23, 58, '#180d16', 2);
      p.px(11, 57, '#fff8e8'); p.px(15, 58, '#fff8e8'); p.px(20, 58, '#fff8e8'); p.px(23, 57, '#fff8e8');
      p.poly([[23, 58], [27, 67], [31, 59]], shade(main, 0.9)); p.line(10, 52, 20, 53, shade(light, 0.8), 1);
    });
    if (o.boss) crown(b, 27, 25, c);
  }

  /* ------------------------------------------------------------------ wing */
  function wing(b, e, c, s, o) {
    const text = e.name || '';
    const fairy = /蝶|蜂|花|梦|妖精|灵精/.test(text);
    const bat = /蝠|夜/.test(text);
    const wmain = fairy ? mix(c.main, c.glow, 0.42) : c.main;
    const wlight = c.light, wdark = shade(c.dark, 0.8);
    b.part(function (p) {
      if (bat) p.poly([[30, 36], [18, 24], [10, 30], [16, 36], [8, 42], [18, 44], [26, 42]], wdark);
      else if (fairy) p.poly([[30, 36], [18, 26], [10, 32], [16, 38], [12, 48], [22, 46], [28, 42]], wmain);
      else p.poly([[30, 36], [16, 28], [10, 36], [17, 40], [14, 48], [24, 44], [29, 42]], wmain);
      if (bat) {
        p.poly([[45, 35], [64, 18], [86, 14], [90, 28], [82, 34], [86, 46], [74, 50], [64, 62], [52, 54], [46, 42]], wdark);
        p.poly([[49, 36], [65, 22], [84, 18], [86, 28], [78, 33], [82, 44], [71, 47], [62, 56], [54, 50], [48, 40]], wmain);
        p.line(72, 20, 58, 50, wdark, 1); p.line(82, 30, 60, 52, wdark, 1); p.line(64, 22, 52, 46, wdark, 1);
      } else if (fairy) {
        p.poly([[45, 36], [58, 20], [78, 12], [88, 20], [86, 34], [72, 38], [58, 42]], wdark);
        p.poly([[46, 40], [60, 44], [78, 46], [88, 58], [82, 68], [68, 64], [54, 56], [48, 48]], wdark);
        p.poly([[48, 36], [60, 23], [77, 16], [84, 22], [82, 32], [70, 36], [58, 40]], wmain);
        p.poly([[48, 41], [60, 46], [77, 48], [84, 58], [79, 64], [67, 61], [55, 54], [51, 48]], shade(wmain, 0.85));
        p.ellipse(70, 27, 6, 5, c.light); p.ellipse(69, 27, 3, 2, wmain); p.ellipse(72, 54, 5, 4, c.light); p.ellipse(71, 54, 2, 1.5, wmain);
        p.dither(58, 22, 25, 16, shade(wmain, 1.35), 3, 0); p.line(52, 38, 82, 23, shade(wmain, 0.55), 1); p.line(54, 48, 83, 58, shade(wmain, 0.55), 1);
        pixelStar(p, 79, 20, '#ffffff', 1); pixelStar(p, 81, 61, c.light, 1);
      } else {
        p.poly([[45, 36], [60, 18], [80, 10], [90, 14], [88, 24], [78, 28], [86, 34], [78, 38], [64, 42], [48, 42]], wdark);
        p.poly([[48, 36], [61, 21], [79, 14], [86, 18], [83, 24], [74, 27], [80, 32], [72, 35], [60, 38]], wmain);
        p.poly([[53, 38], [68, 26], [83, 24], [86, 32], [74, 40], [56, 42]], shade(wmain, 0.85));
        p.line(58, 26, 82, 16, wlight, 1); p.line(57, 36, 82, 25, wlight, 1); p.line(68, 27, 77, 14, shade(wmain, 0.6), 1);
        p.poly([[64, 42], [80, 42], [88, 50], [84, 58], [74, 52], [62, 50]], wdark); p.poly([[66, 43], [78, 44], [83, 51], [80, 54], [72, 49], [64, 48]], wmain);
      }
    });
    b.part(function (p) {
      p.poly([[33, 70], [38, 70], [38, 78], [30, 78]], shade(c.dark, 0.6)); p.poly([[43, 70], [48, 70], [50, 78], [42, 78]], shade(c.dark, 0.6));
      p.line(31, 75, 37, 75, c.light, 1); p.line(43, 75, 49, 75, c.light, 1);
      p.poly([[34, 46], [48, 46], [54, 72], [44, 76], [38, 72], [28, 74], [31, 58]], fairy ? shade(wmain, 0.65) : shade(c.main, 0.65));
      p.poly([[38, 48], [44, 48], [46, 70], [40, 74], [36, 69]], c.light);
      p.line(34, 48, 31, 70, c.main, 1); p.line(48, 48, 52, 70, c.main, 1);
      p.poly([[34, 47], [39, 46], [36, 54], [31, 57]], c.main); p.poly([[48, 47], [43, 46], [46, 54], [51, 57]], c.main);
      p.poly([[34, 47], [27, 50], [21, 58], [25, 62], [32, 58], [36, 52]], shade(c.main, 0.62));
      p.poly([[48, 47], [55, 50], [61, 58], [57, 62], [50, 58], [46, 52]], shade(c.main, 0.55));
      p.rect(22, 59, 4, 4, SKIN); p.rect(55, 59, 4, 4, SKIN);
    });
    b.part(function (p) {
      if (fairy || bat) {
        const hs = fairy ? '#f1d3b6' : '#dfd0e6';
        p.ellipse(40, 34, 10, 10, hs);
        p.poly([[30, 34], [31, 25], [36, 20], [44, 20], [49, 25], [50, 36], [46, 28], [41, 25], [35, 27], [32, 36]], bat ? shade(c.dark, 0.7) : wmain);
        p.line(34, 24, 45, 22, shade(wmain, 1.3), 1);
        p.rect(35, 33, 3, 4, '#1a1420'); p.rect(43, 33, 3, 4, '#1a1420'); p.rect(36, 34, 1, 2, bat ? '#ff8adf' : c.light); p.rect(44, 34, 1, 2, bat ? '#ff8adf' : c.light);
        p.px(35, 33, '#fff'); p.px(43, 33, '#fff'); p.line(35, 38, 37, 38, shade(hs, 0.55), 1); p.line(43, 38, 45, 38, shade(hs, 0.55), 1);
        if (bat) { p.poly([[31, 29], [27, 20], [33, 26]], c.main); p.poly([[49, 29], [53, 20], [47, 26]], c.main); p.px(38, 37, '#ffffff'); }
        else { p.poly([[45, 41], [52, 45], [48, 50]], c.light); p.poly([[34, 41], [28, 46], [34, 50]], c.light); }
      } else {
        p.ellipse(40, 34, 10, 9, shade(c.main, 0.85));
        p.poly([[29, 34], [36, 37], [29, 40]], c.light); p.px(29, 38, shade(c.main, 0.5));
        p.rect(35, 31, 4, 4, '#14101c'); p.px(36, 32, '#ffffff'); p.px(37, 33, c.light);
        p.ellipse(40, 31, 9, 4, shade(c.main, 1.15));
        p.poly([[36, 26], [30, 14], [39, 22], [38, 10], [44, 22], [51, 13], [46, 27], [52, 24], [42, 30]], c.light);
        p.line(38, 24, 36, 15, shade(c.main, 0.7), 1); p.line(42, 24, 44, 14, shade(c.main, 0.7), 1);
      }
    });
    if (o.boss) crown(b, 40, 22, c);
    b.part(function (p) { p.ellipse(12, 56, 5, 6, shade(c.dark, 0.8)); p.ellipse(12, 55, 4, 5, wmain); p.ellipse(10, 53, 2, 2, '#ffffff'); p.px(15, 59, c.light); p.px(9, 61, c.light); }, '#161022');
  }

  /* ------------------------------------------------------------------ dragon */
  function dragon(b, e, c, s, o) {
    const main = c.main, dark = c.dark, light = c.light, glow = c.glow;
    b.part(function (p) {
      const segs = [[82, 78, 4], [76, 73, 5], [69, 66, 6], [62, 58, 7], [54, 50, 7], [46, 42, 7], [38, 35, 6], [31, 32, 5]];
      for (let i = 0; i < segs.length; i++) { const q = segs[i]; p.ellipse(q[0], q[1], q[2] + 1.5, q[2] + 1, dark); }
      for (let i = 0; i < segs.length; i++) { const q = segs[i]; p.ellipse(q[0], q[1], q[2], q[2] - 0.5, main); }
      p.poly([[84, 80], [89, 68], [82, 70], [86, 60], [79, 63]], light);
      for (let i = 0; i < 6; i++) { const x = 42 + i * 6, y = 49 - i; p.poly([[x, y], [x + 2, y - 7 + i * 0.6], [x + 5, y + 1]], shade(light, 0.85)); }
      const belly = [[78, 71, 4], [72, 66, 4], [65, 59, 4], [58, 52, 4], [50, 45, 4], [42, 38, 3]];
      for (let i = 0; i < belly.length; i++) { const q = belly[i]; p.ellipse(q[0], q[1], q[2], 1.6, light); }
      for (let i = 0; i < 9; i++) { const x = 42 + i * 4, y = 44 + i * 4; p.px(x, y, shade(main, 0.7)); p.px(x - 4, y - 2, shade(main, 1.25)); }
    });
    b.part(function (p) {
      p.line(27, 26, 23, 17, light, 2); p.line(23, 17, 18, 12, light, 2); p.line(23, 17, 26, 11, light, 2);
      p.line(33, 25, 34, 14, light, 2); p.line(34, 14, 40, 9, light, 2); p.line(34, 14, 32, 7, light, 2);
      for (let i = 0; i < 4; i++) { const x = 34, y = 30 + i * 4; p.poly([[x, y], [x + 8, y + 2], [x + 2, y + 7]], shade(main, 0.58)); }
      p.ellipse(24, 32, 11, 10, dark); p.ellipse(24, 31, 9, 8, main);
      p.ellipse(13, 37, 9, 6, dark); p.ellipse(13, 36, 8, 5, shade(main, 0.86));
      p.ellipse(23, 27, 7, 3, shade(main, 1.2));
      p.rect(19, 29, 5, 5, '#171019'); p.rect(20, 30, 3, 3, glow); p.px(20, 30, '#fff'); p.px(22, 32, shade(glow, 0.5)); p.line(17, 27, 24, 29, '#171019', 1);
      p.line(8, 34, 2, 31, light, 1); p.line(8, 38, 2, 43, light, 1); p.line(9, 35, 1, 35, shade(light, 0.8), 1);
      p.px(6, 35, dark); p.px(15, 41, '#fff8e8'); p.px(20, 41, '#fff8e8'); p.poly([[18, 42], [22, 47], [26, 42]], shade(main, 0.9));
      p.poly([[22, 42], [24, 48], [27, 43]], shade(light, 0.85)); p.poly([[28, 41], [31, 48], [33, 42]], shade(main, 0.7));
    });
    b.part(function (p) {
      p.poly([[49, 50], [55, 49], [57, 58], [54, 62], [50, 61], [48, 55]], shade(main, 0.72)); p.px(52, 63, light); p.px(55, 62, light); p.px(57, 59, light);
      p.poly([[36, 40], [41, 39], [40, 48], [37, 51], [34, 46]], shade(main, 0.7)); p.px(36, 52, light); p.px(39, 51, light);
    });
    if (o.boss) crown(b, 25, 20, c);
    b.part(function (p) { p.ellipse(80, 24, 6, 6, shade(c.dark, 0.8)); p.ellipse(80, 23, 4, 4, c.light); p.ellipse(79, 22, 2, 2, '#ffffff'); p.px(85, 29, c.glow); p.px(75, 17, c.glow); }, '#161022');
  }

  /* ------------------------------------------------------------------ spirit */
  function spirit(b, e, c, s, o) {
    const cloak = shade(c.dark, 0.8), deep = shade(c.dark, 0.52);
    b.part(function (p) {
      p.poly([[38, 22], [46, 12], [56, 22], [60, 34], [72, 42], [80, 58], [74, 66], [64, 62], [68, 80], [60, 86], [54, 80], [48, 88], [42, 82], [34, 86], [26, 78], [28, 64], [20, 68], [12, 60], [18, 46], [30, 36]], cloak);
      p.poly([[40, 36], [54, 36], [58, 74], [50, 84], [42, 80], [36, 74], [34, 52]], deep);
      p.line(39, 36, 35, 73, c.main, 1); p.line(55, 36, 58, 74, c.main, 1); p.line(35, 73, 42, 80, c.main, 1); p.line(58, 74, 50, 83, c.main, 1);
      p.line(34, 44, 24, 54, c.main, 1); p.line(58, 44, 70, 52, c.main, 1);
      p.dither(41, 48, 12, 24, shade(c.main, 0.7), 3, 0); p.ellipse(48, 58, 4, 7, c.main); p.ellipse(48, 57, 2, 4, c.light); p.px(48, 55, '#ffffff');
      p.line(43, 40, 40, 75, shade(cloak, 0.6), 1); p.line(52, 40, 54, 76, shade(cloak, 0.6), 1);
    });
    b.part(function (p) {
      p.poly([[31, 36], [33, 22], [39, 12], [46, 7], [54, 12], [60, 22], [61, 36], [57, 42], [53, 37], [46, 32], [39, 37], [35, 42]], cloak);
      p.line(36, 22, 46, 9, c.main, 1); p.line(56, 22, 46, 9, c.main, 1);
      p.line(35, 24, 34, 34, shade(c.main, 0.8), 1); p.line(57, 24, 58, 34, shade(c.main, 0.8), 1);
    });
    b.part(function (p) {
      p.ellipse(46, 30, 10, 9, '#0b0c16');
      if (s % 4 === 0) { p.rect(44, 27, 4, 4, c.glow); p.rect(45, 28, 2, 2, '#ffffff'); }
      else {
        p.rect(38, 27, 5, 4, c.light); p.rect(49, 27, 5, 4, c.light); p.rect(39, 28, 3, 2, c.glow); p.rect(50, 28, 3, 2, c.glow);
        p.px(39, 27, '#fff'); p.px(50, 27, '#fff'); p.px(40, 28, '#fff'); p.px(51, 28, '#fff');
      }
      p.line(43, 36, 49, 36, c.glow, 1); p.px(44, 35, c.main); p.px(48, 35, c.main);
    }, '#05060c');
    b.part(function (p) {
      p.line(20, 52, 17, 61, shade(c.light, 0.7), 2); p.line(21, 52, 17, 61, GOLD, 1);
      p.rect(11, 62, 13, 3, GOLD_D); p.rect(12, 65, 11, 12, shade(c.dark, 0.8)); p.rect(14, 66, 7, 10, c.glow); p.rect(15, 68, 5, 6, c.light); p.rect(16, 69, 3, 4, '#ffffff');
      p.line(14, 67, 20, 67, c.main, 1); p.line(15, 74, 20, 74, c.main, 1); p.rect(12, 77, 11, 2, GOLD_D); p.px(17, 60, c.light); p.rect(14, 65, 1, 12, GOLD);
    }, '#160f12');
    b.part(function (p) {
      p.poly([[34, 80], [30, 88], [36, 86], [38, 90], [42, 82]], c.main); p.poly([[56, 80], [58, 90], [62, 85], [68, 84], [60, 78]], c.main);
      p.poly([[46, 84], [44, 90], [50, 88], [54, 90], [52, 82]], shade(c.main, 0.8));
    }, '#0c0b16');
    b.part(function (p) { p.ellipse(76, 34, 3, 3, c.glow); p.px(76, 33, '#fff'); p.ellipse(11, 40, 2, 2, c.main); p.px(14, 24, c.light); }, '#141024');
    if (o.boss) crown(b, 46, 12, c);
  }

  /* ------------------------------------------------------------------ undead */
  function undead(b, e, c, s, o) {
    const cloak = shade(c.dark, 0.72);
    b.part(function (p) {
      p.poly([[33, 34], [59, 34], [72, 77], [66, 84], [58, 78], [50, 87], [43, 80], [36, 86], [28, 80], [20, 83], [18, 74]], cloak);
      p.line(24, 76, 34, 80, c.main, 1); p.line(34, 80, 42, 75, c.main, 1); p.line(52, 76, 60, 80, c.main, 1);
      p.line(30, 38, 26, 74, shade(cloak, 0.7), 1); p.line(60, 38, 66, 72, shade(cloak, 0.7), 1);
    });
    b.part(function (p) {
      p.poly([[35, 60], [57, 60], [64, 82], [56, 86], [48, 80], [42, 86], [34, 82], [26, 80]], shade(cloak, 0.8));
      p.line(37, 62, 34, 82, shade(BONE_D, 0.8), 2); p.line(55, 62, 58, 82, shade(BONE_D, 0.8), 2);
      p.rect(32, 84, 10, 4, '#211a20'); p.rect(50, 84, 11, 4, '#211a20'); p.line(33, 85, 41, 85, c.main, 1); p.line(52, 85, 60, 85, c.main, 1);
      p.line(46, 78, 52, 82, BONE, 3); p.ellipse(46, 78, 4, 3, BONE_D);
    });
    b.part(function (p) {
      p.poly([[32, 36], [60, 36], [58, 62], [50, 66], [42, 66], [34, 62]], shade(cloak, 0.9));
      p.line(46, 36, 46, 65, BONE, 3);
      for (let i = 0; i < 4; i++) { const y = 41 + i * 5; p.poly([[37, y], [44, y + 2], [44, y + 4], [38, y + 3]], BONE); p.poly([[55, y], [48, y + 2], [48, y + 4], [54, y + 3]], BONE); p.line(38, y + 3, 43, y + 4, BONE_D, 1); p.line(54, y + 3, 49, y + 4, BONE_D, 1); }
      p.ellipse(46, 64, 6, 3, BONE_D); p.rect(43, 63, 6, 2, BONE);
    });
    b.part(function (p) {
      p.line(34, 39, 27, 52, BONE, 3); p.ellipse(27, 52, 3, 3, BONE_D); p.line(27, 52, 24, 62, BONE, 3); p.ellipse(24, 62, 3, 3, BONE_D);
      p.line(24, 62, 22, 66, BONE, 2); p.line(24, 62, 25, 67, BONE, 2); p.line(24, 62, 28, 65, BONE, 2);
      p.line(58, 39, 66, 50, BONE, 3); p.ellipse(66, 50, 3, 3, BONE_D); p.line(66, 50, 70, 58, BONE, 3); p.ellipse(70, 58, 3, 3, BONE_D);
      p.poly([[32, 36], [26, 39], [23, 50], [27, 54], [30, 48], [35, 42]], cloak); p.poly([[60, 36], [66, 39], [68, 50], [65, 53], [62, 48], [58, 42]], shade(cloak, 0.8));
    });
    b.part(function (p) {
      if (o.boss || s % 3 === 0) { p.line(38, 18, 34, 8, BONE_D, 2); p.line(34, 8, 28, 5, BONE, 2); p.line(34, 8, 36, 3, BONE, 2); p.line(54, 18, 58, 8, BONE_D, 2); p.line(58, 8, 64, 5, BONE, 2); p.line(58, 8, 56, 3, BONE, 2); }
      p.ellipse(46, 28, 13, 12, BONE_D); p.ellipse(46, 27, 12, 11, BONE); p.ellipse(54, 30, 4, 6, BONE_D);
      p.ellipse(40, 26, 4, 4, '#160f18'); p.ellipse(52, 26, 4, 4, '#160f18');
      p.rect(39, 26, 3, 3, c.glow); p.rect(51, 26, 3, 3, c.glow); p.px(39, 26, '#fff'); p.px(51, 26, '#fff');
      p.poly([[45, 30], [48, 30], [46, 34]], '#160f18'); p.line(50, 17, 53, 22, '#160f18', 1); p.line(38, 33, 40, 36, '#160f18', 1);
      p.poly([[39, 36], [53, 36], [52, 42], [40, 42]], BONE); p.line(42, 38, 50, 38, '#160f18', 1);
      p.px(42, 41, '#160f18'); p.px(45, 41, '#160f18'); p.px(48, 41, '#160f18'); p.px(51, 41, '#160f18'); p.line(44, 35, 44, 36, '#160f18', 1); p.line(48, 35, 48, 36, '#160f18', 1);
    });
    b.part(function (p) {
      p.line(75, 86, 72, 20, '#2a211b', 3); p.line(75, 86, 72, 20, shade(c.main, 0.65), 1);
      p.poly([[72, 20], [66, 14], [66, 26]], shade(c.main, 0.7)); p.line(72, 20, 79, 17, c.main, 2); p.line(78, 18, 78, 24, GOLD, 2);
      p.rect(73, 24, 11, 3, GOLD_D); p.rect(74, 27, 9, 11, shade(c.dark, 0.7)); p.rect(76, 28, 5, 9, c.glow); p.rect(77, 30, 3, 6, c.light); p.rect(78, 32, 1, 2, '#fff'); p.rect(74, 38, 9, 2, GOLD_D);
      p.poly([[70, 16], [72, 10], [75, 14], [77, 8], [79, 16]], c.main); p.px(74, 12, c.light);
    }, '#1a1110');
    if (o.boss) crown(b, 46, 15, c);
  }

  /* ------------------------------------------------------------------ warrior */
  function warrior(b, e, c, s, o) {
    const metal = shade(c.dark, 0.88), metalM = mix(c.main, '#9aa3b5', 0.3), metalL = mix(c.light, '#ffffff', 0.25);
    b.part(function (p) {
      p.poly([[32, 32], [60, 32], [74, 78], [68, 85], [58, 78], [50, 86], [42, 80], [34, 86], [24, 82], [18, 78]], shade(c.dark, 0.62));
      p.poly([[34, 36], [58, 36], [68, 76], [58, 76], [50, 82], [42, 76], [32, 80], [24, 76]], shade(c.main, 0.45));
      p.line(24, 78, 32, 82, c.main, 1); p.line(42, 80, 50, 84, c.main, 1); p.line(58, 78, 68, 82, c.main, 1);
    });
    b.part(function (p) {
      p.poly([[34, 60], [44, 60], [44, 84], [36, 86], [32, 76]], shade(metal, 0.85));
      p.poly([[50, 60], [60, 60], [62, 76], [58, 86], [50, 84]], shade(metal, 1.05));
      p.rect(34, 84, 10, 4, metalM); p.rect(50, 84, 11, 4, metalM); p.line(35, 66, 43, 66, c.main, 1); p.line(51, 66, 59, 66, c.main, 1);
      p.line(36, 85, 44, 85, GOLD, 1); p.line(51, 85, 60, 85, GOLD, 1);
    });
    b.part(function (p) {
      p.poly([[32, 52], [42, 50], [50, 50], [60, 52], [62, 74], [56, 80], [48, 75], [40, 80], [32, 74]], metal);
      p.poly([[37, 52], [45, 51], [45, 76], [38, 74]], c.main); p.poly([[47, 51], [55, 52], [58, 74], [51, 76]], c.main);
      p.line(34, 54, 32, 73, c.main, 1); p.line(58, 54, 60, 73, GOLD, 1); p.poly([[44, 62], [52, 62], [52, 72], [44, 72]], metalM); p.px(48, 66, c.glow);
    });
    b.part(function (p) {
      p.poly([[32, 33], [60, 33], [60, 52], [50, 58], [40, 58], [32, 52]], shade(metal, 1.05));
      p.poly([[35, 35], [45, 34], [46, 50], [38, 53]], metalM); p.poly([[57, 35], [47, 34], [46, 50], [54, 53]], metalM);
      p.line(37, 37, 44, 37, metalL, 1); p.line(55, 37, 48, 37, metalL, 1); p.line(36, 36, 45, 48, GOLD, 1); p.line(56, 36, 47, 48, GOLD, 1);
      p.rect(45, 41, 4, 4, c.glow); p.px(46, 42, '#ffffff'); p.line(32, 54, 60, 54, GOLD_D, 2);
    });
    b.part(function (p) {
      p.poly([[30, 38], [22, 44], [18, 58], [22, 65], [28, 62], [33, 48]], metal);
      p.poly([[32, 42], [25, 47], [22, 58], [26, 61], [30, 48]], metalM); p.line(19, 58, 27, 62, c.main, 2); p.rect(20, 62, 5, 5, metalM); p.px(22, 64, metalL);
      p.poly([[60, 38], [68, 44], [74, 56], [72, 64], [66, 65], [58, 50], [56, 42]], metal);
      p.poly([[60, 42], [66, 47], [70, 56], [68, 61], [63, 61], [57, 47]], metalM); p.line(64, 63, 73, 57, c.main, 2); p.rect(65, 60, 6, 6, metalM);
    });
    b.part(function (p) {
      p.poly([[20, 38], [22, 30], [30, 28], [35, 32], [35, 40], [28, 44], [22, 43]], metal);
      p.line(23, 32, 32, 31, metalL, 1); p.line(24, 36, 34, 37, GOLD, 1);
      p.poly([[72, 38], [70, 30], [62, 28], [57, 32], [57, 40], [64, 44], [70, 43]], metal);
      p.line(69, 32, 60, 31, metalL, 1); p.line(68, 36, 58, 37, GOLD, 1);
      if (c.main.length) { p.poly([[24, 30], [18, 20], [28, 29]], c.main); p.poly([[68, 30], [74, 20], [64, 29]], c.main); }
    });
    b.part(function (p) {
      p.poly([[35, 36], [35, 24], [39, 16], [46, 13], [53, 16], [57, 24], [57, 36], [53, 39], [46, 42], [39, 39]], metal);
      p.poly([[38, 28], [55, 28], [55, 34], [48, 38], [42, 35]], metalM);
      p.poly([[36, 30], [44, 28], [46, 23], [38, 25]], metalL); p.poly([[56, 30], [48, 28], [46, 23], [54, 25]], metalL);
      p.rect(36, 28, 20, 3, '#15121b'); p.rect(39, 29, 5, 3, c.glow); p.rect(49, 29, 5, 3, c.glow); p.px(40, 29, '#fff'); p.px(50, 29, '#fff');
      p.line(46, 24, 46, 38, metalL, 1); p.px(46, 36, '#ffffff'); p.rect(43, 38, 6, 2, GOLD);
      if (s % 3 === 0 || o.boss) { p.poly([[36, 16], [32, 8], [40, 13]], c.light); p.poly([[56, 16], [60, 8], [52, 13]], c.light); }
      else if (s % 3 === 1) { p.poly([[46, 12], [46, 2], [51, 9], [48, 15]], c.main); p.poly([[42, 14], [36, 5], [43, 12]], c.light); p.poly([[50, 14], [56, 5], [49, 12]], c.light); }
    });
    /* 武器 */
    b.part(function (p) {
      if (s % 4 === 1) {
        p.line(76, 86, 80, 22, shade(metal, 0.7), 3); p.poly([[80, 8], [88, 24], [80, 30], [72, 24]], metalL); p.poly([[80, 10], [84, 22], [80, 26], [76, 22]], c.light); p.rect(77, 26, 6, 3, GOLD);
      } else {
        p.line(70, 82, 80, 24, shade(metal, 0.7), 4); p.line(71, 82, 80, 24, metalM, 2);
        p.poly([[80, 30], [88, 14], [86, 6], [81, 0], [74, 8], [73, 16]], shade(c.light, 0.85));
        p.poly([[80, 29], [85, 15], [83, 7], [81, 4], [77, 9], [76, 17]], c.light); p.line(81, 4, 80, 28, '#ffffff', 1);
        p.poly([[66, 62], [78, 60], [78, 66], [66, 68]], GOLD); p.px(72, 63, c.glow);
      }
      if (s % 2 === 0) { p.poly([[10, 46], [18, 40], [28, 46], [30, 60], [24, 72], [18, 63], [10, 72], [6, 58]], metal); p.poly([[12, 48], [18, 43], [26, 48], [27, 59], [22, 67], [18, 60], [12, 67], [8, 58]], c.main); p.rect(16, 51, 4, 10, metalL); p.px(18, 55, c.glow); }
    });
    if (o.boss) crown(b, 46, 12, c);
    if (o.boss) flames(b, 78, 12, c, s);
  }

  /* ------------------------------------------------------------------ mage */
  function mage(b, e, c, s, o) {
    const robe = shade(c.main, 0.6), robeD = shade(c.dark, 0.85), robeL = shade(c.main, 0.9);
    b.part(function (p) {
      p.poly([[30, 34], [62, 34], [76, 78], [68, 85], [58, 78], [48, 87], [38, 80], [28, 86], [20, 80], [14, 76]], robeD);
      p.poly([[32, 38], [60, 38], [69, 76], [62, 80], [52, 80], [44, 84], [36, 78], [28, 82], [22, 76]], robe);
      p.line(28, 42, 24, 76, c.main, 1); p.line(64, 42, 68, 76, c.light, 1);
    });
    b.part(function (p) {
      p.poly([[36, 50], [56, 50], [65, 82], [58, 86], [48, 82], [40, 88], [30, 82], [25, 84]], robe);
      p.poly([[41, 52], [51, 52], [54, 80], [47, 86], [38, 81]], c.light);
      p.line(41, 53, 38, 82, c.main, 1); p.line(51, 53, 54, 80, c.main, 1);
      p.line(36, 57, 31, 81, shade(robe, 0.7), 2); p.line(57, 57, 61, 80, shade(robe, 0.7), 2);
      p.line(26, 82, 32, 84, c.light, 1); p.line(54, 84, 62, 81, c.light, 1);
      pixelStar(p, 46, 65, c.main, 1); pixelStar(p, 42, 74, c.light, 0); pixelStar(p, 50, 70, c.main, 0);
      // boots
      p.poly([[30, 84], [36, 84], [36, 88], [28, 88]], shade(c.dark, 0.6)); p.poly([[44, 84], [50, 84], [52, 88], [43, 88]], shade(c.dark, 0.6));
    });
    b.part(function (p) {
      p.poly([[32, 33], [60, 33], [58, 53], [36, 53]], robe);
      p.poly([[41, 33], [51, 33], [48, 47], [46, 53], [44, 47]], c.light);
      p.line(38, 35, 46, 49, c.main, 2); p.line(54, 35, 46, 49, c.main, 2);
      p.rect(35, 51, 26, 4, c.main); p.rect(44, 51, 7, 4, c.light); p.line(36, 54, 60, 54, shade(robe, 0.6), 1);
      p.rect(45, 42, 3, 3, c.glow); p.px(46, 42, '#fff');
    });
    b.part(function (p) {
      p.poly([[31, 36], [24, 40], [15, 58], [20, 64], [27, 62], [34, 48], [36, 39]], robeD);
      p.poly([[30, 38], [25, 42], [18, 56], [22, 61], [27, 60], [32, 48]], robe);
      p.poly([[16, 58], [25, 62], [25, 65], [16, 62]], c.main); p.rect(17, 61, 6, 5, SKIN);
      p.poly([[60, 36], [68, 40], [77, 58], [72, 64], [65, 63], [56, 48], [54, 39]], robeD);
      p.poly([[61, 38], [65, 42], [72, 56], [69, 61], [64, 61], [57, 47]], robe);
      p.poly([[66, 58], [77, 56], [77, 59], [66, 63]], c.main); p.rect(68, 59, 6, 5, SKIN);
    });
    /* 头与胡须 */
    const old = s % 3 === 1;
    b.part(function (p) {
      p.rect(43, 31, 6, 4, shade(SKIN, 0.82)); p.ellipse(46, 24, 12, 11, SKIN); p.rect(54, 22, 2, 8, shade(SKIN, 0.86));
      p.rect(40, 22, 3, 4, '#1a1520'); p.rect(50, 22, 3, 4, '#1a1520'); p.rect(41, 23, 1, 2, c.light); p.rect(51, 23, 1, 2, c.light);
      p.px(40, 22, '#fff'); p.px(50, 22, '#fff'); p.line(40, 20, 43, 20, shade(c.hair || c.dark, 0.8), 1); p.line(50, 20, 54, 20, shade(c.hair || c.dark, 0.8), 1);
      p.px(46, 28, shade(SKIN, 0.7)); p.line(44, 30, 48, 30, shade(SKIN, 0.5), 1); p.px(38, 28, '#d88a7a'); p.px(55, 28, '#d88a7a');
      if (old) {
        p.poly([[39, 32], [53, 32], [56, 42], [52, 52], [48, 44], [44, 58], [40, 46], [36, 52], [36, 38]], '#e8e5df');
        p.line(44, 34, 43, 46, '#bdb8b0', 1); p.line(50, 34, 52, 44, '#c9c4bc', 1); p.poly([[37, 36], [42, 35], [40, 48], [36, 46]], '#f7f4ee');
      }
    });
    /* 帽子/兜帽 */
    if (o.boss) crown(b, 46, 13, c);
    else if (s % 4 === 2) {
      b.part(function (p) {
        p.poly([[30, 34], [32, 20], [38, 10], [46, 5], [55, 11], [60, 22], [62, 34], [57, 40], [53, 34], [46, 29], [39, 34], [35, 40]], robeD);
        p.line(36, 20, 46, 7, c.main, 1); p.line(57, 20, 46, 7, c.main, 1); p.line(35, 24, 34, 32, c.main, 1);
      });
    } else {
      b.part(function (p) {
        p.ellipse(46, 16, 22, 6, shade(robeD, 0.8)); p.ellipse(46, 15, 21, 5, robeD); p.ellipse(46, 14, 18, 3, robe);
        p.poly([[36, 14], [56, 14], [52, 4], [62, 0], [47, 1], [40, 8]], robe);
        p.poly([[39, 12], [54, 12], [52, 7], [57, 4], [47, 4], [42, 8]], robeL);
        p.rect(35, 12, 23, 3, c.main); p.line(37, 13, 56, 13, c.light, 1); pixelStar(p, 50, 8, c.light, 1); pixelStar(p, 41, 6, c.glow, 0); p.rect(45, 5, 2, 2, c.light);
      });
    }
    /* 法杖与宝珠 */
    b.part(function (p) {
      p.line(80, 86, 78, 28, '#2b211a', 3); p.line(80, 86, 78, 28, shade(c.main, 0.7), 1);
      p.poly([[78, 28], [72, 22], [72, 34]], c.main); p.line(78, 28, 86, 24, c.main, 2);
      p.ellipse(86, 22, 6, 7, shade(c.dark, 0.8)); p.ellipse(86, 22, 4, 5, c.glow); p.ellipse(85, 20, 2, 2, '#ffffff'); p.px(89, 27, c.light);
      p.line(80, 30, 87, 26, GOLD, 1);
    }, '#1a1110');
    if (old) {
      b.part(function (p) { p.poly([[15, 50], [23, 46], [28, 52], [27, 60], [20, 63], [14, 58]], shade(c.dark, 0.8)); p.poly([[16, 51], [22, 48], [25, 53], [23, 59], [19, 60], [16, 57]], c.light); p.line(20, 49, 20, 61, shade(c.main, 0.7), 1); p.px(19, 52, c.glow); p.px(22, 55, c.glow); }, '#14101c');
    }
    if (o.boss) flames(b, 78, 12, c, s);
  }

  /* ------------------------------------------------------------------ treant */
  function treant(b, e, c, s, o) {
    const barkD = '#2f2318', barkM = '#523b29', barkL = '#8b6a44', leaf = c.main, leafL = c.light, leafD = shade(c.main, 0.6);
    b.part(function (p) {
      p.poly([[27, 74], [39, 74], [41, 86], [29, 87], [24, 84]], barkD); p.poly([[53, 74], [65, 74], [68, 85], [58, 87], [51, 85]], shade(barkM, 0.9));
      p.line(28, 85, 36, 84, leaf, 1); p.line(55, 85, 64, 84, leaf, 1); p.px(25, 80, barkM); p.px(65, 78, barkM);
    });
    /* 枝角与树叶 */
    b.part(function (p) {
      p.line(40, 34, 36, 20, barkM, 3); p.line(36, 20, 29, 9, barkM, 2); p.line(36, 20, 38, 8, barkL, 2);
      p.line(44, 31, 43, 12, barkM, 3); p.line(43, 12, 48, 2, barkL, 2); p.line(43, 12, 38, 4, barkM, 2);
      p.line(53, 33, 59, 20, barkM, 3); p.line(59, 20, 67, 10, barkM, 2); p.line(59, 20, 57, 7, barkL, 2);
      for (let i = 0; i < 4; i++) { const q = [[28, 7], [37, 3], [49, 0], [57, 5]][i]; p.ellipse(q[0], q[1] + 1, 5, 4, leafD); p.ellipse(q[0], q[1], 4, 3, leaf); p.px(q[0] - 1, q[1] - 1, leafL); }
      if (o.boss) { p.px(28, 6, c.glow); p.px(49, 0, c.glow); p.px(57, 5, c.glow); p.px(36, 20, c.glow); }
    }, '#1a120c');
    /* 树枝手臂 */
    b.part(function (p) {
      p.line(31, 43, 22, 36, barkM, 5); p.line(22, 36, 12, 28, barkM, 4); p.line(12, 28, 6, 19, barkL, 2); p.line(22, 36, 18, 24, barkM, 2);
      p.poly([[30, 40], [20, 42], [14, 50], [18, 55], [25, 51], [31, 47]], leafD); p.ellipse(15, 26, 5, 4, leaf); p.ellipse(8, 18, 4, 3, leafL);
      p.line(61, 43, 70, 36, barkM, 5); p.line(70, 36, 80, 29, barkM, 4); p.line(80, 29, 86, 20, barkL, 2); p.line(70, 36, 73, 24, barkM, 2);
      p.poly([[62, 40], [72, 42], [78, 50], [74, 55], [67, 51], [61, 47]], leaf); p.ellipse(78, 24, 5, 4, leaf); p.ellipse(85, 17, 4, 3, leafL);
      p.px(5, 18, leafL); p.px(86, 16, leafL); p.px(17, 23, leaf);
    }, '#1a120c');
    /* 树干身体 */
    b.part(function (p) {
      p.poly([[32, 31], [60, 31], [68, 77], [58, 83], [46, 80], [34, 83], [24, 77]], barkD);
      p.poly([[32, 32], [58, 32], [65, 74], [56, 80], [46, 77], [34, 80], [27, 75]], barkM);
      p.poly([[34, 34], [41, 33], [39, 76], [33, 78], [29, 74]], barkL);
      p.line(31, 38, 27, 74, barkD, 2); p.line(42, 35, 40, 78, barkD, 1); p.line(51, 33, 54, 78, shade(barkM, 0.7), 2); p.line(60, 37, 64, 75, barkD, 2);
      p.line(36, 40, 32, 68, '#b18a5a', 1); p.dither(29, 63, 12, 12, leafD, 2, 0); p.dither(52, 68, 12, 10, leaf, 3, 0);
      // 苔藓肩饰
      p.ellipse(31, 37, 8, 5, leafD); p.ellipse(31, 36, 6, 4, leaf); p.ellipse(60, 37, 8, 5, leafD); p.ellipse(60, 36, 6, 4, leaf);
      p.px(29, 34, leafL); p.px(58, 34, leafL); p.px(63, 36, leafL);
      // 脸
      p.ellipse(37, 41, 5, 4, '#16100b'); p.ellipse(54, 41, 5, 4, '#16100b');
      p.rect(38, 41, 3, 2, c.glow); p.rect(54, 41, 3, 2, c.glow); p.px(38, 41, '#fff'); p.px(54, 41, '#fff');
      p.line(32, 37, 41, 38, leafD, 2); p.line(50, 38, 59, 37, leafD, 2);
      p.poly([[41, 47], [51, 47], [49, 53], [46, 50], [43, 53]], '#16100b'); p.line(42, 49, 50, 49, barkD, 1);
      // 胸口灵气核心
      p.ellipse(46, 61, 7, 8, '#20150d'); p.ellipse(46, 61, 6, 7, shade(c.dark, 0.9)); p.ellipse(46, 60, 4, 5, c.glow); p.ellipse(45, 58, 2, 2, '#ffffff');
      p.line(42, 55, 36, 49, c.glow, 1); p.line(50, 55, 56, 49, c.glow, 1); p.px(39, 66, c.light); p.px(53, 66, c.light);
    }, '#1a120c');
    /* 药瓶/灯笼 */
    b.part(function (p) {
      p.line(13, 50, 10, 58, shade(c.light, 0.7), 1); p.rect(9, 56, 3, 4, GOLD); p.ellipse(11, 68, 7, 7, shade(c.dark, 0.7)); p.ellipse(11, 68, 5, 6, c.glow); p.ellipse(10, 66, 2, 3, '#ffffff'); p.rect(9, 59, 4, 3, c.light); p.px(16, 72, c.light); p.px(6, 70, c.light);
    }, '#14110e');
    if (o.boss) crown(b, 46, 26, c);
  }

  /* ------------------------------------------------------------------ golem */
  function golem(b, e, c, s, o) {
    const main = c.main, dark = c.dark, light = c.light, glow = c.glow;
    const stoneD = shade(c.dark, 0.85), stoneM = mix(c.dark, c.main, 0.32), stoneL = mix(c.main, light, 0.52);
    const icy = /冰|雪|霜/.test((e.name || '') + (e.trait || ''));
    b.part(function (p) {
      // 背部晶体
      p.poly([[24, 46], [18, 30], [20, 20], [28, 32], [32, 40]], light); p.poly([[64, 42], [69, 25], [75, 18], [76, 34], [72, 44]], main);
      p.poly([[38, 26], [40, 12], [45, 7], [48, 20], [46, 30]], light); p.line(22, 30, 23, 42, '#ffffff', 1); p.line(72, 24, 70, 40, '#ffffff', 1);
      if (o.boss) { p.poly([[50, 22], [58, 8], [62, 22]], light); p.poly([[26, 28], [24, 14], [32, 22]], main); }
    });
    b.part(function (p) {
      p.poly([[24, 70], [38, 68], [39, 86], [28, 87], [22, 82]], stoneD); p.poly([[54, 68], [68, 70], [72, 82], [64, 87], [53, 86]], stoneD);
      p.poly([[25, 70], [35, 69], [35, 81], [27, 83]], stoneM); p.poly([[57, 69], [67, 71], [69, 81], [60, 82]], stoneM);
      p.line(27, 82, 36, 82, stoneL, 1); p.line(56, 83, 68, 82, stoneL, 1); p.px(26, 79, glow); p.px(63, 79, glow);
      p.poly([[37, 37], [67, 37], [73, 68], [61, 79], [31, 79], [19, 68]], stoneD);
      p.poly([[28, 38], [56, 38], [60, 65], [52, 73], [34, 73], [25, 63]], stoneM);
      p.poly([[27, 40], [36, 38], [38, 62], [31, 68], [24, 56]], stoneL);
      p.poly([[58, 40], [67, 39], [72, 66], [61, 77], [55, 70]], shade(stoneM, 1.08));
      // 裂纹
      p.line(46, 40, 42, 50, glow, 2); p.line(42, 50, 47, 58, glow, 1); p.line(47, 58, 42, 68, glow, 1); p.line(53, 43, 58, 52, glow, 1); p.line(58, 52, 55, 64, glow, 1); p.px(46, 40, '#ffffff'); p.px(42, 50, '#ffffff');
      p.dither(28, 56, 10, 12, shade(stoneM, 0.72), 2, 1); p.dither(58, 58, 12, 14, shade(stoneD, 0.8), 3, 0);
      // 胸口能量核
      p.ellipse(46, 54, 8, 9, '#151018'); p.ellipse(46, 54, 6, 7, glow); p.ellipse(45, 52, 3, 4, light); p.ellipse(44, 50, 1, 2, '#ffffff');
    });
    b.part(function (p) {
      p.poly([[25, 42], [12, 44], [5, 58], [9, 74], [20, 79], [30, 73], [32, 60], [28, 48]], stoneD);
      p.poly([[24, 44], [14, 46], [9, 58], [13, 70], [21, 74], [28, 68], [29, 58], [26, 49]], stoneM);
      p.poly([[23, 46], [16, 47], [11, 57], [13, 62], [18, 54]], stoneL);
      p.rect(9, 65, 10, 4, c.glow); p.px(12, 66, '#ffffff'); p.px(16, 67, '#ffffff'); p.line(12, 72, 21, 76, glow, 1);
      p.poly([[67, 42], [80, 44], [88, 57], [85, 73], [75, 79], [64, 73], [62, 60], [65, 48]], stoneD);
      p.poly([[68, 44], [78, 46], [84, 57], [81, 70], [73, 74], [66, 68], [65, 58], [67, 49]], stoneM);
      p.poly([[68, 46], [75, 47], [80, 56], [77, 60], [71, 52]], stoneL);
      p.rect(74, 64, 10, 4, c.glow); p.px(78, 65, '#ffffff'); p.px(82, 66, '#ffffff'); p.line(76, 73, 86, 77, glow, 1);
      if (icy) { p.poly([[9, 50], [4, 40], [14, 46]], light); p.poly([[83, 46], [90, 38], [86, 52]], light); }
      if (o.boss) { p.poly([[8, 60], [0, 54], [10, 52]], light); p.poly([[88, 58], [91, 46], [84, 52]], light); }
    });
    b.part(function (p) {
      p.poly([[34, 36], [34, 24], [39, 19], [52, 19], [58, 24], [58, 36], [52, 41], [40, 41]], stoneD);
      p.poly([[36, 25], [40, 21], [51, 21], [55, 25], [53, 34], [41, 34]], stoneM);
      p.rect(37, 27, 20, 5, '#151018'); p.rect(40, 28, 5, 3, glow); p.rect(49, 28, 5, 3, glow); p.px(41, 28, '#ffffff'); p.px(50, 28, '#ffffff');
      p.line(46, 24, 56, 28, glow, 1); p.rect(43, 36, 8, 3, stoneL); p.px(46, 22, light); p.px(40, 40, shade(c.light, 0.75));
    });
    if (o.boss) crown(b, 46, 17, c);
    if (o.boss) flames(b, 78, 12, c, s);
  }

  /* ------------------------------------------------------------------ orb */
  function orb(b, e, c, s, o) {
    const main = c.main, dark = c.dark, light = c.light, glow = c.glow;
    const coreD = mix(c.dark, '#120f1c', 0.25), coreM = shade(c.main, 0.55);
    function tentacle(pts, w) {
      b.part(function (p) {
        for (let i = 0; i + 1 < pts.length; i++) { p.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], shade(dark, 0.75), w + 2); }
        for (let i = 0; i + 1 < pts.length; i++) { p.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], main, w - 1); }
        for (let i = 0; i + 1 < pts.length; i++) { p.line(pts[i][0] - 1, pts[i][1] - 1, pts[i + 1][0] - 1, pts[i + 1][1] - 1, light, 1); }
        for (let i = 0; i < pts.length; i++) { const q = pts[i]; p.px(q[0], q[1] + 1, glow); p.px(q[0] + 1, q[1], light); }
      }, '#140c18');
    }
    tentacle([[38, 60], [30, 68], [18, 74], [8, 84]], 5);
    tentacle([[40, 64], [34, 74], [30, 82], [28, 88]], 5);
    tentacle([[46, 66], [46, 76], [50, 84], [48, 89]], 5);
    tentacle([[52, 64], [60, 72], [68, 82], [70, 88]], 5);
    tentacle([[56, 58], [68, 64], [78, 72], [86, 72], [90, 64]], 5);
    tentacle([[58, 40], [72, 34], [82, 24], [82, 14], [88, 10]], 4);
    if (o.boss) tentacle([[32, 56], [18, 50], [8, 40], [4, 26], [10, 20]], 4);
    b.part(function (p) {
      p.ellipse(46, 42, 23, 22, shade(c.dark, 0.75)); p.ellipse(45, 41, 21, 20, coreD); p.ellipse(43, 39, 18, 17, coreM);
      p.ellipse(39, 34, 13, 11, shade(c.main, 0.72)); p.ellipse(36, 30, 7, 5, shade(c.main, 1.0)); p.dither(54, 45, 13, 14, shade(c.main, 0.38), 2, 0);
      // 表面的星点/斑点
      for (let i = 0; i < 7; i++) { const x = 26 + (i * 11) % 37, y = 22 + (i * 7) % 34; p.px(x, y, i % 2 ? c.light : c.main); }
    }, '#100a17');
    /* 大眼 */
    b.part(function (p) {
      p.ellipse(44, 43, 12, 12, '#17121d'); p.ellipse(43, 42, 10, 11, '#f7f2e6'); p.ellipse(43, 43, 9, 9, light);
      p.ellipse(43, 43, 6, 6, main); p.ellipse(43, 44, 4, 4, dark); p.ellipse(42, 43, 2, 3, '#0d0a14');
      p.ellipse(40, 38, 2, 2, '#ffffff'); p.px(45, 45, c.glow); p.px(37, 40, shade(light, 0.75));
      p.line(34, 31, 53, 35, shade(c.dark, 0.55), 2); p.px(47, 34, c.glow);
    }, '#120b18');
    /* 小眼 */
    if (o.boss) {
      b.part(function (p) { p.ellipse(68, 29, 4, 4, '#17121d'); p.ellipse(67, 29, 2, 2, c.light); p.px(67, 29, '#ffffff'); }, '#140c1a');
      b.part(function (p) { p.ellipse(26, 29, 3, 3, '#17121d'); p.ellipse(25, 29, 1.5, 1.5, c.light); p.px(25, 29, '#ffffff'); }, '#140c1a');
      crown(b, 46, 19, c);
      flames(b, 78, 10, c, s);
    }
    // 口/触须根系
    b.part(function (p) { p.poly([[38, 56], [48, 55], [46, 60], [42, 59]], '#150f1c'); p.px(40, 59, '#fff'); p.px(44, 58, '#fff'); p.line(40, 61, 46, 61, glow, 1); }, '#140a18');
    b.part(function (p) { p.ellipse(14, 22, 4, 4, c.light); p.ellipse(13, 21, 2, 2, '#ffffff'); p.ellipse(82, 46, 3, 3, c.main); p.ellipse(81, 45, 1.5, 1.5, '#ffffff'); }, '#171026');
  }

  const DRAW = { beast: beast, wing: wing, dragon: dragon, spirit: spirit, undead: undead, warrior: warrior, mage: mage, treant: treant, golem: golem, orb: orb };

  P.monsterBody = function (e, kind, opts) {
    opts = opts || {};
    e = e || {};
    kind = DRAW[kind] ? kind : 'orb';
    const c = opts.color || { main: '#e07cff', dark: '#45205c', light: '#f7dcff', glow: '#e68aff' };
    const seed = P.hash(((e.name || '') + '|' + (e.el || '') + '|' + (e.glyph || '') + '|' + (opts.seed || '')));
    const key = 'mb|' + kind + '|' + (e.name || '') + '|' + (e.el || '') + '|' + (e.glyph || '') + '|' + (opts.boss ? 1 : 0) + '|' + (opts.elite ? 1 : 0) + '|' + c.main;
    return cached(key, function () {
      const b = new Builder(92, 90, OUT);
      const srx = kind === 'beast' || kind === 'dragon' ? 27 : kind === 'wing' ? 21 : kind === 'treant' ? 24 : 26;
      shadow(b, 46, 86, srx);
      aura(b, c, opts);
      DRAW[kind](b, e, c, seed, opts);
      if (kind !== 'orb' && kind !== 'dragon' && kind !== 'treant' && kind !== 'golem') motes(b, c, seed);
      return b.dataURL();
    });
  };
  P.monsterKinds = Object.keys(DRAW);
})();
