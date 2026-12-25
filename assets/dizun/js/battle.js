/* 帝尊世界 · 战斗界面 */
(function () {
  'use strict';
  const DZ = window.DZ, D = DZ.Data, E = DZ.Engine, V = DZ.Visual || {};
  const B = DZ.BattleUI = DZ.BattleUI || {};
  const App = () => DZ.App;
  const SPEEDS = [{ label: '×1', ms: 820 }, { label: '×2', ms: 500 }, { label: '×3', ms: 280 }];
  let st = null;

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
    st = { open: true, battle: null, opts: null, speed: 0, auto: S.settings.auto !== false, autoPaused: false, repeat: false, timer: null, nextTimer: null, log: [], result: null, resultNext: null, pendingNext: null, usedPillThisBattle: false, ended: false };
    $('#battleRoot').classList.remove('hidden');
    newBattle(opts);
  };

  function newBattle(opts) {
    const S = App().getS();
    if (!S) return;
    opts = opts || {};
    const err = validateOpen(S, opts);
    if (err) { App().toast(err, 'bad'); B.close(); return; }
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
    st.result = null; st.reward = null; st.resultNext = null; st.pendingNext = null; st.ended = false;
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
    const heroModel = V.heroSVG ? V.heroSVG(skin && skin.id, { cls: 'model-hero' }) : '';
    const enemySigil = '<span class="model-sigil serif" id="bEnemyGlyph" aria-hidden="true">' + e.glyph + '</span>';
    const playerSigil = '<span class="model-sigil serif" id="bPlayerGlyph" aria-hidden="true">' + esc(p.glyph) + '</span>';
    root.innerHTML =
      '<div class="battle' + modeCls + '" id="battleScreen">' +
      '<div class="battle-bg" style="background-image:url(\'' + bg + '\')"></div><div class="battle-veil"></div>' +
      '<div class="battle-top">' +
      '<button class="battle-round-btn" data-act="battle-exit" aria-label="退出战斗">' + iconClose() + '</button>' +
      '<div class="battle-title"><span class="bt-main serif">' + esc(title) + '</span><small id="bRound">第 0 回合</small><small class="b-mode-hint hidden" id="bModeHint"></small></div>' +
      '<div class="battle-tools"><button class="tool-btn" id="bAutoBtn" data-act="battle-auto">自动</button><button class="tool-btn" id="bSpeedBtn" data-act="battle-speed">×1</button></div>' +
      '</div>' +
      '<div class="battle-arena">' +
      '<div class="battle-side enemy-side">' +
      '<div class="enemy-head"><span class="enemy-tag ' + typeCls + '">' + typeTag + '</span><span class="enemy-el">' + esc(enemyEl) + '</span></div>' +
      '<div class="enemy-name serif">' + esc(enemyLabel) + (e.isFinal && !e.worldboss && !e.bounty ? '<em> · 镇守</em>' : '') + '</div>' +
      '<div class="model-stage enemy-model-stage" id="bEnemyStage">' +
      (enemyModel || ('<div class="seal enemy-seal el-' + elKey(e.el) + '"><span class="seal-glyph serif">' + e.glyph + '</span></div>')) +
      enemySigil +
      '<div class="fx-layer enemy" id="bEnemyFx"></div>' +
      '</div>' +
      '<div class="bar hp enemy"><i id="bEnemyHp"></i></div>' +
      '<div class="hp-row"><span id="bEnemyHpText"></span><span class="shield-chip hidden" id="bEnemyShield"></span></div>' +
      '<div class="battle-intel">' + e.abilities.map(a => a.name).join(' · ') + '</div>' +
      '<div class="status-row" id="bEnemyStatus"></div>' +
      '</div>' +
      '<div class="arena-mid"><span class="vs">VS</span></div>' +
      '<div class="battle-side player-side">' +
      '<div class="player-row">' +
      '<div class="model-stage player-model-stage" id="bPlayerStage">' +
      (heroModel || '<div class="seal player-seal"><span class="seal-glyph serif">' + esc(p.glyph) + '</span></div>') +
      playerSigil +
      (b.pet ? '<div class="pet-orb" title="' + esc(b.pet.name) + '"><span class="serif">' + b.pet.glyph + '</span></div>' : '') +
      '<div class="fx-layer player" id="bPlayerFx"></div>' +
      '</div>' +
      '<div class="player-info"><div class="player-name"><b>' + esc(p.name) + '</b><span>' + esc(p.realmTitle) + '</span></div>' +
      '<div class="bar hp player"><i id="bPlayerHp"></i></div><div class="hp-row"><span id="bPlayerHpText"></span><span id="bPlayerDodge"></span></div>' +
      '<div class="bar energy"><i id="bEnergy"></i></div>' +
      '<div class="status-row" id="bPlayerStatus"></div></div>' +
      '</div></div>' +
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
  function spawnImpact(side, kind, crit) {
    const stage = stageEl(side); if (!stage) return;
    const node = document.createElement('span');
    node.className = 'impact-ring ' + (kind || 'dmg') + (crit ? ' crit' : '');
    stage.appendChild(node);
    setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 760);
  }
  function spawnMark(side, text) {
    const stage = stageEl(side); if (!stage) return;
    const node = document.createElement('span');
    node.className = 'battle-mark';
    node.textContent = text || '闪';
    stage.appendChild(node);
    setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 760);
  }
  function flashBattle(kind) {
    const screen = $('#battleScreen'); if (!screen) return;
    const cls = kind === 'ult' ? 'flash-ult' : 'flash-crit';
    screen.classList.remove('flash-crit', 'flash-ult', 'battle-shake');
    void screen.offsetWidth;
    screen.classList.add(cls);
    if (kind === 'ult' || kind === 'crit') screen.classList.add('battle-shake');
    setTimeout(function () {
      if (!screen) return;
      screen.classList.remove('flash-crit', 'flash-ult', 'battle-shake');
    }, 440);
  }
  function animateFx(fx) {
    const target = fx.side === 'enemy' ? 'enemy' : 'player';
    const targetEl = stageEl(target);
    const attackerEl = stageEl(target === 'enemy' ? 'player' : 'enemy');
    switch (fx.kind) {
      case 'dmg':
      case 'crit':
      case 'ult':
      case 'pet':
        if (target === 'enemy') {
          pulseClass(attackerEl, fx.kind === 'ult' ? 'hero-ult' : (fx.kind === 'pet' ? 'pet-attack' : 'hero-attack'), 520);
          pulseClass(targetEl, 'monster-hit', 520);
        } else {
          pulseClass(attackerEl, 'monster-attack', 520);
          pulseClass(targetEl, 'hero-hit', 520);
        }
        spawnImpact(target, fx.kind, fx.crit || fx.kind === 'ult');
        if (fx.crit || fx.kind === 'ult') flashBattle(fx.kind === 'ult' ? 'ult' : 'crit');
        break;
      case 'dot':
        pulseClass(targetEl, 'dot-hit', 600);
        spawnImpact(target, 'dot', false);
        break;
      case 'dodge':
        pulseClass(targetEl, 'dodge', 520);
        spawnMark(target, '闪');
        break;
      case 'heal':
        pulseClass(targetEl, 'heal', 680);
        spawnImpact(target, 'heal', false);
        break;
      case 'shield':
        if (fx.text && String(fx.text).indexOf('攻') >= 0) {
          pulseClass(targetEl, 'debuffed', 620);
        } else {
          pulseClass(targetEl, 'shielded', 680);
          spawnImpact(target, 'shield', false);
        }
        break;
      case 'buff':
        pulseClass(targetEl, 'buffed', 680);
        break;
      default:
        break;
    }
  }
  function renderFx(fx) {
    const layer = $('#b' + (fx.side === 'enemy' ? 'Enemy' : 'Player') + 'Fx');
    if (!layer) return;
    animateFx(fx);
    const el = document.createElement('span');
    el.className = 'float fx-' + fx.kind + (fx.crit ? ' crit' : '');
    el.textContent = fx.text;
    el.style.setProperty('--fx-x', (Math.random() * 42 - 21).toFixed(1) + 'px');
    layer.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 950);
  }
  function processEvents(events) {
    (events || []).forEach(ev => {
      if (ev.k === 'log') { if (ev.text) st.log.push(ev.text); }
      else if (ev.k === 'fx') renderFx(ev);
    });
    if (st.log.length > 12) st.log = st.log.slice(-12);
  }
  function playTurnSfx(events) {
    let kind = null;
    (events || []).forEach(ev => {
      if (ev.k !== 'fx') return;
      if (ev.kind === 'ult' || (ev.kind === 'crit' && ev.side === 'enemy')) kind = 'ult';
      else if (!kind && (ev.kind === 'heal' || ev.kind === 'shield')) kind = 'heal';
      else if (!kind && ev.kind === 'dmg' && ev.side === 'player') kind = 'hurt';
      else if (!kind && (ev.kind === 'dmg' || ev.kind === 'pet') && ev.side === 'enemy') kind = 'hit';
    });
    if (kind) App().sfx(kind);
    if ((events || []).some(ev => ev.k === 'fx' && ev.crit)) App().haptic(10);
  }
  function stsChips(id, chips) {
    const el = $(id); if (!el) return;
    el.innerHTML = chips.map(c => '<span class="sts ' + (c.cls || '') + '">' + c.text + '</span>').join('');
  }
  function updateBattleDOM() {
    if (!st || !st.battle) return;
    const S = App().getS(), b = st.battle, p = b.player, e = b.enemy, sk = E.skinOf(S);
    const ehp = Math.max(0, e.hp / e.maxHp * 100), php = Math.max(0, p.hp / p.maxHp * 100);
    const setW = (id, v) => { const el = $(id); if (el) el.style.width = Math.max(0, Math.min(100, v)).toFixed(1) + '%'; };
    setW('#bEnemyHp', ehp); setW('#bPlayerHp', php); setW('#bEnergy', p.energy);
    const setT = (id, t) => { const el = $(id); if (el) el.textContent = t; };
    setT('#bEnemyHpText', fmt(e.hp) + ' / ' + fmt(e.maxHp));
    setT('#bPlayerHpText', fmt(p.hp) + ' / ' + fmt(p.maxHp) + ' 气血');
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
    if (att) att.disabled = st.auto || b.over || st.ended;
    if (pill) pill.disabled = st.auto || b.over || st.ended || p.potionsUsed >= 1 || potions < 1 || p.hp >= p.maxHp;
    if (ult) ult.disabled = st.auto || b.over || st.ended || p.energy < 100;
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
    if (!st.auto || st.battle.over || st.ended) return;
    st.timer = setTimeout(function () {
      st.timer = null;
      if (!st || !st.open || st.auto !== true) return;
      if (st.battle.over || st.ended) return;
      autoTurn();
    }, SPEEDS[st.speed].ms);
  }
  function autoTurn() {
    if (!st || !st.battle || st.battle.over) return;
    const S = App().getS();
    const action = E.autoAction(st.battle, Math.floor(S.items.pill_heal || 0));
    turn(action);
  }
  function turn(action) {
    if (!st || !st.battle || st.battle.over || st.ended) return;
    const S = App().getS(), b = st.battle;
    const before = b.player.potionsUsed;
    const events = E.battleTurn(b, action);
    if (b.player.potionsUsed > before) {
      S.items.pill_heal = Math.max(0, Math.floor(S.items.pill_heal || 0) - 1);
      st.usedPillThisBattle = true;
    }
    processEvents(events);
    playTurnSfx(events);
    updateBattleDOM();
    if (b.over) { finishBattle(); return; }
    if (st.auto) scheduleAuto();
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
