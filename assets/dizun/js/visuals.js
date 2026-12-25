/* 帝尊世界 · 参数化 SVG 角色与妖兽模型 */
(function () {
  'use strict';
  const DZ = window.DZ = window.DZ || {};
  const V = DZ.Visual = DZ.Visual || {};
  let uid = 0;

  const EL = {
    '金': { main: '#f3c96b', dark: '#7a5a22', light: '#fff1bc', glow: '#ffd76a' },
    '木': { main: '#76db8e', dark: '#235b39', light: '#d5ffd8', glow: '#7dffa8' },
    '水': { main: '#78c8ff', dark: '#234b7e', light: '#dcf3ff', glow: '#8ed6ff' },
    '火': { main: '#ff8054', dark: '#6f2118', light: '#ffe0a8', glow: '#ff8a3d' },
    '土': { main: '#d7a05f', dark: '#5b3d20', light: '#f2d8ae', glow: '#ffc06a' },
    '雷': { main: '#bd9cff', dark: '#3c2675', light: '#f0e2ff', glow: '#c2a2ff' },
    '风': { main: '#a4efd3', dark: '#225e59', light: '#e8fff8', glow: '#9dffe5' },
    '冰': { main: '#b9e9ff', dark: '#315d82', light: '#f0fbff', glow: '#c6f0ff' },
    '幻': { main: '#e7a2ff', dark: '#4f2c6b', light: '#f9e4ff', glow: '#e2a6ff' },
    '星': { main: '#8cb9ff', dark: '#28356f', light: '#e5ecff', glow: '#9cc7ff' },
    '虚': { main: '#b0a4ff', dark: '#302b66', light: '#ebe6ff', glow: '#b3a8ff' },
    '梦': { main: '#f4b6e9', dark: '#5d305c', light: '#ffe8fb', glow: '#ffb6ef' },
    '幽': { main: '#86c7bd', dark: '#1e4f4c', light: '#d4f6ee', glow: '#8ad8c9' },
    '阴': { main: '#a590c8', dark: '#352b4e', light: '#e2d8f4', glow: '#b59bd8' },
    '毒': { main: '#b8e45b', dark: '#3b4d1e', light: '#efffc8', glow: '#c7f06a' },
    '魔': { main: '#e07cff', dark: '#45205c', light: '#f7dcff', glow: '#e68aff' },
    '妖': { main: '#ffa8c9', dark: '#5f2c46', light: '#ffe1ed', glow: '#ffb3d1' },
    '仙': { main: '#fff0b8', dark: '#6c5b32', light: '#fffceb', glow: '#ffe6a6' },
    '光': { main: '#ffe7a0', dark: '#6d5a30', light: '#fff9e0', glow: '#ffedb3' },
    '暗': { main: '#ad8cff', dark: '#2c2155', light: '#e8ddff', glow: '#b391ff' }
  };
  const FALLBACK = EL['魔'];
  function colors(el) { return EL[el] || FALLBACK; }
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  function shade(hex, k) {
    const h = String(hex || '#555').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.max(0, Math.min(255, Math.round(r * k))); g = Math.max(0, Math.min(255, Math.round(g * k))); b = Math.max(0, Math.min(255, Math.round(b * k)));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function esc(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function stars(cx, cy, r, count, color, cls) {
    let out = '';
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2, rr = r * (0.72 + (i % 3) * 0.14);
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.58;
      out += '<circle class="' + (cls || 'mote') + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (1.2 + (i % 3) * 0.7) + '" fill="' + color + '"/>';
    }
    return out;
  }
  function skinData(id) {
    const all = (DZ.Data && DZ.Data.SKINS) || [];
    return (DZ.Data && DZ.Data.SKIN && DZ.Data.SKIN[id]) || all[0] || null;
  }

  /* ------------------------------------------------------------------ hero */
  V.heroSVG = function (skinOrId, opts) {
    opts = opts || {};
    const sk = typeof skinOrId === 'object' && skinOrId ? skinOrId : skinData(skinOrId);
    if (!sk) return '';
    const p = sk.palette || {};
    const u = ++uid;
    const robe = p.robe || '#1f5a4a', trim = p.trim || '#d8c48a', inner = p.inner || '#e8dcc0', sash = p.sash || '#8e3d35';
    const hair = p.hair || '#161a20', skin = p.skin || '#f2d5b6', aura = p.aura || '#5fd3b8', aura2 = p.aura2 || '#1b7f73', blade = p.blade || '#b8fff0', accent = p.accent || '#ffd98a';
    const fx = sk.fx || 'moss';
    let extra = '';
    if (fx === 'thunder') {
      extra = '<path class="hero-fx bolt b1" d="M42 64 30 98l16-7-9 32 24-42-17 8 10-25Z" fill="' + accent + '"/>' +
        '<path class="hero-fx bolt b2" d="M140 52l-8 30 13-6-8 34 19-40-13 6 7-24Z" fill="' + aura + '"/>' + stars(90, 110, 74, 6, aura);
    } else if (fx === 'flame') {
      extra = '<path class="hero-fx flame f1" d="M50 212c-12-20 4-30 4-48 14 13 12 25 8 36 7-7 10-14 12-25 16 17 10 34-2 45Z" fill="' + aura + '"/>' +
        '<path class="hero-fx flame f2" d="M128 210c-8-14 2-22 4-34 9 12 5 19 3 27 6-5 8-10 9-18 13 13 8 25-3 33Z" fill="' + accent + '"/>' + stars(90, 150, 70, 5, accent);
    } else if (fx === 'star') {
      extra = '<path class="hero-fx star s1" d="m42 86 4 12 12 4-12 4-4 12-4-12-12-4 12-4Z" fill="' + aura + '"/>' +
        '<path class="hero-fx star s2" d="m142 100 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="' + accent + '"/>' +
        '<circle class="hero-fx star-dot" cx="52" cy="140" r="3" fill="' + blade + '"/>' + stars(90, 110, 80, 8, aura);
    } else if (fx === 'shadow') {
      extra = '<path class="hero-fx wisp w1" d="M34 186c20-8 20-24 8-34 18 4 22 22 6 34-8 6-14 2-14 2Z" fill="' + aura2 + '" opacity=".8"/>' +
        '<path class="hero-fx wisp w2" d="M146 182c-20-8-20-22-8-32-18 4-22 22-6 34 8 6 14 2 14 2Z" fill="' + aura + '" opacity=".65"/>' + stars(90, 120, 76, 4, aura);
    } else if (fx === 'imperial') {
      extra = '<circle class="hero-fx halo" cx="90" cy="92" r="58" fill="none" stroke="' + accent + '" stroke-width="2" stroke-dasharray="4 10"/>' +
        '<circle class="hero-fx halo h2" cx="90" cy="92" r="68" fill="none" stroke="' + aura + '" stroke-width="1" stroke-dasharray="1 13"/>' +
        '<path class="hero-fx crest" d="M70 24l20-14 20 14-8 2-12-8-12 8Z" fill="' + accent + '"/>' + stars(90, 120, 78, 8, accent);
    } else if (fx === 'moon') {
      extra = '<path class="hero-fx moon" d="M148 52a22 22 0 1 0 8 38 18 18 0 1 1-8-38Z" fill="' + aura + '" opacity=".85"/>' + stars(90, 120, 78, 7, accent);
    } else {
      extra = stars(90, 126, 68, 5, accent);
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 240" class="hero-svg ' + esc(opts.cls || '') + '" data-skin="' + esc(sk.id) + '" role="img" aria-label="' + esc(sk.name || '修士') + '外观">' +
      '<defs>' +
      '<radialGradient id="hg' + u + '" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="' + aura + '" stop-opacity=".62"/><stop offset=".55" stop-color="' + aura2 + '" stop-opacity=".28"/><stop offset="1" stop-color="' + aura2 + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="hr' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + shade(robe, 1.22) + '"/><stop offset="1" stop-color="' + shade(robe, 0.62) + '"/></linearGradient>' +
      '<linearGradient id="hb' + u + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + shade(blade, 1.25) + '"/><stop offset="1" stop-color="' + shade(aura, 0.75) + '"/></linearGradient>' +
      '</defs>' +
      '<ellipse class="hero-shadow" cx="90" cy="228" rx="55" ry="9" fill="#000" opacity=".5"/>' +
      '<circle class="hero-aura" cx="90" cy="142" r="90" fill="url(#hg' + u + ')"/>' +
      '<circle class="hero-ring" cx="90" cy="176" r="52" fill="none" stroke="' + aura + '" stroke-opacity=".42" stroke-width="1.2" stroke-dasharray="3 9"/>' +
      '<g class="hero-cape"><path d="M62 104Q90 92 118 104L140 198Q114 216 90 216Q66 216 40 198Z" fill="' + shade(robe, 0.6) + '"/><path d="M66 112Q90 102 114 112L128 192" fill="none" stroke="' + shade(trim, 0.8) + '" stroke-width="1.2" opacity=".55"/></g>' +
      '<g class="hero-body">' +
      '<path class="robe-main" d="M72 102Q90 90 108 102L124 208Q92 222 56 208Z" fill="url(#hr' + u + ')"/>' +
      '<path class="robe-inner" d="M84 103L96 103L105 208L75 208Z" fill="' + inner + '" opacity=".94"/>' +
      '<path class="robe-trim" d="M72 102L90 147L108 102M82 145L104 145M64 192Q90 202 116 192" fill="none" stroke="' + trim + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path class="robe-sash" d="M68 154Q90 164 112 154L113 165Q90 175 67 165Z" fill="' + sash + '"/>' +
      '<path class="robe-sash-knot" d="M92 166q5 12 2 24M90 166q-5 12-2 24" fill="none" stroke="' + accent + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path class="sleeve left" d="M70 106Q44 138 48 176L66 172Q68 136 82 116Z" fill="' + shade(robe, 0.74) + '"/>' +
      '<path class="sleeve right" d="M110 106Q136 134 132 166L114 164Q114 134 100 116Z" fill="' + shade(robe, 0.74) + '"/>' +
      '<path d="M48 172L67 169L68 177L47 180Z" fill="' + trim + '"/><path d="M113 162L132 164L133 172L113 169Z" fill="' + trim + '"/>' +
      '<circle class="hand left" cx="58" cy="179" r="6" fill="' + skin + '"/><circle class="hand right" cx="124" cy="169" r="6" fill="' + skin + '"/>' +
      '<rect class="neck" x="84" y="72" width="12" height="16" rx="4" fill="' + shade(skin, 0.9) + '"/>' +
      '<circle class="head" cx="90" cy="56" r="18" fill="' + skin + '"/>' +
      '<path class="hair" d="M71 57Q72 35 90 33Q108 35 109 57Q101 44 90 45Q79 44 71 57Z" fill="' + hair + '"/>' +
      '<path class="hair-side" d="M72 56Q67 74 76 84Q74 68 78 59ZM108 56Q113 73 105 82Q108 68 103 59Z" fill="' + hair + '"/>' +
      '<circle class="topknot" cx="90" cy="29" r="7" fill="' + hair + '"/><path d="M82 27L98 27" stroke="' + accent + '" stroke-width="2" stroke-linecap="round"/>' +
      '<path class="face" d="M82 57q3 3 6 0M96 57q3 3 6 0M87 68q3 2 6 0" fill="none" stroke="' + shade(hair, 1.25) + '" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>' +
      '<path class="collar" d="M77 88L90 104L103 88" fill="none" stroke="' + trim + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '</g>' +
      '<g class="hero-sword">' +
      '<path class="scabbard" d="M126 167L149 228L141 231L119 172Z" fill="' + shade(robe, 0.45) + '"/>' +
      '<path class="blade" d="M129 155L156 228L145 224L123 161Z" fill="url(#hb' + u + ')" stroke="' + shade(blade, 1.32) + '" stroke-width="1.2"/>' +
      '<path class="blade-line" d="M132 162L150 222" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>' +
      '<path class="guard" d="M120 155L140 158L141 166L121 163Z" fill="' + accent + '"/>' +
      '<path class="hilt" d="M126 164L130 178" stroke="' + trim + '" stroke-width="4" stroke-linecap="round"/>' +
      '<circle class="pommel" cx="128" cy="166" r="3" fill="' + accent + '"/>' +
      '</g>' + extra +
      '</svg>';
  };

  /* ------------------------------------------------------------------ monsters */
  function creatureKind(e) {
    const text = (e.name || e.n || '') + ' ' + (e.trait || e.tr || '');
    if (/魂|鬼|幽|魄|魅|怨|煞/.test(text)) return 'spirit';
    if (/狼|虎|豹|狐|猿|鹏|鹰|凤|龙|兽|蛇|蛟|蟒|龟|鼠|蝎|蛛|蜂|蝶|鹿|熊|狮|鸟|鸦|犬|猫|枭|雕|骜|狸|貅|貔/.test(text)) return 'beast';
    if (/剑|刀|卫|将|兵|修|魔|仙|尊|王|傀|尸|僧|道|使|徒|客|者|人|神|帝|姬|君|子/.test(text)) return 'warrior';
    return 'elemental';
  }
  V.monsterKind = creatureKind;

  function sigil(e, c, x, y) {
    return '<g class="monster-sigil" transform="translate(' + x + ' ' + y + ')">' +
      '<circle r="15" fill="' + shade(c.dark, 0.7) + '" stroke="' + c.main + '" stroke-width="1.4" opacity=".94"/>' +
      '<circle r="11" fill="none" stroke="' + c.main + '" stroke-width="1" stroke-dasharray="2 3"/>' +
      '<text y="6" text-anchor="middle" font-size="16" font-family="STKaiti,KaiTi,serif" fill="' + c.light + '">' + esc(e.glyph || '妖') + '</text></g>';
  }
  function monsterAura(c, u, big) {
    return '<ellipse class="m-shadow" cx="110" cy="198" rx="' + (big ? 82 : 68) + '" ry="12" fill="#000" opacity=".52"/>' +
      '<circle class="m-aura" cx="110" cy="126" r="' + (big ? 100 : 86) + '" fill="url(#mg' + u + ')"/>' +
      '<circle class="m-ring" cx="110" cy="192" r="' + (big ? 74 : 60) + '" fill="none" stroke="' + c.main + '" stroke-opacity=".4" stroke-width="1.2" stroke-dasharray="4 9"/>';
  }
  function defs(c, u, mode) {
    return '<defs>' +
      '<radialGradient id="mg' + u + '" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="' + c.glow + '" stop-opacity=".38"/><stop offset=".58" stop-color="' + c.dark + '" stop-opacity=".32"/><stop offset="1" stop-color="' + c.dark + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="mb' + u + '" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="' + shade(c.main, 0.96) + '"/><stop offset="1" stop-color="' + c.dark + '"/></linearGradient>' +
      '<linearGradient id="mt' + u + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c.light + '"/><stop offset="1" stop-color="' + c.main + '"/></linearGradient>' +
      '</defs>';
  }
  function beastSvg(e, c, u, boss, seed) {
    const eye = c.light, horn = shade(c.light, 0.9), baseY = boss ? 190 : 194;
    return '<g class="beast-body">' +
      '<path class="m-tail" d="M165 126q32-22 24-50 18 24-12 58" fill="none" stroke="' + c.main + '" stroke-width="8" stroke-linecap="round"/>' +
      '<path class="m-leg back" d="M146 148l2 42-14 2 3-44Z" fill="' + shade(c.dark, 0.82) + '"/><path class="m-leg front" d="M76 148l2 44-14 1 3-45Z" fill="' + c.dark + '"/>' +
      '<ellipse class="m-torso" cx="112" cy="122" rx="61" ry="40" fill="url(#mb' + u + ')"/>' +
      '<ellipse class="m-belly" cx="112" cy="137" rx="40" ry="19" fill="' + c.main + '" opacity=".55"/>' +
      '<path class="m-spine" d="M86 86l9-17 11 16 12-21 11 20 13-13 5 19" fill="' + shade(c.main, 0.86) + '"/>' +
      '<g class="m-head">' +
      '<path class="m-horn l" d="M53 83Q37 56 43 38Q53 55 67 73Z" fill="' + horn + '"/><path class="m-horn r" d="M77 75Q89 46 108 39Q98 61 91 83Z" fill="' + horn + '"/>' +
      '<ellipse cx="70" cy="104" rx="34" ry="28" fill="url(#mb' + u + ')"/>' +
      '<path class="m-snout" d="M45 113q-18 3-18 15 10 8 29 4 18 4 27-4 0-13-17-15Z" fill="' + c.dark + '"/>' +
      '<path class="m-teeth" d="M39 124l5 9 5-8 7 9 6-9 7 8 5-9" fill="none" stroke="' + c.light + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle class="m-eye" cx="61" cy="98" r="5.5" fill="' + eye + '"/><circle class="m-eye" cx="83" cy="98" r="4.2" fill="' + eye + '"/>' +
      '<path class="m-brow" d="M50 91l15 2M77 93l14-4" stroke="' + shade(c.dark, 0.6) + '" stroke-width="3" stroke-linecap="round"/>' +
      '</g>' +
      (boss ? '<g class="m-crown"><path d="M55 70l5-19 10 11 9-18 9 18 10-11 6 21Z" fill="' + c.light + '" stroke="' + c.main + '" stroke-width="1.5"/>' + sigil(e, c, 110, 44) + '</g>' : sigil(e, c, 176, 74)) +
      '</g>';
  }
  function spiritSvg(e, c, u, boss, seed) {
    return '<g class="spirit-body">' +
      '<path class="m-veil" d="M76 82Q110 54 144 82L148 156Q137 180 110 202Q83 180 72 156Z" fill="url(#mb' + u + ')" opacity=".88"/>' +
      '<path class="m-wisp l" d="M74 146q-34 6-42 26 25-2 38-15M146 144q34 4 42 24-25-2-38-13" fill="none" stroke="' + c.main + '" stroke-width="5" stroke-linecap="round" opacity=".7"/>' +
      '<path class="m-wisp-tail" d="M110 184q-8 22-28 29 24 9 40-12 10 15 28 11-10-11-10-27" fill="' + c.main + '" opacity=".4"/>' +
      '<ellipse class="m-mask" cx="110" cy="104" rx="31" ry="36" fill="' + shade(c.light, 0.9) + '"/>' +
      '<path class="m-mask-shadow" d="M80 102q16-27 47-16 11 5 14 16-24-14-61 0Z" fill="' + c.dark + '" opacity=".45"/>' +
      '<path class="m-brow" d="M90 101q10-9 20 0M112 101q11-8 20 2" fill="none" stroke="' + c.dark + '" stroke-width="3" stroke-linecap="round"/>' +
      '<circle class="m-eye" cx="100" cy="109" r="4" fill="' + c.main + '"/><circle class="m-eye" cx="120" cy="109" r="4" fill="' + c.main + '"/>' +
      '<path class="m-mouth" d="M103 126q7-5 14 0-7 9-14 0Z" fill="' + c.dark + '"/>' +
      '<circle class="m-orb o1" cx="62" cy="126" r="9" fill="' + c.main + '" opacity=".8"/><circle class="m-orb o2" cx="158" cy="128" r="7" fill="' + c.glow + '" opacity=".8"/>' +
      '<circle class="m-orb o3" cx="142" cy="70" r="4" fill="' + c.light + '"/>' +
      (boss ? '<circle class="m-hallo" cx="110" cy="52" r="30" fill="none" stroke="' + c.light + '" stroke-width="2" stroke-dasharray="5 6"/>' + sigil(e, c, 110, 44) : sigil(e, c, 54, 60)) +
      '</g>';
  }
  function warriorSvg(e, c, u, boss, seed) {
    const armor = shade(c.main, 0.68), metal = c.light;
    return '<g class="warrior-body">' +
      '<path class="m-cape" d="M80 92Q110 76 142 94L164 178Q132 194 110 190Q88 194 56 180Z" fill="' + shade(c.dark, 0.72) + '"/>' +
      '<path class="m-skirt" d="M82 122L138 122L148 194L72 194Z" fill="' + c.dark + '"/>' +
      '<path class="m-leg" d="M88 162L82 199L100 199L103 168ZM120 162L127 199L145 197L138 166Z" fill="' + armor + '"/>' +
      '<path class="m-skirt-trim" d="M80 184L140 184M93 128L88 192M127 128L132 192" stroke="' + c.main + '" stroke-width="2" opacity=".65"/>' +
      '<path class="m-torso" d="M80 88Q110 72 140 88L134 140Q110 151 86 140Z" fill="url(#mb' + u + ')"/>' +
      '<ellipse class="m-pauldron l" cx="72" cy="94" rx="20" ry="13" fill="' + armor + '" stroke="' + c.main + '" stroke-width="1.5"/>' +
      '<ellipse class="m-pauldron r" cx="148" cy="94" rx="20" ry="13" fill="' + armor + '" stroke="' + c.main + '" stroke-width="1.5"/>' +
      '<rect class="m-head" x="92" y="48" width="36" height="40" rx="13" fill="' + armor + '"/>' +
      '<path class="m-helm" d="M90 58Q110 36 130 58L126 48Q110 26 94 48Z" fill="' + c.main + '"/>' +
      '<path class="m-eye-slit" d="M99 65L121 65L116 70L104 70Z" fill="' + c.light + '"/>' +
      '<path class="m-horn l" d="M92 48Q74 30 72 12Q88 24 102 42Z" fill="' + c.light + '"/><path class="m-horn r" d="M128 48Q146 30 148 12Q132 24 118 42Z" fill="' + c.light + '"/>' +
      '<path class="m-weapon" d="M160 48L172 56L142 184L128 188L132 172Z" fill="' + metal + '"/>' +
      '<path class="m-weapon-edge" d="M160 48L132 172" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/>' +
      '<path class="m-weapon-guard" d="M132 170L154 180" stroke="' + c.main + '" stroke-width="6" stroke-linecap="round"/>' +
      '<path class="m-belt" d="M84 136Q110 145 136 136L136 143Q110 152 84 143Z" fill="' + c.main + '"/>' +
      (boss ? '<path class="m-crown" d="M94 46l5-18 11 11 10-19 10 19 11-11 5 18Z" fill="' + c.light + '" stroke="' + c.main + '" stroke-width="1.2"/>' + sigil(e, c, 172, 80) : sigil(e, c, 64, 68)) +
      '</g>';
  }
  function elementalSvg(e, c, u, boss, seed) {
    return '<g class="elemental-body">' +
      '<g class="m-orbit"><ellipse cx="110" cy="118" rx="76" ry="24" fill="none" stroke="' + c.main + '" stroke-width="2" opacity=".55" transform="rotate(-18 110 118)"/><ellipse cx="110" cy="118" rx="66" ry="18" fill="none" stroke="' + c.light + '" stroke-width="1.2" opacity=".48" transform="rotate(27 110 118)"/></g>' +
      '<path class="m-tendril t1" d="M90 148q-32 16-22 42 16-9 22-23M130 148q32 16 22 42-16-9-22-23" fill="' + c.main + '" opacity=".55"/>' +
      '<path class="m-tendril t2" d="M104 158q-10 22-2 42 12-16 9-40M118 158q10 20 3 38-10-14-6-36" fill="' + c.dark + '"/>' +
      '<circle class="m-core" cx="110" cy="112" r="45" fill="url(#mb' + u + ')"/>' +
      '<circle class="m-core-glow" cx="110" cy="112" r="33" fill="url(#mt' + u + ')" opacity=".65"/>' +
      '<circle class="m-eye" cx="97" cy="110" r="6" fill="' + c.dark + '"/><circle class="m-eye" cx="123" cy="110" r="6" fill="' + c.dark + '"/>' +
      '<circle class="m-pupil" cx="97" cy="110" r="2.4" fill="' + c.light + '"/><circle class="m-pupil" cx="123" cy="110" r="2.4" fill="' + c.light + '"/>' +
      '<path class="m-shard" d="M110 48l10 20-10 24-10-24Z" fill="' + c.light + '"/><path class="m-shard" d="M48 120l22-8 18 14-24 8Z" fill="' + c.main + '"/>' +
      '<path class="m-shard" d="M172 116l-30-6-14 16 32 4Z" fill="' + c.main + '"/>' +
      '<path class="m-shard" d="M64 156l16-20 19 7-17 22Z" fill="' + shade(c.dark, 1.2) + '"/><path class="m-shard" d="M156 160l-16-20-19 7 17 22Z" fill="' + shade(c.dark, 1.2) + '"/>' +
      (boss ? '<circle class="m-hallo" cx="110" cy="110" r="70" fill="none" stroke="' + c.light + '" stroke-width="1.6" stroke-dasharray="8 10"/>' + sigil(e, c, 178, 54) : sigil(e, c, 174, 68)) +
      '</g>';
  }

  V.monsterSVG = function (e, opts) {
    opts = opts || {};
    e = e || { name: '妖灵', glyph: '妖', el: '妖' };
    const c = colors(e.el), u = ++uid, seed = hash(e.name || e.glyph || 'yao');
    const boss = !!(e.isBoss || e.worldboss || opts.boss);
    const kind = creatureKind(e);
    let body;
    if (kind === 'beast') body = beastSvg(e, c, u, boss, seed);
    else if (kind === 'spirit') body = spiritSvg(e, c, u, boss, seed);
    else if (kind === 'warrior') body = warriorSvg(e, c, u, boss, seed);
    else body = elementalSvg(e, c, u, boss, seed);
    // deterministic variation: a few motes around every model
    const motes = stars(110, 122, boss ? 92 : 78, 3 + (seed % 3), c.main, 'mote');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 216" class="monster-svg ' + kind + '-svg' + (boss ? ' boss-svg' : '') + (e.isElite ? ' elite-svg' : '') + ' el-' + esc(e.el || '妖') + ' ' + esc(opts.cls || '') + '" data-kind="' + kind + '" role="img" aria-label="' + esc(e.name || '妖灵') + '">' +
      defs(c, u) + monsterAura(c, u, boss) + motes + body +
      '</svg>';
  };

  V.monsterKindOf = creatureKind;
})();
