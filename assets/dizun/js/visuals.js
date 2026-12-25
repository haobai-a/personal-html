/* 帝尊世界 · 像素角色与妖兽模型（Canvas 低分辨率点阵嵌入外层 SVG） */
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
    '暗': { main: '#ad8cff', dark: '#2c2155', light: '#e8ddff', glow: '#b391ff' },
    '五行': { main: '#ffe7a0', dark: '#5b3d20', light: '#fff9e0', glow: '#ffedb3' },
    '音': { main: '#ffd6f2', dark: '#5a3653', light: '#fff0fb', glow: '#ffc6ef' }
  };
  const FALLBACK = EL['魔'];
  function colors(el) { return EL[el] || FALLBACK; }
  function esc(v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function skinData(id) {
    const all = (DZ.Data && DZ.Data.SKINS) || [];
    return (DZ.Data && DZ.Data.SKIN && DZ.Data.SKIN[id]) || all[0] || null;
  }

  /* 当前装备的短剑外观：色随品阶，形态统一为短剑 */
  V.weaponMeta = function (weapon) {
    const D = DZ.Data || {};
    let it = weapon;
    if (typeof it === 'string') it = (D.ITEMS || []).find(x => x.id === it) || null;
    if (it && it.item) it = it.item;
    const rarity = (it && it.rarity) || 'ling';
    const rar = (D.RARITY && D.RARITY[rarity]) || (D.RARITIES && D.RARITIES[1]) || { color: '#b8fff0', name: '灵品' };
    const prefix = D.RARITY_PREFIX && D.RARITY_PREFIX[rarity];
    return {
      id: (it && it.id) || 'qi',
      rarity: rarity,
      name: (it && it.name) || (prefix ? prefix + '·短剑' : '青锋短剑'),
      color: rar.color || '#b8fff0',
      rarityName: rar.name || '灵品'
    };
  };

  /* 十类像素妖兽：按名称/特征归类，仅在名称无明确身份时参考属性 */
  function creatureKind(e) {
    const n = (e && (e.name || e.n)) || '';
    const tr = (e && (e.trait || e.tr)) || '';
    if (/章鱼|触须|触手|之眼|魔眼|眼球|墨鱼|蛸/.test(n)) return 'orb';
    if (/龙|蛟|蟒|螭|虬|鲲/.test(n)) return 'dragon';
    if (/竹|树|藤|花|草|菩提|桃|柳|森|榕|木灵|木妖|木魅/.test(n)) return 'treant';
    if (/巨人|巨像|石像|傀儡|傀|土偶|山岳|巨石|金石|机关/.test(n + ' ' + tr)) return 'golem';
    if (/鹤|鸦|蝶|蜂|鸟|蝠|鹰|雕|凤|鹏|蛾|蚊|羽|翼/.test(n)) return 'wing';
    if (/尸|骷髅|骨|僵|骸/.test(n)) return 'undead';
    if (/狼|虎|豹|狐|犬|兽|鼠|狮|熊|鹿|猿|蛇|蝎|蛛|龟|貅|貔|犀|虫|蚁|蛙|鱼|鲨|牛|蜥|魈|貘|鲸|鳄/.test(n)) return 'beast';
    if (/太虚剑灵|青锋剑灵|剑灵|魔灵|塔灵|书灵/.test(n)) return 'spirit';
    if (/道主|道|法|巫|术|僧|禅|真人|仙吏|仙官|仙主|仙童|星神|雪神|老祖|天君|之主|行者/.test(n)) return 'mage';
    if (/魂灯|游魂|怨灵|阴差|阴灯|幽魂|残魂|魂|鬼|魄|魅/.test(n)) return 'spirit';
    if (/将|卫|使|侍|客|尊|帝|君|王|骑士|剑客|守冢人|魔|兵|人|差|奴/.test(n)) return 'warrior';
    return 'spirit';
  }
  V.monsterKind = creatureKind;
  V.monsterKindOf = creatureKind;

  /* 英雄：像素立绘主体 + 随装备品阶变色的像素短剑；保留 battle.js 的 .hero-sword 旋转轴 (120,169) */
  V.heroSVG = function (skinOrId, opts) {
    opts = opts || {};
    const sk = typeof skinOrId === 'object' && skinOrId ? skinOrId : skinData(skinOrId);
    if (!sk) return '';
    const p = sk.palette || {};
    const u = ++uid;
    const aura = p.aura || '#5fd3b8', aura2 = p.aura2 || '#1b7f73', blade = p.blade || '#b8fff0', accent = p.accent || '#ffd98a';
    const weapon = V.weaponMeta ? V.weaponMeta(opts.weapon) : { color: blade, name: '青锋短剑', rarityName: '灵品' };
    const bladeCol = weapon.color || blade;
    const P = DZ.Pixel;
    let body = '', sword = '';
    if (P && P.heroBody) body = P.heroBody(sk);
    if (P && P.heroSword) sword = P.heroSword({ color: bladeCol, rarity: weapon.rarity }, accent);
    return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 180 240" class="hero-svg ' + esc(opts.cls || '') + '" data-skin="' + esc(sk.id) + '" data-weapon="' + esc(weapon.rarity) + '" role="img" aria-label="' + esc(sk.name || '修士') + '外观">' +
      '<defs><radialGradient id="hg' + u + '" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="' + aura + '" stop-opacity=".62"/><stop offset=".55" stop-color="' + aura2 + '" stop-opacity=".28"/><stop offset="1" stop-color="' + aura2 + '" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse class="hero-shadow" cx="90" cy="228" rx="42" ry="6" fill="#000" opacity=".42"/>' +
      '<circle class="hero-aura" cx="90" cy="138" r="86" fill="url(#hg' + u + ')"/>' +
      '<circle class="hero-ring" cx="90" cy="198" r="42" fill="none" stroke="' + aura + '" stroke-opacity=".42" stroke-width="1.3" stroke-dasharray="4 8"/>' +
      (body ? '<image class="pixel-body hero-body" x="0" y="0" width="180" height="240" preserveAspectRatio="xMidYMid meet" href="' + body + '" xlink:href="' + body + '"/>' : '') +
      (sword ? '<g class="hero-sword" data-blade="' + esc(bladeCol) + '"><image class="pixel-sword" x="82.5" y="136.5" width="75" height="100" preserveAspectRatio="xMidYMid meet" href="' + sword + '" xlink:href="' + sword + '"/></g>' : '') +
      '</svg>';
  };

  /* 妖兽：像素点阵 Canvas 生成，外层保留光环/阵法、data-kind 与 boss/elite/元素类 */
  V.monsterSVG = function (e, opts) {
    opts = opts || {};
    e = e || {};
    const kind = creatureKind(e);
    const c = colors(e.el || '妖');
    const u = ++uid;
    const boss = !!(e.isBoss || e.worldboss || opts.boss);
    const elite = !!(e.isElite || opts.elite);
    const name = e.name || e.n || '妖灵';
    const glyph = e.glyph || e.g || '妖';
    const trait = e.trait || e.tr || '';
    const P = DZ.Pixel;
    const pe = { name: name, glyph: glyph, trait: trait, el: e.el || '妖', n: e.n, g: e.g, isBoss: e.isBoss, isElite: e.isElite, worldboss: e.worldboss, monster: true };
    const body = (P && P.monsterBody) ? P.monsterBody(pe, kind, { boss: boss, elite: elite, color: c, seed: trait }) : '';
    const fallback = body ? '' : '<circle cx="110" cy="112" r="46" fill="' + c.dark + '" stroke="' + c.main + '" stroke-width="2"/><text x="110" y="128" text-anchor="middle" font-size="32" font-family="STKaiti,KaiTi,serif" fill="' + c.light + '">' + esc(glyph) + '</text>';
    return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 220 216" class="monster-svg ' + kind + '-svg' + (boss ? ' boss-svg' : '') + (elite ? ' elite-svg' : '') + ' el-' + esc(e.el || '妖') + ' ' + esc(opts.cls || '') + '" data-kind="' + kind + '" data-el="' + esc(e.el || '妖') + '" role="img" aria-label="' + esc(name) + '">' +
      '<defs><radialGradient id="mg' + u + '" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="' + c.glow + '" stop-opacity=".38"/><stop offset=".58" stop-color="' + c.dark + '" stop-opacity=".32"/><stop offset="1" stop-color="' + c.dark + '" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse class="m-shadow" cx="110" cy="198" rx="' + (boss ? 82 : 68) + '" ry="12" fill="#000" opacity=".52"/>' +
      '<circle class="m-aura" cx="110" cy="126" r="' + (boss ? 100 : 86) + '" fill="url(#mg' + u + ')"/>' +
      '<circle class="m-ring" cx="110" cy="192" r="' + (boss ? 74 : 60) + '" fill="none" stroke="' + c.main + '" stroke-opacity=".4" stroke-width="1.2" stroke-dasharray="4 9"/>' +
      (body ? '<image class="pixel-body monster-body" x="0" y="0" width="220" height="216" preserveAspectRatio="xMidYMid meet" href="' + body + '" xlink:href="' + body + '"/>' : fallback) +
      '</svg>';
  };
})();
