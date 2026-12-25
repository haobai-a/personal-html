/* 帝尊世界 · 像素画角色与妖兽精灵（Canvas 低分辨率绘制，邻近放大） */
(function () {
  'use strict';
  const DZ = window.DZ = window.DZ || {};
  const P = DZ.Pixel = DZ.Pixel || {};
  const cache = new Map();

  function hexToRgb(hex) {
    let h = String(hex || '#000').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    return '#' + ((1 << 24) + (Math.max(0, Math.min(255, Math.round(r))) << 16) + (Math.max(0, Math.min(255, Math.round(g))) << 8) + Math.max(0, Math.min(255, Math.round(b)))).toString(16).slice(1);
  }
  function shade(hex, k) {
    const c = hexToRgb(hex);
    return rgbToHex(c[0] * k, c[1] * k, c[2] * k);
  }
  function mix(a, b, t) {
    const x = hexToRgb(a), y = hexToRgb(b);
    return rgbToHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
  }
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  P.shade = shade; P.mix = mix; P.hash = hash;

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function Painter(ctx, w, h) {
    this.ctx = ctx; this.w = w; this.h = h;
    this.ctx.imageSmoothingEnabled = false;
  }
  Painter.prototype.px = function (x, y, color) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.ctx.fillStyle = color; this.ctx.fillRect(x, y, 1, 1);
  };
  Painter.prototype.rect = function (x, y, w, h, color) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (w <= 0 || h <= 0) return;
    if (x < 0) { w += x; x = 0; }
    if (y < 0) { h += y; y = 0; }
    if (x + w > this.w) w = this.w - x;
    if (y + h > this.h) h = this.h - y;
    if (w <= 0 || h <= 0) return;
    this.ctx.fillStyle = color; this.ctx.fillRect(x, y, w, h);
  };
  Painter.prototype.line = function (x0, y0, x1, y1, color, thick) {
    thick = Math.max(1, Math.round(thick || 1));
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, guard = 0, off = Math.floor(thick / 2);
    while (guard++ < 2000) {
      this.rect(x0 - off, y0 - off, thick, thick, color);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  };
  Painter.prototype.poly = function (pts, color) {
    if (!pts || pts.length < 3) return;
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length; i++) { minY = Math.min(minY, pts[i][1]); maxY = Math.max(maxY, pts[i][1]); }
    const y0 = Math.max(0, Math.floor(minY)), y1 = Math.min(this.h - 1, Math.ceil(maxY));
    for (let y = y0; y <= y1; y++) {
      const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
      xs.sort(function (a, b) { return a - b; });
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const xa = Math.max(0, Math.ceil(xs[i] - 0.5)), xb = Math.min(this.w - 1, Math.floor(xs[i + 1] - 0.5));
        if (xb >= xa) this.rect(xa, y, xb - xa + 1, 1, color);
      }
    }
  };
  Painter.prototype.ellipse = function (cx, cy, rx, ry, color) {
    const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(this.w - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(this.h - 1, Math.ceil(cy + ry));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) { this.ctx.fillStyle = color; this.ctx.fillRect(x, y, 1, 1); }
    }
  };
  Painter.prototype.dither = function (x, y, w, h, color, step, phase) {
    step = Math.max(2, step || 2); phase = phase || 0;
    for (let yy = Math.max(0, y); yy < Math.min(this.h, y + h); yy++)
      for (let xx = Math.max(0, x); xx < Math.min(this.w, x + w); xx++)
        if (((xx + yy + phase) % step + step) % step === 0) this.px(xx, yy, color);
  };
  P.Painter = Painter;

  function Builder(w, h, outline) {
    this.w = w; this.h = h;
    this.outline = outline || '#0b0c13';
    this.canvas = makeCanvas(w, h);
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
  }
  Builder.prototype.direct = function (fn) {
    const p = new Painter(this.ctx, this.w, this.h);
    fn(p);
    return p;
  };
  Builder.prototype.part = function (fn, outlineColor) {
    const w = this.w, h = this.h;
    const layer = makeCanvas(w, h), lctx = layer.getContext('2d');
    lctx.imageSmoothingEnabled = false;
    fn(new Painter(lctx, w, h));
    if (outlineColor === false) { this.ctx.drawImage(layer, 0, 0); return; }
    const color = hexToRgb(outlineColor || this.outline);
    const img = lctx.getImageData(0, 0, w, h), d = img.data;
    const mask = new Uint8Array(w * h); let any = false;
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 40) { mask[i] = 1; any = true; }
    if (!any) return;
    const oc = makeCanvas(w, h), octx = oc.getContext('2d');
    const oi = octx.createImageData(w, h), od = oi.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (mask[i]) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && xx < w && yy >= 0 && yy < h && mask[yy * w + xx]) { near = true; break; }
      }
      if (near) { const j = i * 4; od[j] = color[0]; od[j + 1] = color[1]; od[j + 2] = color[2]; od[j + 3] = 255; }
    }
    octx.putImageData(oi, 0, 0);
    this.ctx.drawImage(oc, 0, 0);
    this.ctx.drawImage(layer, 0, 0);
  };
  Builder.prototype.dataURL = function () { return this.canvas.toDataURL('image/png'); };
  P.Builder = Builder;

  function cached(key, make) {
    if (cache.has(key)) return cache.get(key);
    const v = make();
    if (cache.size > 260) { const k = cache.keys().next().value; cache.delete(k); }
    cache.set(key, v);
    return v;
  }

  function pixelRing(p, cx, cy, rx, ry, color, step, off) {
    step = step || 2; off = off || 0;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d <= 1 && d >= 0.72 && (((x + y + off) % step) + step) % step === 0) p.px(x, y, color);
      }
  }
  function pixelStar(p, x, y, color, size) {
    size = size || 1;
    if (size <= 1) { p.px(x, y, color); return; }
    p.px(x, y, color);
    for (let i = 1; i <= size; i++) { p.px(x + i, y, color); p.px(x - i, y, color); p.px(x, y + i, color); p.px(x, y - i, color); }
  }
  function pixelCrescent(p, cx, cy, r, color) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const o = dx * dx + dy * dy <= r * r;
      const ix = x + 0.5 - (cx + r * 0.42), iy = y + 0.5 - (cy - r * 0.18);
      const inner = ix * ix + iy * iy <= r * r * 0.86;
      if (o && !inner) p.px(x, y, color);
    }
  }
  P.pixelRing = pixelRing; P.pixelStar = pixelStar; P.pixelCrescent = pixelCrescent;

  /* ================================================================== hero */
  const HERO_STYLE = {
    moss: { hair: 'topknot', armor: false, longHair: false, prop: 'leaf', halo: 'motes', young: true },
    crimson: { hair: 'topknot', armor: false, longHair: false, prop: 'ember', halo: 'motes', young: true, ribbon: true },
    moon: { hair: 'long', armor: false, longHair: true, prop: 'lantern', halo: 'moon', young: true, hairLight: '#dbe5ff' },
    thunder: { hair: 'spiky', armor: true, longHair: false, prop: 'spark', halo: 'storm', crown: 'storm' },
    flame: { hair: 'spiky', armor: true, longHair: false, prop: 'flame', halo: 'flame', crown: 'flame' },
    star: { hair: 'long', armor: false, longHair: true, prop: 'star', halo: 'star', crown: 'star', hairLight: '#dce9ff' },
    shadow: { hair: 'hood', armor: false, longHair: false, prop: 'shadow', halo: 'shadow', hood: true },
    imperial: { hair: 'short', armor: true, longHair: false, prop: 'seal', halo: 'imperial', crown: 'imperial' }
  };
  const HERO_IRIS = { moss: '#3a8f73', crimson: '#c94d2f', moon: '#5a7fc4', thunder: '#c59cff', flame: '#ff9c3f', star: '#8ab1ff', shadow: '#c36bff', imperial: '#ffd06b' };

  function heroColors(sk) {
    const p = sk.palette || {};
    return {
      robe: p.robe || '#1f5a4a', trim: p.trim || '#d8c48a', inner: p.inner || '#e8dcc0', sash: p.sash || '#8e3d35',
      hair: p.hair || '#161a20', skin: p.skin || '#f2d5b6', aura: p.aura || '#5fd3b8', aura2: p.aura2 || '#1b7f73',
      blade: p.blade || '#b8fff0', accent: p.accent || '#ffd98a'
    };
  }

  function heroFXBack(b, st, c, fx) {
    if (st.halo === 'star') {
      b.direct(function (p) {
        pixelRing(p, 36, 22, 26, 17, c.aura, 2, 1);
        pixelRing(p, 36, 22, 21, 13, c.accent, 3, 2);
        pixelStar(p, 8, 16, c.accent, 2); pixelStar(p, 63, 12, c.aura, 1); pixelStar(p, 59, 48, c.accent, 1);
      });
    } else if (st.halo === 'imperial') {
      b.direct(function (p) {
        pixelRing(p, 36, 20, 28, 18, c.accent, 2, 0);
        pixelRing(p, 36, 20, 23, 14, c.aura, 3, 1);
        pixelStar(p, 7, 13, c.accent, 2); pixelStar(p, 64, 10, c.accent, 2);
        p.line(6, 30, 10, 27, c.aura, 1); p.line(66, 30, 62, 27, c.aura, 1);
      });
    } else if (st.halo === 'moon') {
      b.direct(function (p) { pixelCrescent(p, 55, 14, 8, c.aura); pixelStar(p, 63, 7, c.accent, 1); pixelStar(p, 9, 20, c.aura, 1); });
    } else if (st.halo === 'storm') {
      b.part(function (p) {
        p.poly([[5,16],[12,20],[8,27],[15,29],[7,45],[12,35],[6,32],[11,25],[4,22]], c.accent);
        p.poly([[65,12],[58,17],[63,23],[56,27],[63,43],[61,32],[67,29],[61,22],[69,19]], c.aura);
        p.line(8, 21, 9, 30, '#fff', 1); p.line(63, 17, 61, 27, '#fff', 1);
      }, '#22143c');
    } else if (st.halo === 'flame') {
      b.direct(function (p) {
        const f = [[3, 33, 7, 15, 8], [10, 30, 5, 11, 4], [80, 32, 7, 14, 6], [73, 30, 5, 10, 3]];
        for (let i = 0; i < f.length; i++) {
          const q = f[i]; const x = 87 - q[0], y = q[1], w = q[2], h = q[3], d = q[4];
          p.poly([[x, y + h], [x - w, y + h * 0.72], [x - w * 0.5, y + h * 0.45], [x - w * 0.2, y], [x + w * 0.2, y + h * 0.38], [x + w, y + h * 0.7], [x + w * 0.8, y + h]], c.aura2);
        }
        p.poly([[4, 52], [8, 40], [11, 47], [15, 35], [17, 50], [12, 55]], c.aura);
        p.poly([[57, 52], [61, 38], [65, 46], [68, 34], [72, 49], [67, 55]], c.aura);
        p.poly([[7, 51], [10, 42], [13, 50]], c.accent); p.poly([[60, 51], [64, 41], [67, 50]], c.accent);
        p.px(10, 39, '#fff3c4'); p.px(64, 38, '#fff3c4');
      });
    } else if (st.halo === 'shadow') {
      b.direct(function (p) {
        p.ellipse(9, 38, 7, 5, c.aura2); p.ellipse(63, 36, 6, 4, c.aura2); p.ellipse(17, 30, 4, 3, shade(c.aura2, 0.8));
        p.px(6, 36, c.aura); p.px(11, 40, c.aura); p.px(60, 34, c.aura); p.px(65, 37, c.aura); p.px(20, 24, c.aura); p.px(66, 53, c.aura);
      });
    } else {
      b.direct(function (p) {
        const spots = [[7, 18], [63, 22], [5, 46], [66, 55], [12, 10], [60, 8]];
        for (let i = 0; i < spots.length; i++) pixelStar(p, spots[i][0], spots[i][1], i % 2 ? c.accent : c.aura, i % 3 === 0 ? 1 : 0);
      });
    }
  }

  function heroCrown(b, type, c) {
    if (type === 'storm') {
      b.part(function (p) {
        p.poly([[26, 11], [46, 11], [46, 14], [26, 14]], c.trim);
        p.poly([[28, 11], [30, 2], [33, 9], [36, 0], [39, 9], [42, 2], [44, 11]], c.trim);
        p.rect(34, 7, 4, 2, c.accent); p.px(35, 7, '#fff9e6');
        p.poly([[15, 39], [13, 30], [19, 35], [24, 34], [20, 40]], c.aura);
        p.poly([[57, 39], [59, 30], [53, 35], [48, 34], [52, 40]], c.aura);
        p.line(29, 11, 31, 5, shade(c.trim, 1.25), 1); p.line(43, 11, 41, 5, shade(c.trim, 1.25), 1);
      }, '#1a1230');
    } else if (type === 'flame') {
      b.part(function (p) {
        p.rect(26, 10, 20, 3, c.trim);
        p.poly([[26, 10], [27, 3], [31, 7], [33, 0], [36, 6], [39, 1], [42, 8], [46, 3], [46, 10]], c.aura);
        p.poly([[29, 10], [30, 5], [33, 8], [35, 4], [37, 8], [40, 4], [43, 10]], c.accent);
        p.poly([[33, 9], [35, 6], [37, 9]], '#ffe9a6');
        p.px(35, 8, '#fffce8');
        p.rect(30, 11, 12, 1, shade(c.trim, 0.8));
      }, '#2b100a');
    } else if (type === 'imperial') {
      b.part(function (p) {
        p.poly([[23, 12], [25, 3], [29, 6], [31, 1], [34, 5], [36, 0], [38, 5], [41, 1], [43, 6], [47, 3], [49, 12]], c.trim);
        p.rect(25, 10, 22, 5, c.trim);
        p.rect(28, 11, 16, 2, shade(c.trim, 0.75));
        p.rect(35, 7, 2, 3, c.aura); p.px(35, 7, '#ffffff');
        p.poly([[21, 10], [16, 4], [24, 7], [26, 12]], c.accent);
        p.poly([[51, 10], [56, 4], [48, 7], [46, 12]], c.accent);
        p.line(27, 12, 45, 12, c.accent, 1);
        p.poly([[27, 15], [31, 15], [30, 21], [27, 19]], shade(c.accent, .85));
        p.poly([[45, 15], [41, 15], [42, 21], [45, 19]], shade(c.accent, .85));
      }, '#1c130c');
    } else if (type === 'star') {
      b.part(function (p) {
        p.rect(27, 10, 18, 2, c.trim);
        pixelStar(p, 50, 12, c.accent, 2); pixelStar(p, 19, 13, c.aura, 1);
        p.px(24, 11, c.aura); p.px(47, 10, c.accent);
      }, '#1a1528');
    }
  }

  function heroProp(b, fx, c) {
    if (fx === 'moon') {
      b.part(function (p) {
        p.line(9, 49, 9, 53, c.trim, 1);
        p.rect(5, 52, 9, 12, shade(c.trim, 0.62));
        p.rect(6, 54, 7, 8, c.aura2); p.rect(7, 55, 5, 6, c.aura);
        p.rect(8, 56, 3, 4, '#f4fbff'); p.px(8, 56, '#ffffff'); p.px(13, 59, c.accent);
        p.rect(4, 62, 11, 2, c.trim); p.px(9, 48, c.accent); p.px(9, 64, shade(c.trim, .5));
      }, '#1a222c');
    } else if (fx === 'star') {
      b.part(function (p) {
        p.ellipse(11, 52, 6, 6, shade(c.aura2, 0.9)); p.ellipse(11, 52, 4, 4, c.aura); p.ellipse(10, 51, 2, 2, c.light || '#eaf6ff');
        pixelStar(p, 11, 52, '#ffffff', 1); p.px(7, 57, c.accent); p.px(15, 46, c.accent); p.px(17, 55, c.aura);
      }, '#1a223a');
    } else if (fx === 'shadow') {
      b.part(function (p) {
        p.ellipse(11, 54, 6, 7, c.aura2); p.ellipse(10, 53, 4, 5, c.aura);
        p.rect(9, 52, 2, 2, c.accent); p.px(14, 48, c.aura); p.px(6, 59, c.aura); p.px(16, 58, c.accent);
        p.poly([[5, 61], [2, 66], [7, 63], [9, 68], [10, 62]], c.aura2);
      }, '#18122e');
    } else if (fx === 'leaf') {
      b.part(function (p) {
        p.poly([[13, 56], [9, 51], [7, 45], [12, 48], [16, 51], [15, 55]], c.aura);
        p.line(10, 55, 8, 47, c.trim, 1); p.px(12, 50, shade(c.aura, 1.4)); p.poly([[16, 58], [19, 54], [20, 58], [18, 61]], c.aura2);
        p.px(6, 43, c.accent); p.px(18, 49, c.accent);
      }, '#122a22');
    } else if (fx === 'ember' || fx === 'flame') {
      b.part(function (p) {
        const big = fx === 'flame';
        const cx = 11, cy = big ? 52 : 54, w = big ? 6 : 4, h = big ? 9 : 6;
        p.poly([[cx, cy - h], [cx + w, cy - 1], [cx + w - 2, cy + 4], [cx - w + 2, cy + 4], [cx - w, cy]], c.aura2);
        p.poly([[cx, cy - h + 3], [cx + w - 3, cy], [cx + 2, cy + 3], [cx - w + 3, cy + 1]], c.aura);
        p.poly([[cx, cy - h + 6], [cx + 2, cy + 1], [cx - 2, cy + 1]], c.accent);
        p.px(cx, cy, '#fff6d0'); p.px(cx + 7, cy - 6, c.accent); p.px(cx - 6, cy - 2, c.aura);
      }, '#2b120a');
    } else if (fx === 'spark') {
      b.part(function (p) {
        p.poly([[9, 46], [13, 49], [10, 54], [14, 55], [8, 64], [10, 56], [6, 54], [10, 50]], c.aura);
        p.poly([[11, 47], [12, 51], [10, 55], [9, 52]], c.accent); p.px(11, 50, '#ffffff'); p.px(16, 48, c.aura); p.px(5, 59, c.accent);
        p.ellipse(14, 60, 3, 3, c.aura2); p.px(14, 59, c.aura); p.px(13, 60, c.accent);
      }, '#1b1040');
    } else if (fx === 'seal') {
      b.part(function (p) {
        p.rect(6, 47, 9, 13, shade(c.trim, 0.6)); p.rect(7, 48, 7, 11, c.trim); p.rect(9, 50, 3, 7, shade(c.accent, 0.85));
        p.px(10, 51, '#fff8db'); p.px(10, 54, c.aura); p.px(10, 56, c.aura); p.poly([[12, 60], [17, 64], [14, 65]], c.sash);
        p.line(10, 45, 10, 47, c.accent, 1);
      }, '#24180c');
    }
  }

  function drawHeroBody(skin) {
    const fx = skin.fx || 'moss';
    const st = HERO_STYLE[fx] || HERO_STYLE.moss;
    const c = heroColors(skin);
    const b = new Builder(72, 96, '#0b0c13');
    b.direct(function (p) { p.ellipse(36, 92, 22, 3, 'rgba(0,0,0,.46)'); });
    heroFXBack(b, st, c, fx);

    /* 披风 */
    const cape = shade(c.robe, fx === 'shadow' ? 0.24 : fx === 'moon' ? 0.66 : fx === 'imperial' ? 0.58 : fx === 'star' ? 0.52 : 0.46);
    const capeHi = shade(c.robe, fx === 'shadow' ? 0.36 : fx === 'moon' ? 0.82 : fx === 'imperial' ? 0.76 : 0.64);
    b.part(function (p) {
      p.poly([[24, 32], [48, 32], [59, 74], [57, 82], [51, 78], [47, 86], [41, 81], [36, 88], [31, 83], [25, 86], [19, 81], [14, 80]], cape);
      p.poly([[20, 36], [52, 36], [57, 73], [51, 72], [46, 81], [41, 77], [36, 82], [31, 78], [26, 81], [20, 76], [16, 73]], capeHi);
      p.line(23, 42, 20, 71, shade(cape, 0.72), 2); p.line(29, 44, 28, 73, shade(cape, 0.78), 1);
      p.line(46, 42, 51, 73, shade(cape, 0.72), 2); p.line(40, 44, 41, 76, shade(cape, 0.78), 1);
      p.dither(26, 73, 22, 7, shade(cape, 0.62), 2, 0);
      p.line(16, 78, 21, 82, c.trim, 1); p.line(21, 82, 26, 78, c.trim, 1); p.line(46, 77, 51, 81, c.trim, 1); p.line(51, 81, 56, 76, c.trim, 1);
      p.px(22, 42, shade(cape, 1.35)); p.px(48, 44, shade(cape, 1.22));
    });

    /* 长发后摆 */
    if (st.longHair) {
      b.part(function (p) {
        p.poly([[24, 22], [20, 38], [16, 54], [12, 62], [16, 66], [22, 56], [27, 40], [29, 24]], c.hair);
        p.poly([[48, 22], [52, 38], [56, 54], [60, 62], [56, 66], [50, 56], [45, 40], [43, 24]], c.hair);
        p.line(19, 36, 15, 56, shade(c.hair, 1.45), 1); p.line(21, 32, 18, 48, shade(c.hair, 1.2), 1);
        p.line(53, 36, 57, 56, shade(c.hair, 1.35), 1); p.line(51, 32, 54, 48, shade(c.hair, 1.15), 1);
        p.px(14, 60, st.hairLight || c.accent); p.px(58, 60, st.hairLight || c.accent);
      });
    }

    /* 腿与靴 */
    b.part(function (p) {
      const leg = st.armor ? shade(c.robe, 0.35) : shade(c.inner, 0.55);
      p.poly([[27, 80], [33, 80], [33, 91], [25, 91]], leg);
      p.poly([[39, 80], [45, 80], [46, 91], [39, 91]], leg);
      const boot = st.armor ? shade(c.robe, 0.5) : '#2b2321';
      p.poly([[24, 86], [33, 86], [34, 93], [23, 93]], boot);
      p.poly([[39, 86], [47, 86], [48, 93], [39, 93]], boot);
      p.line(25, 87, 32, 87, c.trim, 1); p.line(40, 87, 46, 87, c.trim, 1);
      p.px(26, 89, shade(boot, 1.35)); p.px(41, 89, shade(boot, 1.35)); p.px(32, 91, shade(boot, 0.7));
    });

    /* 下摆 */
    b.part(function (p) {
      if (st.armor) {
        p.poly([[29, 52], [43, 52], [50, 82], [46, 88], [41, 84], [36, 90], [31, 84], [26, 88], [22, 82]], shade(c.robe, 0.5));
        p.poly([[32, 53], [40, 53], [43, 82], [36, 90], [29, 82]], c.inner);
        p.poly([[25, 54], [31, 54], [29, 82], [22, 82]], shade(c.robe, 0.7));
        p.poly([[41, 54], [47, 54], [50, 82], [43, 82]], shade(c.robe, 0.7));
        p.line(25, 55, 22, 81, c.trim, 2); p.line(31, 56, 29, 81, c.trim, 1);
        p.line(41, 56, 43, 81, c.trim, 1); p.line(47, 55, 50, 81, c.trim, 2);
        p.line(34, 61, 38, 61, c.trim, 1); p.rect(35, 68, 2, 4, c.accent);
        p.line(30, 84, 36, 89, c.trim, 1); p.line(36, 89, 42, 84, c.trim, 1);
        p.px(26, 74, shade(c.robe, 1.25)); p.px(47, 76, shade(c.robe, 0.9));
      } else {
        p.poly([[28, 52], [44, 52], [51, 84], [48, 89], [43, 86], [36, 91], [30, 87], [25, 90], [20, 84]], c.robe);
        p.poly([[32, 53], [40, 53], [43, 84], [36, 90], [29, 84]], c.inner);
        p.line(32, 54, 29, 84, c.trim, 1); p.line(40, 54, 43, 84, c.trim, 1);
        p.line(27, 57, 23, 83, shade(c.robe, 0.68), 2); p.line(44, 57, 48, 83, shade(c.robe, 0.68), 2);
        p.line(24, 60, 22, 80, shade(c.robe, 1.25), 1);
        p.line(21, 84, 25, 89, c.trim, 1); p.line(25, 89, 30, 87, c.trim, 1); p.line(43, 86, 48, 89, c.trim, 1); p.line(48, 89, 50, 84, c.trim, 1);
        p.rect(34, 73, 2, 2, c.trim); p.px(35, 76, shade(c.trim, 0.6));
        p.dither(26, 77, 9, 8, shade(c.robe, 0.72), 2, 1);
      }
    });

    /* 上衣 */
    b.part(function (p) {
      if (st.armor) {
        p.poly([[24, 33], [48, 33], [45, 54], [27, 54]], shade(c.robe, 0.45));
        p.poly([[30, 34], [42, 34], [40, 47], [36, 52], [32, 47]], c.inner);
        p.poly([[25, 35], [31, 36], [32, 51], [27, 53]], shade(c.robe, 0.7));
        p.poly([[47, 35], [41, 36], [40, 51], [45, 53]], shade(c.robe, 0.7));
        p.line(28, 37, 32, 38, c.trim, 1); p.line(44, 37, 40, 38, c.trim, 1);
        p.rect(34, 41, 4, 4, c.accent); p.px(35, 42, shade(c.accent, 1.5)); p.px(38, 44, c.aura);
        p.line(30, 34, 36, 47, c.trim, 1); p.line(42, 34, 36, 47, c.trim, 1);
      } else {
        p.poly([[24, 33], [48, 33], [45, 54], [27, 54]], c.robe);
        p.poly([[30, 34], [42, 34], [40, 47], [36, 52], [32, 47]], c.inner);
        p.poly([[41, 35], [48, 34], [45, 53], [39, 48]], shade(c.robe, 0.78));
        p.line(25, 36, 28, 50, shade(c.robe, 1.25), 1);
        p.line(29, 35, 36, 48, c.trim, 2); p.line(43, 35, 36, 48, c.trim, 2);
        p.line(33, 39, 39, 39, shade(c.inner, 0.8), 1);
      }
      p.rect(26, 51, 20, 4, c.sash); p.rect(33, 51, 6, 5, shade(c.sash, 0.75));
      p.line(27, 52, 45, 52, shade(c.sash, 1.25), 1); p.line(27, 54, 45, 54, shade(c.sash, 0.6), 1);
    });

    /* 袖子与手 */
    b.part(function (p) {
      const sleeve = shade(c.robe, st.armor ? 0.55 : 0.8);
      const sleeveLight = shade(c.robe, st.armor ? 0.75 : 0.95);
      const sleeveDark = shade(c.robe, st.armor ? 0.4 : 0.65);
      p.poly([[24, 34], [17, 39], [11, 58], [14, 64], [20, 66], [26, 48], [28, 38]], sleeve);
      p.poly([[23, 35], [19, 41], [14, 56], [17, 61], [21, 62], [25, 47], [26, 39]], sleeveLight);
      p.poly([[12, 55], [15, 60], [14, 64], [20, 66], [21, 63], [17, 59]], sleeveDark);
      p.poly([[11, 58], [20, 62], [20, 65], [11, 61]], c.trim);
      p.poly([[11, 61], [20, 65], [20, 66], [12, 63]], shade(c.trim, 0.6));
      if (st.armor) p.rect(13, 51, 7, 3, c.trim);
      p.rect(19, 62, 4, 4, c.skin); p.rect(19, 65, 4, 1, shade(c.skin, 0.75)); p.px(22, 63, shade(c.skin, 0.8));
      p.poly([[48, 34], [55, 39], [60, 57], [56, 63], [50, 65], [45, 48], [44, 38]], sleeve);
      p.poly([[47, 35], [51, 41], [56, 55], [53, 60], [49, 61], [45, 47], [44, 39]], sleeveLight);
      p.poly([[55, 54], [58, 57], [60, 57], [56, 63], [50, 65], [50, 62], [54, 59]], sleeveDark);
      p.poly([[50, 62], [59, 57], [59, 60], [51, 65]], c.trim);
      p.poly([[50, 64], [59, 60], [59, 61], [50, 66]], shade(c.trim, 0.6));
      if (st.armor) p.rect(52, 51, 7, 3, c.trim);
      p.rect(47, 64, 4, 4, c.skin); p.rect(47, 67, 4, 1, shade(c.skin, 0.75)); p.px(47, 65, shade(c.skin, 0.8));
    });

    /* 腰带垂绦 */
    b.part(function (p) {
      p.poly([[33, 54], [38, 54], [40, 67], [36, 63], [32, 68]], shade(c.sash, 0.85));
      p.line(35, 56, 36, 64, c.accent, 1); p.rect(37, 57, 1, 4, c.trim);
    });

    /* 肩甲 */
    if (st.armor) {
      b.part(function (p) {
        p.poly([[17, 40], [18, 34], [24, 32], [29, 34], [30, 40], [25, 42], [20, 42]], shade(c.robe, 0.8));
        p.line(19, 35, 27, 34, c.trim, 1); p.px(21, 36, shade(c.robe, 1.3));
        p.poly([[55, 40], [54, 34], [48, 32], [43, 34], [42, 40], [47, 42], [52, 42]], shade(c.robe, 0.8));
        p.line(53, 35, 45, 34, c.trim, 1); p.px(51, 36, shade(c.robe, 1.3));
        if (fx === 'thunder') { p.poly([[18, 35], [14, 27], [22, 34]], c.aura); p.poly([[54, 35], [58, 27], [50, 34]], c.aura); }
        if (fx === 'flame') { p.poly([[18, 34], [15, 27], [22, 33]], c.aura); p.poly([[54, 34], [57, 27], [50, 33]], c.aura); }
        if (fx === 'imperial') { p.poly([[19, 34], [15, 28], [22, 33]], c.accent); p.poly([[53, 34], [57, 28], [50, 33]], c.accent); }
      });
    }

    /* 头部 */
    const skinCol = fx === 'shadow' ? shade(c.skin, 0.68) : c.skin;
    const iris = HERO_IRIS[fx] || '#3d3d4a';
    b.part(function (p) {
      p.rect(34, 31, 4, 4, shade(skinCol, 0.82));
      p.ellipse(36, 22, 11, 10, skinCol);
      p.rect(43, 20, 2, 8, shade(skinCol, 0.86)); p.poly([[42, 28], [46, 24], [44, 31]], shade(skinCol, 0.8));
      const eyeBase = fx === 'shadow' ? '#090912' : '#1c1724';
      p.rect(29, 21, 3, 4, eyeBase); p.rect(40, 21, 3, 4, eyeBase);
      if (fx === 'shadow') {
        p.rect(30, 22, 1, 2, iris); p.rect(41, 22, 1, 2, iris); p.px(30, 22, '#ffffff'); p.px(41, 22, '#ffffff');
        p.px(30, 23, shade(iris, 1.3)); p.px(41, 23, shade(iris, 1.3));
      } else {
        p.rect(30, 22, 1, 2, iris); p.rect(41, 22, 1, 2, iris); p.px(29, 21, '#ffffff'); p.px(40, 21, '#ffffff');
      }
      const fierce = ['thunder', 'flame', 'shadow', 'imperial'].indexOf(fx) >= 0;
      if (fierce) { p.line(28, 18, 32, 19, shade(c.hair, 0.75), 1); p.line(44, 18, 40, 19, shade(c.hair, 0.75), 1); }
      else { p.line(29, 18, 32, 18, shade(c.hair, 0.8), 1); p.line(40, 18, 43, 18, shade(c.hair, 0.8), 1); }
      p.px(36, 26, shade(skinCol, 0.72)); p.line(35, 28, 37, 28, shade(skinCol, 0.5), 1);
      if (st.young) { p.px(27, 26, '#d98f85'); p.px(44, 26, '#d98f85'); }
    });

    if (fx === 'shadow') {
      /* 兜帽与面罩 */
      b.part(function (p) {
        p.poly([[21, 32], [22, 20], [27, 11], [34, 6], [38, 6], [45, 11], [50, 20], [51, 32], [47, 38], [45, 30], [44, 22], [40, 15], [36, 12], [32, 15], [28, 22], [27, 30], [25, 38]], shade(c.robe, 0.65));
        p.poly([[19, 34], [17, 42], [18, 52], [22, 48], [24, 36]], shade(c.robe, 0.55));
        p.poly([[53, 34], [55, 42], [54, 52], [50, 48], [48, 36]], shade(c.robe, 0.55));
        p.line(27, 12, 36, 7, c.aura, 1); p.line(45, 12, 36, 7, c.aura, 1);
        p.line(22, 22, 23, 32, shade(c.aura2, 1.25), 1);
      });
      b.part(function (p) {
        p.poly([[29, 26], [43, 26], [42, 31], [36, 33], [30, 31]], shade(c.inner, 0.72));
        p.line(31, 28, 41, 28, c.trim, 1); p.px(36, 27, c.aura); p.px(37, 27, c.aura);
        p.line(33, 31, 36, 32, shade(c.inner, 1.3), 1);
      });
    } else {
      b.part(function (p) {
        p.poly([[23, 24], [23, 16], [27, 10], [32, 7], [39, 7], [45, 10], [49, 16], [49, 24], [45, 18], [41, 15], [36, 14], [31, 16], [27, 21], [26, 28]], c.hair);
        p.poly([[22, 20], [26, 20], [25, 34], [22, 40], [20, 35], [21, 27]], c.hair);
        p.poly([[46, 20], [50, 20], [51, 27], [49, 35], [46, 40], [44, 34], [45, 26]], c.hair);
        p.line(28, 12, 41, 9, shade(c.hair, 1.55), 1); p.line(31, 15, 43, 13, shade(c.hair, 1.3), 1);
        p.line(24, 23, 24, 32, shade(c.hair, 1.35), 1); p.line(47, 22, 47, 30, shade(c.hair, 1.2), 1);
        p.px(33, 17, c.hair); p.px(39, 17, c.hair); p.px(35, 19, shade(c.hair, 0.8));
      });
      if (st.hair === 'topknot') {
        b.part(function (p) {
          p.ellipse(36, 8, 4, 4, c.hair); p.line(32, 8, 40, 8, c.trim, 1); p.px(36, 4, c.accent); p.px(37, 10, c.trim);
          p.poly([[40, 9], [46, 12], [45, 17], [41, 12]], shade(c.sash, 0.9)); p.px(44, 10, c.accent);
        });
      } else if (st.hair === 'spiky') {
        b.part(function (p) {
          p.poly([[23, 15], [20, 8], [27, 10], [28, 5], [34, 8], [38, 2], [42, 8], [48, 6], [48, 13], [51, 18], [47, 20], [40, 14], [32, 14], [26, 20]], c.hair);
          p.line(27, 9, 33, 7, shade(c.hair, 1.4), 1); p.line(40, 6, 45, 11, shade(c.hair, 1.25), 1);
        });
      }
      if (st.longHair) {
        b.part(function (p) {
          p.poly([[22, 20], [26, 22], [25, 38], [22, 52], [18, 58], [16, 50], [19, 36], [21, 26]], c.hair);
          p.line(21, 26, 18, 50, shade(c.hair, 1.35), 1);
          p.poly([[46, 20], [50, 22], [52, 26], [54, 36], [57, 50], [55, 58], [51, 52], [48, 38], [46, 24]], c.hair);
          p.line(50, 26, 53, 50, shade(c.hair, 1.25), 1);
          p.px(17, 55, st.hairLight || c.accent); p.px(55, 55, st.hairLight || c.accent);
        });
        if (fx === 'moon') {
          b.part(function (p) {
            p.poly([[50, 11], [53, 14], [51, 17], [54, 20], [49, 19], [48, 15], [50, 14]], c.aura);
            p.px(51, 13, '#ffffff');
          }, '#1a223a');
        } else if (fx === 'star') {
          b.part(function (p) {
            pixelStar(p, 52, 13, c.accent, 2); p.rect(46, 17, 2, 2, c.aura); p.px(56, 19, c.light || '#ffffff');
          }, '#1a223a');
        }
      }
    }
    if (st.crown) heroCrown(b, st.crown, c);

    /* 悬浮法器/灵物 */
    heroProp(b, fx, c);

    /* 浮游光点 */
    b.direct(function (p) {
      const hp = [[6, 19, c.aura], [65, 26, c.accent], [4, 67, c.aura], [68, 61, c.accent], [12, 9, c.aura], [62, 43, c.aura], [3, 43, c.accent]];
      hp.forEach(function (s, i) { if (i % 3 === 0) pixelStar(p, s[0], s[1], s[2], 1); else p.px(s[0], s[1], s[2]); });
    });

    return b.dataURL();
  }

  P.heroBody = function (skin) {
    const id = (skin && skin.id) || 'green';
    return cached('hb|' + id + '|' + ((skin && skin.fx) || ''), function () { return drawHeroBody(skin); });
  };

  function drawSword(blade, accent) {
    const b = new Builder(30, 40, '#08080e');
    b.part(function (p) {
      const dark = shade(blade, 0.56), light = shade(blade, 1.42);
      p.poly([[15, 14], [20, 15], [28, 33], [26, 37], [21, 32], [15, 21]], blade);
      p.rect(17, 17, 1, 12, light); p.line(18, 18, 26, 33, '#ffffff', 1);
      p.line(16, 22, 22, 34, dark, 1); p.px(26, 36, light); p.px(27, 33, '#ffffff');
    });
    b.part(function (p) {
      p.poly([[11, 5], [15, 4], [17, 12], [13, 14]], shade(accent, 0.58));
      p.line(13, 6, 14, 10, accent, 1);
      p.poly([[10, 11], [20, 12], [23, 16], [21, 17], [10, 14]], accent);
      p.px(16, 14, '#ffffff'); p.px(14, 12, shade(accent, 1.4));
      p.rect(10, 2, 4, 4, accent); p.px(11, 2, shade(accent, 1.5)); p.px(13, 4, shade(accent, 0.75));
    });
    return b.dataURL();
  }
  P.heroSword = function (weapon, accent) {
    const col = (weapon && weapon.color) || '#b8fff0';
    return cached('sw|' + col + '|' + accent, function () { return drawSword(col, accent || '#ffd98a'); });
  };

  P._cache = cache;
})();
