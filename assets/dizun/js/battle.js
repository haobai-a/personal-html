/* 帝尊世界 · 战斗界面 */
(function () {
  'use strict';
  const DZ = window.DZ, D = DZ.Data, E = DZ.Engine, V = DZ.Visual || {};
  const B = DZ.BattleUI = DZ.BattleUI || {};
  const App = () => DZ.App;
  const SPEEDS = [{ label: '×1', ms: 820 }, { label: '×2', ms: 500 }, { label: '×3', ms: 280 }];
  const FRAME_MS = 1000 / 60;
  const FX_FRAMES = {
    hitstop: 5,
    killHitstop: 9,
    flash: 2,
    knockback: 12,
    knockbackReturn: 8,
    shakeAmp: 3,
    shakeFrames: 12,
    drops: 10,
    sparkFrames: 4,
    floatFrames: 20,
    windup: [6, 4, 3],
    quickFrames: 10,
    killBurstFrames: 34
  };
  let st = null;
  let anim = null;

  function $(sel) { return document.querySelector(sel); }
  function fmt(n) {
    n = Number(n) || 0; const neg = n < 0; n = Math.abs(n); let out;
    if (n >= 1e8) out = (n / 1e8).toFixed(2).replace(/\.0+$/, '') + '亿';
    else if (n >= 1e4) out = (n / 1e4).toFixed(2).replace(/\.0+$/, '') + '万';
    else if (Math.abs(n - Math.round(n)) < 0.05) out = String(Math.round(n));
    else out = n < 10 ? n.toFixed(1) : String(Math.round(n));
    return (neg ? '-' : '') + out;
  }
  function esc(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function elKey(el) {
    const map = { '金': 'gold', '木': 'wood', '水': 'water', '火': 'fire', '土': 'earth', '风': 'wind', '雷': 'thunder', '幻': 'illusion', '星': 'star', '虚': 'void', '梦': 'dream', '幽': 'ghost', '阴': 'yin', '毒': 'poison', '五行': 'five' };
    return map[el] || 'ghost';
  }
  function iconClose() { return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'; }
  function realmName(i) {
    const r = D.REALMS[Math.max(0, Math.min(D.REALMS.length - 1, Number(i) || 0))];
    return r ? r.name : '';
  }
  function modeTitle(mode) {
    if (mode === 'worldboss') return '世界首领 · ' + ((D.MODES && D.MODES.worldboss && D.MODES.worldboss.title) || '镇狱魔尊');
    if (mode === 'bounty') return '妖王悬赏';
    if (mode === 'tribulation') return '渡劫 · 心魔劫';
    return '秘境历练';
  }
  function validateOpen(S, opts) {
    const mode = opts.mode || 'adventure';
    if (mode === 'tribulation') {
      if (!E.canBreak(S)) return '修为尚未圆满，无法渡劫';
      return '';
    }
    if (mode === 'worldboss') {
      const meta = D.MODES && D.MODES.worldboss;
      if (meta && Number(S.realm) < (meta.reqRealm || 0)) return '需突破至「' + realmName(meta.reqRealm) + '」境方可问剑世界首领';
      const wb = E.ensureWorldBoss(S);
      if (!wb || wb.hp <= 0) return '今日魔尊已伏诛，明日再来';
      if (wb.attempts <= 0) return '今日问剑次数已尽，明日再来';
      return '';
    }
    if (mode === 'bounty') {
      const meta = D.MODES && D.MODES.bounty;
      if (meta && Number(S.realm) < (meta.reqRealm || 0)) return '需突破至「' + realmName(meta.reqRealm) + '」境方可领取悬赏令';
      const entry = E.bountyById(S, opts.bountyIndex);
      if (!entry) return '悬赏令已失效，请刷新悬赏榜';
      if (entry.done) return '此悬赏令已完成';
      const region = E.regionById(entry.regionId);
      if (region && !E.regionUnlocked(S, region)) return '当前境界尚不足以追缉此妖王';
      return '';
    }
    const region = E.regionById(opts.regionId);
    if (!region || !E.regionUnlocked(S, region)) return '此秘境尚未开启';
    const cleared = (S.adventure[region.id] && S.adventure[region.id].cleared) || 0;
    if (region.stages !== Infinity && opts.stage > region.stages) return '已至秘境尽头';
    if (opts.stage > cleared + 1) return '尚未抵达此关';
    return '';
  }

  B.isOpen = function () { return !!(st && st.open); };
  B.open = function (opts) {
    if (st && st.open) return;
    const S = App().getS();
    if (!S) return;
    opts = opts || {};
    const err = validateOpen(S, opts);
    if (err) { App().toast(err, 'bad'); return; }
    st = { open: true, battle: null, opts: null, speed: 0, auto: S.settings.auto !== false, autoPaused: false, repeat: false, timer: null, nextTimer: null, log: [], result: null, resultNext: null, pendingNext: null, usedPillThisBattle: false, ended: false, animating: false };
    $('#battleRoot').classList.remove('hidden');
    newBattle(opts);
  };

  function newBattle(opts) {
    const S = App().getS();
    if (!S) return;
    opts = opts || {};
    const err = validateOpen(S, opts);
    if (err) { App().toast(err, 'bad'); B.close(); return; }
    stopAnim();
    clearTimers();
    const b = E.createBattle(S, { mode: opts.mode, regionId: opts.regionId, stage: opts.stage, bountyIndex: opts.bountyIndex, usePill: !!opts.usePill });
    const region = (opts.mode === 'adventure' || opts.mode === 'bounty') ? E.regionById((b && b.enemy && b.enemy.regionId) || opts.regionId) : null;
    st.battle = b;
    st.opts = {
      mode: opts.mode, regionId: opts.regionId || null, stage: opts.stage || 0, bountyIndex: opts.bountyIndex, usePill: !!opts.usePill,
      clearedBefore: region ? ((S.adventure[region.id] && S.adventure[region.id].cleared) || 0) : 0
    };
    st.repeat = !!opts.autoRepeat;
    st.log = ['风云渐起，道心澄明。'];
    st.result = null; st.reward = null; st.resultNext = null; st.pendingNext = null; st.ended = false; st.animating = false;
    buildFrame();
    updateBattleDOM();
    if (st.auto) scheduleAuto();
  }

  function buildFrame() {
    const S = App().getS(), b = st.battle, e = b.enemy, p = b.player;
    const root = $('#battleRoot');
    const mode = st.opts.mode;
    const region = (mode === 'adventure' || mode === 'bounty') ? E.regionById(e.regionId || st.opts.regionId) : null;
    const bg = mode === 'tribulation' ? 'assets/art/cover.svg' : (mode === 'worldboss' ? 'assets/art/leichi.svg' : (region ? region.art : 'assets/art/gulin.svg'));
    let title;
    if (mode === 'tribulation') title = '渡劫 · 心魔劫';
    else if (mode === 'worldboss') title = modeTitle('worldboss');
    else if (mode === 'bounty') {
      const entry = E.bountyById(S, st.opts.bountyIndex);
      title = '妖王悬赏 · ' + (entry ? entry.title : e.name);
    } else title = region ? (region.short + ' · ' + E.stageLabel(region, st.opts.stage)) : modeTitle(mode);
    const typeTag = e.worldboss ? '世界首领' : (e.bounty ? '悬赏' : (e.isBoss ? '首领' : (e.isElite ? '精英' : '妖灵')));
    const typeCls = e.isBoss ? 'boss' : (e.isElite ? 'elite' : '');
    const enemyLabel = e.bounty ? String(e.name || '').replace(/^悬赏\s*·\s*/, '') : String(e.name || '');
    const enemyEl = (e.worldboss || e.bounty) ? e.el : (e.el + ' · ' + e.trait);
    const modeCls = mode === 'tribulation' ? ' trib-battle' : (mode === 'worldboss' ? ' worldboss-battle' : (mode === 'bounty' ? ' bounty-battle' : ''));
    const skin = E.skinOf(S);
    const enemyModel = V.monsterSVG ? V.monsterSVG(e, { cls: 'model-monster' }) : '';
    const weapon = S.equipped && S.equipped.weapon;
    const weaponMeta = V.weaponMeta ? V.weaponMeta(weapon) : null;
    const heroModel = V.heroSVG ? V.heroSVG(skin && skin.id, { cls: 'model-hero', weapon: weapon }) : '';
    const enemySigil = '<span class="model-sigil serif" id="bEnemyGlyph" aria-hidden="true">' + e.glyph + '</span>';
    const playerSigil = '<span class="model-sigil serif" id="bPlayerGlyph" aria-hidden="true">' + esc(p.glyph) + '</span>';
    const enemyArt = enemyModel || ('<div class="seal enemy-seal el-' + elKey(e.el) + '"><span class="seal-glyph serif">' + e.glyph + '</span></div>');
    const playerArt = heroModel || ('<div class="seal player-seal"><span class="seal-glyph serif">' + esc(p.glyph) + '</span></div>');
    const petOrb = b.pet ? '<div class="pet-orb" title="' + esc(b.pet.name) + '"><span class="serif">' + b.pet.glyph + '</span></div>' : '';
    root.innerHTML =
      '<div class="battle' + modeCls + '" id="battleScreen">' +
      '<div class="battle-bg" style="background-image:url(\'' + bg + '\')"></div><div class="battle-veil"></div>' +
      '<div class="battle-top">' +
      '<button class="battle-round-btn" data-act="battle-exit" aria-label="退出战斗">' + iconClose() + '</button>' +
      '<div class="battle-title"><span class="bt-main serif">' + esc(title) + '</span><small id="bRound">第 0 回合</small><small class="b-mode-hint hidden" id="bModeHint"></small></div>' +
      '<div class="battle-tools"><button class="tool-btn" id="bAutoBtn" data-act="battle-auto">自动</button><button class="tool-btn" id="bSpeedBtn" data-act="battle-speed">×1</button></div>' +
      '</div>' +
      '<div class="battle-arena">' +
      '<div class="duel-stage" id="bDuelStage">' +
      '<div class="duel-side player-side" data-side="player">' +
      '<div class="duel-plate player-plate">' +
      '<div class="duel-name player-name"><b class="serif">' + esc(p.name) + '</b><span>' + esc(p.realmTitle) + '</span></div>' +
      '<div class="bar hp player"><i id="bPlayerHp"></i></div>' +
      '<div class="hp-row"><span id="bPlayerHpText"></span><span id="bPlayerDodge"></span></div>' +
      '<div class="bar energy"><i id="bEnergy"></i></div>' +
      '</div>' +
      '<div class="model-stage player-model-stage" id="bPlayerStage" data-side="player" data-anim="idle">' +
      '<div class="model-art"><div class="model-body">' + playerArt + '</div></div>' +
      playerSigil + petOrb +
      '<div class="fx-layer player" id="bPlayerFx"></div>' +
      '</div>' +
      '<div class="duel-foot"><div class="player-weapon-tag">佩剑 · ' + esc(weaponMeta ? weaponMeta.name : '青锋短剑') + '</div><div class="status-row" id="bPlayerStatus"></div></div>' +
      '</div>' +
      '<div class="duel-side enemy-side" data-side="enemy">' +
      '<div class="duel-plate enemy-plate el-' + elKey(e.el) + '">' +
      '<div class="enemy-head"><span class="enemy-tag ' + typeCls + '">' + typeTag + '</span><span class="enemy-el">' + esc(enemyEl) + '</span></div>' +
      '<div class="duel-name enemy-name serif">' + esc(enemyLabel) + (e.isFinal && !e.worldboss && !e.bounty ? '<em> · 镇守</em>' : '') + '</div>' +
      '<div class="bar hp enemy"><i id="bEnemyHp"></i></div>' +
      '<div class="hp-row"><span id="bEnemyHpText"></span><span class="shield-chip hidden" id="bEnemyShield"></span></div>' +
      '</div>' +
      '<div class="model-stage enemy-model-stage" id="bEnemyStage" data-side="enemy" data-anim="idle">' +
      '<div class="model-art"><div class="model-body">' + enemyArt + '</div></div>' +
      enemySigil +
      '<div class="fx-layer enemy" id="bEnemyFx"></div>' +
      '</div>' +
      '<div class="duel-foot"><div class="battle-intel">' + esc(e.abilities.map(a => a.name).join(' · ')) + '</div><div class="status-row" id="bEnemyStatus"></div></div>' +
      '</div>' +
      '<div class="duel-center" aria-hidden="true"><span class="vs">VS</span></div>' +
      '<div class="duel-fx" id="bDuelFx"></div>' +
      '</div>' +
      '</div>' +
      '<div class="battle-log" id="bLog"></div>' +
      '<div class="battle-ctrl">' +
      '<button class="ctrl-round" id="bPillBtn" data-act="battle-pill"><span class="ctrl-glyph serif">丹</span><small id="bPillCount"></small></button>' +
      '<button class="ctrl-main" id="bAttackBtn" data-act="battle-attack">出剑</button>' +
      '<button class="ctrl-round" id="bUltBtn" data-act="battle-ult"><span class="ctrl-glyph serif">诀</span><small id="bEnergyLabel">气 30</small></button>' +
      '</div>' +
      '<div class="battle-result hidden" id="battleResult"></div>' +
      '</div>';
  }

  function stageEl(side) { return $(side === 'enemy' ? '#bEnemyStage' : '#bPlayerStage'); }
  function pulseClass(node, cls, ms) {
    if (!node) return;
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
    setTimeout(function () { if (node) node.classList.remove(cls); }, ms || 520);
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function easeOutCubic(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function parseGain(text) {
    const m = String(text === undefined || text === null ? '' : text).match(/\+(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : 0;
  }
  function screenEl() { return $('#battleScreen'); }
  function duelFx() { return $('#bDuelFx'); }
  function setStageX(side, x) {
    const el = stageEl(side);
    if (el) el.style.transform = 'translate3d(' + (Number(x) || 0).toFixed(2) + 'px,0,0)';
  }
  function resetModelState(el) {
    if (!el) return;
    el.style.transform = '';
    el.classList.remove('hit-flash', 'kill-burst', 'heal', 'shielded', 'debuffed', 'buffed', 'dodge', 'dot-hit');
    el.dataset.anim = 'idle';
  }
  function resetAllStages() {
    resetModelState(stageEl('player'));
    resetModelState(stageEl('enemy'));
    const sword = document.querySelector('#bPlayerStage .hero-sword');
    if (sword) sword.removeAttribute('transform');
    const pet = document.querySelector('#bPlayerStage .pet-orb');
    if (pet) { pet.style.transform = ''; pet.style.opacity = ''; }
  }
  function cleanupAnimDom() {
    const screen = screenEl();
    if (screen) {
      screen.style.transform = '';
      screen.classList.remove('is-hitstop', 'kill-slowmo', 'battle-shake', 'flash-crit', 'flash-ult');
      delete screen.dataset.hitstop;
    }
    resetAllStages();
    const layer = duelFx();
    if (layer) layer.innerHTML = '';
  }
  function stopAnim() {
    if (!anim) return;
    if (anim.raf) cancelAnimationFrame(anim.raf);
    anim = null;
    cleanupAnimDom();
  }
  function finishAnim() {
    const a = anim;
    if (!a) return;
    if (a.raf) cancelAnimationFrame(a.raf);
    anim = null;
    cleanupAnimDom();
    if (a.done) a.done();
  }

  const slashCache = {};
  function pixelSlashSVG(color) {
    const key = color || '#b8fff0';
    if (slashCache[key]) return slashCache[key];
    const layers = [
      { r: 94, c: key, o: 0.18, a0: -82, a1: 26, s: 5 },
      { r: 82, c: key, o: 0.46, a0: -78, a1: 20, s: 5 },
      { r: 70, c: '#ffffff', o: 0.95, a0: -70, a1: 8, s: 5 },
      { r: 60, c: '#fff3c4', o: 0.58, a0: -42, a1: 2, s: 4 }
    ];
    const seen = {}, rects = [];
    layers.forEach(L => {
      for (let a = L.a0; a <= L.a1; a += 2.6) {
        const rad = a * Math.PI / 180;
        const x = Math.round((82 + Math.cos(rad) * L.r) / 5) * 5;
        const y = Math.round((98 + Math.sin(rad) * L.r) / 5) * 5;
        const k = L.c + '|' + x + '|' + y;
        if (seen[k]) continue;
        seen[k] = 1;
        rects.push('<rect x="' + x + '" y="' + y + '" width="' + L.s + '" height="' + L.s + '" fill="' + L.c + '" opacity="' + L.o + '"/>');
      }
    });
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 184 176" shape-rendering="crispEdges">' + rects.join('') + '</svg>';
    slashCache[key] = svg;
    return svg;
  }

  function slashColorFor(attacker, kind) {
    if (attacker === 'enemy') return '#ff9b7a';
    if (attacker === 'pet') return '#ffe4a0';
    if (kind === 'ult') return '#ffe9b0';
    const S = App().getS();
    if (S && V.weaponMeta) {
      const wm = V.weaponMeta(S.equipped && S.equipped.weapon);
      if (wm && wm.color) return wm.color;
    }
    return '#b8fff0';
  }
  function spawnSpark(x, y, big) {
    const layer = duelFx(); if (!layer || !anim) return;
    const el = document.createElement('span');
    el.className = 'hit-spark' + (big ? ' crit' : '');
    el.style.left = x.toFixed(1) + 'px';
    el.style.top = y.toFixed(1) + 'px';
    el.style.width = (big ? 56 : 38) + 'px';
    el.style.height = (big ? 56 : 38) + 'px';
    el.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-30 -30 60 60"><path d="M0-27 3.2-6.2 19-15 7.5-1.5 26 3 6.8 5.2 13 24 0 9.5 -13 24 -6.8 5.2 -26 3 -7.5 -1.5 -19 -15 -3.2-6.2Z" fill="#fff"/><g transform="rotate(45)" opacity=".7"><path d="M0-17 2-4 12-9 5-1 16 2 4 3 8 15 0 6 -8 15 -4 3 -16 2 -5-1 -12-9 -2-4Z" fill="#fff"/></g><circle r="3.2" fill="#fff"/></svg>';
    layer.appendChild(el);
    anim.world.stars.push({ el, age: 0, life: FX_FRAMES.sparkFrames, big: !!big });
  }
  function spawnDrops(x, y, dir, crit) {
    const layer = duelFx(); if (!layer || !anim) return;
    const colors = crit ? ['#ffe3a6', '#ffb86b', '#fff7dd', '#ff8f6b'] : ['#ff8f7a', '#ffc08c', '#e9564c', '#fff0d2'];
    for (let i = 0; i < FX_FRAMES.drops; i++) {
      const el = document.createElement('span');
      const sz = 2 + Math.random() * 3.4;
      el.className = 'wound-drop';
      el.style.width = sz.toFixed(1) + 'px';
      el.style.height = (sz * 0.8 + Math.random() * 1.6).toFixed(1) + 'px';
      el.style.background = colors[i % colors.length];
      el.style.left = x.toFixed(1) + 'px';
      el.style.top = y.toFixed(1) + 'px';
      layer.appendChild(el);
      anim.world.drops.push({
        el, x, y,
        vx: dir * (0.35 + Math.random() * 1.5) + (Math.random() * 2 - 1) * 1.35,
        vy: -(0.7 + Math.random() * 1.8),
        g: 0.14, age: 0, life: 22 + Math.floor(Math.random() * 10)
      });
    }
  }
  function spawnFloat(x, y, text, kind, crit) {
    const layer = duelFx(); if (!layer || !anim) return;
    const el = document.createElement('span');
    el.className = 'duel-float fx-' + (kind || 'dmg') + (crit ? ' crit' : '');
    el.textContent = text === undefined || text === null ? '' : String(text);
    el.style.left = x.toFixed(1) + 'px';
    el.style.top = y.toFixed(1) + 'px';
    layer.appendChild(el);
    anim.world.floats.push({ el, x, y, age: 0, life: FX_FRAMES.floatFrames, crit: !!crit });
  }
  function spawnSlash(attacker, target, color, scale) {
    const layer = duelFx(); if (!layer || !anim || attacker === 'dot') return;
    const aSide = attacker === 'pet' ? 'player' : attacker;
    const aEl = stageEl(aSide), tEl = stageEl(target);
    if (!aEl || !tEl) return;
    const ar = aEl.getBoundingClientRect(), tr = tEl.getBoundingClientRect(), fr = layer.getBoundingClientRect();
    const forward = target === 'enemy' ? 1 : -1;
    const frontA = target === 'enemy' ? ar.left + ar.width : ar.left;
    const frontT = target === 'enemy' ? tr.left : tr.left + tr.width;
    const cx = (frontA + frontT) / 2 - fr.left;
    const cy = (ar.top + ar.height * 0.48 + tr.top + tr.height * 0.46) / 2 - fr.top;
    const dist = Math.abs((tr.left + tr.width / 2) - (ar.left + ar.width / 2));
    const width = clamp(dist * 0.72, 86, 240) * (scale || 1);
    const el = document.createElement('span');
    el.className = 'slash-arc ' + (forward === 1 ? 'slash-right' : 'slash-left');
    el.style.left = cx.toFixed(1) + 'px';
    el.style.top = cy.toFixed(1) + 'px';
    el.style.width = width.toFixed(1) + 'px';
    el.style.height = (width * 0.94).toFixed(1) + 'px';
    el.style.setProperty('--slash-color', color || '#b8fff0');
    el.innerHTML = '<span class="slash-art">' + pixelSlashSVG(color) + '</span>';
    layer.appendChild(el);
    anim.world.slashes.push({ el, age: 0, life: 7, forward });
  }
  function spawnKillBurst(side) {
    const layer = duelFx(); if (!layer || !anim) return;
    const tEl = stageEl(side); if (!tEl) return;
    const tr = tEl.getBoundingClientRect(), fr = layer.getBoundingClientRect();
    const cx = tr.left + tr.width / 2 - fr.left;
    const cy = tr.top + tr.height * 0.46 - fr.top;
    const wave = document.createElement('span');
    wave.className = 'kill-wave';
    wave.style.left = cx.toFixed(1) + 'px';
    wave.style.top = cy.toFixed(1) + 'px';
    layer.appendChild(wave);
    anim.world.waves.push({ el: wave, age: 0, life: 26, max: 3.4 });
    const cols = ['#ffe4a6', '#fff6dd', '#d6b06a', '#ffd18a', '#ffffff'];
    for (let i = 0; i < 18; i++) {
      const ang = (Math.PI * 2 * i / 18) + Math.random() * 0.4;
      const sp = 1.1 + Math.random() * 2.6;
      const el = document.createElement('span');
      const sz = 3 + Math.random() * 5;
      el.className = 'kill-shard';
      el.style.width = sz.toFixed(1) + 'px';
      el.style.height = (sz * (0.55 + Math.random() * 0.8)).toFixed(1) + 'px';
      el.style.background = cols[i % cols.length];
      el.style.left = cx.toFixed(1) + 'px';
      el.style.top = cy.toFixed(1) + 'px';
      layer.appendChild(el);
      anim.world.shards.push({
        el, x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 0.6,
        g: 0.035, rot: Math.random() * 180, vr: (Math.random() * 2 - 1) * 16,
        age: 0, life: 20 + Math.floor(Math.random() * 12)
      });
    }
  }

  function buildBeats(events, b) {
    const beats = [];
    (events || []).forEach(ev => {
      if (ev.k !== 'fx') return;
      const target = ev.side === 'enemy' ? 'enemy' : 'player';
      if (ev.kind === 'dmg' || ev.kind === 'crit' || ev.kind === 'ult' || ev.kind === 'pet' || ev.kind === 'dot') {
        let attacker;
        if (target === 'enemy') attacker = ev.kind === 'pet' ? 'pet' : 'player';
        else attacker = ev.kind === 'dot' ? 'dot' : 'enemy';
        beats.push({ type: 'strike', fx: ev, target: target, attacker: attacker, kill: false });
      } else if (ev.kind === 'dodge' || ev.kind === 'heal' || ev.kind === 'shield' || ev.kind === 'buff') {
        beats.push({ type: 'quick', fx: ev, target: target, action: ev.kind });
      }
    });
    if (b.over === 'win') {
      for (let i = beats.length - 1; i >= 0; i--) {
        if (beats[i].type === 'strike' && beats[i].target === 'enemy') { beats[i].kill = true; break; }
      }
    } else if (b.over === 'lose') {
      for (let i = beats.length - 1; i >= 0; i--) {
        if (beats[i].type === 'strike' && beats[i].target === 'player') { beats[i].kill = true; break; }
      }
    }
    return beats;
  }
  function hasTail() {
    if (!anim) return false;
    const w = anim.world;
    return !!(w.floats.length || w.stars.length || w.slashes.length);
  }

  function startBeat(beat) {
    if (!anim) return;
    // 下一拍开始前清掉上一拍遗留的受击/增益类，避免旧 CSS 动画覆盖逐帧位移
    ['player', 'enemy'].forEach(function (side) {
      const el = stageEl(side);
      if (el) el.classList.remove('hit-flash', 'heal', 'shielded', 'debuffed', 'buffed', 'dodge', 'dot-hit');
    });
    if (beat.type === 'quick') {
      anim.current = { type: 'quick', beat: beat, frame: 0, frames: FX_FRAMES.quickFrames };
      return;
    }
    const attacker = beat.attacker, target = beat.target;
    const aEl = stageEl(attacker === 'enemy' ? 'enemy' : (attacker === 'dot' ? target : 'player'));
    const tEl = stageEl(target);
    let lunge = 26, petDist = 56, gap = 30;
    if (aEl && tEl) {
      const ar = aEl.getBoundingClientRect(), tr = tEl.getBoundingClientRect();
      gap = target === 'enemy' ? Math.max(0, tr.left - ar.right) : Math.max(0, ar.left - tr.right);
      lunge = clamp(gap * 0.55 + 10, 18, 52);
      petDist = clamp(Math.abs((tr.left + tr.width / 2) - (ar.left + ar.width / 2)) * 0.34, 34, 100);
    }
    const windup = FX_FRAMES.windup[st.speed] || 6;
    const hitstop = beat.kill ? FX_FRAMES.killHitstop : FX_FRAMES.hitstop;
    const impact = windup;
    const freezeEnd = impact + hitstop;
    const total = freezeEnd + (beat.kill ? FX_FRAMES.killBurstFrames : FX_FRAMES.knockbackReturn);
    const ult = beat.fx.kind === 'ult';
    anim.current = {
      type: 'strike', beat: beat, frame: 0, impact: impact, freezeEnd: freezeEnd, total: total,
      attacker: attacker, target: target, dir: target === 'enemy' ? 1 : -1, attackDir: attacker === 'enemy' ? -1 : 1,
      lunge: lunge, petDist: petDist, recoverFrames: FX_FRAMES.knockbackReturn,
      windupRot: ult ? -78 : -64, impactRot: ult ? 44 : 32, pivot: '120 169',
      flashUntil: 0, freezeEnded: false
    };
    if (attacker !== 'dot') {
      const aStage = stageEl(attacker === 'pet' ? 'player' : attacker);
      if (aStage) aStage.dataset.anim = 'windup';
    }
    if (tEl) tEl.dataset.anim = 'idle';
  }

  function previewHit(beat) {
    if (!anim || !anim.view) return;
    const fx = beat.fx;
    const amt = Number(fx.amount) || parseGain(fx.text) || 0;
    if (fx.kind === 'dmg' || fx.kind === 'crit' || fx.kind === 'ult' || fx.kind === 'pet' || fx.kind === 'dot') {
      if (beat.target === 'enemy') anim.view.ehp = Math.max(0, anim.view.ehp - amt);
      else anim.view.php = Math.max(0, anim.view.php - amt);
    }
    updateBattleDOM();
  }
  function triggerImpact(cur) {
    if (!anim) return;
    const target = cur.target, tEl = stageEl(target), screen = screenEl();
    const layer = duelFx();
    if (!tEl || !layer) return;
    const tr = tEl.getBoundingClientRect(), fr = layer.getBoundingClientRect();
    const hx = tr.left - fr.left + tr.width * (target === 'enemy' ? 0.42 : 0.58);
    const hy = tr.top - fr.top + tr.height * 0.44;
    const big = cur.beat.fx.crit || cur.beat.fx.kind === 'ult';
    if (tEl) {
      tEl.classList.add('hit-flash');
      tEl.dataset.anim = 'hit';
    }
    cur.flashUntil = cur.impact + FX_FRAMES.flash;
    if (screen) {
      screen.classList.add('is-hitstop');
      screen.dataset.hitstop = '1';
    }
    if (cur.attacker !== 'dot') {
      const aStage = stageEl(cur.attacker === 'pet' ? 'player' : cur.attacker);
      if (aStage) aStage.dataset.anim = 'strike';
    }
    spawnSpark(hx, hy, big);
    spawnDrops(hx, hy, cur.dir, big);
    if (cur.attacker !== 'dot') {
      spawnSlash(cur.attacker, target, slashColorFor(cur.attacker, cur.beat.fx.kind), cur.attacker === 'pet' ? 0.62 : 1);
    }
    const fxText = cur.beat.fx.text || '-';
    spawnFloat(tr.left - fr.left + tr.width * 0.5 + (Math.random() * 10 - 5), tr.top - fr.top + 10, fxText, cur.beat.fx.kind, big);
    if (anim) anim.shake = { age: 0, frames: FX_FRAMES.shakeFrames, amp: FX_FRAMES.shakeAmp, phase: Math.random() * 6.28 };
    if (target === 'enemy') App().sfx(cur.beat.fx.kind === 'ult' ? 'ult' : 'hit');
    else App().sfx('hurt');
    if (big) App().haptic(12);
    previewHit(cur.beat);
  }
  function startFreezeEnd(cur) {
    if (cur.freezeEnded) return;
    cur.freezeEnded = true;
    const screen = screenEl();
    if (screen) { screen.classList.remove('is-hitstop'); delete screen.dataset.hitstop; }
    if (cur.beat.kill) {
      const te = stageEl(cur.target);
      if (te) {
        te.classList.add('kill-burst');
        te.dataset.anim = 'kill';
      }
      if (screen) screen.classList.add('kill-slowmo');
      spawnKillBurst(cur.target);
    }
  }
  function runQuickBeat(beat) {
    const fx = beat.fx, target = beat.target;
    const tEl = stageEl(target);
    if (!tEl) return;
    const layer = duelFx();
    const tr = tEl.getBoundingClientRect(), fr = layer ? layer.getBoundingClientRect() : null;
    const fxX = fr ? tr.left - fr.left + tr.width / 2 : 0;
    const fxY = fr ? tr.top - fr.top + 10 : 0;
    if (fx.kind === 'heal') {
      pulseClass(tEl, 'heal', 600);
      const amt = parseGain(fx.text);
      if (anim && anim.view && st && st.battle) {
        if (target === 'enemy') anim.view.ehp = Math.min(st.battle.enemy.maxHp, anim.view.ehp + amt);
        else anim.view.php = Math.min(st.battle.player.maxHp, anim.view.php + amt);
      }
      App().sfx('heal');
    } else if (fx.kind === 'shield') {
      if (fx.text && String(fx.text).indexOf('攻') >= 0) pulseClass(tEl, 'debuffed', 620);
      else pulseClass(tEl, 'shielded', 620);
    } else if (fx.kind === 'buff') {
      pulseClass(tEl, 'buffed', 620);
    } else if (fx.kind === 'dodge') {
      pulseClass(tEl, 'dodge', 520);
    }
    if (layer) spawnFloat(fxX, fxY, fx.text || '', fx.kind, false);
    updateBattleDOM();
  }

  function stepBeat() {
    if (!anim || !anim.current) return;
    const cur = anim.current;
    if (cur.type === 'quick') {
      if (cur.frame === 0) runQuickBeat(cur.beat);
      cur.frame++;
      if (cur.frame >= cur.frames) { anim.current = null; anim.index++; }
      return;
    }
    const f = cur.frame;
    const target = cur.target, attacker = cur.attacker;
    const tEl = stageEl(target);
    const sword = attacker === 'player' ? $('#bPlayerStage .hero-sword') : null;
    const petEl = attacker === 'pet' ? $('#bPlayerStage .pet-orb') : null;
    if (f < cur.impact) {
      const t = easeOutCubic(f / Math.max(1, cur.impact));
      if (attacker === 'player' || attacker === 'enemy') setStageX(attacker, -cur.attackDir * 9 * t);
      else if (petEl) petEl.style.transform = 'translate(' + (-cur.attackDir * 5 * t).toFixed(1) + 'px,' + (-4 * t).toFixed(1) + 'px) scale(' + (1 + 0.05 * t).toFixed(2) + ')';
      if (sword) sword.setAttribute('transform', 'rotate(' + (cur.windupRot * t).toFixed(1) + ' ' + cur.pivot + ')');
      if (tEl) setStageX(target, 0);
    } else if (f === cur.impact) {
      if (attacker === 'player' || attacker === 'enemy') setStageX(attacker, cur.attackDir * cur.lunge);
      else if (petEl) petEl.style.transform = 'translate(' + (cur.attackDir * cur.petDist).toFixed(1) + 'px,-9px) scale(1.22)';
      if (sword) sword.setAttribute('transform', 'rotate(' + cur.impactRot.toFixed(1) + ' ' + cur.pivot + ')');
      setStageX(target, cur.dir * FX_FRAMES.knockback);
      triggerImpact(cur);
    } else if (f < cur.freezeEnd) {
      // hitstop：攻击者停在出剑势，受击者定格，等待顿帧结束
    } else {
      if (!cur.freezeEnded) startFreezeEnd(cur);
      const t = easeOutCubic((f - cur.freezeEnd) / cur.recoverFrames);
      if (attacker === 'player' || attacker === 'enemy') setStageX(attacker, cur.attackDir * cur.lunge * (1 - t));
      else if (petEl) petEl.style.transform = 'translate(' + (cur.attackDir * cur.petDist * (1 - t)).toFixed(1) + 'px,' + (-9 * (1 - t)).toFixed(1) + 'px) scale(' + (1 + 0.22 * (1 - t)).toFixed(2) + ')';
      if (sword) sword.setAttribute('transform', 'rotate(' + (cur.impactRot * (1 - t)).toFixed(1) + ' ' + cur.pivot + ')');
      setStageX(target, cur.dir * FX_FRAMES.knockback * (1 - t));
    }
    if (cur.flashUntil && f >= cur.flashUntil) {
      if (tEl) tEl.classList.remove('hit-flash');
      cur.flashUntil = 0;
    }
    cur.frame++;
    if (cur.frame >= cur.total) {
      if (attacker === 'player' || attacker === 'enemy') setStageX(attacker, 0);
      if (petEl) { petEl.style.transform = ''; petEl.style.opacity = ''; }
      if (sword) sword.removeAttribute('transform');
      setStageX(target, 0);
      const screen = screenEl();
      if (screen) { screen.classList.remove('is-hitstop', 'kill-slowmo'); delete screen.dataset.hitstop; }
      if (tEl) tEl.classList.remove('hit-flash');
      resetModelState(stageEl('player'));
      resetModelState(stageEl('enemy'));
      anim.current = null; anim.index++;
    }
  }

  function stepWorld() {
    if (!anim) return;
    const a = anim, w = a.world, screen = screenEl();
    if (a.shake) {
      const s = a.shake;
      if (s.age < s.frames) {
        const k = 1 - s.age / s.frames;
        const x = Math.sin(s.age * 2.1 + s.phase) * s.amp * k;
        const y = Math.cos(s.age * 2.7 + s.phase) * s.amp * 0.68 * k;
        if (screen) screen.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)';
        s.age++;
      } else {
        if (screen) screen.style.transform = '';
        a.shake = null;
      }
    }
    for (let i = w.floats.length - 1; i >= 0; i--) {
      const f = w.floats[i], age = f.age;
      let dy, sc = 1, op = 1;
      if (age <= 3) { const t = easeOutCubic(age / 3); dy = -9 * t; sc = 0.72 + 0.46 * t; }
      else if (age < 8) { dy = -9 - (age - 3) * 0.9; sc = 1.1; }
      else { dy = -13.5 - (age - 8) * 0.55; sc = 1.04; op = Math.floor((age - 8) / 3) % 2 ? 0.18 : 1; }
      f.el.style.transform = 'translate(-50%,-50%) translateY(' + dy.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
      f.el.style.opacity = op;
      f.age++;
      if (f.age >= f.life) { f.el.remove(); w.floats.splice(i, 1); }
    }
    for (let i = w.stars.length - 1; i >= 0; i--) {
      const s = w.stars[i], p = s.age / Math.max(1, s.life - 1);
      s.el.style.transform = 'translate(-50%,-50%) scale(' + (0.55 + p * 0.9).toFixed(3) + ') rotate(' + (s.age * 11).toFixed(1) + 'deg)';
      s.el.style.opacity = (1 - p * 0.8).toFixed(2);
      s.age++;
      if (s.age >= s.life) { s.el.remove(); w.stars.splice(i, 1); }
    }
    for (let i = w.drops.length - 1; i >= 0; i--) {
      const d = w.drops[i];
      d.x += d.vx; d.y += d.vy; d.vy += d.g; d.age++;
      d.el.style.left = d.x.toFixed(1) + 'px';
      d.el.style.top = d.y.toFixed(1) + 'px';
      if (d.age > d.life - 5) d.el.style.opacity = Math.max(0, (d.life - d.age) / 5).toFixed(2);
      if (d.age >= d.life) { d.el.remove(); w.drops.splice(i, 1); }
    }
    for (let i = w.slashes.length - 1; i >= 0; i--) {
      const s = w.slashes[i], p = s.age / Math.max(1, s.life - 1);
      const tx = s.forward * (p * 16 - 4);
      s.el.style.opacity = Math.max(0, 1 - p * p).toFixed(2);
      s.el.style.transform = 'translate(-50%,-50%) translateX(' + tx.toFixed(1) + 'px) scale(' + (0.92 + 0.14 * p).toFixed(3) + ') rotate(' + (s.forward * -7).toFixed(1) + 'deg)';
      s.age++;
      if (s.age >= s.life) { s.el.remove(); w.slashes.splice(i, 1); }
    }
    for (let i = w.shards.length - 1; i >= 0; i--) {
      const s = w.shards[i];
      s.x += s.vx; s.y += s.vy; s.vy += s.g; s.rot += s.vr; s.age++;
      s.el.style.left = s.x.toFixed(1) + 'px';
      s.el.style.top = s.y.toFixed(1) + 'px';
      s.el.style.transform = 'translate(-50%,-50%) rotate(' + s.rot.toFixed(1) + 'deg)';
      if (s.age > s.life - 6) s.el.style.opacity = Math.max(0, (s.life - s.age) / 6).toFixed(2);
      if (s.age >= s.life) { s.el.remove(); w.shards.splice(i, 1); }
    }
    for (let i = w.waves.length - 1; i >= 0; i--) {
      const v = w.waves[i], p = v.age / Math.max(1, v.life - 1);
      const sc = 0.45 + p * (v.max - 0.45);
      v.el.style.opacity = Math.max(0, 1 - p).toFixed(2);
      v.el.style.transform = 'translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
      v.age++;
      if (v.age >= v.life) { v.el.remove(); w.waves.splice(i, 1); }
    }
  }

  function animFrame(ts) {
    if (!anim) return;
    if (!anim.last) anim.last = ts;
    let dt = ts - anim.last;
    anim.last = ts;
    if (dt > 200) dt = 200;
    anim.acc += dt;
    let guard = 0;
    while (anim.acc >= FRAME_MS && guard < 4) {
      anim.acc -= FRAME_MS;
      guard++;
      if (!anim.current) {
        if (anim.index < anim.queue.length) startBeat(anim.queue[anim.index]);
        else if (!hasTail()) { finishAnim(); return; }
      }
      if (anim.current) stepBeat();
      stepWorld();
      if (!anim.current && anim.index >= anim.queue.length && !hasTail()) { finishAnim(); return; }
    }
    if (anim) anim.raf = requestAnimationFrame(animFrame);
  }
  function startAnim(beats, view, done) {
    stopAnim();
    if (!beats || !beats.length) { done(); return; }
    anim = {
      raf: 0, last: 0, acc: 0, queue: beats, index: 0, current: null, done: done, view: view,
      world: { floats: [], drops: [], shards: [], stars: [], slashes: [], waves: [] }, shake: null
    };
    anim.raf = requestAnimationFrame(animFrame);
  }
  B.isAnimating = function () { return !!(st && st.animating); };
  function stsChips(id, chips) {
    const el = $(id); if (!el) return;
    el.innerHTML = chips.map(c => '<span class="sts ' + (c.cls || '') + '">' + c.text + '</span>').join('');
  }
  function updateBattleDOM() {
    if (!st || !st.battle) return;
    const S = App().getS(), b = st.battle, p = b.player, e = b.enemy, sk = E.skinOf(S);
    // 动画期间血条按命中瞬间逐段扣减，避免“先掉血后出剑”
    const shownEHp = (st.animating && anim && anim.view) ? anim.view.ehp : e.hp;
    const shownPHp = (st.animating && anim && anim.view) ? anim.view.php : p.hp;
    const ehp = Math.max(0, shownEHp / e.maxHp * 100), php = Math.max(0, shownPHp / p.maxHp * 100);
    const setW = (id, v) => { const el = $(id); if (el) el.style.width = Math.max(0, Math.min(100, v)).toFixed(1) + '%'; };
    setW('#bEnemyHp', ehp); setW('#bPlayerHp', php); setW('#bEnergy', p.energy);
    const setT = (id, t) => { const el = $(id); if (el) el.textContent = t; };
    setT('#bEnemyHpText', fmt(Math.round(shownEHp)) + ' / ' + fmt(e.maxHp));
    setT('#bPlayerHpText', fmt(Math.round(shownPHp)) + ' / ' + fmt(p.maxHp) + ' 气血');
    setT('#bPlayerDodge', '闪避 ' + p.dodge.toFixed(1) + '% · 暴击 ' + p.crit.toFixed(1) + '%');
    setT('#bRound', '第 ' + b.round + (b.roundLimit ? ' / ' + b.roundLimit : '') + ' 回合');
    const hint = $('#bModeHint');
    if (hint) {
      let txt = '';
      if (st.opts.mode === 'worldboss') {
        const wb = E.ensureWorldBoss(S);
        if (wb) txt = '每日挑战余 ' + wb.attempts + ' 次 · ' + b.roundLimit + ' 回合上限';
      } else if (st.opts.mode === 'bounty') {
        const meta = D.MODES && D.MODES.bounty;
        const total = (meta && meta.daily) || 3;
        txt = '第 ' + (Number(st.opts.bountyIndex || 0) + 1) + ' / ' + total + ' 令 · 超时不消耗悬赏令';
      }
      hint.textContent = txt;
      hint.classList.toggle('hidden', !txt);
    }
    const sh = $('#bEnemyShield');
    if (sh) { if (e.shield > 0) { sh.classList.remove('hidden'); sh.textContent = '护盾 ' + fmt(e.shield); } else sh.classList.add('hidden'); }
    stsChips('#bEnemyStatus', [
      e.enraged ? { text: '狂暴', cls: 'bad' } : null,
      (!e.worldboss && !e.bounty && e.isBoss) ? { text: '首领', cls: 'gold' } : null
    ].filter(Boolean));
    stsChips('#bPlayerStatus', [
      p.dot ? { text: p.dot.name + ' · ' + p.dot.turns + ' 回合', cls: 'bad' } : null,
      p.weakenTurns > 0 ? { text: '攻↓ ' + Math.round((p.weakenAmt || 0) * 100) + '% · ' + p.weakenTurns + ' 回合', cls: 'bad' } : null,
      p.pillBuffed ? { text: '破境丹', cls: 'gold' } : null,
      sk ? { text: sk.name, cls: 'jade' } : null,
      b.pet ? { text: b.pet.name + ' 助战', cls: 'jade' } : null
    ].filter(Boolean));
    const auto = $('#bAutoBtn'), sp = $('#bSpeedBtn');
    if (auto) { auto.classList.toggle('on', st.auto); auto.textContent = st.auto ? '自动 · 开' : '自动 · 关'; }
    if (sp) sp.textContent = SPEEDS[st.speed].label;
    const att = $('#bAttackBtn'), ult = $('#bUltBtn'), pill = $('#bPillBtn'), pillN = $('#bPillCount'), en = $('#bEnergyLabel');
    const potions = Math.floor(S.items.pill_heal || 0);
    const locked = st.animating || st.ended || b.over;
    if (att) att.disabled = st.auto || locked;
    if (pill) pill.disabled = st.auto || locked || p.potionsUsed >= 1 || potions < 1 || p.hp >= p.maxHp;
    if (ult) ult.disabled = st.auto || locked || p.energy < 100;
    if (att) att.classList.toggle('disabled-auto', st.auto);
    if (ult) ult.classList.toggle('ready', p.energy >= 100);
    if (pillN) pillN.textContent = potions > 0 ? (p.potionsUsed >= 1 ? '已用' : '×' + potions) : '无';
    if (en) en.textContent = '气 ' + Math.floor(p.energy) + ' / 100';
    const logEl = $('#bLog');
    if (logEl) {
      const lines = st.log.slice(-2);
      logEl.innerHTML = lines.map((ln, i) => '<span class="' + (i === lines.length - 1 ? 'last' : '') + '">' + esc(ln) + '</span>').join('');
    }
  }

  function clearTimer() { if (st && st.timer) { clearTimeout(st.timer); st.timer = null; } }
  function clearTimers() {
    if (st) {
      if (st.timer) { clearTimeout(st.timer); st.timer = null; }
      if (st.nextTimer) { clearTimeout(st.nextTimer); st.nextTimer = null; }
    }
  }
  function scheduleAuto() {
    if (!st || !st.open || !st.battle) return;
    clearTimer();
    if (!st.auto || st.battle.over || st.ended || st.animating) return;
    st.timer = setTimeout(function () {
      st.timer = null;
      if (!st || !st.open || st.auto !== true) return;
      if (st.battle.over || st.ended || st.animating) return;
      autoTurn();
    }, SPEEDS[st.speed].ms);
  }
  function autoTurn() {
    if (!st || !st.battle || st.battle.over || st.animating) return;
    const S = App().getS();
    const action = E.autoAction(st.battle, Math.floor(S.items.pill_heal || 0));
    turn(action);
  }
  function turn(action) {
    if (!st || !st.battle || st.battle.over || st.ended || st.animating) return;
    const S = App().getS(), b = st.battle;
    clearTimer();
    const before = b.player.potionsUsed;
    // 取行动前的气血，供 60fps 逐帧扣血使用
    const view = { php: b.player.hp, ehp: b.enemy.hp };
    const events = E.battleTurn(b, action);
    if (b.player.potionsUsed > before) {
      S.items.pill_heal = Math.max(0, Math.floor(S.items.pill_heal || 0) - 1);
      st.usedPillThisBattle = true;
    }
    (events || []).forEach(ev => {
      if (ev.k === 'log' && ev.text) st.log.push(ev.text);
    });
    if (st.log.length > 12) st.log = st.log.slice(-12);
    const beats = buildBeats(events, b);
    st.animating = true;
    updateBattleDOM();
    startAnim(beats, view, function () {
      if (!st || !st.open) return;
      st.animating = false;
      updateBattleDOM();
      if (b.over) { finishBattle(); return; }
      if (st.auto) scheduleAuto();
    });
  }

  function frontierNext(S, regionId) {
    const region = E.regionById(regionId);
    if (!region) return null;
    const cleared = (S.adventure[region.id] && S.adventure[region.id].cleared) || 0;
    if (region.stages === Infinity) return cleared + 1;
    return cleared < region.stages ? cleared + 1 : null;
  }

  function finishBattle() {
    if (!st || st.ended) return;
    st.ended = true;
    st.animating = false;
    clearTimers();
    const S = App().getS(), b = st.battle;
    if (b.mode === 'worldboss') {
      st.result = E.settleWorldBoss(S, b) || { xp: 0, stones: 0, core: 0, yb: 0, levels: 0, damage: 0, attemptsLeft: 0, worldbossKilled: false };
      App().save();
      if (st.result.worldbossKilled) { App().sfx('victory'); App().haptic(30); }
      else if (b.over === 'win') { App().sfx('victory'); App().haptic(18); }
      else { App().sfx('defeat'); App().haptic(12); }
      showWorldBossResult();
      return;
    }
    if (b.mode === 'bounty') {
      if (b.over === 'win') {
        st.reward = E.grantBountyWin(S, b) || { xp: 0, stones: 0, herb: 0, core: 0, items: [], yb: 0, levels: 0, bountyDone: true };
        App().sfx('victory'); App().haptic(20);
        App().save();
        showBountyResult('win');
      } else {
        App().sfx('defeat'); App().haptic(12);
        showBountyResult(b.over === 'timeout' ? 'timeout' : 'lose');
      }
      return;
    }
    App().save();
    if (b.over === 'win') {
      if (b.mode === 'tribulation') {
        st.result = E.grantTribulationWin(S, b);
        App().sfx('victory'); App().haptic(30);
        App().save();
        showTribulationResult();
      } else {
        const region = E.regionById(st.opts.regionId);
        st.reward = E.grantAdventureWin(S, b);
        App().sfx('victory'); App().haptic(20);
        App().save();
        if (st.repeat) {
          const next = frontierNext(S, st.opts.regionId);
          if (next !== null) {
            st.pendingNext = next;
    st.log.push('—— 战斗胜利：' + (st.reward.firstClear ? '首次通关奖励 +' + fmt(st.reward.yb) + ' 元宝，' : '') + '灵石 +' + fmt(st.reward.stones) + '，修为 +' + fmt(st.reward.xp) + ' ——');
            updateBattleDOM();
            st.nextTimer = setTimeout(function () {
              st.nextTimer = null;
              if (!st || !st.open) return;
              newBattle({ mode: 'adventure', regionId: st.opts.regionId, stage: st.pendingNext, autoRepeat: true });
            }, SPEEDS[st.speed].ms + 260);
            return;
          }
          st.repeat = false;
        }
        showAdventureResult('win');
      }
    } else {
      App().sfx('defeat'); App().haptic(15);
      if (b.mode === 'tribulation') showTribulationResult(); else showAdventureResult('lose');
    }
  }

  function closeResult() { const r = $('#battleResult'); if (r) { r.classList.add('hidden'); r.innerHTML = ''; } }

  function rewardRows(reward) {
    if (!reward) return '';
    const rows = [];
    rows.push('<div><span>修为</span><b>+' + fmt(reward.xp) + '</b></div>');
    rows.push('<div><span>灵石</span><b>+' + fmt(reward.stones) + '</b></div>');
    if (reward.herb) rows.push('<div><span>灵草</span><b>+' + fmt(reward.herb) + '</b></div>');
    if (reward.core) rows.push('<div><span>妖丹</span><b>+' + fmt(reward.core) + '</b></div>');
    if (reward.yb) rows.push('<div><span>元宝</span><b class="gold">+' + fmt(reward.yb) + '</b></div>');
    let html = '<div class="gain-grid battle-gain">' + rows.join('') + '</div>';
    if (reward.levels > 0) html += '<p class="hint">修为精进，自动提升了 ' + reward.levels + ' 层。</p>';
    if (reward.items && reward.items.length) {
      html += '<div class="drop-list">' + reward.items.map(x => {
        const it = x.item, rc = D.RARITY[it.rarity].color;
        return '<div class="drop-row"><span class="drop-glyph serif" style="color:' + rc + ';border-color:' + rc + '66">' + D.SLOT[it.slot].glyph + '</span><div><b style="color:' + rc + '">' + E.itemName(it) + '</b><small>' + D.RARITY[it.rarity].name + ' · ' + E.itemBonusText(E.itemMain(it)) + (x.sold ? ' · 行囊已满，自动回收 +' + fmt(x.price) + ' 灵石' : ' · 已入行囊') + '</small></div></div>';
      }).join('') + '</div>';
    }
    return html;
  }

  function showAdventureResult(outcome) {
    const S = App().getS(), b = st.battle, region = E.regionById(st.opts.regionId);
    const r = $('#battleResult'); if (!r) return;
    let next = null;
    if (outcome === 'win') {
      if (region) {
        const cleared = (S.adventure[region.id] && S.adventure[region.id].cleared) || 0;
        if (region.stages === Infinity) next = cleared + 1;
        else if (b.stage === st.opts.clearedBefore + 1) {
          next = cleared < region.stages ? cleared + 1 : null;
        } else {
          next = b.stage + 1 <= region.stages ? b.stage + 1 : null;
        }
      }
      st.resultNext = next;
    }
    r.classList.remove('hidden');
    if (outcome === 'win') {
      const rw = st.reward || {};
      const clearedAll = rw.regionCleared;
      r.innerHTML = '<div class="result-card">' +
        '<div class="result-head"><span class="result-seal serif win">胜</span><div><h2 class="serif">' + (clearedAll ? '秘境通关' : '战斗胜利') + '</h2><small>' + esc(region.name) + ' · ' + E.stageLabel(region, b.stage) + (b.enemy.isBoss ? ' · 首领已伏诛' : '') + '</small></div></div>' +
      (rw.firstClear ? '<div class="first-clear">' + (clearedAll ? '首次通关此秘境！' : '首次通关里程碑！') + ' 额外获得 ' + fmt(rw.yb) + ' 元宝</div>' : '') +
        rewardRows(rw) +
        (clearedAll ? '<p class="hint">' + esc(region.name) + ' 已完全通关，可继续探索更高境界的秘境。</p>' : '') +
        '<div class="result-actions">' +
        (next !== null ? '<button class="btn primary" data-act="battle-result-next">继续 · ' + E.stageLabel(region, next) + '</button>' : '') +
        '<button class="btn ghost" data-act="battle-result-exit">' + (next !== null ? '收工返回' : '返回秘境') + '</button>' +
        '</div></div>';
    } else {
      r.innerHTML = '<div class="result-card lose">' +
        '<div class="result-head"><span class="result-seal serif lose">败</span><div><h2 class="serif">道心受挫</h2><small>' + esc(region.name) + ' · ' + E.stageLabel(region, b.stage) + '</small></div></div>' +
        '<p class="result-text">此战未捷，并非道途尽头。回到洞府强化装备、培养灵宠，或再凝神参悟几番，再来一雪前耻。</p>' +
        '<div class="result-actions"><button class="btn primary" data-act="battle-result-retry">再战此关</button><button class="btn ghost" data-act="battle-result-exit">返回</button></div>' +
        '</div>';
    }
  }

  function showTribulationResult() {
    const S = App().getS(), b = st.battle, r = $('#battleResult'); if (!r) return;
    r.classList.remove('hidden');
    if (b.over === 'win') {
      const tr = st.result || {};
      const realm = D.REALMS[tr.realm] || D.REALMS[S.realm];
      r.innerHTML = '<div class="result-card trib-win">' +
        '<div class="result-head"><span class="result-seal serif win">破</span><div><h2 class="serif">破境成功</h2><small>心魔已伏，道心愈明</small></div></div>' +
        '<div class="realm-reveal"><span class="serif">' + realm.name + '</span><p>' + realm.slogan + '</p></div>' +
        '<div class="gain-grid battle-gain"><div><span>破境奖励</span><b class="gold">+' + fmt(tr.yb) + ' 元宝</b></div><div><span>当前境界</span><b>' + E.realmTitle(S) + '</b></div></div>' +
        (tr.unlockedRegion ? '<div class="first-clear">新秘境开启：' + tr.unlockedRegion.name + ' 已在「历练」中等待你的到来。</div>' : '') +
        '<div class="result-actions"><button class="btn primary" data-act="battle-result-cultivate">继续修行</button></div>' +
        '</div>';
    } else {
      r.innerHTML = '<div class="result-card lose">' +
        '<div class="result-head"><span class="result-seal serif lose">劫</span><div><h2 class="serif">心魔未破</h2><small>渡劫失败，境界无损</small></div></div>' +
        '<p class="result-text">心魔映照的是你此刻的道。回到洞府强化装备、培养灵宠，或备一枚破境丹，再来渡此心劫。</p>' +
        '<div class="result-actions"><button class="btn primary" data-act="battle-result-retry">再战心魔</button><button class="btn ghost" data-act="battle-result-exit">返回修行</button></div>' +
        '</div>';
    }
  }

  function showWorldBossResult() {
    const S = App().getS(), b = st.battle, r = $('#battleResult'); if (!r) return;
    const rw = st.result || {};
    const wb = E.ensureWorldBoss(S) || { hp: 0, maxHp: 1, attempts: 0 };
    const killed = !!rw.worldbossKilled;
    const timeout = b.over === 'timeout';
    const title = killed ? '魔尊伏诛' : (timeout ? '鏖战未歇' : (b.over === 'win' ? '击退魔尊' : '道心受挫'));
    const seal = killed ? '斩' : (timeout ? '战' : (b.over === 'win' ? '胜' : '败'));
    const pct = wb.maxHp ? Math.max(0, Math.min(100, wb.hp / wb.maxHp * 100)) : 0;
    const canRetry = !killed && wb.hp > 0 && wb.attempts > 0;
    r.innerHTML = '<div class="result-card boss-result' + (killed ? ' boss-killed' : '') + '">' +
      '<div class="result-head"><span class="result-seal serif ' + (killed ? 'win' : 'lose') + '">' + seal + '</span><div><h2 class="serif">' + title + '</h2><small>世界首领 · ' + esc((D.MODES.worldboss && D.MODES.worldboss.title) || b.enemy.name) + '</small></div></div>' +
      '<div class="boss-result-hp"><div class="boss-hp-top"><span>魔尊气血</span><b>' + fmt(wb.hp) + ' / ' + fmt(wb.maxHp) + '</b></div><div class="bar hp"><i style="width:' + pct.toFixed(1) + '%"></i></div></div>' +
      '<div class="gain-grid battle-gain"><div><span>本次伤害</span><b>' + fmt(rw.damage) + '</b></div><div><span>今日剩余</span><b>' + fmt(wb.attempts) + ' 次</b></div></div>' +
      rewardRows(rw) +
      (killed
        ? '<div class="first-clear">今日魔尊已伏诛，丰厚奖励已收入囊中，明日将再度降临。</div>'
        : (wb.attempts <= 0
          ? '<p class="hint">今日问剑次数已尽，明日再来与魔尊一较高下。</p>'
          : (timeout ? '<p class="hint">二十回合已至，魔尊余威犹存，再战可继续削减其气血。</p>' : ''))) +
      '<div class="result-actions">' +
      (canRetry ? '<button class="btn primary" data-act="battle-result-retry">再战首领 · 余 ' + wb.attempts + ' 次</button>' : '') +
      '<button class="btn ' + (canRetry ? 'ghost' : 'primary') + '" data-act="battle-result-exit">' + (killed ? '收工返回' : '返回历练') + '</button>' +
      '</div></div>';
    r.classList.remove('hidden');
  }

  function showBountyResult(outcome) {
    const S = App().getS(), b = st.battle, r = $('#battleResult'); if (!r) return;
    const entry = E.bountyById(S, st.opts.bountyIndex);
    const rw = st.reward || {};
    const win = outcome === 'win', timeout = outcome === 'timeout';
    const title = win ? '悬赏达成' : (timeout ? '追缉超时' : '追缉未果');
    const sub = (entry ? entry.title : b.enemy.name) + ' · ' + (entry ? entry.regionName : (b.enemy.regionName || '妖王悬赏'));
    let html = '<div class="result-card bounty-result' + (win ? '' : ' lose') + '">' +
      '<div class="result-head"><span class="result-seal serif ' + (win ? 'win' : 'lose') + '">' + (win ? '缉' : (timeout ? '限' : '失')) + '</span><div><h2 class="serif">' + title + '</h2><small>' + esc(sub) + '</small></div></div>';
    if (win) {
      html += rewardRows(rw) +
        '<div class="first-clear">悬赏令已完成，可返回悬赏榜查看下一张悬赏令。</div>';
    } else {
      html += '<p class="result-text">' + (timeout
        ? '二十回合内未能拿下此獠。回到洞府强化装备、培养灵宠，携更锋利的剑再来追缉。'
        : '此妖王修为高深，此战未捷。莫急，磨砺道心后自能将其擒下。') + '</p>';
    }
    html += '<div class="result-actions">' +
      ((!win && entry && !entry.done) ? '<button class="btn primary" data-act="battle-result-retry">再战妖王</button>' : '') +
      '<button class="btn ' + ((win || !entry || entry.done) ? 'primary' : 'ghost') + '" data-act="battle-result-exit">返回悬赏榜</button>' +
      '</div></div>';
    r.innerHTML = html;
    r.classList.remove('hidden');
  }

  B.close = function (silent) {
    if (!st) return;
    const endedRegion = st.opts && st.opts.mode === 'adventure' ? st.opts.regionId : null;
    clearTimers();
    stopAnim();
    st.open = false;
    const root = $('#battleRoot');
    if (root) { root.classList.add('hidden'); root.innerHTML = ''; }
    st = null;
    if (!silent) {
      if (endedRegion) App().syncRegionLayer(endedRegion);
      App().save();
      App().renderAll();
    }
  };

  B.askExit = function () {
    if (!st || !st.open) return;
    if (st.battle && st.battle.over) { B.close(); return; }
    // 确认框期间暂停自动战斗，取消后恢复，避免「还在思考，战斗已经结束」
    if (!st.autoPaused) {
      st.autoPaused = st.auto;
      if (st.auto) { st.auto = false; clearTimer(); updateBattleDOM(); }
    }
    App().openConfirm('撤出战斗', '此时撤出不会结算本场奖励，已消耗的丹药也不会返还。', function () { B.close(); }, {
      confirmText: '撤出战斗', cancelText: '继续战斗', danger: true,
      onCancel: function () {
        if (!st || !st.open) return;
        if (st.autoPaused) {
          st.auto = true; st.autoPaused = false;
          updateBattleDOM();
          if (st.battle && !st.battle.over) scheduleAuto();
        }
      }
    });
  };

  function handleBattleClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el || !st || !st.open) return;
    if (el.disabled) return;
    const act = el.dataset.act;
    if (act.indexOf('battle-') !== 0) return;
    // 动画播放中仍允许切换自动/倍速与呼出撤离确认，避免出剑请求在结算前抢先进入
    if (st.animating && act !== 'battle-auto' && act !== 'battle-speed' && act !== 'battle-exit') return;
    App().sfx('click');
    if (act === 'battle-exit') { B.askExit(); return; }
    if (st.ended) {
      if (act === 'battle-result-exit') {
        App().haptic(5);
        // go back to where we came from; for tribulation make sure cultivation is visible
        const wasMode = st.opts.mode;
        B.close();
        if (wasMode === 'tribulation') App().switchTab('cultivate');
        else if (wasMode === 'worldboss' || wasMode === 'bounty') {
          App().switchTab('adventure');
          App().openLayer(wasMode);
        }
        return;
      }
      if (act === 'battle-result-cultivate') { B.close(); App().switchTab('cultivate'); return; }
      if (act === 'battle-result-next') {
        const regionId = st.opts.regionId, nextStage = st.resultNext;
        if (nextStage === null || nextStage === undefined) return;
        App().haptic(5);
        newBattle({ mode: 'adventure', regionId: regionId, stage: nextStage, autoRepeat: false });
        return;
      }
      if (act === 'battle-result-retry') {
        App().haptic(5);
        const o = st.opts, S = App().getS();
        if (o.mode === 'tribulation') {
          if (!E.canBreak(S)) { B.close(); App().switchTab('cultivate'); return; }
          newBattle({ mode: 'tribulation', usePill: false, autoRepeat: false });
        } else if (o.mode === 'worldboss') {
          const wb = E.ensureWorldBoss(S);
          if (!wb || wb.hp <= 0) { App().toast('今日魔尊已伏诛，明日再来', 'bad'); return; }
          if (wb.attempts <= 0) { App().toast('今日问剑次数已尽', 'bad'); return; }
          newBattle({ mode: 'worldboss', usePill: false, autoRepeat: false });
        } else if (o.mode === 'bounty') {
          const entry = E.bountyById(S, o.bountyIndex);
          if (!entry) { App().toast('悬赏令已失效', 'bad'); return; }
          if (entry.done) { App().toast('此悬赏令已完成', 'bad'); return; }
          newBattle({ mode: 'bounty', bountyIndex: o.bountyIndex, usePill: false, autoRepeat: false });
        } else {
          newBattle({ mode: 'adventure', regionId: o.regionId, stage: o.stage, autoRepeat: false });
        }
        return;
      }
      return;
    }
    if (act === 'battle-auto') {
      st.auto = !st.auto;
      const S = App().getS(); S.settings.auto = st.auto;
      if (st.auto) scheduleAuto(); else clearTimer();
      updateBattleDOM();
      return;
    }
    if (act === 'battle-speed') {
      st.speed = (st.speed + 1) % SPEEDS.length;
      updateBattleDOM();
      if (st.auto && !st.battle.over) scheduleAuto();
      return;
    }
    if (act === 'battle-attack') { if (!st.auto) turn('attack'); return; }
    if (act === 'battle-ult') { if (!st.auto) turn('ult'); return; }
    if (act === 'battle-pill') { if (!st.auto) turn('pill'); return; }
  }

  function bind() {
    const root = document.getElementById('battleRoot');
    if (root) root.addEventListener('click', handleBattleClick);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
})();
