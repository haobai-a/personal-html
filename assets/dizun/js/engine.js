/* 帝尊世界 · 核心数值与战斗引擎（纯逻辑，可在浏览器或 Node 中运行） */
(function (root) {
  'use strict';
  const DZ = root.DZ = root.DZ || {};
  const D = DZ.Data;
  const E = DZ.Engine = DZ.Engine || {};
  // 世界数值缩放：与 data.js 的 SCALE 保持一致
  const W = D.SCALE || 1;
  const SAVE_VERSION = 2;
  E.SCALE = W;
  E.SAVE_VERSION = SAVE_VERSION;
  // 修为成长与挂机产出：数值整体放大后，修为门槛额外上调、挂机倍率下调
  E.XP_NEED_BASE = 60 * W;
  E.XP_CURVE = 1.42;
  E.XP_LEVEL_STEP = 0.12;
  E.IDLE_XP_SCALE = 0.3;
  E.REALM_XP_BONUS = 0.02;
  E.REALM_STONE_BONUS = 0.05;

  /* ------------------------------------------------------------------ utils */
  E._rng = Math.random;
  E.random = function () { return E._rng(); };
  function rnd() { return E._rng(); }
  function rand(a, b) { return a + (b - a) * rnd(); }
  function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
  function round(n) { return Math.round(n); }
  function round2(n) { return Math.round(n * 100) / 100; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  E.clamp = clamp;
  function uid() { return 'i' + Date.now().toString(36) + Math.floor(rnd() * 1e7).toString(36); }

  E.dateKey = function (d) {
    const t = new Date(d || Date.now());
    const p = n => (n < 10 ? '0' + n : '' + n);
    return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate());
  };
  E.regionById = function (id) { return D.REGIONS.find(r => r.id === id); };
  E.regionIndex = function (id) { return Math.max(0, D.REGIONS.findIndex(r => r.id === id)); };
  E.realm = function (i) { return D.REALMS[clamp(i, 0, D.REALMS.length - 1)]; };
  E.realmMax = D.REALMS.length - 1;
  // 关卡敌人强度系数（集中管理，方便做数值平衡与自动校验）
  E.BALANCE = {
    normal: { hp: 1.25, atk: 0.78, def: 0.50 },
    elite: { hp: 1.80, atk: 1.00, def: 0.60 },
    boss: { hp: 2.60, atk: 1.15, def: 0.68 },
    finalBoss: { hp: 1.05, atk: 1.02 }
  };

  E.pow = function (s) { return s.realm + (s.level - 1) / 9; };
  E.baseAt = function (pow) {
    const m = Math.pow(1.40, pow);
    return { hp: 160 * m * W, atk: 28 * m * W, def: 8 * m * W, crit: 5 + 0.18 * pow, dodge: 3 + 0.12 * pow };
  };
  E.xpNeed = function (s) {
    const p = E.pow(s);
    return Math.round(E.XP_NEED_BASE * Math.pow(E.XP_CURVE, p) * (1 + E.XP_LEVEL_STEP * (s.level - 1)));
  };
  // 旧版（v1）修为门槛，仅用于迁移旧存档的修为进度
  function legacyXpNeed(realm, level) {
    return Math.round(30 * Math.pow(1.38, realm + (level - 1) / 9) * (1 + 0.10 * (level - 1)));
  }
  E.realmTitle = function (s) {
    return D.REALMS[s.realm].name + ' ' + D.LEVEL_CN[s.level - 1] + '层';
  };
  E.fullTitleOf = function (realm, level) {
    return D.REALMS[realm].name + ' ' + D.LEVEL_CN[level - 1] + '层';
  };

  /* ------------------------------------------------------------------ state */
  function dailyDefaults(now) {
    return {
      date: E.dateKey(now), counts: { battle: 0, insight: 0, enhance: 0, alchemy: 0, gacha: 0, boss: 0, sweep: 0, worldboss: 0, bounty: 0 },
      claimed: {}, exchangeCount: 0
    };
  }
  function emptyStats() {
    return {
      wins: 0, battles: 0, bosses: 0, crafts: 0, gachas: 0, realmBreakthroughs: 0,
      enhanceMax: 0, stonePeak: 0, towerClear: 0, secretClear: 0, endlessMax: 0, worldboss: 0, bounty: 0
    };
  }
  E.emptyStats = emptyStats;

  E.newState = function (name, skinId) {
    const now = Date.now();
    const s = {
      version: SAVE_VERSION, name: (name || '无名散修').trim().slice(0, 12) || '无名散修',
      createdAt: now, lastTick: now,
      realm: 0, level: 1, xp: 0,
      stones: 120 * W, yuanbao: 100 * W,
      items: { pill_heal: 3, pill_xp: 1, pill_break: 0, herb: 4, core: 2 },
      bag: [], equipped: { weapon: null, robe: null, ring: null, talisman: null },
      pets: [], activePet: null,
      buildings: { array: 0, forge: 0, vein: 0, garden: 0 },
      adventure: {}, firstClear: {},
      skins: (D.SKINS || []).filter(x => x.starter).map(x => x.id),
      skin: (D.SKIN && D.SKIN[skinId] && D.SKIN[skinId].starter) ? skinId : ((D.SKINS || []).find(x => x.starter) || { id: 'green' }).id,
      worldboss: null, bounty: null,
      stats: emptyStats(),
      daily: dailyDefaults(now),
      achievements: {},
      gacha: { equipPity: 0, petPity: 0 },
      cooldowns: { insightUntil: 0 },
      settings: { sound: true, haptics: true, auto: true },
      flags: {}
    };
    D.REGIONS.forEach(r => { s.adventure[r.id] = { cleared: 0 }; s.firstClear[r.id] = []; });
    s.equipped.weapon = E.makeItem(s, { slot: 'weapon', rarity: 'fan', tier: 0, forceAffixes: 0 });
    s.equipped.robe = E.makeItem(s, { slot: 'robe', rarity: 'fan', tier: 0, forceAffixes: 0 });
    return s;
  };

  E.normalize = function (s) {
    if (!s || typeof s !== 'object') return null;
    const rawVersion = parseInt(s.version, 10) || 1;
    const rawStones = s.stones, rawYuanbao = s.yuanbao;
    const d = E.newState(s.name || '无名散修');
    ['version', 'name', 'createdAt', 'lastTick', 'realm', 'level', 'xp', 'stones', 'yuanbao', 'bag', 'pets', 'activePet',
      'buildings', 'adventure', 'firstClear', 'stats', 'daily', 'achievements', 'gacha', 'cooldowns', 'settings', 'flags', 'equipped', 'items', 'skins', 'skin', 'worldboss', 'bounty']
      .forEach(k => { if (s[k] === undefined || s[k] === null) s[k] = d[k]; });
    s.realm = clamp(parseInt(s.realm, 10) || 0, 0, D.REALMS.length - 1);
    s.level = clamp(parseInt(s.level, 10) || 1, 1, 9);
    s.xp = Math.max(0, Number(s.xp) || 0);
    s.stones = Math.max(0, Number(s.stones) || 0);
    s.yuanbao = Math.max(0, Number(s.yuanbao) || 0);
    if (!Array.isArray(s.bag)) s.bag = [];
    if (!Array.isArray(s.pets)) s.pets = [];
    s.bag = s.bag.filter(it => it && it.slot && it.rarity);
    s.pets = s.pets.filter(p => p && D.PET[p.id]);
    ['array', 'forge', 'vein', 'garden'].forEach(k => { s.buildings[k] = Math.max(0, parseInt(s.buildings[k], 10) || 0); });
    ['weapon', 'robe', 'ring', 'talisman'].forEach(k => { if (s.equipped[k] === undefined) s.equipped[k] = null; });
    Object.keys(d.items).forEach(k => { if (s.items[k] === undefined) s.items[k] = 0; });
    Object.keys(d.stats).forEach(k => { if (s.stats[k] === undefined) s.stats[k] = 0; });
    D.REGIONS.forEach(r => {
      if (!s.adventure[r.id] || typeof s.adventure[r.id] !== 'object') s.adventure[r.id] = { cleared: 0 };
      if (typeof s.adventure[r.id].cleared !== 'number') s.adventure[r.id].cleared = 0;
      if (!Array.isArray(s.firstClear[r.id])) s.firstClear[r.id] = [];
    });
    if (!s.daily || typeof s.daily !== 'object') s.daily = dailyDefaults(Date.now());
    if (!s.daily.counts) s.daily.counts = dailyDefaults(Date.now()).counts;
    Object.keys(dailyDefaults(Date.now()).counts).forEach(k => { if (s.daily.counts[k] === undefined) s.daily.counts[k] = 0; });
    if (!s.daily.claimed) s.daily.claimed = {};
    if (s.daily.exchangeCount === undefined) s.daily.exchangeCount = 0;
    if (!s.gacha) s.gacha = { equipPity: 0, petPity: 0 };
    if (!s.cooldowns) s.cooldowns = { insightUntil: 0 };
    if (!s.settings) s.settings = { sound: true, haptics: true, auto: true };
    if (!s.flags) s.flags = {};
    if (s.activePet && !s.pets.some(p => p.id === s.activePet)) s.activePet = null;
    // 皮肤：初始外观永远保留，已拥有外观去重并校正当前穿戴
    const starterSkins = (D.SKINS || []).filter(x => x.starter).map(x => x.id);
    if (!Array.isArray(s.skins)) s.skins = [];
    s.skins = s.skins.filter((id, i, arr) => D.SKIN[id] && arr.indexOf(id) === i);
    starterSkins.forEach(id => { if (s.skins.indexOf(id) < 0) s.skins.push(id); });
    if (!D.SKIN[s.skin] || s.skins.indexOf(s.skin) < 0) s.skin = starterSkins[0] || 'green';
    if (!s.worldboss || typeof s.worldboss !== 'object') s.worldboss = null;
    if (!s.bounty || typeof s.bounty !== 'object') s.bounty = null;
    // v1 存档迁移到 v2：货币按世界倍数补齐，修为进度按旧/新门槛等比例换算
    if (rawVersion < SAVE_VERSION) {
      s.stones = Math.max(0, Number(rawStones) || 0) * W;
      s.yuanbao = Math.max(0, Number(rawYuanbao) || 0) * W;
      s.stats.stonePeak = (Number(s.stats.stonePeak) || 0) * W;
      const oldNeed = legacyXpNeed(s.realm, s.level);
      if (oldNeed > 0) s.xp = Math.min(E.xpNeed(s), Math.round(s.xp * E.xpNeed(s) / oldNeed));
    }
    s.version = SAVE_VERSION;
    return s;
  };

  E.loadState = function (raw) {
    try {
      const s = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return E.normalize(s);
    } catch (e) { return null; }
  };

  E.ensureDaily = function (s, now) {
    const key = E.dateKey(now || Date.now());
    if (!s.daily || s.daily.date !== key) {
      const d = dailyDefaults(now || Date.now());
      s.daily = d;
    }
    if (!s.daily.counts) s.daily.counts = dailyDefaults(now || Date.now()).counts;
    Object.keys(dailyDefaults(now || Date.now()).counts).forEach(k => { if (s.daily.counts[k] === undefined) s.daily.counts[k] = 0; });
    return s.daily;
  };

  /* ------------------------------------------------------------------ skins */
  E.skinOf = function (s) {
    const meta = s && D.SKIN && D.SKIN[s.skin];
    return meta || (D.SKINS && D.SKINS[0]) || null;
  };
  E.ownsSkin = function (s, id) {
    return !!(s && D.SKIN && D.SKIN[id] && Array.isArray(s.skins) && s.skins.indexOf(id) >= 0);
  };
  E.buySkin = function (s, id) {
    const meta = D.SKIN && D.SKIN[id];
    if (!meta) return { ok: false, reason: '外观不存在' };
    if (E.ownsSkin(s, id)) return { ok: false, reason: '已拥有此套外观' };
    const price = Math.max(0, Number(meta.price) || 0);
    if (price > 0 && s.yuanbao < price) return { ok: false, reason: '元宝不足，需要 ' + Math.ceil(price) + ' 元宝' };
    if (price > 0) s.yuanbao -= price;
    if (!Array.isArray(s.skins)) s.skins = [];
    s.skins.push(id);
    s.skin = id;
    return { ok: true, skin: meta, price: price };
  };
  E.equipSkin = function (s, id) {
    const meta = D.SKIN && D.SKIN[id];
    if (!meta) return { ok: false, reason: '外观不存在' };
    if (!E.ownsSkin(s, id)) return { ok: false, reason: '尚未拥有此套外观' };
    s.skin = id;
    return { ok: true, skin: meta };
  };

  /* ------------------------------------------------------------------ world boss */
  E.ensureWorldBoss = function (s) {
    const meta = D.MODES && D.MODES.worldboss;
    if (!meta) return null;
    const key = E.dateKey();
    if (!s.worldboss || s.worldboss.date !== key) {
      const stats = E.computeStats(s);
      const hp = Math.max(1200, Math.round(stats.cp * 2.4 + stats.hp * 1.2));
      s.worldboss = {
        date: key, hp: hp, maxHp: hp,
        atk: Math.max(40, Math.round(stats.hp * 0.055 + stats.atk * 0.10 + 12 * W)),
        def: Math.max(10, Math.round(stats.def * 0.75 + stats.atk * 0.08)),
        attempts: meta.attempts, damage: 0, killed: false, killDate: ''
      };
    }
    s.worldboss.attempts = Math.max(0, Math.floor(Number(s.worldboss.attempts) || 0));
    s.worldboss.damage = Math.max(0, Number(s.worldboss.damage) || 0);
    s.worldboss.hp = Math.max(0, Math.min(Number(s.worldboss.maxHp) || 0, Number(s.worldboss.hp) || 0));
    return s.worldboss;
  };
  E.worldBossSlainToday = function (s) {
    const wb = E.ensureWorldBoss(s);
    return !!(wb && wb.hp <= 0);
  };
  E.makeWorldBossEnemy = function (s) {
    const meta = D.MODES.worldboss, wb = E.ensureWorldBoss(s);
    if (!meta || !wb) return null;
    const abilities = (meta.abilityPool || ['heavy', 'burn', 'shield']).map(makeAbility);
    return {
      name: meta.title, glyph: meta.glyph, el: meta.el, trait: meta.trait,
      regionId: 'worldboss', regionName: '世界首领 · ' + meta.title, stage: 0,
      isBoss: true, isElite: false, isFinal: true, worldboss: true,
      hp: wb.hp, maxHp: wb.maxHp, atk: wb.atk, def: wb.def, shield: 0, enraged: false,
      abilities: abilities, metric: 0
    };
  };
  E.settleWorldBoss = function (s, b) {
    if (!b || b.mode !== 'worldboss') return null;
    const wb = E.ensureWorldBoss(s);
    if (!wb) return null;
    const start = Math.max(0, Number(b.startEnemyHp) || 0);
    const left = Math.max(0, Math.min(start, b.enemy.hp));
    const dealt = Math.max(0, start - left);
    const sameDay = b.bossDate === wb.date;
    if (sameDay) {
      const wasSlain = wb.hp <= 0;
      wb.hp = left;
      wb.damage += dealt;
      wb.attempts = Math.max(0, wb.attempts - 1);
      if (left <= 0) {
        wb.hp = 0; wb.killed = true;
        if (!wasSlain) wb.killDate = wb.date;
      }
    }
    const xpGain = Math.max(1, Math.round(dealt * 0.3 * (1 + 0.06 * s.realm)));
    const stones = Math.max(1, Math.round(dealt * 0.6 * (1 + 0.08 * s.realm)));
    const gotXp = E.grantXp(s, xpGain);
    s.stones += stones;
    const reward = {
      xp: gotXp.xp, stones: stones, herb: 0, core: 0, items: [], yb: 0, levels: gotXp.levels,
      damage: dealt, worldboss: true, worldbossKilled: left <= 0, attemptsLeft: wb.attempts,
      kills: 0
    };
    s.stats.battles = (s.stats.battles || 0) + 1;
    s.daily.counts.battle = (s.daily.counts.battle || 0) + 1;
    s.daily.counts.worldboss = (s.daily.counts.worldboss || 0) + 1;
    if (left <= 0 && sameDay) {
      const before = Number(b.startEnemyHp) || 0;
      const wasSlain = b.bossWasSlain === true;
      if (!wasSlain) {
        const yb = Math.round((80 + s.realm * 30) * W);
        const core = 4 + Math.floor(s.realm * 1.5);
        s.yuanbao += yb;
        s.items.core = (s.items.core || 0) + core;
        s.stats.worldboss = (s.stats.worldboss || 0) + 1;
        s.stats.wins = (s.stats.wins || 0) + 1;
        s.stats.bosses = (s.stats.bosses || 0) + 1;
        s.daily.counts.boss = (s.daily.counts.boss || 0) + 1;
        reward.yb += yb; reward.core += core; reward.kills = 1;
      }
    }
    E.trackPeak(s);
    return reward;
  };

  /* ------------------------------------------------------------------ daily bounties */
  E.ensureBounties = function (s) {
    const meta = D.MODES && D.MODES.bounty;
    if (!meta) return null;
    const key = E.dateKey();
    if (!s.bounty || s.bounty.date !== key || !Array.isArray(s.bounty.list) || s.bounty.list.length !== meta.daily) {
      const pool = D.REGIONS.filter(r => r.stages !== Infinity && E.regionUnlocked(s, r));
      const regions = pool.length ? pool : [D.REGIONS[0]];
      const list = [];
      const used = [];
      for (let i = 0; i < meta.daily; i++) {
        let region = regions[(i + Math.floor(rnd() * regions.length)) % regions.length];
        let guard = 0;
        while (used.some(u => u.rid === region.id && u.bi === (i % 3)) && guard++ < 8) {
          region = regions[Math.floor(rnd() * regions.length)];
        }
        const bi = i % 3;
        used.push({ rid: region.id, bi: bi });
        const base = region.bosses[bi] || region.bosses[0];
        const hpMul = 1.10 + 0.12 * i;
        const atkMul = 0.88 + 0.04 * i;
        list.push({
          id: 'bounty' + i, index: i, regionId: region.id, bossIndex: bi,
          name: base.n, glyph: base.g, el: base.el, trait: base.tr,
          title: ['追缉', '擒拿', '诛灭'][i] + ' · ' + base.n,
          regionName: region.name,
          hpMul: hpMul, atkMul: atkMul, done: false, attempts: 0,
          reward: {
            stones: Math.round((100 + s.realm * 45) * W * (1 + 0.25 * i)),
            yb: Math.round((18 + s.realm * 9) * W),
            core: 2 + Math.floor(s.realm / 2) + i,
            herb: 1 + i
          }
        });
      }
      s.bounty = { date: key, list: list };
    }
    return s.bounty;
  };
  E.bountyById = function (s, idx) {
    const b = E.ensureBounties(s);
    return b && b.list[idx] ? b.list[idx] : null;
  };
  E.makeBountyEnemy = function (s, idx) {
    const entry = E.bountyById(s, idx);
    if (!entry) return null;
    const region = E.regionById(entry.regionId) || D.REGIONS[0];
    const e = E.makeStageEnemy(entry.regionId, (entry.bossIndex + 1) * 10);
    e.name = '悬赏 · ' + entry.name;
    e.trait = entry.trait + ' · 悬赏';
    e.regionName = region.name + ' · 悬赏令';
    e.hp = Math.round(e.hp * entry.hpMul);
    e.maxHp = e.hp;
    e.atk = Math.round(e.atk * entry.atkMul);
    e.bountyIndex = idx;
    e.bounty = true;
    return e;
  };
  E.grantBountyWin = function (s, b) {
    if (!b || b.mode !== 'bounty' || b.over !== 'win') return null;
    const entry = E.bountyById(s, b.bountyIndex);
    if (!entry) return null;
    if (entry.done) return { xp: 0, stones: 0, herb: 0, core: 0, items: [], yb: 0, levels: 0, bountyDone: true, duplicate: true };
    entry.done = true;
    entry.attempts = (entry.attempts || 0) + 1;
    const rw = entry.reward || {};
    const gotXp = E.grantXp(s, Math.round((40 + s.realm * 30) * W));
    const stones = Math.round(rw.stones || 0), yb = Math.round(rw.yb || 0), core = Math.round(rw.core || 0), herb = Math.round(rw.herb || 0);
    s.stones += stones; s.yuanbao += yb;
    s.items.core = (s.items.core || 0) + core;
    s.items.herb = (s.items.herb || 0) + herb;
    s.stats.wins = (s.stats.wins || 0) + 1;
    s.stats.battles = (s.stats.battles || 0) + 1;
    s.stats.bounty = (s.stats.bounty || 0) + 1;
    s.daily.counts.bounty = (s.daily.counts.bounty || 0) + 1;
    s.daily.counts.battle = (s.daily.counts.battle || 0) + 1;
    E.trackPeak(s);
    return { xp: gotXp.xp, stones: stones, herb: herb, core: core, items: [], yb: yb, levels: gotXp.levels, bountyDone: true };
  };

  /* ------------------------------------------------------------------ items */
  E.makeItem = function (s, opts) {
    opts = opts || {};
    const slot = opts.slot || pick(D.SLOTS).id;
    let rarityId = opts.rarity;
    if (!rarityId) rarityId = D.RARITIES[E.rollRarityIdx()].id;
    const r = D.RARITY[rarityId] || D.RARITY.fan;
    const tier = opts.tier !== undefined ? opts.tier : E.pow(s);
    const nAffix = opts.forceAffixes !== undefined ? opts.forceAffixes : r.affixes;
    const affixes = [];
    const keys = Object.keys(D.AFFIXES);
    for (let i = 0; i < nAffix; i++) {
      const k = keys.splice(Math.floor(rnd() * keys.length), 1)[0];
      if (!k) break;
      const a = D.AFFIXES[k];
      const factor = 0.8 + 0.15 * r.idx;
      const v = rand(a.min, a.max) * factor;
      affixes.push({ k: k, v: (k === 'atkPct' || k === 'hpPct' || k === 'defPct') ? Math.round(v * 1000) / 1000 : Math.round(v * 10) / 10 });
    }
    return { uid: uid(), slot: slot, rarity: rarityId, tier: Math.round(tier * 1000) / 1000, enh: 0, affixes: affixes };
  };

  E.rollRarityIdx = function (floor) {
    floor = floor || 0;
    const pool = D.RARITIES.map((r, i) => ({ i: i, w: r.weight })).filter(x => x.i >= floor);
    const total = pool.reduce((a, b) => a + b.w, 0);
    let roll = rnd() * total;
    for (const x of pool) { roll -= x.w; if (roll <= 0) return x.i; }
    return pool.length ? pool[pool.length - 1].i : 0;
  };
  E.rollRarity = function (floor) { return D.RARITIES[E.rollRarityIdx(floor)]; };

  E.itemName = function (item) {
    const slot = D.SLOT[item.slot];
    return D.RARITY_PREFIX[item.rarity] + '·' + (slot ? slot.base : '法器');
  };
  E.itemMain = function (item) {
    const r = D.RARITY[item.rarity] || D.RARITY.fan;
    const enh = item.enh || 0;
    const tier = item.tier || 0;
    const m = Math.pow(1.38, tier) * r.mult * (1 + 0.06 * enh);
    switch (item.slot) {
      case 'weapon': return { stat: 'atk', label: '攻击', value: Math.round(6 * m * W) };
      case 'robe': return { stat: 'hp', label: '气血', value: Math.round(36 * m * W) };
      case 'ring': return { stat: 'crit', label: '暴击', value: round2((2.6 + 0.10 * tier) * r.mult * (1 + 0.05 * enh)) };
      case 'talisman': return { stat: 'def', label: '防御', value: Math.round(3.2 * m * W) };
      default: return { stat: 'atk', label: '攻击', value: 0 };
    }
  };
  E.affixText = function (a) {
    const meta = D.AFFIXES[a.k];
    if (!meta) return '';
    if (a.k === 'atkPct' || a.k === 'hpPct' || a.k === 'defPct') return '+' + (a.v * 100).toFixed(1) + '% ' + meta.name;
    return '+' + Number(a.v).toFixed(1) + '% ' + meta.name;
  };
  E.itemStats = function (item) {
    const out = { atk: 0, hp: 0, def: 0, atkPct: 0, hpPct: 0, defPct: 0, crit: 0, dodge: 0, lifesteal: 0 };
    if (!item) return out;
    const main = E.itemMain(item);
    if (main.stat === 'atk' || main.stat === 'hp' || main.stat === 'def') out[main.stat] += main.value;
    else out[main.stat] = (out[main.stat] || 0) + main.value;
    (item.affixes || []).forEach(a => {
      if (a.k === 'atkPct' || a.k === 'hpPct' || a.k === 'defPct') out[a.k] += a.v;
      else out[a.k] = (out[a.k] || 0) + a.v;
    });
    return out;
  };
  E.itemAffixSummary = function (item) {
    return (item.affixes || []).map(E.affixText).join(' · ');
  };
  E.itemPrice = function (item) {
    const r = D.RARITY[item.rarity] || D.RARITY.fan;
    return Math.max(1, Math.round(10 * Math.pow(1.38, item.tier || 0) * r.sell * W));
  };
  E.itemByUid = function (s, uid) {
    for (const k of Object.keys(s.equipped)) if (s.equipped[k] && s.equipped[k].uid === uid) return { item: s.equipped[k], where: 'equipped', slot: k };
    const it = s.bag.find(i => i.uid === uid);
    return it ? { item: it, where: 'bag', slot: it.slot } : null;
  };
  E.addToBag = function (s, item) {
    if (s.bag.length >= 40) {
      const price = E.itemPrice(item);
      s.stones += price;
      E.trackPeak(s);
      return { sold: true, price: price };
    }
    s.bag.push(item);
    return { sold: false, price: 0 };
  };
  E.enhanceCost = function (item) {
    return {
      stones: Math.round(22 * Math.pow(1.38, item.tier || 0) * (1 + 0.45 * (item.enh || 0)) * W),
      core: 1 + Math.floor((item.enh || 0) / 3)
    };
  };
  E.enhanceItem = function (s, item) {
    if (!item) return { ok: false, reason: '未找到装备' };
    if ((item.enh || 0) >= 20) return { ok: false, reason: '已强化至 +20 巅峰' };
    const c = E.enhanceCost(item);
    if (Math.floor(s.stones) < c.stones) return { ok: false, reason: '灵石不足' };
    if (Math.floor(s.items.core || 0) < c.core) return { ok: false, reason: '妖丹不足' };
    s.stones -= c.stones; s.items.core -= c.core;
    item.enh = (item.enh || 0) + 1;
    s.stats.enhanceMax = Math.max(s.stats.enhanceMax || 0, item.enh);
    E.ensureDaily(s);
    s.daily.counts.enhance = (s.daily.counts.enhance || 0) + 1;
    return { ok: true, item: item, cost: c };
  };
  E.sellItem = function (s, uid) {
    const idx = s.bag.findIndex(i => i.uid === uid);
    if (idx < 0) return { ok: false, reason: '物品不在行囊中' };
    const item = s.bag.splice(idx, 1)[0];
    const price = E.itemPrice(item);
    s.stones += price;
    E.trackPeak(s);
    return { ok: true, price: price, item: item };
  };
  E.equipItem = function (s, uid) {
    const idx = s.bag.findIndex(i => i.uid === uid);
    if (idx < 0) return { ok: false, reason: '物品不在行囊中' };
    const item = s.bag.splice(idx, 1)[0];
    const old = s.equipped[item.slot];
    s.equipped[item.slot] = item;
    if (old) s.bag.push(old);
    return { ok: true, replaced: old || null };
  };
  E.unequip = function (s, slot) {
    const item = s.equipped[slot];
    if (!item) return { ok: false, reason: '该位置没有装备' };
    if (s.bag.length >= 40) return { ok: false, reason: '行囊已满' };
    s.equipped[slot] = null;
    s.bag.push(item);
    return { ok: true };
  };
  E.sellBelow = function (s, maxRarityIdx) {
    let count = 0, total = 0;
    s.bag = s.bag.filter(it => {
      if (D.RARITY[it.rarity].idx <= maxRarityIdx) {
        count++; total += E.itemPrice(it);
        return false;
      }
      return true;
    });
    s.stones += total;
    E.trackPeak(s);
    return { count: count, price: total };
  };
  E.trackPeak = function (s) {
    if (!s.stats) s.stats = emptyStats();
    s.stats.stonePeak = Math.max(s.stats.stonePeak || 0, Math.floor(s.stones || 0));
  };

  /* ------------------------------------------------------------------ stats */
  E.activePet = function (s) {
    if (!s.pets || !s.pets.length) return null;
    let p = s.pets.find(x => x.id === s.activePet);
    if (!p) p = s.pets[0];
    return p;
  };
  E.petMaxLevel = function (s) { return 10 + s.realm * 2; };
  E.petUpgradeCost = function (s, pet) {
    return {
      stones: Math.round(20 * Math.pow(1.38, E.pow(s)) * Math.pow(1.5, (pet.level || 1) - 1) * W),
      core: 1 + Math.floor((pet.level || 1) / 3)
    };
  };
  E.petDamage = function (stats) {
    if (!stats.pet) return 0;
    return round(stats.atk * stats.petBase * (1 + stats.petDmgPct));
  };
  E.computeStats = function (s) {
    const base = E.baseAt(E.pow(s));
    const add = { atk: 0, hp: 0, def: 0 };
    let pctAtk = 0, pctHp = 0, pctDef = 0;
    let crit = base.crit, dodge = base.dodge, lifesteal = 0;
    ['weapon', 'robe', 'ring', 'talisman'].forEach(slot => {
      const it = s.equipped ? s.equipped[slot] : null;
      if (!it) return;
      const st = E.itemStats(it);
      add.atk += st.atk; add.hp += st.hp; add.def += st.def;
      pctAtk += st.atkPct; pctHp += st.hpPct; pctDef += st.defPct;
      crit += st.crit; dodge += st.dodge; lifesteal += st.lifesteal;
    });
    const b = s.buildings || {};
    pctAtk += 0.05 * (b.forge || 0);
    pctHp += 0.05 * (b.vein || 0);
    let xpPct = 0.06 * (b.array || 0);
    let stonePct = 0.10 * (b.vein || 0);
    const petDmgPct = 0.12 * (b.garden || 0);
    let pet = null, petBase = 0;
    const ap = E.activePet(s);
    if (ap) {
      pet = D.PET[ap.id];
      const lv = ap.level || 1;
      const mul = 1 + 0.06 * (lv - 1);
      if (pet) {
        const ps = pet.passive || {};
        pctAtk += (ps.atkPct || 0) / 100 * mul;
        pctHp += (ps.hpPct || 0) / 100 * mul;
        pctDef += (ps.defPct || 0) / 100 * mul;
        crit += (ps.crit || 0) * mul;
        dodge += (ps.dodge || 0) * mul;
        xpPct += (ps.xpPct || 0) / 100 * mul;
        petBase = (pet.base || 0.2) * (1 + 0.08 * (lv - 1));
      }
    }
    const hp = round((base.hp + add.hp) * (1 + pctHp));
    const atk = round((base.atk + add.atk) * (1 + pctAtk));
    const def = round((base.def + add.def) * (1 + pctDef));
    crit = clamp(crit, 0, 60);
    dodge = clamp(dodge, 0, 35);
    lifesteal = clamp(lifesteal, 0, 25);
    const cp = Math.round(hp * 0.35 + atk * 3.2 + def * 2.5 + crit * 15 + dodge * 12 + (pet ? petBase * atk * 1.1 : 0));
    return {
      hp: hp, atk: atk, def: def, crit: crit, dodge: dodge, lifesteal: lifesteal,
      xpPct: xpPct, stonePct: stonePct, petBase: petBase, petDmgPct: petDmgPct, pet: pet, petRecord: ap,
      cp: cp, power: E.pow(s)
    };
  };

  E.idleRates = function (s) {
    const st = E.computeStats(s);
    const base = Math.pow(1.38, E.pow(s));
    const rmXp = E.REALM_XP_BONUS * s.realm;
    const rmStone = E.REALM_STONE_BONUS * s.realm;
    const xpPerSec = 1.6 * W * E.IDLE_XP_SCALE * base * (1 + st.xpPct + rmXp);
    const stonesPerSec = 1.2 * W * base * (1 + st.stonePct + rmStone);
    const herbsPerMin = 0.35 * (1 + 0.02 * (s.buildings.array || 0));
    const coresPerMin = 0.12 * (1 + 0.02 * (s.buildings.forge || 0));
    return { xpPerSec: xpPerSec, stonesPerSec: stonesPerSec, herbsPerMin: herbsPerMin, coresPerMin: coresPerMin };
  };

  /* ------------------------------------------------------------------ realm */
  E.xpTotal = function (s) {
    let total = s.xp || 0;
    for (let l = 1; l < s.level; l++) total += E.xpNeed({ realm: s.realm, level: l });
    return total;
  };
  E.grantXp = function (s, amount) {
    const before = E.xpTotal(s);
    const levels = E.addXp(s, amount);
    const actual = Math.max(0, Math.round((E.xpTotal(s) - before) * 100) / 100);
    return { xp: actual, levels: levels };
  };
  E.addXp = function (s, amount) {
    if (!(amount > 0)) return 0;
    const lastRealm = D.REALMS.length - 1;
    let left = amount, levels = 0, guard = 0;
    while (left > 0 && guard++ < 300) {
      const need = E.xpNeed(s);
      if (s.level >= 9) {
        s.xp = Math.min(need, s.xp + left);
        break;
      }
      const room = need - s.xp;
      if (left < room) { s.xp += left; break; }
      left -= room; s.xp = 0; s.level++;
      levels++;
      if (s.realm === lastRealm && s.level >= 9) break;
    }
    return levels;
  };
  E.fullXp = function (s) {
    return s.level >= 9 && s.xp >= E.xpNeed(s) - 0.001;
  };
  E.canBreak = function (s) {
    return s.realm < D.REALMS.length - 1 && E.fullXp(s);
  };
  E.insight = function (s) {
    const now = Date.now();
    if (now < (s.cooldowns.insightUntil || 0)) return { ok: false, reason: '凝神中，稍后再悟' };
    const rates = E.idleRates(s);
    const gain = rates.xpPerSec * 15;
    const got = E.grantXp(s, gain);
    s.cooldowns.insightUntil = now + 4000;
    E.ensureDaily(s);
    s.daily.counts.insight = (s.daily.counts.insight || 0) + 1;
    return { ok: true, xp: got.xp, levels: got.levels, requested: gain };
  };

  /* ------------------------------------------------------------------ buildings */
  E.buildingMaxLevel = function (s, id) { return 4 * (s.realm + 1); };
  E.buildingCost = function (s, id) {
    const lv = s.buildings[id] || 0;
    const b = D.BUILDING[id];
    const stones = Math.round(32 * Math.pow(1.58, lv) * Math.pow(1.38, E.pow(s)) * W);
    const n = 2 + Math.floor(lv * 1.5);
    const mats = b.mat === 'both' ? { herb: n, core: Math.max(1, Math.floor(n / 2)) } : (b.mat === 'herb' ? { herb: n } : { core: n });
    return { stones: stones, mats: mats };
  };
  E.checkBuild = function (s, id) {
    if (!D.BUILDING[id]) return { ok: false, reason: '未知建筑' };
    const lv = s.buildings[id] || 0;
    const max = E.buildingMaxLevel(s, id);
    if (lv >= max) return { ok: false, reason: '已至当前境界可营造的上限' };
    const c = E.buildingCost(s, id);
    if (Math.floor(s.stones) < c.stones) return { ok: false, reason: '灵石不足' };
    for (const k of Object.keys(c.mats)) if (Math.floor(s.items[k] || 0) < c.mats[k]) return { ok: false, reason: (k === 'herb' ? '灵草' : '妖丹') + '不足' };
    return { ok: true, cost: c, max: max };
  };
  E.upgradeBuilding = function (s, id) {
    const chk = E.checkBuild(s, id);
    if (!chk.ok) return chk;
    s.stones -= chk.cost.stones;
    Object.keys(chk.cost.mats).forEach(k => { s.items[k] -= chk.cost.mats[k]; });
    s.buildings[id] = (s.buildings[id] || 0) + 1;
    return { ok: true, level: s.buildings[id], max: chk.max, cost: chk.cost };
  };

  /* ------------------------------------------------------------------ shop / alchemy / gacha */
  E.buy = function (s, itemId, qty) {
    const offer = D.SHOP_ITEMS.find(x => x.id === itemId);
    if (!offer) return { ok: false, reason: '没有这件商品' };
    const n = Math.floor(Number(qty) || 1);
    if (n < 1) return { ok: false, reason: '购买数量至少为 1' };
    if (n > 1000000000) return { ok: false, reason: '购买数量过大' };
    const total = offer.price * n;
    if (Math.floor(s.stones) < total) return { ok: false, reason: '灵石不足' };
    s.stones -= total;
    s.items[itemId] = (s.items[itemId] || 0) + n;
    return { ok: true, id: itemId, price: total, qty: n };
  };
  E.exchange = function (s) {
    E.ensureDaily(s);
    const ex = D.EXCHANGE;
    if ((s.daily.exchangeCount || 0) >= ex.dailyLimit) return { ok: false, reason: '今日兑换次数已用尽' };
    if (Math.floor(s.stones) < ex.stones) return { ok: false, reason: '灵石不足' };
    s.stones -= ex.stones;
    s.yuanbao += ex.yb;
    s.daily.exchangeCount = (s.daily.exchangeCount || 0) + 1;
    return { ok: true, yb: ex.yb, stones: ex.stones };
  };
  E.craft = function (s, recipeId) {
    const rec = D.RECIPES.find(r => r.id === recipeId);
    if (!rec) return { ok: false, reason: '丹方不存在' };
    if (Math.floor(s.stones) < (rec.cost.stones || 0)) return { ok: false, reason: '灵石不足' };
    for (const k of ['herb', 'core']) {
      if ((rec.cost[k] || 0) > 0 && Math.floor(s.items[k] || 0) < rec.cost[k]) return { ok: false, reason: (k === 'herb' ? '灵草' : '妖丹') + '不足' };
    }
    s.stones -= (rec.cost.stones || 0);
    if (rec.cost.herb) s.items.herb -= rec.cost.herb;
    if (rec.cost.core) s.items.core -= rec.cost.core;
    s.items[rec.out] = (s.items[rec.out] || 0) + 1;
    s.stats.crafts = (s.stats.crafts || 0) + 1;
    E.ensureDaily(s);
    s.daily.counts.alchemy = (s.daily.counts.alchemy || 0) + 1;
    return { ok: true, name: rec.name, out: rec.out };
  };

  const PET_RARITY_ORDER = ['fan', 'ling', 'xuan', 'di', 'tian', 'xian'];
  E.rollPetRarityIdx = function (floor) {
    floor = floor === undefined ? 1 : floor;
    const pool = Object.keys(D.PET_RARITY_WEIGHT).map(k => ({ i: PET_RARITY_ORDER.indexOf(k), w: D.PET_RARITY_WEIGHT[k] })).filter(x => x.i >= floor);
    const total = pool.reduce((a, b) => a + b.w, 0);
    let roll = rnd() * total;
    for (const x of pool) { roll -= x.w; if (roll <= 0) return x.i; }
    return pool.length ? pool[pool.length - 1].i : floor;
  };
  E.rollPetOfRarity = function (idx) {
    const rid = PET_RARITY_ORDER[idx];
    const pool = D.PETS.filter(p => p.rarity === rid);
    if (!pool.length) return D.PETS[0];
    const total = pool.reduce((a, b) => a + (b.weight || 1), 0);
    let roll = rnd() * total;
    for (const p of pool) { roll -= (p.weight || 1); if (roll <= 0) return p; }
    return pool[pool.length - 1];
  };

  E.drawEquip = function (s, count) {
    const g = D.GACHA.equip;
    const n = count === 10 ? 10 : 1;
    const cost = n === 10 ? g.cost10 : g.cost;
    if (Math.floor(s.yuanbao) < cost) return { ok: false, reason: '元宝不足' };
    s.yuanbao -= cost;
    E.ensureDaily(s);
    s.stats.gachas = (s.stats.gachas || 0) + n;
    s.daily.counts.gacha = (s.daily.counts.gacha || 0) + n;
    const results = [];
    let high = false;
    for (let i = 0; i < n; i++) {
      s.gacha.equipPity = (s.gacha.equipPity || 0) + 1;
      let idx, pity = false;
      if (s.gacha.equipPity >= g.pity) { idx = D.RARITIES.length - 1; pity = true; }
      else idx = E.rollRarityIdx();
      if (n === 10 && i === 9 && !high && idx < g.tenFloor) idx = g.tenFloor;
      if (idx >= g.tenFloor) high = true;
      if (idx === D.RARITIES.length - 1) s.gacha.equipPity = 0;
      const item = E.makeItem(s, { rarity: D.RARITIES[idx].id, tier: E.pow(s) + rand(-0.04, 0.08), slot: pick(D.SLOTS).id });
      const added = E.addToBag(s, item);
      results.push({ item: item, sold: added.sold, price: added.price, pity: pity });
    }
    return { ok: true, cost: cost, results: results, count: n };
  };

  E.drawPet = function (s, count) {
    const g = D.GACHA.pet;
    const n = count === 10 ? 10 : 1;
    const cost = n === 10 ? g.cost10 : g.cost;
    if (Math.floor(s.yuanbao) < cost) return { ok: false, reason: '元宝不足' };
    s.yuanbao -= cost;
    E.ensureDaily(s);
    s.stats.gachas = (s.stats.gachas || 0) + n;
    s.daily.counts.gacha = (s.daily.counts.gacha || 0) + n;
    const results = [];
    let high = false;
    for (let i = 0; i < n; i++) {
      s.gacha.petPity = (s.gacha.petPity || 0) + 1;
      let idx, pity = false;
      if (s.gacha.petPity >= g.pity) {
        idx = rnd() < 0.2 ? PET_RARITY_ORDER.length - 1 : 4;
        pity = true;
      } else idx = E.rollPetRarityIdx(1);
      if (n === 10 && i === 9 && !high && idx < g.tenFloor) idx = g.tenFloor;
      if (idx >= g.tenFloor) high = true;
      if (idx >= 4) s.gacha.petPity = 0;
      const pet = E.rollPetOfRarity(idx);
      const owned = s.pets.find(p => p.id === pet.id);
      if (owned) {
        const core = D.PET_DUP_CORE[pet.rarity] || 2;
        s.items.core = (s.items.core || 0) + core;
        results.push({ pet: pet, isNew: false, core: core });
      } else {
        s.pets.push({ id: pet.id, level: 1 });
        if (!s.activePet) s.activePet = pet.id;
        results.push({ pet: pet, isNew: true });
      }
    }
    return { ok: true, cost: cost, results: results, count: n };
  };

  E.setActivePet = function (s, id) {
    if (!s.pets.some(p => p.id === id)) return { ok: false, reason: '尚未收服该灵宠' };
    s.activePet = id;
    return { ok: true };
  };
  E.petUpgrade = function (s, id) {
    const pet = s.pets.find(p => p.id === id);
    if (!pet) return { ok: false, reason: '尚未收服该灵宠' };
    if (pet.level >= E.petMaxLevel(s)) return { ok: false, reason: '需提升境界方可继续培养' };
    const c = E.petUpgradeCost(s, pet);
    if (Math.floor(s.stones) < c.stones) return { ok: false, reason: '灵石不足' };
    if (Math.floor(s.items.core || 0) < c.core) return { ok: false, reason: '妖丹不足' };
    s.stones -= c.stones; s.items.core -= c.core; pet.level++;
    return { ok: true, level: pet.level };
  };

  /* ------------------------------------------------------------------ items use */
  E.useItem = function (s, id) {
    if (!s.items[id] || s.items[id] < 1) return { ok: false, reason: '没有这件物品' };
    if (id === 'pill_xp') {
      const rates = E.idleRates(s);
      const gain = rates.xpPerSec * 300;
      s.items.pill_xp -= 1;
      const got = E.grantXp(s, gain);
      return { ok: true, xp: got.xp, levels: got.levels, requested: gain };
    }
    if (id === 'pill_heal') return { ok: false, reason: '回春丹会在战斗危急时自动服用' };
    if (id === 'pill_break') return { ok: false, reason: '破境丹会在渡劫时服用' };
    return { ok: false, reason: '此物不可直接使用' };
  };

  /* ------------------------------------------------------------------ rewards / daily / achievements */
  E.rewardStones = function (s, factor) { return Math.round(factor * 10 * Math.pow(1.38, E.pow(s)) * W); };
  E.grantReward = function (s, reward) {
    const out = { yb: 0, stones: 0, items: {} };
    if (!reward) return out;
    if (reward.yb) { s.yuanbao += reward.yb; out.yb += reward.yb; }
    ['herb', 'core', 'pill_heal', 'pill_xp', 'pill_break'].forEach(k => {
      if (reward[k]) { s.items[k] = (s.items[k] || 0) + reward[k]; out.items[k] = reward[k]; }
    });
    if (reward.stonesFactor) {
      const st = E.rewardStones(s, reward.stonesFactor);
      s.stones += st; out.stones += st;
    }
    E.trackPeak(s);
    return out;
  };
  E.claimDaily = function (s, id) {
    E.ensureDaily(s);
    const task = D.DAILY_TASKS.find(t => t.id === id);
    if (!task) return { ok: false, reason: '任务不存在' };
    if (s.daily.claimed[id]) return { ok: false, reason: '已领取' };
    if ((s.daily.counts[id] || 0) < task.target) return { ok: false, reason: '尚未完成' };
    s.daily.claimed[id] = true;
    const got = E.grantReward(s, task.reward);
    return { ok: true, reward: got, task: task };
  };
  E.achievementValue = function (s, metric, ach) {
    switch (metric) {
      case 'realm': return s.realm;
      case 'wins': return s.stats.wins || 0;
      case 'enhanceMax': return s.stats.enhanceMax || 0;
      case 'crafts': return s.stats.crafts || 0;
      case 'petCount': return s.pets.length;
      case 'gachas': return s.stats.gachas || 0;
      case 'worldboss': return s.stats.worldboss || 0;
      case 'bounty': return s.stats.bounty || 0;
      case 'tower': return s.adventure.tower.cleared || 0;
      case 'secret': return s.adventure.secret.cleared || 0;
      case 'endless': return s.adventure.endless.cleared || 0;
      case 'stonePeak': return s.stats.stonePeak || 0;
      case 'buildingMax': return Math.max(s.buildings.array || 0, s.buildings.forge || 0, s.buildings.vein || 0, s.buildings.garden || 0);
      case 'regionClear': return (ach && ach.region && s.adventure[ach.region]) ? (s.adventure[ach.region].cleared || 0) : 0;
      default: return 0;
    }
  };
  E.claimAchievement = function (s, id) {
    const ach = D.ACHIEVEMENTS.find(a => a.id === id);
    if (!ach) return { ok: false, reason: '成就不存在' };
    if (s.achievements[id]) return { ok: false, reason: '已领取' };
    if (E.achievementValue(s, ach.metric, ach) < ach.target) return { ok: false, reason: '尚未达成' };
    s.achievements[id] = true;
    const got = E.grantReward(s, ach.reward);
    return { ok: true, reward: got, ach: ach };
  };

  /* ------------------------------------------------------------------ enemies */
  function makeAbility(type) {
    const def = D.ABILITIES[type];
    return { type: type, name: def ? def.name : type, cd: def ? def.cd : 3, cdLeft: 0 };
  }
  E.makeStageEnemy = function (regionId, stage) {
    const region = E.regionById(regionId) || D.REGIONS[0];
    const idx = E.regionIndex(region.id);
    stage = Math.max(1, Math.floor(stage));
    const isBoss = stage % 10 === 0;
    const isElite = stage % 10 === 5;
    let src;
    if (isBoss) {
      const arr = region.bosses;
      src = arr[(Math.ceil(stage / 10) - 1) % arr.length];
    } else {
      const arr = region.roster;
      src = arr[(stage - 1 + idx) % arr.length];
    }
    const metric = idx + (stage - 1) / 30;
    const mult = Math.pow(1.40, metric);
    const base = { hp: 160 * mult * W, atk: 28 * mult * W, def: 8 * mult * W };
    const B = E.BALANCE;
    let hm = B.normal.hp, am = B.normal.atk, dm = B.normal.def;
    if (isElite) { hm = B.elite.hp; am = B.elite.atk; dm = B.elite.def; }
    if (isBoss) { hm = B.boss.hp; am = B.boss.atk; dm = B.boss.def; }
    const isFinal = isBoss && region.stages === 30 && stage === 30;
    if (isFinal) { hm *= B.finalBoss.hp; am *= B.finalBoss.atk; }
    let types;
    if (isBoss) types = [region.bossAbilities[0], region.bossAbilities[1], region.eliteAbility];
    else if (isElite) types = [region.normalAbility, region.eliteAbility];
    else types = [region.normalAbility];
    const seen = {};
    const abilities = types.filter(t => t && !seen[t] && (seen[t] = true)).map(makeAbility);
    return {
      name: src.n, glyph: src.g, el: src.el, trait: src.tr,
      regionId: region.id, regionName: region.name, stage: stage,
      isBoss: isBoss, isElite: isElite, isFinal: !!isFinal,
      hp: Math.round(base.hp * hm), maxHp: Math.round(base.hp * hm),
      atk: Math.round(base.atk * am), def: Math.round(base.def * dm),
      shield: 0, enraged: false, abilities: abilities, metric: metric
    };
  };

  E.makeTribulationEnemy = function (s) {
    const next = D.REALMS[Math.min(s.realm + 1, D.REALMS.length - 1)];
    const metric = s.realm + 1.12;
    const m = Math.pow(1.40, metric);
    const hp = Math.round(160 * m * 0.88 * W);
    const atk = Math.round(28 * m * 0.60 * W);
    const def = Math.round(8 * m * 0.50 * W);
    const types = ['heavy', 'regen'];
    if (s.realm + 1 >= 3) types.push('shield');
    const seen = {};
    const abilities = types.filter(t => !seen[t] && (seen[t] = true)).map(makeAbility);
    return {
      name: '心魔劫', glyph: '劫', el: '雷', trait: '心魔', regionId: null,
      regionName: next.name + ' · 心魔劫', stage: 0, isBoss: true, isElite: false, isFinal: false,
      hp: hp, maxHp: hp, atk: atk, def: def, shield: 0, enraged: false, abilities: abilities, metric: metric
    };
  };

  /* ------------------------------------------------------------------ battle */
  E.createBattle = function (s, opts) {
    opts = opts || {};
    const mode = opts.mode || 'adventure';
    let enemy;
    let extra = {};
    if (mode === 'tribulation') enemy = E.makeTribulationEnemy(s);
    else if (mode === 'worldboss') {
      enemy = E.makeWorldBossEnemy(s);
      if (!enemy) return null;
      const wb = E.ensureWorldBoss(s);
      extra = { bossDate: wb.date, bossWasSlain: wb.hp <= 0, roundLimit: 20 };
    } else if (mode === 'bounty') {
      enemy = E.makeBountyEnemy(s, opts.bountyIndex);
      if (!enemy) return null;
      extra = { bountyIndex: opts.bountyIndex, roundLimit: 20 };
    } else enemy = E.makeStageEnemy(opts.regionId || (D.REGIONS[0] && D.REGIONS[0].id), opts.stage);
    const stats = E.computeStats(s);
    let hp = stats.hp, atk = stats.atk, def = stats.def;
    let pillUsed = false;
    if (opts.usePill) { hp = Math.round(hp * 1.25); atk = Math.round(atk * 1.25); def = Math.round(def * 1.25); pillUsed = true; }
    const p = {
      name: s.name, glyph: (s.name || '道').slice(0, 1), realmTitle: E.realmTitle(s),
      skin: s.skin || 'green',
      hp: hp, maxHp: hp, atk: atk, def: def, crit: stats.crit, dodge: stats.dodge, lifesteal: stats.lifesteal,
      energy: 30, potionsUsed: 0, dot: null, pillBuffed: pillUsed, weakenTurns: 0, weakenAmt: 0
    };
    let pet = null;
    const ap = E.activePet(s);
    if (ap) {
      const meta = D.PET[ap.id];
      if (meta) {
        const mul = 1 + 0.08 * ((ap.level || 1) - 1);
        const petBase = (meta.base || 0.2) * mul;
        pet = {
          id: meta.id, name: meta.name, glyph: meta.glyph, el: meta.el, rarity: meta.rarity, level: ap.level || 1,
          damage: round(atk * petBase * (1 + stats.petDmgPct))
        };
      }
    }
    return Object.assign({
      mode: mode, regionId: opts.regionId || null, stage: opts.stage || 0, enemy: enemy, player: p, pet: pet,
      round: 0, over: null, regionName: enemy.regionName, usePill: pillUsed,
      startEnemyHp: enemy.hp, roundLimit: extra.roundLimit || 0
    }, extra);
  };

  E.autoAction = function (b, potionCount) {
    if (b.over) return null;
    if (potionCount > 0 && b.player.potionsUsed < 1 && b.player.hp <= b.player.maxHp * 0.35) return 'pill';
    if (b.player.energy >= 100) return 'ult';
    return 'attack';
  };

  E.battleTurn = function (b, action) {
    if (!b || b.over) return [];
    const ev = [];
    const p = b.player, e = b.enemy;
    const variance = () => 0.92 + rnd() * 0.16;
    b.round++;
    const log = (who, text, fx) => { ev.push({ k: 'log', who: who, text: text }); if (fx) { fx.k = 'fx'; ev.push(fx); } };
    const finish = (result) => { b.over = result; };
    const applyToEnemy = (dmg) => {
      let d = Math.max(0, Math.round(dmg));
      const absorbed = Math.min(e.shield, d);
      e.shield -= absorbed; d -= absorbed;
      e.hp = Math.max(0, e.hp - d);
      return { real: d, absorbed: absorbed };
    };
    const calcPlayerHit = (mult, ignore) => {
      const weakMul = p.weakenTurns > 0 ? (1 - (p.weakenAmt || 0)) : 1;
      let raw = Math.max(1, p.atk * weakMul * mult - e.def * (1 - (ignore || 0)) * 0.55);
      raw *= variance();
      const crit = rnd() < p.crit / 100;
      if (crit) raw *= 1.65;
      return { amount: Math.max(1, Math.round(raw)), crit: crit };
    };
    const calcEnemyHit = (mult, ignore) => {
      if (rnd() < p.dodge / 100) return { dodged: true, amount: 0 };
      let raw = Math.max(1, e.atk * mult - p.def * (1 - (ignore || 0)) * 0.55);
      raw *= variance();
      return { dodged: false, amount: Math.max(1, Math.round(raw)) };
    };
    const hitPlayer = (mult, ignore) => {
      const res = calcEnemyHit(mult, ignore);
      if (res.dodged) {
        log('player', '你身形一晃，避开了攻击', { side: 'player', kind: 'dodge', text: '闪避' });
        return 0;
      }
      const dmg = res.amount;
      p.hp = Math.max(0, p.hp - dmg);
      log('enemy', e.name + '命中你，造成 ' + dmg + ' 点伤害', { side: 'player', kind: 'dmg', text: '-' + dmg, amount: dmg });
      if (p.hp > 0) p.energy = Math.min(100, p.energy + 10);
      return dmg;
    };

    /* start-of-round damage-over-time on the player */
    if (p.dot && p.dot.turns > 0) {
      const dot = Math.max(1, Math.round(p.dot.dmg));
      p.hp = Math.max(0, p.hp - dot);
      p.dot.turns--;
      log('enemy', p.dot.name + '发作，你损失 ' + dot + ' 点气血', { side: 'player', kind: 'dot', text: '-' + dot, amount: dot });
      if (p.dot.turns <= 0) p.dot = null;
      if (p.hp <= 0) { finish('lose'); return ev; }
    }

    /* player action */
    let playerActed = false;
    if (action === 'pill' && p.potionsUsed < 1 && p.hp < p.maxHp) {
      p.potionsUsed++;
      const heal = Math.min(p.maxHp - p.hp, Math.round(p.maxHp * 0.4));
      p.hp += heal;
      playerActed = true;
      log('player', '你服下回春丹，气血回复 ' + heal + ' 点', { side: 'player', kind: 'heal', text: '+' + heal });
    } else if (action === 'ult' && p.energy >= 100) {
      p.energy = 0;
      playerActed = true;
      const res = calcPlayerHit(2.2, 0.3);
      const applied = applyToEnemy(res.amount);
      log('player', '帝尊剑诀！剑光贯破长空' + (res.crit ? '（暴击）' : ''), { side: 'enemy', kind: res.crit ? 'crit' : 'ult', text: '-' + res.amount, amount: res.amount, crit: res.crit });
      if (applied.absorbed > 0) log('enemy', e.name + '的护盾抵消了 ' + applied.absorbed + ' 点伤害');
      if (p.lifesteal > 0 && applied.real > 0) {
        const heal = Math.min(p.maxHp - p.hp, Math.round(applied.real * p.lifesteal / 100));
        if (heal > 0) { p.hp += heal; log('player', '剑意回元，回复 ' + heal + ' 点气血', { side: 'player', kind: 'heal', text: '+' + heal }); }
      }
    } else {
      playerActed = true;
      const res = calcPlayerHit(1.0, 0);
      p.energy = Math.min(100, p.energy + 25);
      const applied = applyToEnemy(res.amount);
      log('player', '你御剑出鞘，斩向' + e.name + (res.crit ? '（暴击）' : ''), { side: 'enemy', kind: res.crit ? 'crit' : 'dmg', text: '-' + res.amount, amount: res.amount, crit: res.crit });
      if (applied.absorbed > 0) log('enemy', e.name + '的护盾抵消了 ' + applied.absorbed + ' 点伤害');
      if (p.lifesteal > 0 && applied.real > 0) {
        const heal = Math.min(p.maxHp - p.hp, Math.round(applied.real * p.lifesteal / 100));
        if (heal > 0) { p.hp += heal; log('player', '剑意回元，回复 ' + heal + ' 点气血', { side: 'player', kind: 'heal', text: '+' + heal }); }
      }
    }
    if (e.hp <= 0) { finish('win'); return ev; }

    /* 蚀灵寒咒等减益回合结算：玩家行动后再递减，保证完整生效 3 个己方回合 */
    if (p.weakenTurns > 0) {
      p.weakenTurns--;
      if (p.weakenTurns <= 0) p.weakenAmt = 0;
    }

    /* pet */
    if (b.pet && b.pet.damage > 0) {
      const dmg = Math.max(1, Math.round((b.pet.damage - e.def * 0.25) * variance()));
      const applied = applyToEnemy(dmg);
      log('player', b.pet.name + '扑向' + e.name + '，造成 ' + dmg + ' 点伤害', { side: 'enemy', kind: 'pet', text: '-' + dmg, amount: dmg });
      if (e.hp <= 0) { finish('win'); return ev; }
    }

    /* boss enrage */
    if (e.isBoss && !e.enraged && e.hp <= e.maxHp * 0.5) {
      e.enraged = true;
      e.atk = Math.round(e.atk * 1.18);
      log('enemy', e.name + '陷入狂暴，攻击提升！', { side: 'enemy', kind: 'buff', text: '狂暴' });
    }

    /* enemy abilities：优先选择当前收益最高的技能，而不是固定顺序 */
    e.abilities.forEach(a => { if (a.cdLeft > 0) a.cdLeft--; });
    const hpPct = e.hp / e.maxHp;
    const estimate = (def) => {
      const hits = def.hits || 1;
      const per = Math.max(1, e.atk * (def.mult || 1) - p.def * (1 - (def.ignore || 0)) * 0.55);
      return per * hits * (1 - Math.min(0.85, p.dodge / 100));
    };
    let ab = null, bestScore = -1e9;
    e.abilities.filter(a => a.cdLeft === 0).forEach(a => {
      const def = D.ABILITIES[a.type] || {};
      let score = 0;
      if (a.type === 'shield') {
        score = 1.15 + (1 - hpPct) * 0.9 + (hpPct < 0.35 ? 0.8 : 0) - (e.shield > e.maxHp * 0.2 ? 0.7 : 0);
      } else if (a.type === 'regen') {
        score = hpPct > 0.92 ? 0.15 : (0.7 + (1 - hpPct) * 2.4 + (hpPct < 0.4 ? 1.0 : 0));
      } else {
        const hit = estimate(def);
        score = 1.0 + (hit >= p.hp ? 8 : 0) + (def.hits || 1) * 0.12;
        if (a.type === 'weaken') score += p.weakenTurns > 0 ? -0.5 : 0.45;
        if (def.dot) score += p.dot ? -0.25 : 0.35;
        if (def.lifesteal) score += (1 - hpPct) * 0.5;
        if (a.type === 'pierce') score += Math.min(0.3, p.def / (e.atk + 1));
        if (a.type === 'heavy') score += 0.1;
      }
      if (score > bestScore) { bestScore = score; ab = a; }
    });
    if (ab) {
      const def = D.ABILITIES[ab.type];
      ab.cdLeft = def.cd || 3;
      if (ab.type === 'shield') {
        const sh = Math.round(e.maxHp * def.shield);
        e.shield += sh;
        log('enemy', e.name + '施展' + ab.name + '，护盾增加 ' + sh + ' 点', { side: 'enemy', kind: 'shield', text: '护盾+' + sh });
      } else if (ab.type === 'regen') {
        const heal = Math.min(e.maxHp - e.hp, Math.round(e.maxHp * def.heal));
        e.hp += heal;
        log('enemy', e.name + '施展' + ab.name + '，回复 ' + heal + ' 点气血', { side: 'enemy', kind: 'heal', text: '+' + heal });
      } else if (ab.type === 'double') {
        log('enemy', e.name + '施展' + ab.name + '！');
        for (let i = 0; i < (def.hits || 2); i++) {
          if (p.hp <= 0) break;
          hitPlayer(def.mult, def.ignore || 0);
        }
      } else {
        log('enemy', e.name + '施展' + ab.name + '！');
        const dmg = hitPlayer(def.mult, def.ignore || 0);
        if (p.hp > 0 && dmg > 0) {
          if (def.lifesteal) {
            const heal = Math.min(e.maxHp - e.hp, Math.round(dmg * def.lifesteal));
            if (heal > 0) {
              e.hp += heal;
              ev.push({ k: 'fx', side: 'enemy', kind: 'heal', text: '+' + heal });
            }
          }
          if (def.dot) {
            p.dot = { name: ab.type === 'burn' ? '灼烧' : '中毒', turns: def.turns || 2, dmg: Math.round(p.maxHp * def.dot) };
          }
          if (def.weaken) {
            p.weakenAmt = Math.max(p.weakenAmt || 0, def.weaken);
            p.weakenTurns = def.weakenTurns || 3;
            log('enemy', '蚀灵寒咒侵入经脉，你的攻击降低 ' + Math.round(p.weakenAmt * 100) + '%', { side: 'player', kind: 'shield', text: '攻↓' });
          }
        }
      }
    } else {
      log('enemy', e.name + '向你发起攻击');
      hitPlayer(1.0, 0);
    }
    if (p.hp <= 0) finish('lose');
    else if (b.roundLimit && b.round >= b.roundLimit) finish('timeout');
    return ev;
  };

  /* ------------------------------------------------------------------ battle rewards */
  E.grantAdventureWin = function (s, b) {
    if (b && b.mode === 'worldboss') return E.settleWorldBoss(s, b);
    if (b && b.mode === 'bounty') return E.grantBountyWin(s, b);
    if (!b || b.mode !== 'adventure' || b.over !== 'win') return null;
    const region = E.regionById(b.regionId);
    if (!region) return null;
    const st = b.stage;
    const idx = E.regionIndex(region.id);
    E.ensureDaily(s);
    const rs = s.adventure[region.id] || (s.adventure[region.id] = { cleared: 0 });
    const before = rs.cleared || 0;
    const isNew = st > before;
    const metric = idx + (st - 1) / 30;
    const base = Math.pow(1.40, metric);
    const xpGain = Math.max(1, Math.round(5.5 * base * (1 + 0.08 * s.realm) * W));
    const stones = Math.max(1, Math.round(7 * base * (1 + 0.10 * s.realm) * W));
    const gotXp = E.grantXp(s, xpGain);
    const reward = {
      xp: gotXp.xp, stones: stones, herb: 0, core: 0, items: [], yb: 0,
      levels: gotXp.levels, firstClear: false, regionCleared: false, advanced: isNew
    };
    s.stones += stones;
    if (rnd() < 0.55) {
      const n = b.enemy.isBoss ? 2 : 1;
      s.items.herb = (s.items.herb || 0) + n; reward.herb += n;
    }
    if (rnd() < (b.enemy.isBoss ? 0.6 : 0.18)) {
      const n = b.enemy.isBoss ? 2 : 1;
      s.items.core = (s.items.core || 0) + n; reward.core += n;
    }
    const dropChance = b.enemy.isBoss ? 1 : (b.enemy.isElite ? 0.25 : 0.08);
    if (rnd() < dropChance) {
      let floor = 0;
      if (b.enemy.isBoss) floor = (isNew && region.stages === 30 && st === 30) ? 2 : 1;
      const item = E.makeItem(s, { rarity: E.rollRarity(floor).id, tier: metric + 0.05, slot: pick(D.SLOTS).id });
      const added = E.addToBag(s, item);
      reward.items.push({ item: item, sold: added.sold, price: added.price });
    }
    if (isNew) rs.cleared = st;
    if (isNew && st % 10 === 0) {
      const bonus = (st === 30 ? 100 : ((st % 30 === 0) ? 15 : 20)) * W;
      s.yuanbao += bonus;
      reward.yb += bonus; reward.firstClear = true;
      if (!Array.isArray(s.firstClear[region.id])) s.firstClear[region.id] = [];
      s.firstClear[region.id].push(st);
    }
    if (isNew && st === 30 && region.stages === 30) reward.regionCleared = true;
    s.stats.wins = (s.stats.wins || 0) + 1;
    s.stats.battles = (s.stats.battles || 0) + 1;
    s.daily.counts.battle = (s.daily.counts.battle || 0) + 1;
    if (b.enemy.isBoss) {
      s.stats.bosses = (s.stats.bosses || 0) + 1;
      s.daily.counts.boss = (s.daily.counts.boss || 0) + 1;
    }
    if (region.id === 'endless') {
      s.stats.endlessMax = Math.max(s.stats.endlessMax || 0, rs.cleared || 0);
    }
    if (region.id === 'tower') s.stats.towerClear = Math.max(s.stats.towerClear || 0, rs.cleared || 0);
    if (region.id === 'secret') s.stats.secretClear = Math.max(s.stats.secretClear || 0, rs.cleared || 0);
    E.trackPeak(s);
    reward.cleared = rs.cleared;
    return reward;
  };

  E.sweep = function (s, regionId, stage, times) {
    E.ensureDaily(s);
    const region = E.regionById(regionId);
    if (!region) return { ok: false, reason: '区域不存在' };
    if (region.stages === Infinity) return { ok: false, reason: '星渊不可扫荡，请亲自探索' };
    const rs = s.adventure[region.id] || (s.adventure[region.id] = { cleared: 0 });
    const cleared = Math.min(region.stages, rs.cleared || 0);
    if (cleared < 1) return { ok: false, reason: '尚未通关，无法扫荡' };
    const used = s.daily.counts.sweep || 0;
    if (used >= D.SWEEP_DAILY) return { ok: false, reason: '今日扫荡次数已用尽' };
    const st = Math.max(1, Math.min(cleared, Math.floor(stage || cleared)));
    times = Math.max(1, Math.min(10, Math.floor(times || 5)));
    const summary = { regionId: region.id, stage: st, times: times, xp: 0, stones: 0, herb: 0, core: 0, yb: 0, levels: 0, items: [], battles: 0 };
    for (let i = 0; i < times; i++) {
      const b = E.createBattle(s, { mode: 'adventure', regionId: region.id, stage: st });
      b.over = 'win';
      const rw = E.grantAdventureWin(s, b);
      if (!rw) break;
      summary.xp += rw.xp; summary.stones += rw.stones; summary.herb += rw.herb; summary.core += rw.core;
      summary.yb += rw.yb; summary.levels += rw.levels; summary.battles++;
      rw.items.forEach(x => summary.items.push(x));
    }
    s.daily.counts.sweep = used + 1;
    summary.sweepLeft = Math.max(0, D.SWEEP_DAILY - s.daily.counts.sweep);
    summary.cleared = rs.cleared;
    E.trackPeak(s);
    return { ok: true, summary: summary, sweepLeft: summary.sweepLeft, region: region };
  };

  E.grantTribulationWin = function (s, b) {
    if (!b || b.mode !== 'tribulation' || b.over !== 'win') return null;
    if (s.realm >= D.REALMS.length - 1) return null;
    s.realm++;
    s.level = 1; s.xp = 0;
    s.stats.realmBreakthroughs = (s.stats.realmBreakthroughs || 0) + 1;
    E.ensureDaily(s);
    s.stats.wins = (s.stats.wins || 0) + 1;
    s.stats.battles = (s.stats.battles || 0) + 1;
    s.daily.counts.battle = (s.daily.counts.battle || 0) + 1;
    const yb = (30 + s.realm * 10) * W;
    s.yuanbao += yb;
    let unlocked = null;
    const region = D.REGIONS.find(r => r.reqRealm === s.realm);
    if (region) unlocked = region;
    E.trackPeak(s);
    return { realm: s.realm, realmName: D.REALMS[s.realm].name, yb: yb, unlockedRegion: unlocked };
  };

  /* ------------------------------------------------------------------ idle */
  E.offlineCapHours = function (s) {
    return clamp(8 + Math.floor((s.buildings.array || 0) / 4), 8, 24);
  };
  E.accrueIdle = function (s, seconds) {
    if (!(seconds > 0)) return { xp: 0, stones: 0, herb: 0, core: 0, levels: 0 };
    const rates = E.idleRates(s);
    const xp = rates.xpPerSec * seconds;
    const stones = rates.stonesPerSec * seconds;
    const herb = rates.herbsPerMin * seconds / 60;
    const core = rates.coresPerMin * seconds / 60;
    const got = E.grantXp(s, xp);
    s.stones += stones;
    s.items.herb = (s.items.herb || 0) + herb;
    s.items.core = (s.items.core || 0) + core;
    E.trackPeak(s);
    return { xp: got.xp, stones: stones, herb: herb, core: core, levels: got.levels };
  };
  E.accrueOffline = function (s, now) {
    now = now || Date.now();
    const raw = Math.max(0, (now - (s.lastTick || now)) / 1000);
    const cap = E.offlineCapHours(s) * 3600;
    const seconds = Math.min(raw, cap);
    const gains = E.accrueIdle(s, seconds);
    s.lastTick = now;
    return { seconds: seconds, capped: raw > cap + 0.5, gains: gains };
  };

  /* ------------------------------------------------------------------ helpers for UI */
  E.regionUnlocked = function (s, region) {
    return s.realm >= (region.reqRealm || 0);
  };
  E.stageLabel = function (region, stage) {
    if (region.stages === Infinity) return '星渊第 ' + stage + ' 层';
    return '第 ' + stage + ' 关';
  };
  E.stageInfo = function (region, stage) {
    const isBoss = stage % 10 === 0;
    const isElite = stage % 10 === 5;
    const enemy = E.makeStageEnemy(region.id, stage);
    return {
      isBoss, isElite, enemyName: enemy.name, glyph: enemy.glyph, el: enemy.el, trait: enemy.trait,
      final: enemy.isFinal, label: isBoss ? '首领' : (isElite ? '精英' : '普通')
    };
  };
  E.rewardPreview = function (s, regionId, stage) {
    const idx = E.regionIndex(regionId);
    const base = Math.pow(1.40, idx + (stage - 1) / 30);
    return {
      stones: Math.max(1, Math.round(7 * base * (1 + 0.10 * s.realm) * W)),
      xp: Math.max(1, Math.round(5.5 * base * (1 + 0.08 * s.realm) * W))
    };
  };
  // 下一次破境时可获得的元宝（供界面对照显示）
  E.tribulationReward = function (s) {
    return (30 + Math.min(s.realm + 1, D.REALMS.length - 1) * 10) * W;
  };
  E.petSummary = function (petMeta, petRec) {
    if (!petMeta) return '';
    const lv = petRec ? (petRec.level || 1) : 1;
    const mul = 1 + 0.06 * (lv - 1);
    const map = { atkPct: '攻击', hpPct: '气血', defPct: '防御', crit: '暴击', dodge: '闪避', xpPct: '修为获取' };
    return Object.keys(petMeta.passive || {}).map(k => '+' + (petMeta.passive[k] * mul).toFixed(1) + '% ' + (map[k] || k)).join(' · ');
  };
  E.petDamageFraction = function (petMeta, level) {
    if (!petMeta) return 0;
    return Math.round((petMeta.base || 0.2) * (1 + 0.08 * ((level || 1) - 1)) * 100);
  };
  E.petMeta = function (petRec) { return petRec ? D.PET[petRec.id] : null; };
  E.fmtStat = function (n) {
    n = Number(n) || 0;
    const abs = Math.abs(n);
    if (abs >= 1e8) return (n / 1e8).toFixed(2).replace(/\.?0+$/, '') + '亿';
    if (abs >= 1e4) return (n / 1e4).toFixed(2).replace(/\.?0+$/, '') + '万';
    return String(Math.round(n * 100) / 100);
  };
  E.itemBonusText = function (main) {
    if (main.stat === 'crit') return '+' + Number(main.value).toFixed(1) + '% 暴击';
    return '+' + E.fmtStat(main.value) + ' ' + main.label;
  };
})(typeof window !== 'undefined' ? window : globalThis);
