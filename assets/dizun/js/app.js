/* 帝尊世界 · 界面与交互 */
(function () {
  'use strict';
  const DZ = window.DZ, D = DZ.Data, E = DZ.Engine, V = DZ.Visual || {};
  const App = DZ.App = DZ.App || {};
  const KEY = 'dizun_save_v1';
  let S = null;
  const UI = { tab: 'home', seg: { path: 'daily', market: 'shop' }, layer: null, modal: null, intro: null, introSkin: null, busy: false };
  let tickTimer = null, lastTickAt = Date.now(), audioCtx = null, lastSaveAt = 0;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ------------------------------------------------------------------ format helpers */
  function esc(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function fmt(n) {
    n = Number(n) || 0;
    const neg = n < 0; n = Math.abs(n);
    let out;
    if (n >= 1e8) out = (n / 1e8).toFixed(n >= 1e10 ? 1 : 2).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1') + '亿';
    else if (n >= 1e4) out = (n / 1e4).toFixed(n >= 1e6 ? 1 : 2).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1') + '万';
    else if (Math.abs(n - Math.round(n)) < 0.05) out = String(Math.round(n));
    else out = n < 10 ? n.toFixed(1) : String(Math.round(n));
    return (neg ? '-' : '') + out;
  }
  function fmtInt(n) { return fmt(Math.floor(Number(n) || 0)); }
  function pct(n) { return Math.max(0, Math.min(100, Math.round(n * 1000) / 10)); }
  function signed(n) { return (n > 0 ? '+' : '') + fmt(n); }
  function nd() { return Date.now(); }

  /* ------------------------------------------------------------------ icons */
  const ICONS = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9h13v-9"/><path d="M10 19v-5h4v5"/>',
    adventure: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    cultivate: '<path d="M12 20c-4 0-7-2.5-7-6 2.8 0 5 1 7 3 2-2 4.2-3 7-3 0 3.5-3 6-7 6Z"/><path d="M12 17c0-4 0-7 0-12"/><path d="M12 9c-2.5 0-4-1.2-4.5-3.5C10 5.5 11.5 7 12 9Z"/><path d="M12 11c2.5 0 4-1.2 4.5-3.5C14 7.5 12.5 9 12 11Z"/>',
    path: '<path d="M6 4h11a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2V4Z"/><path d="M6 16h13"/><path d="M9.5 8h6M9.5 11h6"/>',
    market: '<path d="M4 9h16l-1.5 11h-13z"/><path d="M8 9V7a4 4 0 0 1 8 0v2"/><path d="M9.5 13h5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21h-4v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1L3.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H2v-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L3.2 7 6 4.2l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5V3h4v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1L18.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.1v4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    bag: '<path d="M7 8h10l1.5 12h-13L7 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    pet: '<path d="M5 13c0-4 3-7 7-7s7 3 7 7-3 6-7 6-7-2-7-6Z"/><path d="M8 5 6.5 2.5M16 5l1.5-2.5"/><path d="M9.5 12h.01M14.5 12h.01M10.5 15c1 .7 2 .7 3 0"/>',
    pill: '<circle cx="12" cy="12" r="7"/><path d="M8.5 8.5c2-2 5-2 7 0"/><path d="M9 14.5c1.5 1.5 4.5 1.5 6 0"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M9 9h6v6H9z"/>',
    ingot: '<path d="M4 9.5 7.5 16h9L20 9.5l-4-2.5H8L4 9.5Z"/><path d="M8 7c1.5-2 6.5-2 8 0"/><path d="M9.5 12.5h5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    gift: '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M4 13h16M12 9v11"/><path d="M12 9c-2-3-5-4-6-2s2 3 6 2Zm0 0c2-3 5-4 6-2s-2 3-6 2Z"/>',
    sword: '<path d="M14.5 3.5 20.5 3l-.5 6-8.5 8.5-4-4L14.5 3.5Z"/><path d="m6 14 4 4M4 20l3-3"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.5"/><path d="M20 5v6h-6"/>',
    shield: '<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6l-7-3Z"/><path d="M9 12l2 2 4-4"/>'
  };
  function icon(name, size, cls) {
    const s = size || 20;
    return '<svg class="ic ' + (cls || '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ------------------------------------------------------------------ sound / haptics */
  function audio() {
    if (!audioCtx) {
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
    }
    if (audioCtx && audioCtx.state === 'suspended') { try { audioCtx.resume(); } catch (e) { } }
    return audioCtx;
  }
  function tone(freq, dur, type, delay, vol) {
    const ctx = audio(); if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.03, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.03);
    } catch (e) { }
  }
  function sfx(name) {
    if (!S || !S.settings.sound) return;
    switch (name) {
      case 'click': tone(620, 0.045, 'triangle', 0, 0.02); break;
      case 'tab': tone(440, 0.06, 'sine', 0, 0.022); break;
      case 'success': tone(523, 0.12, 'sine', 0, 0.035); tone(659, 0.14, 'sine', 0.08, 0.03); tone(784, 0.22, 'sine', 0.16, 0.03); break;
      case 'insight': tone(880, 0.1, 'sine', 0, 0.025); tone(1320, 0.2, 'sine', 0.07, 0.02); break;
      case 'error': tone(170, 0.12, 'square', 0, 0.015); break;
      case 'hit': tone(150, 0.07, 'sawtooth', 0, 0.02); break;
      case 'ult': tone(220, 0.25, 'sawtooth', 0, 0.025); tone(660, 0.2, 'sine', 0.05, 0.03); tone(1100, 0.25, 'sine', 0.13, 0.025); break;
      case 'hurt': tone(110, 0.09, 'triangle', 0, 0.025); break;
      case 'heal': tone(660, 0.1, 'sine', 0, 0.02); tone(880, 0.18, 'sine', 0.08, 0.02); break;
      case 'gacha': tone(440, 0.12, 'triangle', 0, 0.03); tone(660, 0.12, 'triangle', 0.07, 0.03); tone(880, 0.22, 'sine', 0.14, 0.03); break;
      case 'victory': tone(523, 0.14, 'sine', 0, 0.035); tone(659, 0.14, 'sine', 0.09, 0.035); tone(784, 0.16, 'sine', 0.18, 0.035); tone(1047, 0.4, 'sine', 0.28, 0.03); break;
      case 'defeat': tone(330, 0.2, 'triangle', 0, 0.03); tone(247, 0.25, 'triangle', 0.16, 0.03); tone(196, 0.4, 'sine', 0.34, 0.025); break;
    }
  }
  function haptic(ms) {
    if (!S || !S.settings.haptics) return;
    try { if (navigator.vibrate) navigator.vibrate(ms || 10); } catch (e) { }
  }

  /* ------------------------------------------------------------------ toast / modal / persistence */
  function toast(msg, type) {
    const root = $('#toastRoot'); if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2100);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 2500);
  }
  App.toast = toast; App.sfx = sfx; App.haptic = haptic;
  App.getS = function () { return S; };
  App.renderAll = renderAll;
  App.save = function () { persist(); };

  function persist(silent) {
    if (!S) return;
    try {
      S.lastTick = Date.now();
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {
      if (!silent) toast('存档失败：浏览器存储不可用', 'bad');
    }
  }

  function openModal(m) { UI.modal = m; renderModal(); }
  function closeModal() {
    UI.modal = null; renderModal();
    if (!S || UI.intro) return;
    if (DZ.BattleUI && DZ.BattleUI.isOpen()) return;
    renderView(false); renderLayer();
    updateTopbarValues(); updateInsightButton(); updateCultivateDynamic();
  }
  function cancelModal() {
    const m = UI.modal;
    if (!m) return;
    const cb = m.onCancel;
    closeModal();
    if (typeof cb === 'function') try { cb(); } catch (e) {}
  }
  function openConfirm(title, text, onConfirm, opts) {
    opts = opts || {};
    openModal({ type: 'confirm', title: title, text: text, onConfirm: onConfirm, onCancel: opts.onCancel, confirmText: opts.confirmText || '确认', cancelText: opts.cancelText || '再想想', danger: !!opts.danger });
  }
  App.openModal = openModal; App.closeModal = closeModal; App.openConfirm = openConfirm;
  App.refreshOpenModal = function () { if (UI.modal) renderModal(); };

  /* ------------------------------------------------------------------ chrome */
  const TABS = [
    { id: 'home', label: '洞府', icon: 'home' }, { id: 'adventure', label: '历练', icon: 'adventure' },
    { id: 'cultivate', label: '修行', icon: 'cultivate' }, { id: 'path', label: '仙途', icon: 'path' },
    { id: 'market', label: '坊市', icon: 'market' }
  ];
  function renderChrome() {
    const has = !!S;
    $('#topbar').classList.toggle('hidden', !has);
    $('#tabbar').classList.toggle('hidden', !has);
  }
  function renderTopbar() {
    const el = $('#topbar');
    if (!S) { el.innerHTML = ''; return; }
    el.innerHTML =
      '<button class="brand" data-tab="home" aria-label="洞府">' +
      '<span class="brand-seal serif">帝</span><span class="brand-txt"><b class="serif">帝尊世界</b><small>DIZUN</small></span></button>' +
      '<div class="hdr-res">' +
      '<span class="res-pill" title="灵石"><i class="res-ic coin">' + icon('coin', 13) + '</i><b id="hdrStones">' + fmtInt(S.stones) + '</b></span>' +
      '<span class="res-pill" title="元宝"><i class="res-ic yb">' + icon('ingot', 13) + '</i><b id="hdrYb">' + fmtInt(S.yuanbao) + '</b></span>' +
      '<button class="icon-btn" data-act="settings" aria-label="设置">' + icon('gear', 18) + '</button>' +
      '</div>';
  }
  function renderTabs() {
    const el = $('#tabbar');
    if (!S) { el.innerHTML = ''; return; }
    el.innerHTML = TABS.map(t => {
      const dot = (t.id === 'cultivate' && E.canBreak(S)) ? '<i class="tab-dot"></i>' : '';
      return '<button class="tab ' + (UI.tab === t.id ? 'active' : '') + '" data-tab="' + t.id + '">' + icon(t.icon, 22) + '<span>' + t.label + '</span>' + dot + '</button>';
    }).join('');
  }
  function updateTopbarValues() {
    if (!S) return;
    const a = $('#hdrStones'), b = $('#hdrYb');
    if (a) a.textContent = fmtInt(S.stones);
    if (b) b.textContent = fmtInt(S.yuanbao);
  }
  function updateInsightButton() {
    const btn = $('#insightBtn'); if (!btn || !S) return;
    const rem = Math.max(0, (S.cooldowns.insightUntil || 0) - Date.now());
    if (rem > 0) {
      btn.disabled = true;
      btn.innerHTML = '凝神中 · ' + (rem / 1000).toFixed(1) + '息';
    } else {
      btn.disabled = false;
      btn.innerHTML = '凝神参悟';
    }
  }

  /* ------------------------------------------------------------------ small components */
  function rewardTags(s, reward) {
    const tags = [];
    if (reward.yb) tags.push('<span class="rw gold">' + icon('ingot', 12) + '+' + fmt(reward.yb) + ' 元宝</span>');
    if (reward.stonesFactor) tags.push('<span class="rw">' + icon('coin', 12) + '+' + fmt(E.rewardStones(s, reward.stonesFactor)) + ' 灵石</span>');
    if (reward.stones) tags.push('<span class="rw">' + icon('coin', 12) + '+' + fmt(reward.stones) + ' 灵石</span>');
    ['herb', 'core', 'pill_heal', 'pill_xp', 'pill_break'].forEach(k => {
      if (reward[k]) tags.push('<span class="rw">' + esc(D.ITEMS[k].name) + ' ×' + reward[k] + '</span>');
    });
    return tags.join('');
  }
  function itemIcon(id, cls) {
    const it = D.ITEMS[id] || { glyph: '?', tone: 'gold' };
    return '<span class="item-ic tone-' + it.tone + ' ' + (cls || '') + '">' + it.glyph + '</span>';
  }
  function rarityColor(item) { return (D.RARITY[item.rarity] || D.RARITY.fan).color; }
  function compareItemDelta(item, where) {
    const base = E.computeStats(S).cp;
    const eq = Object.assign({}, S.equipped);
    if (where === 'bag') eq[item.slot] = item; else eq[item.slot] = null;
    const clone = Object.assign({}, S, { equipped: eq });
    return E.computeStats(clone).cp - base;
  }
  function spendLine(id, n) {
    if (!n) return '';
    return '<span class="cost">' + itemIcon(id, 'tiny') + '<b>' + fmt(n) + '</b></span>';
  }
  function regionClearedCount(rid) { return (S.adventure[rid] && S.adventure[rid].cleared) || 0; }

  /* ------------------------------------------------------------------ views */
  function renderView(resetScroll) {
    const view = $('#view');
    if (!S) { view.innerHTML = ''; return; }
    const scroll = resetScroll ? 0 : view.scrollTop;
    let html = '';
    switch (UI.tab) {
      case 'home': html = viewHome(); break;
      case 'adventure': html = viewAdventure(); break;
      case 'cultivate': html = viewCultivate(); break;
      case 'path': html = viewPath(); break;
      case 'market': html = viewMarket(); break;
      default: html = viewHome();
    }
    view.innerHTML = html;
    view.scrollTop = scroll;
  }

  function viewHome() {
    const st = E.computeStats(S), rates = E.idleRates(S), realm = E.realm(S.realm);
    const need = E.xpNeed(S), can = E.canBreak(S);
    const pet = st.petRecord ? D.PET[st.petRecord.id] : null;
    return '<section class="page home">' +
      '<div class="home-layout"><div class="home-main">' +
      '<div class="hero">' +
      '<div class="hero-bg"></div><div class="hero-shade"></div>' +
      '<div class="hero-top"><span class="tag"><i class="dot"></i>洞府</span><span class="hero-slogan-small">' + esc(realm.slogan) + '</span></div>' +
      '<div class="hero-main">' +
      '<div class="hero-name"><span class="serif">' + esc(S.name) + '</span><span class="realm-chip">' + E.realmTitle(S) + '</span></div>' +
      '<p class="hero-desc">' + esc(realm.desc) + '</p>' +
      '<div class="hero-stats"><div><span>战力</span><b>' + fmt(st.cp) + '</b></div><div><span>修为</span><b>' + fmt(S.xp) + ' <em>/ ' + fmt(need) + '</em></b></div><div><span>灵宠</span><b>' + (pet ? esc(pet.name) : '暂无') + '</b></div></div>' +
      '</div></div>' +
      '<div class="quick-grid">' +
      '<button class="quick" data-act="open-bag" data-tab="equip">' + icon('bag', 21) + '<span>行囊</span><small>' + S.bag.length + '/40</small></button>' +
      '<button class="quick" data-act="open-bag" data-tab="pet">' + icon('pet', 21) + '<span>灵宠</span><small>' + S.pets.length + ' 只</small></button>' +
      '<button class="quick" data-act="use-xp">' + icon('pill', 21) + '<span>服丹</span><small>聚气 ×' + Math.floor(S.items.pill_xp || 0) + '</small></button>' +
      '<button class="quick" data-act="go-cultivate">' + icon('cultivate', 21) + '<span>修行</span><small>+' + fmt(rates.xpPerSec) + '/息</small></button>' +
      '</div>' +
      (can ? breakBanner() : '') +
      '<div class="card income-card">' +
      '<div class="card-head"><h2 class="serif">灵脉滋养</h2><span class="mini-tag">离线 ' + E.offlineCapHours(S) + ' 小时</span></div>' +
      '<div class="income-grid">' +
      '<div><i class="glyph-dot jade">修</i><span>修为 / 息</span><b>+' + fmt(rates.xpPerSec) + '</b></div>' +
      '<div><i class="glyph-dot gold">石</i><span>灵石 / 息</span><b>+' + fmt(rates.stonesPerSec) + '</b></div>' +
      '<div><i class="glyph-dot green">草</i><span>灵草 / 分</span><b>+' + fmt(rates.herbsPerMin) + '</b></div>' +
      '<div><i class="glyph-dot rose">核</i><span>妖丹 / 分</span><b>+' + fmt(rates.coresPerMin) + '</b></div>' +
      '</div>' +
      '<p class="hint">洞府自行运转，离线与在线皆会积累。聚灵阵可提升修为获取并延长离线收益上限。</p>' +
      '</div>' +
      '</div><div class="home-side">' +
      '<div class="sec-head"><h2 class="serif">洞府营造</h2><span class="line"></span></div>' +
      '<div class="build-grid">' + D.BUILDINGS.map(buildingCard).join('') + '</div>' +
      '</div></div>' +
      '<p class="foot-note">一念破苍穹 · 万古证帝尊</p>' +
      '</section>';
  }

  function breakBanner() {
    return '<button class="break-banner" data-act="go-cultivate">' +
      '<span class="bb-ic">' + icon('cultivate', 22) + '</span>' +
      '<span class="bb-txt"><b class="serif">修为圆满，心魔劫已至</b><small>渡劫成功可突破至「' + D.REALMS[Math.min(S.realm + 1, D.REALMS.length - 1)].name + '」</small></span>' +
      '<span class="bb-go">' + icon('arrow', 18) + '</span></button>';
  }

  function buildingCard(b) {
    const lv = S.buildings[b.id] || 0, max = E.buildingMaxLevel(S, b.id);
    const c = E.buildingCost(S, b.id);
    const chk = E.checkBuild(S, b.id);
    const costs = '<span class="cost">' + icon('coin', 12) + '<b>' + fmt(c.stones) + '</b></span>' +
      Object.keys(c.mats).map(k => '<span class="cost">' + itemIcon(k, 'tiny') + '<b>' + c.mats[k] + '</b></span>').join('');
    return '<div class="build-card card">' +
      '<div class="build-head"><span class="build-glyph serif">' + b.glyph + '</span><div><b class="serif">' + b.name + '</b><small>Lv.' + lv + ' / ' + max + '</small></div></div>' +
      '<p class="build-effect">' + b.effect + '</p>' +
      '<div class="build-cost">' + (lv >= max ? '<span class="maxed">已至当前上限</span>' : costs) + '</div>' +
      '<button class="btn sm ' + (chk.ok ? 'primary' : 'ghost dim') + '" data-act="build" data-id="' + b.id + '">' + (lv >= max ? '已满级' : '升级') + '</button>' +
      '</div>';
  }

  function viewCultivate() {
    const st = E.computeStats(S), rates = E.idleRates(S), realm = E.realm(S.realm), need = E.xpNeed(S);
    const p = Math.min(1, S.xp / need), can = E.canBreak(S);
    const nextRealm = D.REALMS[Math.min(S.realm + 1, D.REALMS.length - 1)];
    const off = 377 * (1 - p);
    const cd = Math.max(0, (S.cooldowns.insightUntil || 0) - Date.now());
    const pet = st.petRecord ? D.PET[st.petRecord.id] : null;
    return '<section class="page cultivate">' +
      '<div class="page-head"><div><span class="eyebrow">修行</span><h1 class="serif">朝饮灵露 <em>暮悟大道</em></h1></div><span class="head-mark serif">修</span></div>' +
      '<div class="cultivate-layout"><div class="cult-main">' +
      '<div class="card cult-card">' +
      '<div class="ring-wrap">' +
      '<svg viewBox="0 0 140 140" class="ring" aria-hidden="true">' +
      '<defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4dca0"/><stop offset="1" stop-color="#5fe0c0"/></linearGradient></defs>' +
      '<circle cx="70" cy="70" r="60" class="ring-bg"/><circle id="cultRing" cx="70" cy="70" r="60" class="ring-fg" stroke-dasharray="377" stroke-dashoffset="' + off.toFixed(1) + '"/></svg>' +
      '<div class="ring-center"><span class="ring-realm serif">' + realm.name + '</span><span class="ring-level">' + D.LEVEL_CN[S.level - 1] + ' 层</span><span class="ring-xp" id="cultXpText">' + fmt(S.xp) + ' / ' + fmt(need) + '</span><span class="ring-pct" id="cultPctText">' + pct(p) + '%</span></div>' +
      '</div>' +
      '<div class="cult-rate">每息修为 <b id="cultRate">+' + fmt(rates.xpPerSec) + '</b><span class="dotsep">·</span>' + (can ? '修为已满' : '尚需 ' + fmt(Math.max(0, need - S.xp)) + ' 修为') + '</div>' +
      '<div class="cult-actions">' +
      '<button class="btn primary" data-act="insight" id="insightBtn"' + (cd > 0 ? ' disabled' : '') + '>' + (cd > 0 ? '凝神中 · ' + (cd / 1000).toFixed(1) + '息' : '凝神参悟') + '</button>' +
      '<button class="btn ghost" data-act="use-xp">聚气丹 ×' + Math.floor(S.items.pill_xp || 0) + '</button>' +
      '</div>' +
      '<p class="hint">凝神参悟：立即获得 15 息修为，间隔 4 息。修为圆满、境界未至仙帝时，需渡心魔劫方能破境。</p>' +
      '</div>' +
      (can ? tribulationCard(nextRealm) : '') +
      '</div><div class="cult-side">' +
      '<div class="card stats-card">' +
      '<div class="card-head"><h2 class="serif">道体</h2><span class="mini-tag">' + E.realmTitle(S) + '</span></div>' +
      '<div class="stat-grid">' +
      '<div><span>气血</span><b>' + fmt(st.hp) + '</b></div><div><span>攻击</span><b>' + fmt(st.atk) + '</b></div>' +
      '<div><span>防御</span><b>' + fmt(st.def) + '</b></div><div><span>暴击</span><b>' + st.crit.toFixed(1) + '%</b></div>' +
      '<div><span>闪避</span><b>' + st.dodge.toFixed(1) + '%</b></div><div><span>吸血</span><b>' + st.lifesteal.toFixed(1) + '%</b></div>' +
      '<div><span>战力</span><b class="jade">' + fmt(st.cp) + '</b></div><div><span>修为加成</span><b>+' + Math.round(st.xpPct * 100) + '%</b></div>' +
      '</div>' +
      (pet ? '<div class="pet-line">' + '<span class="glyph-dot self">' + pet.glyph + '</span><span>' + pet.name + ' · ' + E.petSummary(pet, st.petRecord) + '</span></div>' : '') +
      '</div>' +
      '<div class="road-section">' +
      '<div class="sec-head"><h2 class="serif">境界之路</h2><span class="line"></span></div>' +
      '<div class="realm-road">' + D.REALMS.map((r, i) => {
        const cls = i < S.realm ? 'done' : (i === S.realm ? 'current' : 'future');
        return '<div class="road-node ' + cls + '"><span class="road-dot">' + (i < S.realm ? icon('check', 12) : (i === S.realm ? '<i></i>' : '')) + '</span><b class="serif">' + r.name + '</b><small>' + (i < S.realm ? '已渡' : (i === S.realm ? D.LEVEL_CN[S.level - 1] + '层' : '')) + '</small></div>';
      }).join('') + '</div>' +
      '</div></div></div>' +
      '<p class="foot-note">修行无岁月，寒尽不知年。</p>' +
      '</section>';
  }

  function tribulationCard(nextRealm) {
    const hasPill = Math.floor(S.items.pill_break || 0) > 0;
    return '<div class="card tribulation-card">' +
      '<div class="trib-head"><span class="trib-seal serif">劫</span><div><h2 class="serif">心魔劫 · 破境</h2><small>渡劫成功即可踏入「' + nextRealm.name + '」</small></div></div>' +
      '<p class="trib-desc">' + nextRealm.desc + '</p>' +
      '<div class="trib-reward"><span>破境奖励</span><b>' + icon('ingot', 13) + ' ' + fmt(E.tribulationReward(S)) + ' 元宝</b></div>' +
      (hasPill ? '<label class="check-row"><input type="checkbox" id="useBreakPill" checked><span class="checkbox-ui"></span><span>服用破境丹（本场气血、攻击、防御 +25%）<em>×' + Math.floor(S.items.pill_break) + '</em></span></label>' : '<p class="hint">尚未备有破境丹，亦可凭实力一战。</p>') +
      '<button class="btn primary wide" data-act="start-tribulation">' + icon('sword', 17) + ' 渡劫突破</button>' +
      '</div>';
  }

  function viewAdventure() {
    const endlessId = (D.MODES && D.MODES.endless) ? D.MODES.endless.regionId : '';
    const regions = D.REGIONS.filter(r => r.id !== endlessId);
    const unlocked = regions.filter(r => E.regionUnlocked(S, r)).length;
    const cnOrder = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
    return '<section class="page adventure">' +
      '<div class="page-head"><div><span class="eyebrow">历练</span><h1 class="serif">山河万里 <em>皆可磨剑</em></h1></div><span class="head-mark serif">历</span></div>' +
      '<div class="adv-strip"><span>' + icon('adventure', 14) + ' 已开启 ' + unlocked + ' / ' + regions.length + ' 处秘境</span><span>' + icon('clock', 14) + ' 离线灵气持续积累</span></div>' +
      modeHub() +
      '<div class="region-list">' + regions.map((r, i) => {
        const locked = !E.regionUnlocked(S, r);
        const cleared = regionClearedCount(r.id);
        const total = r.stages === Infinity ? Infinity : r.stages;
        const prog = total === Infinity ? 0 : Math.min(1, cleared / total);
        const nextStage = Math.min(total, cleared + 1);
        const info = locked ? null : E.stageInfo(r, nextStage);
        return '<button class="region-card ' + (locked ? 'locked' : '') + '" data-act="open-region" data-rid="' + r.id + '">' +
          '<div class="rc-art" style="background-image:url(\'' + r.art + '\')"></div><div class="rc-shade"></div>' +
          '<div class="rc-top"><span class="tag">' + r.tag + '</span><span class="rc-order">其' + (cnOrder[i] || (i + 1)) + '</span></div>' +
          (locked ?
            '<div class="rc-lock">' + icon('lock', 24) + '<b class="serif">' + r.name + '</b><span>突破至' + D.REALMS[r.reqRealm].name + '境开启</span></div>' :
            '<div class="rc-body"><div class="rc-title"><h2 class="serif">' + r.name + '</h2><span class="recommend">推荐 ' + r.recommend + '</span></div>' +
            '<p>' + r.desc + '</p>' +
            '<div class="rc-foot"><div class="rc-progress"><div class="bar"><i style="width:' + (prog * 100).toFixed(1) + '%"></i></div><span>' + (r.stages === Infinity ? '已探索 ' + cleared + ' 层' : (cleared >= total ? '已通关 ' : '已通关 ' + cleared + ' / ' + total)) + '</span></div>' +
            '<span class="rc-next">' + (r.stages === Infinity ? '第 ' + nextStage + ' 层' : (cleared >= total ? '重温首领' : '下一关 · ' + info.enemyName + (info.isBoss ? '（首领）' : info.isElite ? '（精英）' : ''))) + icon('arrow', 14) + '</span></div></div>') +
          '</button>';
      }).join('') + '</div>' +
      '<p class="foot-note">点击秘境查看关卡与首领。通关里程碑可获元宝与稀有掉落。</p>' +
      '</section>';
  }

  function modeHub() {
    if (!D.MODES) return '';
    const wm = D.MODES.worldboss, bm = D.MODES.bounty, em = D.MODES.endless;
    const wb = wm ? E.ensureWorldBoss(S) : null;
    const wbLocked = !!(wm && S.realm < wm.reqRealm);
    const wbDead = !!(wb && wb.hp <= 0);
    const wbText = wbLocked ? ('需突破至' + D.REALMS[wm.reqRealm].name + '境') : (wbDead ? '今日已伏诛，明日再临' : ('气血 ' + pct(wb.hp / wb.maxHp) + '% · 余 ' + wb.attempts + ' 次问剑'));
    const bt = bm ? E.ensureBounties(S) : null;
    const btLocked = !!(bm && S.realm < bm.reqRealm);
    const btDone = bt ? bt.list.filter(x => x.done).length : 0;
    const btText = btLocked ? ('需突破至' + D.REALMS[bm.reqRealm].name + '境') : ('已完成 ' + btDone + ' / ' + (bt ? bt.list.length : bm.daily));
    const er = em ? E.regionById(em.regionId) : null;
    const erLocked = !!(er && !E.regionUnlocked(S, er));
    const erCleared = er ? regionClearedCount(er.id) : 0;
    const erFloor = erCleared + 1;
    const erText = erLocked ? ('需突破至' + D.REALMS[er.reqRealm].name + '境') : (erCleared > 0 ? ('已探至第 ' + erCleared + ' 层 · 下一层 ' + erFloor) : '尚未深入 · 下一层 1');
    return '<div class="mode-hub">' +
      '<button class="mode-card worldboss-card ' + (wbLocked ? 'locked ' : '') + (wbDead ? 'cleared ' : '') + '" data-act="open-worldboss">' +
      '<span class="mode-bg" style="background-image:url(\'assets/art/leichi.svg\')"></span><span class="mode-veil"></span>' +
      '<span class="mode-kind">' + wm.name + '</span><span class="mode-mark serif">狱</span>' +
      '<span class="mode-body"><b class="serif">' + wm.title + '</b><small>' + wbText + '</small></span><span class="mode-go">' + (wbLocked ? '未开启' : (wbDead ? '已伏诛' : '问剑')) + icon('arrow', 13) + '</span></button>' +
      '<button class="mode-card bounty-card ' + (btLocked ? 'locked ' : '') + '" data-act="open-bounty">' +
      '<span class="mode-kind">' + bm.name + '</span><span class="mode-mark serif">赏</span>' +
      '<span class="mode-body"><b class="serif">今日悬赏令</b><small>' + btText + '</small></span><span class="mode-go">' + (btLocked ? '未开启' : '查看') + icon('arrow', 13) + '</span></button>' +
      '<button class="mode-card endless-card ' + (erLocked ? 'locked ' : '') + '" data-act="open-endless">' +
      '<span class="mode-bg" style="background-image:url(\'' + (er ? er.art : 'assets/art/endless.svg') + '\')"></span><span class="mode-veil"></span>' +
      '<span class="mode-kind">' + em.name + '</span><span class="mode-mark serif">渊</span>' +
      '<span class="mode-body"><b class="serif">无尽星渊</b><small>' + erText + '</small></span><span class="mode-go">' + (erLocked ? '未开启' : '深入') + icon('arrow', 13) + '</span></button>' +
      '</div>';
  }

  function viewPath() {
    const segs = [['daily', '日常'], ['ach', '成就'], ['codex', '图鉴'], ['settings', '设置']];
    return '<section class="page path">' +
      '<div class="page-head"><div><span class="eyebrow">仙途</span><h1 class="serif">道心所向 <em>步步生莲</em></h1></div><span class="head-mark serif">途</span></div>' +
      '<div class="seg">' + segs.map(x => '<button class="' + (UI.seg.path === x[0] ? 'active' : '') + '" data-act="seg" data-key="path" data-val="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      (UI.seg.path === 'daily' ? pathDaily() : UI.seg.path === 'ach' ? pathAchievements() : UI.seg.path === 'codex' ? pathCodex() : pathSettings()) +
      '</section>';
  }

  function pathDaily() {
    E.ensureDaily(S);
    return '<div class="card daily-head"><div><span class="eyebrow">今日修行</span><h2 class="serif">' + S.daily.date + '</h2></div><span class="mini-tag">每日零点刷新</span></div>' +
      '<div class="daily-list">' + D.DAILY_TASKS.map(t => {
        const done = Math.min(t.target, S.daily.counts[t.id] || 0);
        const complete = done >= t.target, claimed = !!S.daily.claimed[t.id];
        const act = claimed ? '' : (complete ? 'claim-daily' : 'daily-go');
        return '<div class="task-card card ' + (complete && !claimed ? 'claimable' : '') + '">' +
          '<span class="task-ic serif">' + t.icon + '</span>' +
          '<div class="task-main"><div class="task-title"><b>' + t.name + '</b><span>' + done + ' / ' + t.target + '</span></div><small>' + t.desc + '</small>' +
          '<div class="bar small"><i style="width:' + (done / t.target * 100) + '%"></i></div>' +
          '<div class="task-reward">' + rewardTags(S, t.reward) + '</div></div>' +
          '<button class="btn sm ' + (complete && !claimed ? 'primary' : (claimed ? 'ghost dim' : 'ghost')) + '"' + (act ? ' data-act="' + act + '" data-id="' + t.id + '"' : ' disabled') + '>' + (claimed ? '已领取' : (complete ? '领取' : '前往')) + '</button>' +
          '</div>';
      }).join('') + '</div>' +
      '<p class="foot-note">完成每日修行，领取元宝与修行资粮。</p>';
  }

  function pathAchievements() {
    const total = D.ACHIEVEMENTS.length;
    const doneCount = D.ACHIEVEMENTS.filter(a => !!S.achievements[a.id] || E.achievementValue(S, a.metric, a) >= a.target).length;
    const claimable = D.ACHIEVEMENTS.filter(a => !S.achievements[a.id] && E.achievementValue(S, a.metric, a) >= a.target).length;
    const labels = { realm: '境界', wins: '胜场', enhanceMax: '强化', crafts: '炼丹', petCount: '灵宠', gachas: '寻宝', tower: '古塔', secret: '秘境', endless: '星渊', stonePeak: '灵石', buildingMax: '洞府', regionClear: '区域', worldboss: '世界首领', bounty: '悬赏' };
    return '<div class="card ach-head"><div><span class="eyebrow">成就</span><h2 class="serif">已达成 ' + doneCount + ' / ' + total + '</h2></div>' +
      (claimable ? '<button class="btn sm primary" data-act="claim-all-ach">一键领取 ×' + claimable + '</button>' : '<span class="mini-tag">继续前行</span>') + '</div>' +
      '<div class="ach-list">' + D.ACHIEVEMENTS.map(a => {
        const v = E.achievementValue(S, a.metric, a);
        const complete = v >= a.target, claimed = !!S.achievements[a.id];
        const displayNow = a.metric === 'realm' ? D.REALMS[Math.min(v, D.REALMS.length - 1)].name : fmt(v);
        const displayTarget = a.metric === 'realm' ? D.REALMS[Math.min(a.target, D.REALMS.length - 1)].name : fmt(a.target);
        return '<div class="ach-card card ' + (complete && !claimed ? 'claimable' : '') + '">' +
          '<span class="ach-ic serif ' + (claimed ? 'done' : '') + '">' + (claimed ? icon('check', 18) : a.icon) + '</span>' +
          '<div class="ach-main"><div class="task-title"><b>' + a.name + '</b><span>' + displayNow + ' / ' + displayTarget + '</span></div><small>' + a.desc + ' · ' + (labels[a.metric] || '') + '</small>' +
          '<div class="task-reward">' + rewardTags(S, a.reward) + '</div></div>' +
          '<button class="btn sm ' + (complete && !claimed ? 'primary' : 'ghost dim') + '" data-act="claim-ach" data-id="' + a.id + '"' + ((!complete || claimed) ? ' disabled' : '') + '>' + (claimed ? '已领' : (complete ? '领取' : '未成')) + '</button>' +
          '</div>';
      }).join('') + '</div>';
  }

  function pathCodex() {
    return '<div class="codex-grid">' + D.REGIONS.map((r, i) => {
      const unlocked = E.regionUnlocked(S, r);
      const cleared = regionClearedCount(r.id);
      return '<button class="codex-card ' + (unlocked ? '' : 'locked') + '" data-act="open-codex" data-rid="' + r.id + '">' +
        '<div class="codex-art" style="background-image:url(\'' + r.art + '\')"></div>' +
        '<div class="codex-shade"></div><div class="codex-body"><span class="tag">' + r.tag + '</span><h3 class="serif">' + r.name + '</h3>' +
        '<p>' + (unlocked ? (r.stages === Infinity ? '已探索 ' + cleared + ' 层' : '通关进度 ' + cleared + ' / ' + r.stages) : '未解锁 · 需 ' + D.REALMS[r.reqRealm].name + '境') + '</p>' +
        '<span class="codex-more">查看图鉴 ' + icon('arrow', 13) + '</span></div></button>';
    }).join('') + '</div>';
  }

  function pathSettings() {
    return '<div class="settings-grid"><div class="card setting-card">' +
      '<div class="setting-row"><span class="set-ic">' + icon('sword', 18) + '</span><div><b>音效</b><small>点击、战斗、突破的合成音</small></div><button class="switch ' + (S.settings.sound ? 'on' : '') + '" role="switch" data-act="toggle" data-key="sound" aria-label="音效"></button></div>' +
      '<div class="setting-row"><span class="set-ic">' + icon('refresh', 18) + '</span><div><b>触感反馈</b><small>关键操作时的轻微震动</small></div><button class="switch ' + (S.settings.haptics ? 'on' : '') + '" role="switch" data-act="toggle" data-key="haptics" aria-label="触感反馈"></button></div>' +
      '</div>' +
      '<div class="card setting-card">' +
      '<button class="setting-link" data-act="rename"><span class="set-ic">' + icon('path', 18) + '</span><div><b>更改道号</b><small>当前：' + esc(S.name) + '</small></div>' + icon('arrow', 16) + '</button>' +
      '<button class="setting-link" data-act="export-save"><span class="set-ic">' + icon('bag', 18) + '</span><div><b>导出存档</b><small>复制存档文本，妥善保管</small></div>' + icon('arrow', 16) + '</button>' +
      '<button class="setting-link" data-act="import-save"><span class="set-ic">' + icon('refresh', 18) + '</span><div><b>导入存档</b><small>粘贴存档文本以恢复进度</small></div>' + icon('arrow', 16) + '</button>' +
      '<button class="setting-link" data-act="cover"><span class="set-ic">' + icon('home', 18) + '</span><div><b>观景封面</b><small>回到云海月下，看看来时的路</small></div>' + icon('arrow', 16) + '</button>' +
      '</div>' +
      '<div class="card setting-card">' +
      '<button class="setting-link danger" data-act="reset-game"><span class="set-ic">' + icon('close', 18) + '</span><div><b>重入轮回</b><small>清空当前存档并重新开始</small></div>' + icon('arrow', 16) + '</button>' +
      '</div>' +
      '</div>' +
      '<div class="about"><span class="serif">帝尊世界</span><small>原创矢量水墨仙侠 · 离线放置 · v1.1.0</small><small>所有插画、文字与规则均为本游戏原创。愿道心常明。</small></div>';
  }

  function viewMarket() {
    const segs = [['shop', '商铺'], ['gacha', '寻宝'], ['alchemy', '炼丹'], ['skins', '外观']];
    return '<section class="page market">' +
      '<div class="page-head"><div><span class="eyebrow">坊市</span><h1 class="serif">云游四海 <em>各取所需</em></h1></div><span class="head-mark serif">市</span></div>' +
      '<div class="seg">' + segs.map(x => '<button class="' + (UI.seg.market === x[0] ? 'active' : '') + '" data-act="seg" data-key="market" data-val="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      (UI.seg.market === 'shop' ? marketShop() : UI.seg.market === 'gacha' ? marketGacha() : UI.seg.market === 'skins' ? marketSkins() : marketAlchemy()) +
      '</section>';
  }

  function skinArt(id, cls) {
    if (V && V.heroSVG) return V.heroSVG(id, { cls: cls || '' });
    const meta = D.SKIN && D.SKIN[id];
    return '<span class="seal small"><span class="seal-glyph serif">' + esc(meta ? meta.name.charAt(0) : '道') + '</span></span>';
  }

  function marketSkins() {
    return '<div class="card wallet-card"><div><span class="eyebrow">灵装幻化</span><div class="wallet-row"><span class="res-pill"><i class="res-ic yb">' + icon('ingot', 13) + '</i><b>' + fmtInt(S.yuanbao) + '</b></span></div></div><span class="mini-tag">首套自选 · 其余可购</span></div>' +
      '<div class="skin-grid">' + D.SKINS.map(sk => {
        const owned = E.ownsSkin(S, sk.id), worn = S.skin === sk.id;
        const r = D.RARITY[sk.rarity] || { name: '', color: '#e9c27c' };
        return '<div class="skin-card card ' + (worn ? 'worn ' : '') + (sk.starter ? 'starter ' : '') + '">' +
          '<div class="skin-art" style="--skin-aura:' + (sk.palette && sk.palette.aura || '#5fd3b8') + '">' + skinArt(sk.id) +
          '<span class="skin-rarity" style="color:' + r.color + '">' + r.name + '</span>' + (sk.starter ? '<span class="skin-free">初始</span>' : '') + '</div>' +
          '<div class="skin-info"><div class="skin-name"><b class="serif">' + sk.name + '</b><small>' + sk.title + '</small></div>' +
          '<p>' + sk.desc + '</p>' +
          '<button class="btn sm ' + (worn ? 'ghost dim' : (owned ? 'primary' : 'gold')) + ' wide" data-act="' + (owned ? 'equip-skin' : 'buy-skin') + '" data-id="' + sk.id + '"' + (worn ? ' disabled' : '') + '>' +
          (worn ? '穿戴中' : (owned ? '穿戴' : ('购买 · ' + fmt(sk.price) + ' 元宝'))) + '</button></div></div>';
      }).join('') + '</div>' +
      '<p class="foot-note">初入仙途可自选一套初始道装；其余外观可在坊市购买。穿戴后战斗模型与灵光特效同步变化。</p>';
  }

  function marketShop() {
    const ex = D.EXCHANGE;
    return '<div class="card wallet-card"><div><span class="eyebrow">随身财物</span><div class="wallet-row"><span class="res-pill"><i class="res-ic coin">' + icon('coin', 13) + '</i><b>' + fmtInt(S.stones) + '</b></span><span class="res-pill"><i class="res-ic yb">' + icon('ingot', 13) + '</i><b>' + fmtInt(S.yuanbao) + '</b></span></div></div><span class="mini-tag">童叟无欺</span></div>' +
      '<div class="shop-list">' + D.SHOP_ITEMS.map(o => {
        const it = D.ITEMS[o.id];
        return '<div class="shop-row card">' + itemIcon(o.id, 'big') +
          '<div class="shop-main"><div class="task-title"><b>' + it.name + '</b><span class="owned">持有 ' + fmtInt(S.items[o.id] || 0) + '</span></div><small>' + it.desc + '</small></div>' +
          '<button class="buy-btn" data-act="buy" data-id="' + o.id + '"><span>' + icon('coin', 12) + fmt(o.price) + '</span><small>购买</small></button></div>';
      }).join('') + '</div>' +
      '<div class="card exchange-card"><div><span class="eyebrow">灵石兑换</span><h3 class="serif">' + fmt(ex.stones) + ' 灵石 <span>→</span> ' + fmt(ex.yb) + ' 元宝</h3><small>今日已兑换 ' + (S.daily.exchangeCount || 0) + ' / ' + ex.dailyLimit + ' 次</small></div><button class="btn primary sm" data-act="exchange">兑换</button></div>' +
      '<p class="foot-note">元宝可用于寻宝；灵石、灵草与妖丹也可通过历练与洞府获得。</p>';
  }

  function marketGacha() {
    const rar = D.RARITIES.map(r => '<span style="color:' + r.color + '">' + r.name + ' ' + r.weight + '%</span>').join('');
    const pets = D.PETS.map(p => '<span>' + (D.RARITY[p.rarity] || {}).name + ' · ' + p.name + '</span>').join('');
    return '<div class="gacha-grid"><div class="gacha-col">' +
      '<div class="gacha-banner" style="background-image:url(\'assets/art/sword.svg\')"><div class="gb-shade"></div><div class="gb-body"><span class="tag">神兵阁</span><h2 class="serif">万兵听令</h2><p>十连必得地品以上 · 五十抽内必得仙品</p>' +
      '<p class="gacha-price">每抽 <b>' + fmt(D.GACHA.equip.cost) + ' 元宝</b> · 十连 <b>' + fmt(D.GACHA.equip.cost10) + ' 元宝</b></p>' +
      '<div class="gb-actions"><button class="btn primary sm" data-act="draw-equip" data-n="1">单抽 <small>' + fmt(D.GACHA.equip.cost) + ' 元宝</small></button><button class="btn gold sm" data-act="draw-equip" data-n="10">十连 <small>' + fmt(D.GACHA.equip.cost10) + ' 元宝</small></button></div></div></div>' +
      '<div class="card pity-card"><span class="pity-ic">' + icon('gift', 16) + '</span><div><b>仙品保底</b><small>再寻 ' + Math.max(1, D.GACHA.equip.pity - (S.gacha.equipPity || 0)) + ' 次必得仙品 · 当前累计 ' + (S.gacha.equipPity || 0) + '</small><div class="bar small gold"><i style="width:' + Math.min(100, (S.gacha.equipPity || 0) / D.GACHA.equip.pity * 100) + '%"></i></div></div></div>' +
      '<details class="rates card"><summary>神兵阁概率</summary><p>' + rar + '</p><small>装备品阶与属性随当前境界提升；十连最后一抽保底地品；仙品保底计数在抽到仙品后重置。</small></details>' +
      '</div><div class="gacha-col">' +
      '<div class="gacha-banner pet-banner" id="petBanner" style="background-image:url(\'assets/art/secret.svg\')"><div class="gb-shade"></div><div class="gb-body"><span class="tag">万灵园</span><h2 class="serif">与灵同行</h2><p>十连必得玄品以上 · 五十抽内必得天品以上</p>' +
      '<p class="gacha-price">每抽 <b>' + fmt(D.GACHA.pet.cost) + ' 元宝</b> · 十连 <b>' + fmt(D.GACHA.pet.cost10) + ' 元宝</b></p>' +
      '<div class="gb-actions"><button class="btn primary sm" data-act="draw-pet" data-n="1">单抽 <small>' + fmt(D.GACHA.pet.cost) + ' 元宝</small></button><button class="btn gold sm" data-act="draw-pet" data-n="10">十连 <small>' + fmt(D.GACHA.pet.cost10) + ' 元宝</small></button></div></div></div>' +
      '<div class="card pity-card"><span class="pity-ic">' + icon('gift', 16) + '</span><div><b>天品保底</b><small>再寻 ' + Math.max(1, D.GACHA.pet.pity - (S.gacha.petPity || 0)) + ' 次必得天品以上 · 当前累计 ' + (S.gacha.petPity || 0) + '</small><div class="bar small gold"><i style="width:' + Math.min(100, (S.gacha.petPity || 0) / D.GACHA.pet.pity * 100) + '%"></i></div></div></div>' +
      '<details class="rates card"><summary>万灵园概率与灵宠</summary><p class="pet-rates">' + pets + '</p><small>重复灵宠会化为妖丹；每次寻灵也会累计保底计数，天品或仙品出现后重置。</small></details>' +
      '</div></div>' +
      '<div class="card gacha-note">' + icon('coin', 15) + '<span>元宝不足？每日修行、成就与关卡里程碑都会赠予元宝。</span></div>';
  }

  function marketAlchemy() {
    return '<div class="card alchemy-head"><div><span class="eyebrow">丹炉</span><h2 class="serif">以药理道</h2></div><div class="mat-row">' + itemIcon('herb', 'tiny') + '<b>' + fmtInt(S.items.herb || 0) + '</b>' + itemIcon('core', 'tiny') + '<b>' + fmtInt(S.items.core || 0) + '</b></div></div>' +
      '<div class="recipe-list">' + D.RECIPES.map(r => {
        const it = D.ITEMS[r.out];
        const cost = Object.keys(r.cost).map(k => {
          if (k === 'stones') return '<span class="cost">' + icon('coin', 12) + '<b>' + fmt(r.cost.stones) + '</b></span>';
          return '<span class="cost">' + itemIcon(k, 'tiny') + '<b>' + r.cost[k] + '</b></span>';
        }).join('');
        return '<div class="recipe card">' + itemIcon(r.out, 'big') +
          '<div class="recipe-main"><div class="task-title"><b>' + r.name + '</b><span class="owned">持有 ' + fmtInt(S.items[r.out] || 0) + '</span></div><small>' + r.desc + '</small><div class="recipe-cost">' + cost + '</div></div>' +
          '<button class="btn sm ghost" data-act="craft" data-id="' + r.id + '">炼制</button></div>';
      }).join('') + '</div>' +
      '<p class="foot-note">灵草与妖丹可从历练、扫荡、洞府与商铺处获得。丹药可在行囊或战斗中发挥作用。</p>';
  }

  /* ------------------------------------------------------------------ layers */
  function openLayer(l) { UI.layer = l; renderLayer(); const root = $('#layer'); if (root) root.scrollTop = 0; }
  function closeLayer() { UI.layer = null; renderLayer(); renderAll(); }
  function renderLayer() {
    const root = $('#layer'), l = UI.layer;
    if (!l) { root.classList.add('hidden'); root.innerHTML = ''; return; }
    const old = $('#layerScroll'); const top = old ? old.scrollTop : 0;
    root.classList.remove('hidden');
    if (l.type === 'bag') root.innerHTML = bagLayer(l);
    else if (l.type === 'region') root.innerHTML = regionLayer(l);
    else if (l.type === 'codex') root.innerHTML = codexLayer(l);
    else if (l.type === 'worldboss') root.innerHTML = worldbossLayer(l);
    else if (l.type === 'bounty') root.innerHTML = bountyLayer(l);
    const ns = $('#layerScroll'); if (ns) ns.scrollTop = top;
  }
  function layerTop(title, extra) {
    return '<div class="layer-top"><button class="icon-btn" data-act="close-layer" aria-label="返回">' + icon('back', 22) + '</button><div class="layer-title serif">' + esc(title) + '</div><span class="layer-extra">' + (extra || '') + '</span></div>';
  }

  function bagLayer(l) {
    const tabs = [['equip', '装备'], ['pet', '灵宠'], ['item', '丹药']];
    return '<div class="screen-layer">' + layerTop('行囊') +
      '<div class="seg layer-seg">' + tabs.map(t => '<button class="' + (l.tab === t[0] ? 'active' : '') + '" data-act="layer-tab" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
      '<div class="layer-scroll" id="layerScroll">' +
      (l.tab === 'equip' ? bagEquip() : l.tab === 'pet' ? bagPets() : bagItems()) +
      '</div></div>';
  }
  function bagEquip() {
    const slots = D.SLOTS.map(s => {
      const it = S.equipped[s.id];
      if (!it) return '<div class="eq-slot empty"><span class="eq-glyph serif">' + s.glyph + '</span><div><small>' + s.name + '</small><b>未装备</b></div></div>';
      return '<button class="eq-slot" data-act="item" data-uid="' + it.uid + '"><span class="eq-glyph serif" style="color:' + rarityColor(it) + '">' + s.glyph + '</span><div><small>' + s.name + ' · +' + (it.enh || 0) + '</small><b style="color:' + rarityColor(it) + '">' + E.itemName(it) + '</b><em>' + E.itemBonusText(E.itemMain(it)) + '</em></div></button>';
    }).join('');
    const bag = S.bag.slice().sort((a, b) => D.RARITY[b.rarity].idx - D.RARITY[a.rarity].idx || (b.tier || 0) - (a.tier || 0));
    return '<div class="equip-grid">' + slots + '</div>' +
      '<div class="list-head"><h3 class="serif">行囊 <small>' + S.bag.length + ' / 40</small></h3>' + (S.bag.some(i => D.RARITY[i.rarity].idx <= 1) ? '<button class="link-btn" data-act="sell-fan">回收凡灵品</button>' : '') + '</div>' +
      (bag.length ? '<div class="item-list">' + bag.map(it => {
        const main = E.itemMain(it); const rc = rarityColor(it);
        return '<button class="item-row" data-act="item" data-uid="' + it.uid + '">' +
          '<span class="item-slot-ic serif" style="border-color:' + rc + '66;color:' + rc + '">' + D.SLOT[it.slot].glyph + '</span>' +
          '<span class="item-row-main"><b style="color:' + rc + '">' + E.itemName(it) + ' <em>+' + (it.enh || 0) + '</em></b><small>' + E.itemBonusText(main) + (it.affixes && it.affixes.length ? ' · ' + E.itemAffixSummary(it) : '') + '</small></span>' +
          '<span class="item-row-more">' + icon('arrow', 15) + '</span></button>';
      }).join('') + '</div>' : '<div class="empty-state"><span class="empty-ic serif">囊</span><p>行囊空空，去历练中寻些机缘吧。</p></div>') +
      '<p class="foot-note">点击装备可查看详情、强化、装备或回收。</p>';
  }
  function bagPets() {
    if (!S.pets.length) return '<div class="empty-state"><span class="empty-ic serif">宠</span><p>尚未收服灵宠。</p><button class="btn sm primary" data-act="go-pet-gacha">前往万灵园</button></div>';
    const activeId = (E.activePet(S) || {}).id;
    return '<div class="pet-list">' + S.pets.slice().sort((a, b) => D.RARITY[D.PET[b.id].rarity].idx - D.RARITY[D.PET[a.id].rarity].idx).map(pr => {
      const meta = D.PET[pr.id], rc = D.RARITY[meta.rarity].color;
      const cost = E.petUpgradeCost(S, pr);
      const maxed = pr.level >= E.petMaxLevel(S);
      return '<div class="pet-card card">' +
        '<div class="pet-seal serif" style="color:' + rc + ';border-color:' + rc + '55">' + meta.glyph + '</div>' +
        '<div class="pet-main"><div class="task-title"><b style="color:' + rc + '">' + meta.name + '</b><span>Lv.' + pr.level + ' / ' + E.petMaxLevel(S) + ' · ' + D.RARITY[meta.rarity].name + '</span></div>' +
        '<small>' + E.petSummary(meta, pr) + '</small><small>出战伤害：攻击的 ' + E.petDamageFraction(meta, pr.level) + '%' + (activeId === pr.id ? ' · 当前出战' : '') + '</small>' +
        '<div class="pet-actions">' +
        '<button class="btn sm ' + (activeId === pr.id ? 'ghost dim' : 'gold') + '" data-act="pet-active" data-id="' + pr.id + '"' + (activeId === pr.id ? ' disabled' : '') + '>' + (activeId === pr.id ? '出战中' : '出战') + '</button>' +
        '<button class="btn sm ghost" data-act="pet-upgrade" data-id="' + pr.id + '"' + (maxed ? ' disabled' : '') + '>' + (maxed ? '已达上限' : '培养 ' + icon('coin', 11) + fmt(cost.stones) + ' · ' + itemIcon('core', 'tiny') + cost.core) + '</button>' +
        '</div></div></div>';
    }).join('') + '</div><p class="foot-note">灵宠在战斗中出手相助，同时提供被动加成。培养灵宠需消耗灵石与妖丹，上限随境界提升。</p>';
  }
  function bagItems() {
    const ids = ['pill_heal', 'pill_xp', 'pill_break', 'herb', 'core'];
    return '<div class="item-list">' + ids.map(id => {
      const it = D.ITEMS[id];
      return '<div class="bag-item card">' + itemIcon(id, 'big') +
        '<div class="bag-item-main"><div class="task-title"><b>' + it.name + '</b><span class="owned">×' + fmtInt(S.items[id] || 0) + '</span></div><small>' + it.desc + '</small></div>' +
        (id === 'pill_xp' ? '<button class="btn sm ghost" data-act="use-xp"' + ((S.items[id] || 0) < 1 ? ' disabled' : '') + '>服用</button>' : '') +
        '</div>';
    }).join('') + '</div>' +
      '<p class="foot-note">回春丹会在战斗中气血较低时自动服用；破境丹在渡劫时可选择使用；聚气丹可随时服用。</p>';
  }

  function regionLayer(l) {
    const r = E.regionById(l.rid);
    if (!r) return layerTop('秘境');
    const locked = !E.regionUnlocked(S, r);
    const cleared = regionClearedCount(r.id);
    const sel = Math.max(1, Math.min(l.sel || 1, r.stages === Infinity ? Infinity : r.stages));
    const info = E.stageInfo(r, sel);
    const preview = E.rewardPreview(S, r.id, sel);
    const prog = r.stages === Infinity ? 0 : Math.min(1, cleared / r.stages);
    const isClearedStage = sel <= cleared;
    return '<div class="screen-layer">' + layerTop(r.name) +
      '<div class="layer-scroll" id="layerScroll">' +
      '<div class="region-hero" style="background-image:url(\'' + r.art + '\')"><div class="rh-shade"></div><div class="rh-body"><span class="tag">' + r.tag + '</span><h2 class="serif">' + r.name + '</h2><p>' + (locked ? '尚需突破至' + D.REALMS[r.reqRealm].name + '境' : (r.stages === Infinity ? '已探索 ' + cleared + ' 层' : '通关进度 ' + cleared + ' / ' + r.stages)) + '</p>' +
      (r.stages !== Infinity ? '<div class="bar"><i style="width:' + (prog * 100).toFixed(1) + '%"></i></div>' : '') + '</div></div>' +
      '<div class="card lore-card"><p>' + r.lore + '</p><span class="lore-rec">推荐境界 · ' + r.recommend + '</span></div>' +
      (locked ? '<div class="card locked-card">' + icon('lock', 28) + '<b class="serif">' + r.name + '尚未开启</b><p>突破至「' + D.REALMS[r.reqRealm].name + '」境后，方可踏入此地。</p></div>' :
        '<div class="card target-card">' +
        '<div class="target-top"><div class="seal small el-' + elementKey(info.el) + '"><span class="seal-glyph serif">' + info.glyph + '</span></div><div class="target-meta"><span class="stage-label">' + E.stageLabel(r, sel) + '</span><h3 class="serif">' + (info.enemyName) + ' <span class="enemy-tag ' + (info.isBoss ? 'boss' : (info.isElite ? 'elite' : '')) + '">' + info.label + '</span></h3><small>' + info.el + ' · ' + info.trait + ' · 奖励约 ' + fmt(preview.stones) + ' 灵石 / ' + fmt(preview.xp) + ' 修为</small></div></div>' +
        '<div class="target-actions"><button class="btn primary" data-act="adv-fight">' + icon('sword', 16) + ' ' + (isClearedStage ? '重温此关' : '挑战此关') + '</button>' +
        '<button class="btn gold" data-act="adv-auto">自动连战 ' + icon('refresh', 15) + '</button></div>' +
        '<p class="hint">' + (cleared > 0 ? '自动连战将从当前进度连续挑战，直至落败或通关。' : '自动连战会连续挑战，直至落败或通关。') + '</p>' +
        '</div>' +
        (r.stages !== Infinity ?
          '<div class="card stage-card"><div class="card-head"><h3 class="serif">关卡</h3><span class="mini-tag">已通关 ' + cleared + ' / ' + r.stages + '</span></div><div class="stage-grid">' +
          Array.from({ length: r.stages }, (_, i) => {
            const n = i + 1; const done = n <= cleared; const current = n === cleared + 1; const selectable = n <= cleared + 1; const cls = (n === sel ? 'sel ' : '') + (done ? 'done ' : '') + (current ? 'current ' : '') + (selectable ? '' : 'locked ') + (n % 10 === 0 ? 'boss' : (n % 10 === 5 ? 'elite' : ''));
            return '<button class="stage-btn ' + cls + '" data-act="adv-select" data-n="' + n + '"' + (selectable ? '' : ' disabled') + '>' + n + '</button>';
          }).join('') + '</div>' +
          (cleared > 0 ? (() => {
            E.ensureDaily(S);
            const left = Math.max(0, D.SWEEP_DAILY - (S.daily.counts.sweep || 0));
            return '<button class="btn ghost wide" data-act="sweep"' + (left <= 0 ? ' disabled' : '') + '>' + icon('refresh', 15) + ' 扫荡 ×5（' + E.stageLabel(r, Math.min(sel, cleared)) + ' · 今日剩余 ' + left + '/' + D.SWEEP_DAILY + '）</button>';
          })() : '') + '</div>'
          : '<div class="card endless-card"><span class="eyebrow">无尽挑战</span><h3 class="serif">星渊第 ' + (cleared + 1) + ' 层</h3><p>星渊没有尽头。层数越高，敌人越强，奖励也越丰厚。</p><button class="btn ghost wide" data-act="adv-auto">' + icon('refresh', 15) + ' 挑战下一层</button></div>') +
        '<p class="foot-note">' + (r.stages === Infinity ? '无尽星渊每 10 层出现首领，每 30 层为重要里程碑。' : '每 5 关为精英、每 10 关为首领；首次通关里程碑可获元宝奖励。') + '</p>') +
      '</div></div>';
  }
  function elementKey(el) {
    const map = { '金': 'gold', '木': 'wood', '水': 'water', '火': 'fire', '土': 'earth', '风': 'wind', '雷': 'thunder', '幻': 'illusion', '星': 'star', '虚': 'void', '梦': 'dream', '幽': 'ghost', '阴': 'yin', '毒': 'poison', '五行': 'five' };
    return map[el] || 'ghost';
  }

  function modelArt(e, cls) {
    if (V && V.monsterSVG) return V.monsterSVG(e, { cls: cls || '' });
    return '<span class="seal small"><span class="seal-glyph serif">' + esc((e && (e.glyph || '妖')) || '妖') + '</span></span>';
  }

  function worldbossLayer(l) {
    const meta = D.MODES && D.MODES.worldboss;
    if (!meta) return layerTop('世界首领');
    const wb = E.ensureWorldBoss(S);
    const enemy = E.makeWorldBossEnemy(S);
    const locked = S.realm < meta.reqRealm, killed = wb.hp <= 0;
    const hpPct = wb.maxHp ? Math.max(0, Math.min(100, wb.hp / wb.maxHp * 100)) : 0;
    const yb = Math.round((80 + S.realm * 30) * D.SCALE);
    const core = 4 + Math.floor(S.realm * 1.5);
    let btn = '', note = '';
    if (locked) {
      btn = '<button class="btn ghost wide" disabled>' + icon('lock', 16) + ' 需突破至' + D.REALMS[meta.reqRealm].name + '境</button>';
      note = '突破至「' + D.REALMS[meta.reqRealm].name + '」境后开启世界首领挑战。';
    } else if (killed) {
      btn = '<button class="btn ghost wide" disabled>' + icon('check', 16) + ' 今日魔尊已伏诛</button>';
      note = '魔尊将于明日零点再度降临。';
    } else if (wb.attempts <= 0) {
      btn = '<button class="btn ghost wide" disabled>今日问剑次数已尽</button>';
      note = '每日 ' + meta.attempts + ' 次问剑机会已用完，明日零点刷新。';
    } else {
      btn = '<button class="btn primary wide" data-act="wb-fight">' + icon('sword', 16) + ' 问剑魔尊（余 ' + wb.attempts + ' 次）</button>';
      note = '每次最多 ' + meta.roundLimit + ' 回合，伤害会累积至魔尊气血归零。';
    }
    return '<div class="screen-layer">' + layerTop('世界首领 · ' + meta.title, '<span class="mini-tag">每日 ' + meta.attempts + ' 次</span>') +
      '<div class="layer-scroll" id="layerScroll">' +
      '<div class="boss-arena" style="background-image:url(\'assets/art/leichi.svg\')"><div class="boss-arena-veil"></div>' +
      '<div class="boss-arena-top"><span class="tag">' + meta.name + '</span><span class="boss-arena-hp">气血 ' + fmt(wb.hp) + ' / ' + fmt(wb.maxHp) + '</span></div>' +
      '<div class="boss-model-wrap">' + (enemy ? modelArt(enemy, 'boss-model-svg') : '') + '</div>' +
      '<div class="boss-arena-info"><h2 class="serif">' + meta.title + '</h2><p>镇守万古狱门的魔尊，每日问剑三次，伤害可累积。</p></div></div>' +
      '<div class="card boss-hp-card"><div class="boss-hp-top"><span>' + icon('shield', 14) + ' 魔尊气血</span><b>' + fmt(wb.hp) + ' / ' + fmt(wb.maxHp) + '</b></div><div class="bar hp"><i style="width:' + hpPct.toFixed(1) + '%"></i></div>' +
      '<div class="gain-grid"><div><span>今日伤害</span><b>' + fmt(wb.damage) + '</b></div><div><span>剩余问剑</span><b>' + fmt(wb.attempts) + ' / ' + meta.attempts + '</b></div></div></div>' +
      '<div class="card boss-info-card"><div class="boss-reward-line"><span>首次击破</span><b>' + icon('ingot', 13) + ' ' + fmt(yb) + ' 元宝 · ' + itemIcon('core', 'tiny') + ' ' + core + ' 妖丹</b></div>' +
      '<p class="hint">' + note + '</p>' + btn + '</div>' +
      '<p class="foot-note">每次挑战都会消耗一次问剑机会；即使未击破，造成的伤害仍会换来修为与灵石奖励。</p>' +
      '</div></div>';
  }

  function bountyLayer(l) {
    const meta = D.MODES && D.MODES.bounty;
    if (!meta) return layerTop('妖王悬赏');
    const locked = S.realm < meta.reqRealm;
    if (locked) {
      return '<div class="screen-layer">' + layerTop('妖王悬赏') +
        '<div class="layer-scroll" id="layerScroll"><div class="card locked-card">' + icon('lock', 28) + '<b class="serif">妖王悬赏尚未开启</b><p>突破至「' + D.REALMS[meta.reqRealm].name + '」境后，方可揭榜追缉妖王。</p></div></div></div>';
    }
    const board = E.ensureBounties(S);
    const done = board.list.filter(x => x.done).length;
    return '<div class="screen-layer">' + layerTop('妖王悬赏', '<span class="mini-tag">已完成 ' + done + ' / ' + board.list.length + '</span>') +
      '<div class="layer-scroll" id="layerScroll">' +
      '<div class="card bounty-intro"><div><span class="eyebrow">悬赏榜</span><h2 class="serif">今日妖王令</h2></div><p>每日张贴三张悬赏令，追缉不同区域的妖王，完成可得元宝、灵石、妖丹与灵草。</p></div>' +
      '<div class="bounty-list">' + board.list.map((entry, i) => {
        const enemy = E.makeBountyEnemy(S, i), rw = entry.reward || {};
        return '<div class="bounty-card card ' + (entry.done ? 'done ' : '') + '">' +
          '<div class="bounty-art">' + (enemy ? modelArt(enemy, 'bounty-model-svg') : '') + '<span class="bounty-state">' + (entry.done ? '已缉拿' : '追缉中') + '</span></div>' +
          '<div class="bounty-main"><span class="bounty-region">' + esc(entry.regionName) + ' · ' + esc(entry.el) + ' · ' + esc(entry.trait) + '</span><h3 class="serif">' + esc(entry.title) + '</h3>' +
          '<div class="bounty-rewards">' + rewardTags(S, { stones: rw.stones, yb: rw.yb, core: rw.core, herb: rw.herb }) + '</div>' +
          '<small class="bounty-desc">气血与攻击已按悬赏难度强化。' + (entry.attempts ? ' 已追缉 ' + entry.attempts + ' 次。' : '') + '</small>' +
          '<button class="btn sm ' + (entry.done ? 'ghost dim' : 'primary') + ' wide" data-act="bounty-fight" data-idx="' + i + '"' + (entry.done ? ' disabled' : '') + '>' + (entry.done ? '悬赏令已完成' : '追缉妖王') + '</button></div></div>';
      }).join('') + '</div>' +
      '<p class="foot-note">妖王令每日零点刷新；失败或超时不消耗悬赏令，可调整装备与灵宠后再战。</p>' +
      '</div></div>';
  }

  function codexLayer(l) {
    const r = E.regionById(l.rid); if (!r) return layerTop('图鉴');
    const unlocked = E.regionUnlocked(S, r);
    const cleared = regionClearedCount(r.id);
    return '<div class="screen-layer">' + layerTop('图鉴 · ' + r.name) +
      '<div class="layer-scroll" id="layerScroll">' +
      '<div class="region-hero" style="background-image:url(\'' + r.art + '\')"><div class="rh-shade"></div><div class="rh-body"><span class="tag">' + r.tag + '</span><h2 class="serif">' + r.name + '</h2><p>' + (unlocked ? (r.stages === Infinity ? '已探索 ' + cleared + ' 层' : '通关进度 ' + cleared + ' / ' + r.stages) : '未解锁 · 需 ' + D.REALMS[r.reqRealm].name + '境') + '</p></div></div>' +
      '<div class="card lore-card"><p>' + r.lore + '</p><span class="lore-rec">' + r.desc + '</span></div>' +
      (unlocked ? '' : '<div class="card locked-card">' + icon('lock', 26) + '<p>解锁后可在此详阅此地的妖灵与首领。</p></div>') +
      '<div class="card codex-enemies"><div class="card-head"><h3 class="serif">妖灵录</h3><span class="mini-tag">' + r.roster.length + ' 种</span></div><div class="enemy-grid">' +
      r.roster.map(e => '<div class="enemy-cell ' + (unlocked ? '' : 'blurred') + '"><span class="seal tiny el-' + elementKey(e.el) + '"><span class="seal-glyph serif">' + e.g + '</span></span><div><b>' + e.n + '</b><small>' + e.el + ' · ' + e.tr + '</small></div></div>').join('') +
      '</div></div>' +
      '<div class="card codex-enemies"><div class="card-head"><h3 class="serif">首领</h3><span class="mini-tag">第 10 / 20 / 30 关</span></div><div class="boss-list">' +
      r.bosses.map((e, i) => '<div class="enemy-cell boss ' + (unlocked ? '' : 'blurred') + '"><span class="seal tiny boss-seal el-' + elementKey(e.el) + '"><span class="seal-glyph serif">' + e.g + '</span></span><div><b>' + e.n + '</b><small>' + (i === 2 ? '镇守首领' : (i === 1 ? '第二道关隘' : '第一道关隘')) + ' · ' + e.el + ' · ' + e.tr + '</small></div></div>').join('') +
      '</div></div>' +
      '<p class="foot-note">' + (unlocked ? '此地的妖灵已被记入你的道途见闻。' : '继续修行，待境界足够再来探看。') + '</p>' +
      '</div></div>';
  }

  /* ------------------------------------------------------------------ modals */
  function renderModal() {
    const root = $('#modalRoot'), m = UI.modal;
    if (!m) { root.classList.add('hidden'); root.innerHTML = ''; return; }
    root.classList.remove('hidden');
    root.innerHTML = '<div class="modal-backdrop" data-act="modal-backdrop"></div><div class="modal-card ' + (m.type === 'prompt' ? 'wide' : '') + '">' + modalContent(m) + '</div>';
  }
  function modalContent(m) {
    if (m.type === 'item') return itemModal(m);
    if (m.type === 'buy') return buyModal(m);
    if (m.type === 'gacha') return gachaModal(m);
    if (m.type === 'offline') return offlineModal(m);
    if (m.type === 'sweep') return sweepModal(m);
    if (m.type === 'confirm') return confirmModal(m);
    if (m.type === 'prompt') return promptModal(m);
    if (m.type === 'guide') return guideModal();
    return '';
  }
  function modalHeader(title, sub) {
    return '<div class="modal-head"><div><h2 class="serif">' + title + '</h2>' + (sub ? '<small>' + sub + '</small>' : '') + '</div><button class="icon-btn" data-act="modal-close" aria-label="关闭">' + icon('close', 20) + '</button></div>';
  }
  function itemModal(m) {
    const found = E.itemByUid(S, m.uid);
    if (!found) return modalHeader('装备详情') + '<p class="hint">这件装备已不在行囊中。</p><div class="modal-actions"><button class="btn ghost" data-act="modal-close">关闭</button></div>';
    const item = found.item, rarity = D.RARITY[item.rarity], main = E.itemMain(item);
    const delta = compareItemDelta(item, found.where === 'bag' ? 'bag' : 'equipped');
    const cost = E.enhanceCost(item);
    return '<div class="modal-head"><div><span class="rarity-tag" style="color:' + rarity.color + '">' + rarity.name + ' · ' + D.SLOT[item.slot].name + '</span><h2 class="serif" style="color:' + rarity.color + '">' + E.itemName(item) + ' <em>+' + (item.enh || 0) + '</em></h2></div><button class="icon-btn" data-act="modal-close" aria-label="关闭">' + icon('close', 20) + '</button></div>' +
      '<div class="item-detail-top"><span class="item-detail-glyph serif" style="color:' + rarity.color + ';border-color:' + rarity.color + '66">' + D.SLOT[item.slot].glyph + '</span><div><b class="item-main-stat">' + E.itemBonusText(main) + '</b><small>主属性随强化每级提升 6%</small><span class="compare ' + (delta >= 0 ? 'up' : 'down') + '">' + (found.where === 'bag' ? '装备后战力 ' : '卸下后战力 ') + '<b>' + signed(delta) + '</b></span></div></div>' +
      (item.affixes && item.affixes.length ? '<div class="affix-list">' + item.affixes.map(a => '<span>' + E.affixText(a) + '</span>').join('') + '</div>' : '<p class="hint">凡品无附加词条，可尝试寻宝或历练获取更高品阶装备。</p>') +
      '<div class="enh-box"><div><span>强化 +' + (item.enh || 0) + ' / 20</span><small>消耗 ' + icon('coin', 12) + fmt(cost.stones) + ' 灵石 · ' + fmt(cost.core) + ' 妖丹</small></div><button class="btn sm primary" data-act="modal-enhance"' + ((item.enh || 0) >= 20 ? ' disabled' : '') + '>' + ((item.enh || 0) >= 20 ? '已满' : '强化 +1') + '</button></div>' +
      '<div class="modal-actions">' +
      (found.where === 'bag' ? '<button class="btn ghost danger-text" data-act="modal-sell">回收 +' + fmt(E.itemPrice(item)) + ' 灵石</button><button class="btn primary" data-act="modal-equip">装备</button>' : '<button class="btn ghost" data-act="modal-unequip">卸下</button>') +
      '</div>';
  }
  function buyLimit(offer) {
    return Math.max(0, Math.floor(Number(S.stones) / offer.price));
  }
  function buyModal(m) {
    const offer = D.SHOP_ITEMS.find(x => x.id === m.itemId);
    if (!offer) return modalHeader('购买商品') + '<p class="hint">这件商品已经不在货架上了。</p><div class="modal-actions"><button class="btn primary wide" data-act="modal-close">关闭</button></div>';
    const it = D.ITEMS[offer.id], max = buyLimit(offer), owned = Math.floor(Number(S.items[offer.id]) || 0);
    const qty = Math.max(1, Math.min(Math.floor(Number(m.qty) || 1), Math.max(1, max)));
    return modalHeader('购买 · ' + it.name, it.desc) +
      '<div class="buy-head">' + itemIcon(offer.id, 'big') +
      '<div><span>单价</span><b>' + fmt(offer.price) + ' <small>灵石 / 个</small></b><small>持有灵石 ' + fmtInt(S.stones) + ' · 已有 ' + fmtInt(owned) + ' 个</small></div></div>' +
      '<div class="buy-qty-card"><div class="qty-control">' +
      '<button class="qty-btn" type="button" data-act="buy-step" data-step="-1" aria-label="减少数量">−</button>' +
      '<input class="text-input qty-input" id="buyQty" type="number" inputmode="numeric" pattern="[0-9]*" min="1" max="' + Math.max(1, max) + '" step="1" value="' + qty + '" aria-label="购买数量">' +
      '<button class="qty-btn" type="button" data-act="buy-step" data-step="1" aria-label="增加数量">+</button>' +
      '</div><div class="qty-presets">' +
      '<button class="qty-chip" type="button" data-act="buy-set" data-qty="1">1 个</button>' +
      '<button class="qty-chip" type="button" data-act="buy-set" data-qty="10">10 个</button>' +
      '<button class="qty-chip" type="button" data-act="buy-set" data-qty="max">最大</button>' +
      '</div></div>' +
      '<div class="buy-summary"><div><span>合计花费</span><b id="buyTotal">' + fmt(offer.price * qty) + ' 灵石</b></div><div><span>购买后持有</span><b id="buyOwned">' + fmtInt(owned) + ' → ' + fmtInt(owned + qty) + '</b></div></div>' +
      '<p class="hint buy-msg" id="buyMsg">' + (max ? '本次最多可买 ' + fmtInt(max) + ' 个' : '灵石不足，暂时无法购买') + '</p>' +
      '<div class="modal-actions"><button class="btn ghost" data-act="modal-close">取消</button><button class="btn primary" id="buyConfirm" data-act="buy-confirm"' + (max ? '' : ' disabled') + '>' + (max ? '确认购买' : '灵石不足') + '</button></div>';
  }
  function syncBuyModal() {
    const m = UI.modal;
    if (!m || m.type !== 'buy') return;
    const offer = D.SHOP_ITEMS.find(x => x.id === m.itemId), inp = $('#buyQty');
    if (!offer || !inp) return;
    const max = buyLimit(offer), owned = Math.floor(Number(S.items[offer.id]) || 0);
    const raw = String(inp.value || '').trim(), q = /^\d+$/.test(raw) ? parseInt(raw, 10) : 0;
    const valid = q >= 1 && q <= max;
    const totalEl = $('#buyTotal'), ownedEl = $('#buyOwned'), msgEl = $('#buyMsg'), btn = $('#buyConfirm');
    if (totalEl) totalEl.textContent = q >= 1 ? fmt(offer.price * q) + ' 灵石' : '—';
    if (ownedEl) ownedEl.textContent = q >= 1 ? fmtInt(owned) + ' → ' + fmtInt(owned + q) : '—';
    if (msgEl) {
      let msg = '本次最多可买 ' + fmtInt(max) + ' 个';
      if (!raw) msg = '请输入购买数量';
      else if (!/^\d+$/.test(raw) || q < 1) msg = '数量需为不小于 1 的整数';
      else if (!max) msg = '灵石不足，暂时无法购买';
      else if (q > max) msg = '灵石不足，本次最多可买 ' + fmtInt(max) + ' 个';
      msgEl.textContent = msg;
    }
    if (btn) {
      btn.disabled = !valid;
      btn.textContent = valid ? '确认购买' : (q > max ? '灵石不足' : '确认购买');
    }
    const minus = document.querySelector('[data-act="buy-step"][data-step="-1"]');
    const plus = document.querySelector('[data-act="buy-step"][data-step="1"]');
    if (minus) minus.disabled = max < 1 || q <= 1;
    if (plus) plus.disabled = max < 1 || q >= max;
  }
  function gachaModal(m) {
    const isPet = m.mode === 'pet';
    const cards = m.results.map(res => {
      if (isPet) {
        const pet = res.pet, rc = D.RARITY[pet.rarity].color;
        return '<div class="g-res ' + (res.isNew ? 'new' : '') + '"><span class="g-seal serif" style="color:' + rc + ';border-color:' + rc + '66">' + pet.glyph + '</span><b style="color:' + rc + '">' + pet.name + '</b><small>' + D.RARITY[pet.rarity].name + '</small><em>' + (res.isNew ? '新伙伴' : '妖丹 +' + res.core) + '</em></div>';
      }
      const it = res.item, rc = rarityColor(it);
      return '<div class="g-res ' + (res.sold ? 'sold' : '') + '"><span class="g-seal serif" style="color:' + rc + ';border-color:' + rc + '66">' + D.SLOT[it.slot].glyph + '</span><b style="color:' + rc + '">' + E.itemName(it) + '</b><small>' + D.RARITY[it.rarity].name + ' · ' + E.itemBonusText(E.itemMain(it)) + '</small><em>' + (res.sold ? '行囊已满，回收 +' + fmt(res.price) : (res.pity ? '保底降临' : '已入行囊')) + '</em></div>';
    }).join('');
    return modalHeader(isPet ? '万灵园 · 寻灵所得' : '神兵阁 · 寻宝所得', '愿此机缘，助你道途') + '<div class="gacha-results">' + cards + '</div><div class="modal-actions"><button class="btn primary wide" data-act="modal-close">收下</button></div>';
  }
  function offlineModal(m) {
    const info = m.info, g = info.gains, sec = info.seconds;
    const h = Math.floor(sec / 3600), mi = Math.floor((sec % 3600) / 60);
    const dur = h > 0 ? h + ' 小时 ' + mi + ' 分钟' : (mi > 0 ? mi + ' 分钟' : Math.max(1, Math.floor(sec)) + ' 秒');
    return modalHeader('闭关归来', '云深不知处，洞府自生辉') +
      '<div class="offline-hero"><span class="moon serif">月</span><p>你离开了 <b>' + dur + '</b>' + (info.capped ? '（已达当前离线上限）' : '') + '，洞府灵脉仍在静静运转。</p></div>' +
      '<div class="gain-grid">' +
      '<div><span>修为</span><b>+' + fmt(g.xp) + '</b></div>' +
      '<div><span>灵石</span><b>+' + fmt(g.stones) + '</b></div>' +
      '<div><span>灵草</span><b>+' + fmt(g.herb) + '</b></div>' +
      '<div><span>妖丹</span><b>+' + fmt(g.core) + '</b></div>' +
      '</div>' +
      (g.levels > 0 ? '<p class="hint">修为流转，自动提升了 ' + g.levels + ' 层。</p>' : '') +
      (E.canBreak(S) ? breakBanner() : '') +
      '<div class="modal-actions"><button class="btn primary wide" data-act="modal-close">收下</button></div>';
  }
  function sweepModal(m) {
    const i = m.info;
    return modalHeader('扫荡所得', '剑光过处，妖邪授首') +
      '<div class="gain-grid"><div><span>战斗</span><b>' + i.times + ' 场</b></div><div><span>灵石</span><b>+' + fmt(i.stones) + '</b></div><div><span>修为</span><b>+' + fmt(i.xp) + '</b></div><div><span>灵草</span><b>+' + fmt(i.herb) + '</b></div><div><span>妖丹</span><b>+' + fmt(i.core) + '</b></div><div><span>元宝</span><b>+' + fmt(i.yb) + '</b></div></div>' +
      (i.items.length ? '<div class="sweep-items"><span class="eyebrow">装备掉落</span>' + i.items.map(x => '<span style="color:' + rarityColor(x.item) + '">' + E.itemName(x.item) + (x.sold ? '（回收 +' + fmt(x.price) + ' 灵石）' : '') + '</span>').join('') + '</div>' : '') +
      '<div class="modal-actions"><button class="btn primary wide" data-act="modal-close">收下</button></div>';
  }
  function confirmModal(m) {
    return modalHeader(m.title || '请确认') +
      '<p class="confirm-text">' + esc(m.text || '') + '</p>' +
      '<div class="modal-actions"><button class="btn ghost" data-act="modal-cancel">' + esc(m.cancelText || '再想想') + '</button><button class="btn ' + (m.danger ? 'danger' : 'primary') + '" data-act="modal-confirm">' + esc(m.confirmText || '确认') + '</button></div>';
  }
  function promptModal(m) {
    if (m.mode === 'rename') {
      return modalHeader('更改道号', '换一个道号，道心不改') +
        '<div class="prompt-body"><input class="text-input" id="renameInput" maxlength="12" value="' + esc(S.name) + '" placeholder="请输入道号（最多 12 字）" autocomplete="off"><p class="hint">道号会显示在洞府与战斗中。</p></div>' +
        '<div class="modal-actions"><button class="btn ghost" data-act="modal-cancel">取消</button><button class="btn primary" data-act="modal-confirm">确定</button></div>';
    }
    if (m.mode === 'export') {
      const text = JSON.stringify(S);
      return modalHeader('导出存档', '复制并妥善保存这段文本') +
        '<div class="prompt-body"><textarea class="text-input save-area" id="saveText" readonly>' + esc(text) + '</textarea><p class="hint">存档包含当前进度，请勿泄露给不可信的人。</p></div>' +
        '<div class="modal-actions"><button class="btn ghost" data-act="modal-copy">复制</button><button class="btn primary" data-act="modal-close">完成</button></div>';
    }
    if (m.mode === 'import') {
      return modalHeader('导入存档', '粘贴之前导出的存档文本') +
        '<div class="prompt-body"><textarea class="text-input save-area" id="importText" placeholder="在此粘贴存档文本…"></textarea><p class="hint">导入会覆盖当前存档，且无法撤销。</p></div>' +
        '<div class="modal-actions"><button class="btn ghost" data-act="modal-cancel">取消</button><button class="btn primary" data-act="modal-confirm">导入</button></div>';
    }
    return '';
  }
  function guideModal() {
    return modalHeader('仙途初启', '道心既起，前路自明') +
      '<div class="guide-list">' +
      '<div><span class="guide-num serif">一</span><div><b>前往历练</b><small>在「历练」中选择青篁幽谷挑战妖灵，赢得灵石、修为与装备。</small></div></div>' +
      '<div><span class="guide-num serif">二</span><div><b>修行与渡劫</b><small>修为会在「修行」中自动积累，圆满后渡心魔劫即可突破大境界。</small></div></div>' +
      '<div><span class="guide-num serif">三</span><div><b>洞府与坊市</b><small>营造洞府提升修炼速度；坊市可购买丹药、寻宝与炼丹。</small></div></div>' +
      '</div><div class="modal-actions"><button class="btn primary wide" data-act="modal-close">踏上仙途</button></div>';
  }

  /* ------------------------------------------------------------------ intro */
  function showIntro(mode) {
    UI.intro = mode;
    const el = $('#intro');
    el.classList.remove('hidden');
    if (mode === 'new') {
      const starters = (D.SKINS || []).filter(sk => sk.starter);
      if (!UI.introSkin || !D.SKIN[UI.introSkin] || !D.SKIN[UI.introSkin].starter) UI.introSkin = starters.length ? starters[0].id : null;
      const skinsHtml = starters.map(sk => '<button type="button" class="intro-skin ' + (UI.introSkin === sk.id ? 'active' : '') + '" data-act="intro-skin" data-id="' + sk.id + '">' +
        '<span class="intro-skin-art">' + skinArt(sk.id) + '</span><span class="intro-skin-name">' + sk.name + '</span></button>').join('');
      el.innerHTML = '<div class="intro-bg"></div><div class="intro-veil"></div><div class="intro-content">' +
        '<div class="intro-top"><span class="intro-badge serif">DIZUN WORLD</span><span class="intro-year">万古 · 仙途</span></div>' +
        '<div class="intro-main"><span class="intro-kicker">原 创 仙 侠 放 置 修 行</span><h1 class="intro-title serif">帝尊世界</h1><p class="intro-sub">一念破苍穹 · 万古证帝尊</p></div>' +
        '<div class="intro-form">' +
        '<div class="intro-skin-head"><label class="intro-label">择一身初始道装</label><small>后续可在坊市更换</small></div>' +
        '<div class="intro-skins">' + skinsHtml + '</div>' +
        '<label class="intro-label" for="introName">为自己取一个道号</label><input id="introName" class="text-input intro-input" maxlength="12" placeholder="无名散修" autocomplete="off"><button class="btn primary wide intro-btn" data-act="start-game">踏入仙途 ' + icon('arrow', 17) + '</button><p class="intro-note">离线亦可修行 · 无需联网 · 所有插画与文字均为原创</p></div>' +
        '</div>';
    } else {
      el.innerHTML = '<div class="intro-bg"></div><div class="intro-veil"></div><div class="intro-content">' +
        '<div class="intro-top"><span class="intro-badge serif">DIZUN WORLD</span><span class="intro-year">万古 · 仙途</span></div>' +
        '<div class="intro-main"><span class="intro-kicker">原 创 仙 侠 放 置 修 行</span><h1 class="intro-title serif">帝尊世界</h1><p class="intro-sub">一念破苍穹 · 万古证帝尊</p></div>' +
        '<div class="intro-form"><button class="btn primary wide intro-btn" data-act="close-intro">返回洞府 ' + icon('arrow', 17) + '</button><p class="intro-note">云海月下，宝塔长明，道途仍在脚下。</p></div>' +
        '</div>';
    }
  }
  function closeIntro() {
    UI.intro = null;
    const el = $('#intro'); el.classList.add('hidden'); el.innerHTML = '';
  }
  App.showCover = function () { showIntro('return'); };

  /* ------------------------------------------------------------------ actions */
  const Actions = {
    'start-game': function () {
      const inp = $('#introName');
      const name = (inp && inp.value || '').trim();
      const firstStarter = (D.SKINS || []).find(sk => sk.starter);
      const skin = (UI.introSkin && D.SKIN[UI.introSkin] && D.SKIN[UI.introSkin].starter) ? UI.introSkin : (firstStarter ? firstStarter.id : 'green');
      S = E.newState(name, skin);
      persist();
      closeIntro();
      renderChrome();
      UI.tab = 'home';
      E.ensureDaily(S);
      lastTickAt = Date.now();
      startTicker();
      renderAll();
      sfx('success'); haptic(18);
      UI.modal = { type: 'guide' }; renderModal();
    },
    'close-intro': function () { closeIntro(); renderAll(); },
    'intro-skin': function (el) {
      const id = el.dataset.id;
      if (!D.SKIN[id] || !D.SKIN[id].starter) return;
      UI.introSkin = id;
      const inp = $('#introName'), typed = inp ? inp.value : '';
      const elIntro = $('#intro');
      const oldContent = elIntro ? elIntro.querySelector('.intro-content') : null;
      const oldScroll = oldContent ? oldContent.scrollTop : 0;
      showIntro('new');
      const newInp = $('#introName'); if (newInp) newInp.value = typed;
      const content = $('.intro-content'); if (content) content.scrollTop = oldScroll;
      sfx('click'); haptic(4);
    },
    settings: function () { UI.seg.path = 'settings'; UI.tab = 'path'; renderAll(); $('#view').scrollTop = 0; },
    'go-cultivate': function () { switchTab('cultivate'); },
    'go-adventure': function () { switchTab('adventure'); },
    'open-worldboss': function () {
      const meta = D.MODES && D.MODES.worldboss; if (!meta) return;
      if (S.realm < meta.reqRealm) return fail('需突破至「' + D.REALMS[meta.reqRealm].name + '」境方可问剑世界首领');
      openLayer({ type: 'worldboss' });
    },
    'open-bounty': function () {
      const meta = D.MODES && D.MODES.bounty; if (!meta) return;
      if (S.realm < meta.reqRealm) return fail('需突破至「' + D.REALMS[meta.reqRealm].name + '」境方可揭榜悬赏');
      openLayer({ type: 'bounty' });
    },
    'open-endless': function () {
      const r = E.regionById('endless'); if (!r) return;
      if (!E.regionUnlocked(S, r)) return fail('需突破至「' + D.REALMS[r.reqRealm].name + '」境方可踏入无尽星渊');
      const cleared = regionClearedCount(r.id);
      openLayer({ type: 'region', rid: r.id, sel: cleared + 1 });
    },
    'wb-fight': function () {
      if (DZ.BattleUI && DZ.BattleUI.isOpen()) return;
      const wb = E.ensureWorldBoss(S), meta = D.MODES && D.MODES.worldboss;
      if (!wb || !meta) return;
      if (S.realm < meta.reqRealm) return fail('境界不足，无法问剑世界首领');
      if (wb.hp <= 0) return fail('今日魔尊已伏诛，明日再来');
      if (wb.attempts <= 0) return fail('今日问剑次数已尽，明日再来');
      DZ.BattleUI.open({ mode: 'worldboss', usePill: false, autoRepeat: false });
    },
    'bounty-fight': function (el) {
      if (DZ.BattleUI && DZ.BattleUI.isOpen()) return;
      const idx = Number(el.dataset.idx) || 0;
      const entry = E.bountyById(S, idx);
      if (!entry) return fail('悬赏令已失效');
      if (entry.done) return fail('此悬赏令已完成');
      DZ.BattleUI.open({ mode: 'bounty', bountyIndex: idx, usePill: false, autoRepeat: false });
    },
    'buy-skin': function (el) {
      const res = E.buySkin(S, el.dataset.id);
      if (!res.ok) return fail(res.reason);
      sfx('success'); haptic(12);
      toast('已解锁并穿戴「' + res.skin.name + '」');
      persist(); renderAll();
    },
    'equip-skin': function (el) {
      const res = E.equipSkin(S, el.dataset.id);
      if (!res.ok) return fail(res.reason);
      sfx('click'); haptic(6);
      toast('已穿戴「' + res.skin.name + '」');
      persist(); renderAll();
    },
    'open-bag': function (el) { openLayer({ type: 'bag', tab: el.dataset.tab || 'equip' }); },
    'close-layer': function () { closeLayer(); },
    'layer-tab': function (el) { if (UI.layer) { UI.layer.tab = el.dataset.tab; renderLayer(); } },
    seg: function (el) { const k = el.dataset.key; if (k === 'path' || k === 'market') { UI.seg[k] = el.dataset.val; renderAll(); } },
    build: function (el) {
      const res = E.upgradeBuilding(S, el.dataset.id);
      if (!res.ok) return fail(res.reason);
      sfx('success'); haptic(8);
      toast(D.BUILDING[el.dataset.id].name + ' 升至 Lv.' + res.level);
      persist(); renderAll();
    },
    insight: function () {
      const res = E.insight(S);
      if (!res.ok) return fail(res.reason);
      sfx('insight'); haptic(6);
      toast('凝神参悟，修为 +' + fmt(res.xp) + (res.levels ? ' · 提升 ' + res.levels + ' 层' : ''));
      persist(); renderAll();
    },
    'start-tribulation': function () {
      if (DZ.BattleUI && DZ.BattleUI.isOpen()) return;
      if (!E.canBreak(S)) return fail('修为尚未圆满，无法渡劫');
      DZ.BattleUI.open({ mode: 'tribulation', usePill: false, autoRepeat: false });
    },
    'use-xp': function () {
      const res = E.useItem(S, 'pill_xp');
      if (!res.ok) return fail(res.reason);
      sfx('success');
      toast('服下聚气丹，修为 +' + fmt(res.xp) + (res.levels ? ' · 提升 ' + res.levels + ' 层' : ''));
      persist(); renderAll();
    },
    'open-region': function (el) {
      const r = E.regionById(el.dataset.rid); if (!r) return;
      if (!E.regionUnlocked(S, r)) { sfx('error'); return toast('需突破至「' + D.REALMS[r.reqRealm].name + '」境方可开启', 'bad'); }
      const cleared = regionClearedCount(r.id);
      const sel = r.stages === Infinity ? cleared + 1 : Math.min(r.stages, cleared + 1);
      openLayer({ type: 'region', rid: r.id, sel: sel });
    },
    'adv-select': function (el) {
      if (!UI.layer || UI.layer.type !== 'region') return;
      UI.layer.sel = Number(el.dataset.n) || 1; renderLayer();
    },
    'adv-fight': function () {
      if (!UI.layer || UI.layer.type !== 'region') return;
      const r = E.regionById(UI.layer.rid); if (!r) return;
      const st = Math.min(UI.layer.sel || 1, r.stages === Infinity ? Infinity : r.stages);
      DZ.BattleUI.open({ mode: 'adventure', regionId: r.id, stage: st, autoRepeat: false });
    },
    'adv-auto': function () {
      if (!UI.layer || UI.layer.type !== 'region') return;
      const r = E.regionById(UI.layer.rid); if (!r) return;
      const cleared = regionClearedCount(r.id);
      const st = r.stages === Infinity ? cleared + 1 : Math.min(r.stages, cleared + 1);
      UI.layer.sel = st;
      DZ.BattleUI.open({ mode: 'adventure', regionId: r.id, stage: st, autoRepeat: true });
    },
    sweep: function () {
      if (!UI.layer || UI.layer.type !== 'region') return;
      const r = E.regionById(UI.layer.rid); if (!r || r.stages === Infinity) return;
      const cleared = regionClearedCount(r.id);
      const res = E.sweep(S, r.id, Math.min(UI.layer.sel || cleared, cleared), 5);
      if (!res.ok) return fail(res.reason);
      const summary = res.summary;
      sfx('success'); haptic(8);
      persist(); renderAll();
      UI.modal = { type: 'sweep', info: summary }; renderModal();
    },
    item: function (el) {
      const uid = el.dataset.uid; if (!uid) return;
      UI.modal = { type: 'item', uid: uid }; renderModal();
    },
    'pet-active': function (el) {
      const res = E.setActivePet(S, el.dataset.id);
      if (!res.ok) return fail(res.reason);
      sfx('click'); persist(); renderAll();
      const meta = D.PET[el.dataset.id]; if (meta) toast(meta.name + ' 已出战');
    },
    'pet-upgrade': function (el) {
      const res = E.petUpgrade(S, el.dataset.id);
      if (!res.ok) return fail(res.reason);
      sfx('success'); persist(); renderAll(); toast('灵宠培养成功，Lv.' + res.level);
    },
    'go-pet-gacha': function () { UI.layer = null; renderLayer(); UI.tab = 'market'; UI.seg.market = 'gacha'; renderAll(); const pb = $('#petBanner'); if (pb) pb.scrollIntoView({ block: 'center' }); },
    'sell-fan': function () {
      const res = E.sellBelow(S, 1);
      if (!res.count) return fail('没有可回收的凡品或灵品装备');
      sfx('click'); toast('回收 ' + res.count + ' 件装备，获得 ' + fmt(res.price) + ' 灵石'); persist(); renderAll();
    },
    'daily-go': function (el) {
      const id = el.dataset.id;
      if (id === 'insight') return switchTab('cultivate');
      if (id === 'enhance') return openLayer({ type: 'bag', tab: 'equip' });
      if (id === 'alchemy') { UI.seg.market = 'alchemy'; return switchTab('market'); }
      if (id === 'gacha') { UI.seg.market = 'gacha'; return switchTab('market'); }
      if (id === 'worldboss') return openLayer({ type: 'worldboss' });
      if (id === 'bounty') return openLayer({ type: 'bounty' });
      return switchTab('adventure');
    },
    'claim-daily': function (el) {
      const res = E.claimDaily(S, el.dataset.id);
      if (!res.ok) return fail(res.reason);
      sfx('success'); haptic(8); toast('领取成功：' + readyReward(res.reward)); persist(); renderAll();
    },
    'claim-all-ach': function () {
      let count = 0;
      D.ACHIEVEMENTS.forEach(a => {
        if (!S.achievements[a.id] && E.achievementValue(S, a.metric, a) >= a.target) {
          const r = E.claimAchievement(S, a.id); if (r.ok) count++;
        }
      });
      if (!count) return fail('暂无可领取的成就');
      sfx('success'); haptic(12); toast('领取了 ' + count + ' 项成就奖励'); persist(); renderAll();
    },
    'claim-ach': function (el) {
      const res = E.claimAchievement(S, el.dataset.id);
      if (!res.ok) return fail(res.reason);
      sfx('success'); haptic(8); toast('成就达成：' + res.ach.name); persist(); renderAll();
    },
    'open-codex': function (el) {
      const r = E.regionById(el.dataset.rid); if (!r) return;
      openLayer({ type: 'codex', rid: r.id });
    },
    toggle: function (el) {
      const k = el.dataset.key; if (!(k in S.settings)) return;
      S.settings[k] = !S.settings[k];
      persist(); renderAll();
      if (k === 'sound' && S.settings.sound) sfx('click');
    },
    rename: function () { UI.modal = { type: 'prompt', mode: 'rename' }; renderModal(); },
    'export-save': function () { UI.modal = { type: 'prompt', mode: 'export' }; renderModal(); },
    'import-save': function () { UI.modal = { type: 'prompt', mode: 'import' }; renderModal(); },
    cover: function () { showIntro('return'); },
    'reset-game': function () {
      openConfirm('重入轮回', '这会清空当前全部进度、道号与收藏，且无法恢复。确定要重新开始吗？', function () {
        try { localStorage.removeItem(KEY); } catch (e) { }
        S = null; UI.layer = null; UI.modal = null; UI.introSkin = null;
        renderLayer(); renderChrome(); closeIntro();
        UI.tab = 'home'; UI.seg.path = 'daily'; UI.seg.market = 'shop';
        renderAll();
        showIntro('new');
      }, { confirmText: '重新开始', danger: true });
    },
    'draw-equip': function (el) {
      const n = Number(el.dataset.n) === 10 ? 10 : 1;
      const res = E.drawEquip(S, n);
      if (!res.ok) return fail(res.reason);
      sfx('gacha'); haptic(15); persist(); renderAll();
      UI.modal = { type: 'gacha', mode: 'equip', results: res.results }; renderModal();
    },
    'draw-pet': function (el) {
      const n = Number(el.dataset.n) === 10 ? 10 : 1;
      const res = E.drawPet(S, n);
      if (!res.ok) return fail(res.reason);
      sfx('gacha'); haptic(15); persist(); renderAll();
      UI.modal = { type: 'gacha', mode: 'pet', results: res.results }; renderModal();
    },
    buy: function (el) {
      const offer = D.SHOP_ITEMS.find(x => x.id === el.dataset.id);
      if (!offer) return fail('没有这件商品');
      openModal({ type: 'buy', itemId: offer.id, qty: 1 });
    },
    'buy-step': function (el) {
      const m = UI.modal; if (!m || m.type !== 'buy') return;
      const offer = D.SHOP_ITEMS.find(x => x.id === m.itemId), inp = $('#buyQty');
      if (!offer || !inp) return;
      const max = buyLimit(offer), cur = Math.max(1, Math.floor(Number(inp.value) || 1));
      const step = Number(el.dataset.step) === -1 ? -1 : 1;
      inp.value = Math.max(1, Math.min(Math.max(1, max), cur + step));
      syncBuyModal();
    },
    'buy-set': function (el) {
      const m = UI.modal; if (!m || m.type !== 'buy') return;
      const offer = D.SHOP_ITEMS.find(x => x.id === m.itemId), inp = $('#buyQty');
      if (!offer || !inp) return;
      const max = buyLimit(offer);
      const q = el.dataset.qty === 'max' ? Math.max(1, max) : Math.max(1, Math.min(Math.max(1, max), Math.floor(Number(el.dataset.qty) || 1)));
      inp.value = q;
      syncBuyModal();
    },
    'buy-confirm': function () {
      const m = UI.modal; if (!m || m.type !== 'buy') return;
      const inp = $('#buyQty'), raw = String(inp && inp.value || '').trim();
      if (!/^\d+$/.test(raw)) return fail('请输入购买数量');
      const q = parseInt(raw, 10);
      const res = E.buy(S, m.itemId, q);
      if (!res.ok) return fail(res.reason);
      sfx('click'); haptic(6);
      toast('购得 ' + D.ITEMS[m.itemId].name + ' ×' + fmtInt(res.qty) + '，花费 ' + fmt(res.price) + ' 灵石');
      persist(); closeModal(); renderAll();
    },
    exchange: function () {
      const res = E.exchange(S);
      if (!res.ok) return fail(res.reason);
      sfx('success'); toast('灵石 -' + fmt(res.stones) + '，元宝 +' + fmt(res.yb)); persist(); renderAll();
    },
    craft: function (el) {
      const res = E.craft(S, el.dataset.id);
      if (!res.ok) return fail(res.reason);
      sfx('success'); haptic(8); toast('炼成 ' + res.name + ' ×1'); persist(); renderAll();
    },
    'modal-close': function () { closeModal(); },
    'modal-cancel': function () { cancelModal(); },
    'modal-backdrop': function () { cancelModal(); },
    'modal-confirm': function () {
      const m = UI.modal; if (!m) return;
      if (m.type === 'confirm') {
        const cb = m.onConfirm; closeModal(); if (typeof cb === 'function') cb();
      } else if (m.type === 'prompt') {
        if (m.mode === 'rename') {
          const inp = $('#renameInput'); const v = (inp && inp.value || '').trim();
          if (!v) return fail('道号不可为空');
          S.name = v.slice(0, 12); toast('道号已改为「' + S.name + '」'); closeModal(); persist(); renderAll();
        } else if (m.mode === 'import') {
          const ta = $('#importText'); const text = (ta && ta.value || '').trim();
          if (!text) return fail('请先粘贴存档文本');
          const loaded = E.loadState(text);
          if (!loaded) return fail('存档文本无法解析');
          loaded.lastTick = Math.max(loaded.lastTick || Date.now(), Date.now());
          S = loaded; E.ensureDaily(S); closeModal(); UI.layer = null; UI.tab = 'home';
          closeIntro(); renderChrome(); renderLayer(); lastTickAt = Date.now(); renderAll(); persist();
          sfx('success'); haptic(15); toast('存档导入成功，欢迎回来');
          UI.modal = { type: 'guide' }; renderModal();
        }
      }
    },
    'modal-enhance': function () {
      const m = UI.modal; if (!m || m.type !== 'item') return;
      const found = E.itemByUid(S, m.uid); if (!found) return closeModal();
      const res = E.enhanceItem(S, found.item);
      if (!res.ok) return fail(res.reason);
      sfx('success'); haptic(8); toast(E.itemName(found.item) + ' 强化至 +' + found.item.enh); persist(); renderAll();
    },
    'modal-equip': function () {
      const m = UI.modal; if (!m || m.type !== 'item') return;
      const res = E.equipItem(S, m.uid);
      if (!res.ok) return fail(res.reason);
      sfx('click'); toast('已装备 ' + E.itemName(E.itemByUid(S, m.uid).item)); persist(); renderAll();
    },
    'modal-unequip': function () {
      const m = UI.modal; if (!m || m.type !== 'item') return;
      const found = E.itemByUid(S, m.uid); if (!found) return closeModal();
      const res = E.unequip(S, found.slot);
      if (!res.ok) return fail(res.reason);
      sfx('click'); toast('已卸下装备'); persist(); renderAll();
    },
    'modal-sell': function () {
      const m = UI.modal; if (!m || m.type !== 'item') return;
      const res = E.sellItem(S, m.uid);
      if (!res.ok) return fail(res.reason);
      sfx('click'); toast('回收获得 ' + fmt(res.price) + ' 灵石'); UI.modal = null; persist(); renderAll();
    },
    'modal-copy': function () {
      const ta = $('#saveText'); if (!ta) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(ta.value).then(() => toast('已复制到剪贴板')).catch(() => { ta.select(); document.execCommand('copy'); toast('已复制到剪贴板'); });
        } else { ta.select(); document.execCommand('copy'); toast('已复制到剪贴板'); }
      } catch (e) { ta.select(); try { document.execCommand('copy'); toast('已复制到剪贴板'); } catch (e2) { fail('复制失败，请手动选择文本'); } }
    }
  };

  function readyReward(got) {
    const parts = [];
    if (got.yb) parts.push(fmt(got.yb) + ' 元宝');
    if (got.stones) parts.push(fmt(got.stones) + ' 灵石');
    Object.keys(got.items || {}).forEach(k => parts.push(D.ITEMS[k].name + '×' + got.items[k]));
    return parts.join('、') || '奖励已入袋';
  }
  function fail(reason) { sfx('error'); haptic(4); toast(reason || '无法执行', 'bad'); return false; }

  function switchTab(tab) {
    if (!S) return;
    if (['home', 'adventure', 'cultivate', 'path', 'market'].indexOf(tab) < 0) return;
    if (UI.tab === tab) { $('#view').scrollTop = 0; return; }
    UI.tab = tab;
    sfx('tab'); haptic(4);
    renderTabs(); renderView(true);
  }
  App.switchTab = switchTab;
  App.openLayer = openLayer;
  App.syncRegionLayer = function (rid) {
    if (!S || !UI.layer || UI.layer.type !== 'region' || UI.layer.rid !== rid) return;
    const r = E.regionById(rid); if (!r) return;
    const cleared = regionClearedCount(rid);
    UI.layer.sel = r.stages === Infinity ? cleared + 1 : Math.min(r.stages, cleared + 1);
  };

  function renderAll() {
    renderChrome();
    if (!S) { $('#topbar').innerHTML = ''; $('#tabbar').innerHTML = ''; $('#view').innerHTML = ''; renderLayer(); renderModal(); return; }
    renderTopbar(); renderTabs(); renderView(false); renderLayer(); renderModal();
    updateInsightButton();
  }

  /* ------------------------------------------------------------------ click handling */
  function onClick(e) {
    const actEl = e.target.closest('[data-act]');
    if (actEl) {
      if (actEl.disabled) return;
      const act = actEl.dataset.act;
      if (act !== 'modal-backdrop' && act !== 'modal-close' && act !== 'modal-cancel') sfx('click');
      const fn = Actions[act];
      if (fn) { try { fn(actEl, e); } catch (err) { console.error(err); toast('操作失败：' + (err && err.message || '未知错误'), 'bad'); } }
      else if (act === 'adv-select') { }
      return;
    }
    const tabEl = e.target.closest('[data-tab]');
    if (tabEl && tabEl.dataset.tab) {
      if (tabEl.closest('.intro')) return;
      switchTab(tabEl.dataset.tab);
    }
  }

  /* ------------------------------------------------------------------ ticker / offline */
  function applyTickResults(changed) {
    updateTopbarValues(); updateInsightButton(); updateCultivateDynamic();
    if (!changed) return;
    const overlay = !!(UI.layer || UI.modal || (DZ.BattleUI && DZ.BattleUI.isOpen()) || UI.intro);
    if (!overlay) renderView(false);
  }
  function tick() {
    if (!S) return;
    const now = Date.now();
    let dt = (now - lastTickAt) / 1000;
    lastTickAt = now;
    if (!(dt > 0)) return;
    if (dt > 15) dt = 15;
    E.ensureDaily(S, now);
    const beforeBreak = E.canBreak(S), beforeRealm = S.realm, beforeLevel = S.level;
    const g = E.accrueIdle(S, dt);
    S.lastTick = now;
    if (S.stats.stonePeak < Math.floor(S.stones)) S.stats.stonePeak = Math.floor(S.stones);
    const changed = g.levels > 0 || beforeBreak !== E.canBreak(S) || beforeLevel !== S.level;
    applyTickResults(changed);
    if (changed && S.realm !== beforeRealm) { sfx('success'); }
    if (now - lastSaveAt > 5000) { lastSaveAt = now; persist(true); }
  }
  function startTicker() {
    if (tickTimer) clearInterval(tickTimer);
    lastTickAt = Date.now();
    tickTimer = setInterval(tick, 500);
  }
  function updateCultivateDynamic() {
    if (!S || UI.tab !== 'cultivate') return;
    const need = E.xpNeed(S), p = Math.min(1, S.xp / need);
    const ring = $('#cultRing'), xpEl = $('#cultXpText'), pctEl = $('#cultPctText');
    if (ring) ring.setAttribute('stroke-dashoffset', (377 * (1 - p)).toFixed(1));
    if (xpEl) xpEl.textContent = fmt(S.xp) + ' / ' + fmt(need);
    if (pctEl) pctEl.textContent = pct(p) + '%';
  }
  function resumeFromBackground() {
    if (!S) return;
    const now = Date.now();
    const beforeDate = S.daily.date;
    E.ensureDaily(S, now);
    const beforeBreak = E.canBreak(S);
    const res = E.accrueOffline(S, now);
    lastTickAt = now;
    const changed = beforeBreak !== E.canBreak(S) || beforeDate !== S.daily.date;
    updateTopbarValues(); updateInsightButton();
    if (UI.modal && UI.modal.type === 'offline') {
      // already showing the result of this gap
    } else if (res.seconds >= 60 && !(DZ.BattleUI && DZ.BattleUI.isOpen())) {
      if (!UI.modal) UI.modal = { type: 'offline', info: res };
      renderAll();
    } else {
      if (changed && !UI.layer && !UI.modal && !(DZ.BattleUI && DZ.BattleUI.isOpen())) renderAll();
      else { renderView(false); }
    }
  }

  /* ------------------------------------------------------------------ boot / back */
  function handleBack() {
    if (DZ.BattleUI && DZ.BattleUI.isOpen()) { DZ.BattleUI.askExit(); return true; }
    if (UI.modal) { cancelModal(); return true; }
    if (UI.layer) { closeLayer(); return true; }
    if (UI.intro) { if (S) closeIntro(); return true; }
    if (S && UI.tab !== 'home') { switchTab('home'); return true; }
    return false;
  }
  function boot() {
    document.addEventListener('click', onClick);
    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'buyQty') syncBuyModal();
    });
    const raw = (() => { try { return localStorage.getItem(KEY); } catch (e) { return null; } })();
    const loaded = E.loadState(raw);
    if (loaded) {
      S = loaded;
      E.ensureDaily(S);
      lastTickAt = Date.now();
      renderChrome();
      UI.tab = 'home';
      renderAll();
      startTicker();
      const res = E.accrueOffline(S);
      lastTickAt = Date.now();
      updateTopbarValues();
      if (res.seconds >= 60) { UI.modal = { type: 'offline', info: res }; renderModal(); }
      else if (res.seconds > 2) { renderView(false); }
    } else {
      S = null;
      renderChrome();
      showIntro('new');
    }
    window.__handleBack = handleBack;
    window.__onAppPause = function () { persist(true); };
    window.__onAppResume = function () { resumeFromBackground(); };
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { persist(true); }
      else { resumeFromBackground(); }
    });
    window.addEventListener('pagehide', function () { persist(true); });
    window.addEventListener('beforeunload', function () { persist(true); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (UI.modal) cancelModal(); else if (UI.layer) closeLayer(); }
      if (e.key === 'Enter' && UI.intro === 'new') { const inp = $('#introName'); if (document.activeElement === inp) Actions['start-game'](); }
      if (e.key === 'Enter' && e.target && e.target.id === 'buyQty') { e.preventDefault(); Actions['buy-confirm'](); }
    });
    // avoid long-press context menus on artwork/buttons
    document.addEventListener('contextmenu', function (e) {
      if (e.target.closest && e.target.closest('#app') && !e.target.closest('textarea, input')) e.preventDefault();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
