/* 帝尊世界 · 游戏数据。所有文字与插画均为本游戏原创。 */
(function (root) {
  'use strict';
  const DZ = root.DZ = root.DZ || {};
  // 世界数值缩放：货币、气血、攻击、防御与对应消耗统一按此倍数放大
const W = 10;

  const LEVEL_CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];

  const REALMS = [
    { name: '凡人', slogan: '凡尘微末，道心初萌', desc: '尚未引气入体，却已听见体内那一声清越剑鸣。' },
    { name: '炼气', slogan: '引气入脉，周天初转', desc: '天地灵气如丝如缕，沿经脉游走，化作第一缕真元。' },
    { name: '筑基', slogan: '道基既成，风雨不侵', desc: '气海筑台，灵台清明，从此凡尘与仙途只隔一步。' },
    { name: '金丹', slogan: '一粒金丹吞入腹', desc: '丹田之中金光内敛，始知我命由我不由天。' },
    { name: '元婴', slogan: '婴啼初响，神游太虚', desc: '元婴端坐紫府，睁眼便是另一番天地。' },
    { name: '化神', slogan: '神念如海，照见山河', desc: '一念可及千里，山川草木皆入神域。' },
    { name: '炼虚', slogan: '炼神返虚，方见真我', desc: '虚实之间，举手投足皆合天地至理。' },
    { name: '合体', slogan: '身与道合，万象同归', desc: '肉身即道场，呼吸即风雷。' },
    { name: '大乘', slogan: '大道将成，万法归一', desc: '身后已无路，脚下自成道。' },
    { name: '渡劫', slogan: '九霄雷落，照我道心', desc: '天劫临身，每一道雷光都是天地的诘问。' },
    { name: '仙人', slogan: '脱却凡胎，逍遥云外', desc: '仙门已开，回首人间烟火，不过一梦。' },
    { name: '仙帝', slogan: '万古独尊，帝临诸天', desc: '诸天星海皆俯首，一念可令岁月倒流。' }
  ];

  const REGIONS = [
    {
      id: 'gulin', name: '青篁幽谷', short: '青篁谷', art: 'assets/art/gulin.svg', reqRealm: 0, stages: 30,
      tag: '木灵', recommend: '凡人一重',
      lore: '谷中翠竹连云，终年薄雾不散。传说很久以前，有一位剑仙在此折竹为剑，从此每根竹子都藏着一缕若有若无的剑意。',
      desc: '竹影婆娑，雾气氤氲。谷中精怪受灵气滋养，初具灵智。',
      normalAbility: 'heavy', eliteAbility: 'drain', bossAbilities: ['regen', 'poison'],
      roster: [
        { n: '竹叶妖', g: '竹', el: '木', tr: '妖' }, { n: '缠藤精', g: '藤', el: '木', tr: '灵' },
        { n: '山魈', g: '魈', el: '土', tr: '妖' }, { n: '灵狐', g: '狐', el: '火', tr: '灵' },
        { n: '青木傀', g: '木', el: '木', tr: '傀' }, { n: '碧鳞蛇', g: '蛇', el: '水', tr: '妖' },
        { n: '花间魅', g: '魅', el: '木', tr: '魅' }, { n: '溪畔白鹤', g: '鹤', el: '风', tr: '灵' }
      ],
      bosses: [
        { n: '千年竹翁', g: '翁', el: '木', tr: '妖' },
        { n: '赤目狼妖', g: '狼', el: '火', tr: '妖' },
        { n: '幽谷狼王', g: '狼', el: '火', tr: '妖' }
      ]
    },
    {
      id: 'tower', name: '镇魂古塔', short: '镇魂塔', art: 'assets/art/tower.svg', reqRealm: 1, stages: 30,
      tag: '幽魂', recommend: '炼气境',
      lore: '古塔不知何人所建，塔身九层，夜夜有灯火自无人的窗棂间亮起。塔中镇着无数未能归去的魂魄，也镇着它们未说完的执念。',
      desc: '月冷灯幽，青灯引路。守塔者不知岁月，只知来者皆有过往。',
      normalAbility: 'drain', eliteAbility: 'double', bossAbilities: ['shield', 'drain'],
      roster: [
        { n: '游魂', g: '魂', el: '幽', tr: '鬼' }, { n: '纸人', g: '纸', el: '阴', tr: '傀' },
        { n: '守塔石傀', g: '傀', el: '土', tr: '傀' }, { n: '怨灵', g: '怨', el: '阴', tr: '鬼' },
        { n: '阴灯', g: '灯', el: '火', tr: '灵' }, { n: '鬼面蛛', g: '蛛', el: '毒', tr: '妖' },
        { n: '无面阴差', g: '差', el: '阴', tr: '鬼' }, { n: '缚魂藤', g: '缚', el: '幽', tr: '妖' }
      ],
      bosses: [
        { n: '魂灯使', g: '灯', el: '火', tr: '鬼' },
        { n: '镇塔尸将', g: '尸', el: '阴', tr: '尸' },
        { n: '镇魂塔灵', g: '塔', el: '雷', tr: '灵' }
      ]
    },
    {
      id: 'lava', name: '熔岩地窟', short: '熔岩窟', art: 'assets/art/lava.svg', reqRealm: 2, stages: 30,
      tag: '地火', recommend: '金丹境',
      lore: '地脉深处，地火如河。传闻上古火龙陨落于此，鳞甲化作赤岩，吐息化作永不熄灭的熔流。每一块火红的石头里，都沉着一粒龙息。',
      desc: '赤流奔涌，火晶生辉。敢入地窟者，皆是向死而生的求道之人。',
      normalAbility: 'burn', eliteAbility: 'heavy', bossAbilities: ['burn', 'shield'],
      roster: [
        { n: '熔岩鼠', g: '鼠', el: '火', tr: '妖' }, { n: '火蜥', g: '蜥', el: '火', tr: '妖' },
        { n: '赤焰鸦', g: '鸦', el: '火', tr: '妖' }, { n: '岩浆傀', g: '岩', el: '火', tr: '傀' },
        { n: '地火蟒', g: '蟒', el: '火', tr: '妖' }, { n: '炎魔', g: '炎', el: '火', tr: '魔' },
        { n: '焚岩兽', g: '兽', el: '土', tr: '妖' }, { n: '赤鳞蜥王', g: '鳞', el: '火', tr: '妖' }
      ],
      bosses: [
        { n: '熔火蛟', g: '蛟', el: '火', tr: '妖' },
        { n: '炎狱魔将', g: '魔', el: '火', tr: '魔' },
        { n: '焚天赤龙', g: '龙', el: '火', tr: '魔' }
      ]
    },
    {
      id: 'trial', name: '太虚试炼', short: '太虚', art: 'assets/art/trial.svg', reqRealm: 3, stages: 30,
      tag: '剑意', recommend: '元婴境',
      lore: '太虚剑宗早已湮灭在岁月中，只余一座试炼古场悬于云海。古场中央插着一柄无名之剑，传闻能拔出此剑者，便可窥见太虚剑道。',
      desc: '残阵流转，古剑无锋。这里每一缕剑意，都在等待一个能接住它的人。',
      normalAbility: 'pierce', eliteAbility: 'double', bossAbilities: ['pierce', 'regen'],
      roster: [
        { n: '剑意残影', g: '剑', el: '金', tr: '影' }, { n: '试炼石像', g: '像', el: '土', tr: '傀' },
        { n: '五行灵傀', g: '行', el: '五行', tr: '傀' }, { n: '心魔幻影', g: '魔', el: '幻', tr: '魔' },
        { n: '太虚剑侍', g: '侍', el: '金', tr: '灵' }, { n: '残卷书灵', g: '卷', el: '风', tr: '灵' },
        { n: '试炼守将', g: '将', el: '金', tr: '灵' }, { n: '无相剑傀', g: '相', el: '金', tr: '傀' }
      ],
      bosses: [
        { n: '太虚剑灵', g: '灵', el: '金', tr: '灵' },
        { n: '五行道傀', g: '道', el: '五行', tr: '傀' },
        { n: '太虚道主', g: '虚', el: '雷', tr: '仙' }
      ]
    },
    {
      id: 'secret', name: '云梦秘境', short: '云梦', art: 'assets/art/secret.svg', reqRealm: 4, stages: 30,
      tag: '幻梦', recommend: '化神境',
      lore: '云梦泽上有一座悬空之岛，岛上飞瀑垂天，仙门无锁。秘境只在月圆之夜显形，入者或得仙缘，或长眠梦中，再也分不清自己是客还是梦。',
      desc: '悬岛浮空，飞瀑如练。这里是梦与现实的缝隙，也是仙缘最后的渡口。',
      normalAbility: 'poison', eliteAbility: 'drain', bossAbilities: ['shield', 'regen'],
      roster: [
        { n: '幻蝶', g: '蝶', el: '幻', tr: '灵' }, { n: '云梦灵鹿', g: '鹿', el: '木', tr: '灵' },
        { n: '镜中妖', g: '镜', el: '幻', tr: '妖' }, { n: '梦貘', g: '貘', el: '梦', tr: '妖' },
        { n: '玉髓精', g: '玉', el: '金', tr: '灵' }, { n: '瑶池鹤', g: '鹤', el: '风', tr: '灵' },
        { n: '司梦仙吏', g: '吏', el: '幻', tr: '仙' }, { n: '浮生花妖', g: '花', el: '木', tr: '妖' }
      ],
      bosses: [
        { n: '幻梦蝶后', g: '后', el: '幻', tr: '妖' },
        { n: '云梦貘王', g: '貘', el: '梦', tr: '妖' },
        { n: '云梦之主', g: '梦', el: '幻', tr: '仙' }
      ]
    },
    {
      id: 'endless', name: '无尽星渊', short: '星渊', art: 'assets/art/endless.svg', reqRealm: 5, stages: Infinity,
      tag: '星海', recommend: '炼虚境',
      lore: '星渊无底，万古如一。所有走到仙路尽头的求道者都会来到这里，然后发现所谓尽头，不过是另一条更漫长道路的起点。',
      desc: '星河倒悬，长阶无尽。每一层星渊，都藏着一个未曾醒来的太初之梦。',
      normalAbility: 'double', eliteAbility: 'pierce', bossAbilities: ['heavy', 'drain'],
      roster: [
        { n: '星屑兽', g: '星', el: '星', tr: '妖' }, { n: '虚空触须', g: '虚', el: '虚', tr: '魔' },
        { n: '陨星灵', g: '陨', el: '火', tr: '灵' }, { n: '时光残影', g: '时', el: '幻', tr: '影' },
        { n: '混沌之眼', g: '眼', el: '虚', tr: '魔' }, { n: '星渊巨兽', g: '渊', el: '星', tr: '兽' },
        { n: '归墟行者', g: '墟', el: '虚', tr: '魔' }, { n: '流萤星灵', g: '萤', el: '星', tr: '灵' }
      ],
      bosses: [
        { n: '吞星兽', g: '吞', el: '星', tr: '兽' },
        { n: '太初星神', g: '神', el: '星', tr: '仙' },
        { n: '归墟之主', g: '墟', el: '虚', tr: '魔' }
      ]
    },
    {
      id: 'luofu', name: '罗浮剑冢', short: '剑冢', art: 'assets/art/luofu.svg', reqRealm: 6, stages: 30,
      tag: '剑冢', recommend: '炼虚境',
      lore: '罗浮山阴有一处无底剑冢，万古以来折戟断剑尽归于此。风过时剑鸣如潮，据说那是历代剑修未散的执念，在等一个能承载它们的主人。',
      desc: '残剑如林，月照孤坟。每一柄断剑，都曾有过一个不肯低头的剑主。',
      normalAbility: 'pierce', eliteAbility: 'double', bossAbilities: ['heavy', 'pierce'],
      roster: [
        { n: '守冢剑奴', g: '奴', el: '金', tr: '灵' }, { n: '残剑幽魂', g: '魂', el: '金', tr: '魂' },
        { n: '锈铁剑傀', g: '傀', el: '金', tr: '傀' }, { n: '断锋妖', g: '锋', el: '金', tr: '妖' },
        { n: '铁衣剑卫', g: '卫', el: '土', tr: '灵' }, { n: '剑意游魂', g: '意', el: '金', tr: '魂' },
        { n: '青锋剑灵', g: '青', el: '木', tr: '灵' }, { n: '冢中剑魔', g: '魔', el: '金', tr: '魔' }
      ],
      bosses: [
        { n: '万剑守冢人', g: '冢', el: '金', tr: '仙' },
        { n: '罗浮剑魔', g: '剑', el: '金', tr: '魔' },
        { n: '罗浮剑尊', g: '尊', el: '金', tr: '仙' }
      ]
    },
    {
      id: 'kunlun', name: '昆仑雪域', short: '雪域', art: 'assets/art/kunlun.svg', reqRealm: 7, stages: 30,
      tag: '冰雪', recommend: '合体境',
      lore: '昆仑之巅终年飞雪，冰湖之下封存着上古仙人遗落的道骨。雪域无路，唯有心如明镜者，方能见到通往仙阙的白色石阶。',
      desc: '千山覆雪，一湖凝月。越往上走，风越冷，道心却越清明。',
      normalAbility: 'double', eliteAbility: 'shield', bossAbilities: ['heavy', 'regen'],
      roster: [
        { n: '雪魄灵', g: '雪', el: '水', tr: '灵' }, { n: '冰晶妖', g: '冰', el: '水', tr: '妖' },
        { n: '寒霜狼', g: '狼', el: '水', tr: '兽' }, { n: '玄冰剑客', g: '剑', el: '水', tr: '灵' },
        { n: '雪岭巨人', g: '岭', el: '土', tr: '兽' }, { n: '冰魄魅影', g: '魅', el: '水', tr: '魂' },
        { n: '寒莲灵', g: '莲', el: '木', tr: '灵' }, { n: '冰封魔将', g: '霜', el: '水', tr: '魔' }
      ],
      bosses: [
        { n: '寒魄妖姬', g: '魄', el: '水', tr: '妖' },
        { n: '玄冰魔龙', g: '龙', el: '水', tr: '魔' },
        { n: '昆仑雪神', g: '神', el: '水', tr: '仙' }
      ]
    },
    {
      id: 'puti', name: '菩提古林', short: '古林', art: 'assets/art/puti.svg', reqRealm: 8, stages: 30,
      tag: '佛光', recommend: '大乘境',
      lore: '一株菩提生自混沌，树冠遮天，落叶成经。古林中的时间流得极慢，有人在树下坐了一夜，抬头时人间已过百年。',
      desc: '金叶如雨，梵音无声。万法到这里都慢了下来，等着你听见自己的心。',
      normalAbility: 'poison', eliteAbility: 'drain', bossAbilities: ['shield', 'regen'],
      roster: [
        { n: '菩提木灵', g: '菩', el: '木', tr: '灵' }, { n: '古树妖', g: '树', el: '木', tr: '妖' },
        { n: '落叶精', g: '叶', el: '木', tr: '灵' }, { n: '禅影魔', g: '影', el: '幻', tr: '魔' },
        { n: '金身罗汉', g: '汉', el: '金', tr: '灵' }, { n: '梵音灵', g: '梵', el: '音', tr: '灵' },
        { n: '缠心藤魔', g: '藤', el: '木', tr: '魔' }, { n: '菩提子', g: '子', el: '木', tr: '灵' }
      ],
      bosses: [
        { n: '古树妖王', g: '树', el: '木', tr: '妖' },
        { n: '无相禅主', g: '禅', el: '幻', tr: '魔' },
        { n: '菩提祖灵', g: '祖', el: '木', tr: '仙' }
      ]
    },
    {
      id: 'leichi', name: '九霄雷池', short: '雷池', art: 'assets/art/leichi.svg', reqRealm: 9, stages: 30,
      tag: '雷霆', recommend: '渡劫境',
      lore: '九天之上有一座雷池，天劫便由此倾泻而下。池水不是水，是凝成实质的雷光；池边两座石柱，据说是上古雷帝留下的接引之器。',
      desc: '紫电裂空，雷池如镜。渡过这里的人，才有资格谈论何为天劫。',
      normalAbility: 'pierce', eliteAbility: 'double', bossAbilities: ['heavy', 'drain'],
      roster: [
        { n: '雷灵', g: '雷', el: '雷', tr: '灵' }, { n: '电光兽', g: '电', el: '雷', tr: '兽' },
        { n: '雷云妖', g: '云', el: '雷', tr: '妖' }, { n: '雷池守卫', g: '卫', el: '雷', tr: '灵' },
        { n: '九霄雷鹏', g: '鹏', el: '雷', tr: '兽' }, { n: '霹雳精', g: '雳', el: '雷', tr: '灵' },
        { n: '雷劫残魂', g: '劫', el: '雷', tr: '魂' }, { n: '紫电魔灵', g: '紫', el: '雷', tr: '魔' }
      ],
      bosses: [
        { n: '雷池魔将', g: '将', el: '雷', tr: '魔' },
        { n: '九霄雷帝', g: '帝', el: '雷', tr: '仙' },
        { n: '劫云之主', g: '劫', el: '雷', tr: '魔' }
      ]
    },
    {
      id: 'penglai', name: '蓬莱仙岛', short: '仙岛', art: 'assets/art/penglai.svg', reqRealm: 10, stages: 30,
      tag: '云海', recommend: '仙人境',
      lore: '蓬莱无根，浮于东海云海之上。岛中桃花四时不谢，仙禽往来，亭台半隐于雾。世人寻了千年，寻到的往往只是一场海市蜃楼。',
      desc: '浮岛悬空，桃花照海。此间岁月不记年，只记谁曾来过。',
      normalAbility: 'shield', eliteAbility: 'poison', bossAbilities: ['drain', 'regen'],
      roster: [
        { n: '云鹤童子', g: '童', el: '风', tr: '灵' }, { n: '桃花仙', g: '桃', el: '木', tr: '仙' },
        { n: '云海鲸', g: '鲸', el: '水', tr: '兽' }, { n: '蓬莱剑客', g: '剑', el: '金', tr: '仙' },
        { n: '浮岛灵', g: '岛', el: '土', tr: '灵' }, { n: '潮音妖', g: '潮', el: '水', tr: '妖' },
        { n: '仙雾灵', g: '雾', el: '水', tr: '灵' }, { n: '蜃楼魅影', g: '蜃', el: '幻', tr: '魔' }
      ],
      bosses: [
        { n: '云海龙王', g: '龙', el: '水', tr: '仙' },
        { n: '蓬莱仙主', g: '主', el: '风', tr: '仙' },
        { n: '蜃楼之主', g: '蜃', el: '幻', tr: '魔' }
      ]
    },
    {
      id: 'dizun', name: '帝尊天宫', short: '天宫', art: 'assets/art/dizun.svg', reqRealm: 11, stages: 30,
      tag: '帝威', recommend: '仙帝境',
      lore: '天宫立于万古尽头，金月悬于殿上，天梯直入星穹。这里没有仙官相迎，只有历代帝尊留下的背影——以及最后一位尚未被超越的帝王。',
      desc: '紫微临世，金阙生辉。走到天梯尽头，你要面对的不是仙，而是帝。',
      normalAbility: 'pierce', eliteAbility: 'weaken', bossAbilities: ['heavy', 'drain'],
      roster: [
        { n: '天宫剑卫', g: '卫', el: '金', tr: '仙' }, { n: '紫微星将', g: '星', el: '星', tr: '仙' },
        { n: '金阙仙官', g: '官', el: '金', tr: '仙' }, { n: '玉宇神灵', g: '玉', el: '金', tr: '灵' },
        { n: '执灯仙童', g: '灯', el: '火', tr: '灵' }, { n: '星河神将', g: '河', el: '星', tr: '仙' },
        { n: '雷部天君', g: '雷', el: '雷', tr: '仙' }, { n: '殿前神兽', g: '兽', el: '星', tr: '兽' }
      ],
      bosses: [
        { n: '紫微帝君', g: '微', el: '星', tr: '仙' },
        { n: '太皇神将', g: '皇', el: '星', tr: '仙' },
        { n: '万古帝尊', g: '帝', el: '星', tr: '帝' }
      ]
    }
  ];

  const ABILITIES = {
    heavy: { name: '崩山击', cd: 3, mult: 1.65, desc: '蓄力一击，造成 165% 伤害' },
    double: { name: '连环击', cd: 3, mult: 0.72, hits: 2, desc: '连续出手两次，每次 72% 伤害' },
    pierce: { name: '破罡刺', cd: 3, mult: 1.35, ignore: 0.5, desc: '无视一半防御，造成 135% 伤害' },
    drain: { name: '噬灵爪', cd: 3, mult: 1.1, lifesteal: 0.5, desc: '吸取伤害的半数回复自身' },
    poison: { name: '蚀骨毒雾', cd: 4, mult: 0.8, dot: 0.035, turns: 3, desc: '造成伤害并附加 3 回合毒伤' },
    burn: { name: '业火焚身', cd: 4, mult: 1.15, dot: 0.03, turns: 2, desc: '造成伤害并附加 2 回合灼烧' },
    shield: { name: '玄甲护体', cd: 4, shield: 0.12, desc: '获得相当于最大气血 12% 的护盾' },
    regen: { name: '回春灵息', cd: 4, heal: 0.08, desc: '回复自身 8% 最大气血' },
    weaken: { name: '蚀灵寒咒', cd: 4, mult: 0.95, weaken: 0.25, weakenTurns: 3, desc: '造成伤害，并使目标攻击降低 25%，持续 3 回合' }
  };

  const RARITIES = [
    { id: 'fan', name: '凡品', color: '#b9b6aa', mult: 1.0, affixes: 0, weight: 40, sell: 1 },
    { id: 'ling', name: '灵品', color: '#7ec8ff', mult: 1.18, affixes: 1, weight: 30, sell: 1.6 },
    { id: 'xuan', name: '玄品', color: '#b58cff', mult: 1.42, affixes: 1, weight: 18, sell: 2.6 },
    { id: 'di', name: '地品', color: '#ffbf5e', mult: 1.72, affixes: 2, weight: 8, sell: 4.5 },
    { id: 'tian', name: '天品', color: '#ff8b72', mult: 2.1, affixes: 2, weight: 3.2, sell: 8 },
    { id: 'xian', name: '仙品', color: '#ffe08a', mult: 2.6, affixes: 3, weight: 0.8, sell: 15 }
  ];
  const RARITY = {};
  RARITIES.forEach((r, i) => { r.idx = i; RARITY[r.id] = r; });

  const SLOTS = [
    { id: 'weapon', name: '兵器', base: '长剑', glyph: '剑' },
    { id: 'robe', name: '法袍', base: '道袍', glyph: '袍' },
    { id: 'ring', name: '灵戒', base: '灵戒', glyph: '戒' },
    { id: 'talisman', name: '法佩', base: '玉佩', glyph: '佩' }
  ];
  const SLOT = {}; SLOTS.forEach(s => { SLOT[s.id] = s; });
  const RARITY_PREFIX = { fan: '凡铁', ling: '灵纹', xuan: '玄光', di: '地煞', tian: '天罡', xian: '仙灵' };

  const AFFIXES = {
    atkPct: { name: '攻击', suffix: '攻击', min: 0.02, max: 0.05, pct: true },
    hpPct: { name: '气血', suffix: '气血', min: 0.03, max: 0.07, pct: true },
    defPct: { name: '防御', suffix: '防御', min: 0.04, max: 0.08, pct: true },
    crit: { name: '暴击', suffix: '暴击', min: 1, max: 3, pct: true },
    dodge: { name: '闪避', suffix: '闪避', min: 1, max: 2.5, pct: true },
    lifesteal: { name: '吸血', suffix: '吸血', min: 0.5, max: 1.5, pct: true }
  };

  const BUILDINGS = [
    { id: 'array', name: '聚灵阵', glyph: '阵', mat: 'herb', effect: '修为获取 +6% / 级', desc: '引四方灵气汇于洞府，修为自来。' },
    { id: 'forge', name: '铸剑炉', glyph: '炉', mat: 'core', effect: '攻击 +5% / 级', desc: '炉火不熄，剑意自生。' },
    { id: 'vein', name: '灵脉泉', glyph: '泉', mat: 'both', effect: '气血 +5%、灵石获取 +10% / 级', desc: '灵泉养脉，聚财亦养身。' },
    { id: 'garden', name: '灵兽园', glyph: '园', mat: 'herb', effect: '灵宠伤害 +12% / 级', desc: '灵兽栖于园中，日夜汲取草木精华。' }
  ];
  const BUILDING = {}; BUILDINGS.forEach(b => { BUILDING[b.id] = b; });

  const PETS = [
    { id: 'he', name: '云鹤', glyph: '鹤', rarity: 'ling', el: '风', weight: 30, base: 0.22, passive: { dodge: 1.5, atkPct: 3 }, lore: '云海间自在来去的白鹤，最喜听人诵经。' },
    { id: 'lang', name: '青冥狼', glyph: '狼', rarity: 'ling', el: '木', weight: 30, base: 0.24, passive: { crit: 2, atkPct: 2 }, lore: '青篁谷中长大的灵狼，认定一个人便再不改。' },
    { id: 'hu', name: '赤狐', glyph: '狐', rarity: 'xuan', el: '火', weight: 20, base: 0.25, passive: { crit: 2.5, dodge: 1 }, lore: '尾尖一点赤焰，最会讨人欢心，也最会偷吃丹药。' },
    { id: 'luan', name: '青鸾', glyph: '鸾', rarity: 'xuan', el: '风', weight: 18, base: 0.24, passive: { xpPct: 4, atkPct: 3 }, lore: '传说中为西王母传信的神鸟，羽色如碧空。' },
    { id: 'gui', name: '玄龟', glyph: '龟', rarity: 'di', el: '水', weight: 20, base: 0.2, passive: { hpPct: 8, defPct: 8 }, lore: '背负河图，千年不语。它的安稳会让主人也心安。' },
    { id: 'baihu', name: '白虎', glyph: '虎', rarity: 'di', el: '金', weight: 18, base: 0.3, passive: { atkPct: 7, crit: 2 }, lore: '西境杀伐之灵，啸声可令百兽俯首。' },
    { id: 'qilin', name: '麒麟', glyph: '麟', rarity: 'tian', el: '雷', weight: 16, base: 0.34, passive: { atkPct: 10, hpPct: 6 }, lore: '祥瑞之兽，足下生云，行处风调雨顺。' },
    { id: 'tianhu', name: '九尾天狐', glyph: '尾', rarity: 'tian', el: '幻', weight: 14, base: 0.32, passive: { crit: 5, dodge: 3 }, lore: '一眼可乱道心，九尾可倾星海。' },
    { id: 'long', name: '真龙', glyph: '龙', rarity: 'xian', el: '雷', weight: 12, base: 0.4, passive: { atkPct: 16, crit: 5 }, lore: '万灵之长，一怒而星河倒卷。' },
    { id: 'huang', name: '凤凰', glyph: '凰', rarity: 'xian', el: '火', weight: 10, base: 0.38, passive: { atkPct: 8, xpPct: 10 }, lore: '非梧桐不栖，非醴泉不饮，非万古不浴火。' },
    { id: 'lu', name: '九色鹿', glyph: '鹿', rarity: 'tian', el: '木', weight: 14, base: 0.30, passive: { hpPct: 10, xpPct: 6 }, lore: '踏露而行，所过之处枯木逢春。据说它只肯亲近心无贪念的人。' },
    { id: 'hundun', name: '太初混沌兽', glyph: '沌', rarity: 'xian', el: '虚', weight: 8, base: 0.44, passive: { atkPct: 14, hpPct: 10, dodge: 3 }, lore: '生于天地未分之前，一呼一吸间自有星辰明灭。' }
  ];
  const PET = {}; PETS.forEach(p => { PET[p.id] = p; });
  const PET_RARITY_WEIGHT = { ling: 46, xuan: 30, di: 16, tian: 6.5, xian: 1.5 };
  const PET_DUP_CORE = { ling: 2, xuan: 4, di: 7, tian: 12, xian: 25 };

  const ITEMS = {
    pill_heal: { name: '回春丹', glyph: '丹', tone: 'jade', desc: '恢复 40% 气血。战斗中自动服用，每场限一枚。', battle: true },
    pill_xp: { name: '聚气丹', glyph: '气', tone: 'gold', desc: '使用后获得 5 分钟修为（按当前修炼速度计算）。', usable: true },
    pill_break: { name: '破境丹', glyph: '破', tone: 'violet', desc: '渡劫时服用，本场全属性提升 25%。' },
    herb: { name: '灵草', glyph: '草', tone: 'green', desc: '洞府周围采集的灵草，炼丹与营造洞府皆可用。' },
    core: { name: '妖丹', glyph: '核', tone: 'rose', desc: '妖兽内丹凝聚的精纯灵力，可用于强化与炼丹。' }
  };

  const RECIPES = [
    { id: 'heal', out: 'pill_heal', name: '回春丹', desc: '恢复 40% 气血，护道必备。', cost: { herb: 2, stones: 15 * W } },
    { id: 'xp', out: 'pill_xp', name: '聚气丹', desc: '省去五分钟打坐光阴。', cost: { herb: 3, core: 1, stones: 40 * W } },
    { id: 'break', out: 'pill_break', name: '破境丹', desc: '渡劫破境，多一分底气。', cost: { herb: 5, core: 3, stones: 120 * W } }
  ];

  const SHOP_ITEMS = [
    { id: 'pill_heal', price: 80 * W }, { id: 'pill_xp', price: 160 * W }, { id: 'pill_break', price: 420 * W },
    { id: 'herb', price: 20 * W }, { id: 'core', price: 45 * W }
  ];
  const EXCHANGE = { stones: 10000 * W, yb: 30 * W, dailyLimit: 2 };
  const SWEEP_DAILY = 3;

  const GACHA = {
    equip: { cost: 30 * W, cost10: 270 * W, pity: 50, tenFloor: 3, currency: 'yb' },
    pet: { cost: 30 * W, cost10: 270 * W, pity: 50, tenFloor: 2, currency: 'yb' }
  };

  const DAILY_TASKS = [
    { id: 'battle', name: '历练八场', desc: '赢得 8 场战斗', target: 8, reward: { yb: 20, herb: 4 }, icon: '剑' },
    { id: 'insight', name: '静心参悟', desc: '参悟 3 次', target: 3, reward: { yb: 10, stonesFactor: 20 }, icon: '悟' },
    { id: 'enhance', name: '千锤百炼', desc: '强化装备 1 次', target: 1, reward: { yb: 15, core: 1 }, icon: '炼' },
    { id: 'alchemy', name: '丹炉初燃', desc: '炼制丹药 1 次', target: 1, reward: { yb: 15, core: 2 }, icon: '丹' },
    { id: 'gacha', name: '云游寻宝', desc: '寻宝 1 次', target: 1, reward: { yb: 20, stonesFactor: 10 }, icon: '宝' },
    { id: 'boss', name: '斩妖除魔', desc: '击败 1 只首领', target: 1, reward: { yb: 25, herb: 3 }, icon: '魁' },
    { id: 'sweep', name: '剑扫群妖', desc: '扫荡已通关关卡 1 次', target: 1, reward: { yb: 15, herb: 2 }, icon: '扫' }
  ];
  DAILY_TASKS.push(
    { id: 'worldboss', name: '问剑魔尊', desc: '挑战世界首领 1 次', target: 1, reward: { yb: 30, core: 2 }, icon: '魔' },
    { id: 'bounty', name: '悬赏令', desc: '完成妖王悬赏 1 次', target: 1, reward: { yb: 25, herb: 3 }, icon: '赏' }
  );

  const ACHIEVEMENTS = [
    { id: 'realm1', name: '初窥仙门', desc: '突破至炼气境', metric: 'realm', target: 1, reward: { yb: 100 }, icon: '境' },
    { id: 'realm2', name: '道基初成', desc: '突破至筑基境', metric: 'realm', target: 2, reward: { yb: 150, core: 5 }, icon: '基' },
    { id: 'realm3', name: '金丹大道', desc: '突破至金丹境', metric: 'realm', target: 3, reward: { yb: 220, core: 8 }, icon: '丹' },
    { id: 'realm4', name: '元婴出窍', desc: '突破至元婴境', metric: 'realm', target: 4, reward: { yb: 300, core: 12 }, icon: '婴' },
    { id: 'realm5', name: '化神问道', desc: '突破至化神境', metric: 'realm', target: 5, reward: { yb: 360, core: 15 }, icon: '神' },
    { id: 'realm6', name: '炼虚还一', desc: '突破至炼虚境', metric: 'realm', target: 6, reward: { yb: 420, core: 18 }, icon: '虚' },
    { id: 'realm7', name: '合体同尘', desc: '突破至合体境', metric: 'realm', target: 7, reward: { yb: 480, core: 22 }, icon: '合' },
    { id: 'realm8', name: '大乘归真', desc: '突破至大乘境', metric: 'realm', target: 8, reward: { yb: 550, core: 26 }, icon: '乘' },
    { id: 'realm9', name: '渡劫飞升', desc: '突破至渡劫境', metric: 'realm', target: 9, reward: { yb: 650, core: 30 }, icon: '劫' },
    { id: 'realm10', name: '陆地仙人', desc: '突破至仙人境', metric: 'realm', target: 10, reward: { yb: 750, core: 36 }, icon: '仙' },
    { id: 'wins', name: '百战不殆', desc: '累计赢得 100 场战斗', metric: 'wins', target: 100, reward: { yb: 120, herb: 10 }, icon: '战' },
    { id: 'enhance', name: '千锤百炼', desc: '将任意装备强化至 +10', metric: 'enhanceMax', target: 10, reward: { yb: 150, core: 5 }, icon: '锤' },
    { id: 'crafts', name: '丹道入门', desc: '累计炼制 20 次丹药', metric: 'crafts', target: 20, reward: { yb: 100, herb: 8 }, icon: '炉' },
    { id: 'pet', name: '灵宠入怀', desc: '收服一只灵宠', metric: 'petCount', target: 1, reward: { yb: 80, core: 3 }, icon: '宠' },
    { id: 'gachas', name: '寻宝有道', desc: '累计寻宝 50 次', metric: 'gachas', target: 50, reward: { yb: 160, core: 6 }, icon: '寻' },
    { id: 'tower', name: '塔中客', desc: '通关镇魂古塔', metric: 'tower', target: 30, reward: { yb: 200, core: 10 }, icon: '塔' },
    { id: 'secret', name: '秘境行者', desc: '通关云梦秘境', metric: 'secret', target: 30, reward: { yb: 300, core: 15 }, icon: '秘' },
    { id: 'endless', name: '无尽行者', desc: '无尽星渊通关第 60 层', metric: 'endless', target: 60, reward: { yb: 350, core: 20 }, icon: '渊' },
    { id: 'stones', name: '富甲一方', desc: '持有灵石达到 1 亿', metric: 'stonePeak', target: 100000 * W, reward: { yb: 120 }, icon: '财' },
    { id: 'building', name: '洞府之主', desc: '任意洞府建筑达到 10 级', metric: 'buildingMax', target: 10, reward: { yb: 150, core: 6 }, icon: '府' },
    { id: 'region_luofu', name: '万剑归心', desc: '通关罗浮剑冢', metric: 'regionClear', region: 'luofu', target: 30, reward: { yb: 360, core: 18 }, icon: '剑' },
    { id: 'region_leichi', name: '雷池渡厄', desc: '通关九霄雷池', metric: 'regionClear', region: 'leichi', target: 30, reward: { yb: 520, core: 26 }, icon: '雷' },
    { id: 'region_penglai', name: '云海寻仙', desc: '通关蓬莱仙岛', metric: 'regionClear', region: 'penglai', target: 30, reward: { yb: 680, core: 34 }, icon: '岛' },
    { id: 'region_dizun', name: '登临帝座', desc: '通关帝尊天宫', metric: 'regionClear', region: 'dizun', target: 30, reward: { yb: 1000, core: 50 }, icon: '宫' },
    { id: 'emperor', name: '帝尊临世', desc: '突破至仙帝境', metric: 'realm', target: 11, reward: { yb: 1000 }, icon: '帝' }
  ];
  ACHIEVEMENTS.push(
    { id: 'worldboss', name: '镇狱伏魔', desc: '击败一次世界首领', metric: 'worldboss', target: 1, reward: { yb: 300, core: 20 }, icon: '狱' },
    { id: 'bounty', name: '赏金猎人', desc: '累计完成 10 个妖王悬赏', metric: 'bounty', target: 10, reward: { yb: 260, core: 12 }, icon: '赏' }
  );

  // 外观皮肤：三道免费初始外观 + 五套可用元宝解锁的灵装与战斗特效
  const SKINS = [
    {
      id: 'green', name: '青衫客', title: '青衫负剑', rarity: 'fan', price: 0, starter: true, fx: 'moss',
      desc: '初入仙途的模样，青衫落拓，剑意澄明。',
      palette: { robe: '#1f5a4a', trim: '#d8c48a', inner: '#e8dcc0', sash: '#8e3d35', hair: '#161a20', skin: '#f2d5b6', aura: '#5fd3b8', aura2: '#1b7f73', blade: '#b8fff0', accent: '#ffd98a' }
    },
    {
      id: 'crimson', name: '赤霄客', title: '赤衣如焰', rarity: 'ling', price: 0, starter: true, fx: 'crimson',
      desc: '一身赤衣走过万水千山，心火不灭，道心自明。',
      palette: { robe: '#7e2d26', trim: '#ffd58a', inner: '#f5e6c8', sash: '#d3933a', hair: '#1c1513', skin: '#f2d5b6', aura: '#ff7a4d', aura2: '#7e2418', blade: '#ffd0a0', accent: '#ffb37a' }
    },
    {
      id: 'moon', name: '月白仙', title: '月华素衣', rarity: 'ling', price: 0, starter: true, fx: 'moon',
      desc: '素衣如月，清辉满怀。不求锋芒毕露，只愿道心无尘。',
      palette: { robe: '#c9d0df', trim: '#7f8eb5', inner: '#f6f7fb', sash: '#506b9f', hair: '#1a2030', skin: '#f4ddc7', aura: '#9fd4ff', aura2: '#4b6ea8', blade: '#eaf6ff', accent: '#c7d8ff' }
    },
    {
      id: 'zixiao', name: '紫霄雷帝', title: '九天神雷', rarity: 'xuan', price: 80 * W, starter: false, fx: 'thunder',
      desc: '紫电绕身，雷音随行。出手时便有九天神雷相和。',
      palette: { robe: '#3b2668', trim: '#f1d58a', inner: '#e8d8ff', sash: '#9a6cff', hair: '#1b112e', skin: '#f2d5b6', aura: '#b388ff', aura2: '#5b32bb', blade: '#e2d4ff', accent: '#d9b3ff' }
    },
    {
      id: 'yanhuang', name: '赤焰明王', title: '业火红莲', rarity: 'di', price: 150 * W, starter: false, fx: 'flame',
      desc: '业火化莲，明王临世。一步一焰，灼尽世间邪祟。',
      palette: { robe: '#a12b1e', trim: '#ffd27a', inner: '#ffe3b3', sash: '#ff9f43', hair: '#2a0f0a', skin: '#f3d2b0', aura: '#ff8a3d', aura2: '#8c2417', blade: '#fff0c9', accent: '#ffb35c' }
    },
    {
      id: 'xinghe', name: '星河谪仙', title: '星河入梦', rarity: 'tian', price: 260 * W, starter: false, fx: 'star',
      desc: '银河披肩，星斗随身。所过之处，夜色也为你让路。',
      palette: { robe: '#253a66', trim: '#f3e5b0', inner: '#dfe9ff', sash: '#6fa8ff', hair: '#101a33', skin: '#f4ddc7', aura: '#7fc4ff', aura2: '#334b9d', blade: '#e9f8ff', accent: '#ffe9a8' }
    },
    {
      id: 'xuanye', name: '玄夜无相', title: '夜隐无踪', rarity: 'tian', price: 420 * W, starter: false, fx: 'shadow',
      desc: '玄夜藏锋，万象无相。敌人只见剑光，不见来处。',
      palette: { robe: '#17171f', trim: '#b7a1ff', inner: '#2a2638', sash: '#7b5cff', hair: '#07070b', skin: '#e9d0bb', aura: '#6b4cff', aura2: '#251649', blade: '#d8cbff', accent: '#a98bff' }
    },
    {
      id: 'jiuxiao', name: '九霄帝尊', title: '万古一帝', rarity: 'xian', price: 888 * W, starter: false, fx: 'imperial',
      desc: '九霄金阙，万古独尊。身后星月同辉，脚下山河俯首。',
      palette: { robe: '#3a2d1a', trim: '#ffe7a6', inner: '#fff4d6', sash: '#f2c14e', hair: '#101014', skin: '#f4ddc7', aura: '#ffdc7a', aura2: '#8a5a14', blade: '#fff6d6', accent: '#ffe7a6' }
    }
  ];
  const SKIN = {}; SKINS.forEach(s => { SKIN[s.id] = s; });

  // 新玩法副本配置
  const MODES = {
    worldboss: {
      id: 'worldboss', name: '世界首领', title: '镇狱魔尊', glyph: '狱', el: '魔', trait: '世界首领',
      reqRealm: 2, attempts: 3, roundLimit: 20, abilityPool: ['heavy', 'burn', 'shield', 'poison'],
      desc: '每日三次问剑机会。伤害会累积，击破魔尊可获得丰厚元宝与妖丹。'
    },
    bounty: {
      id: 'bounty', name: '妖王悬赏', title: '悬赏令', reqRealm: 1, daily: 3,
      desc: '每日张贴三张悬赏令，追缉不同区域的妖王，完成可得元宝、灵石与妖丹。'
    },
    endless: {
      id: 'endless', name: '无尽星渊', regionId: 'endless', reqRealm: 5,
      desc: '星渊无边，层层皆敌。每战胜一层的妖灵，下一层的敌人就更强一分。'
    }
  };

  // 每日任务与成就的元宝奖励同样按世界规模放大
  [...DAILY_TASKS, ...ACHIEVEMENTS].forEach(item => {
    if (item.reward && item.reward.yb) item.reward.yb *= W;
  });
  {
    const stoneAch = ACHIEVEMENTS.find(a => a.id === 'stones');
    if (stoneAch) stoneAch.desc = '持有灵石达到 ' + Math.round(stoneAch.target / 10000) + ' 万';
  }

  DZ.Data = {
    LEVEL_CN, REALMS, REGIONS, ABILITIES, RARITIES, RARITY, SLOTS, SLOT, RARITY_PREFIX, AFFIXES,
    BUILDINGS, BUILDING, PETS, PET, PET_RARITY_WEIGHT, PET_DUP_CORE, ITEMS, RECIPES, SHOP_ITEMS,
    EXCHANGE, SWEEP_DAILY, GACHA, DAILY_TASKS, ACHIEVEMENTS, SKINS, SKIN, MODES, SCALE: W
  };
})(typeof window !== 'undefined' ? window : globalThis);
