/* =========================================================
   昊白个人官网 · 游戏入口
   ---------------------------------------------------------
   在「精选项目」区域挂上《帝尊世界》的可玩入口：
   · 首页  → 三张项目卡下方追加一条通栏卡片
   · 作品页（#/projects）→ 作品列表所在的右栏内追加同一条入口
   静态注入，不改动打包产物里的 React 代码。
   ========================================================= */
(function () {
  "use strict";

  var GAME = {
    file: "assets/dizun/index.html",
    name: "帝尊世界",
    en: "EMPEROR REALM",
    version: "v1.3.0",
    category: "原创像素仙侠 · 放置 RPG",
    desc: "60fps 左右同线逐帧对战，八项命中与击杀反馈；原创像素立绘与十类妖兽，十二处秘境、无尽星渊、世界首领、妖王悬赏、灵宠丹炉与八套外观皮肤。离线放置，浏览器即点即玩，进度自动保存在本机。",
    tags: ["像素立绘", "逐帧战斗", "八项反馈", "外观皮肤"],
    stats: [
      { value: "8", label: "套皮肤" },
      { value: "10", label: "类妖兽" },
      { value: "8", label: "项反馈" }
    ],
    preview: {
      desktop: "assets/dizun/preview/desktop.webp",
      mobile: "assets/dizun/preview/mobile.webp"
    }
  };

  var gameHref = encodeURI(GAME.file);
  var previewDesktop = encodeURI(GAME.preview.desktop);
  var previewMobile = encodeURI(GAME.preview.mobile);
  var ACCENT_FALLBACK = "#ff6b3d";

  /* ---------- 取站点主题色，深浅色都跟得上 ---------- */
  function cssVar(name) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      if (!v) v = getComputedStyle(document.body).getPropertyValue(name).trim();
      return v;
    } catch (e) {
      return "";
    }
  }

  function accentColor() {
    var v = cssVar("--nb-accent") || cssVar("--theme-accent");
    if (v) return v;
    return document.documentElement.dataset.theme === "light" ? "#d2451a" : ACCENT_FALLBACK;
  }

  // 焕新版用 --nb-*，经典版用 --theme-*，这里统一解析成卡片自己的变量
  function themeValues() {
    var line = cssVar("--nb-line");
    if (!line) {
      var rawLine = cssVar("--theme-line");
      line = /^#[0-9a-f]{6}$/i.test(rawLine) ? rawLine + "33" : "rgba(127,127,127,.26)";
    }
    return {
      "hb-accent": accentColor(),
      "hb-canvas": cssVar("--nb-canvas") || cssVar("--theme-base") || "#05080d",
      "hb-ink": cssVar("--nb-ink") || cssVar("--theme-text") || "#f7f8fa",
      "hb-muted": cssVar("--nb-muted") || cssVar("--theme-muted") || "#93a9b4",
      "hb-faint": cssVar("--nb-faint") || cssVar("--theme-faint") || "#647a86",
      "hb-line": line,
      "hb-accent-ink": cssVar("--nb-accent-ink") || "#0a0d12"
    };
  }

  function paint(card) {
    var t = themeValues();
    Object.keys(t).forEach(function (k) {
      card.style.setProperty("--" + k, t[k]);
    });
  }

  function applyAccent() {
    var t = themeValues();
    document.querySelectorAll(".hb-game").forEach(function (el) {
      Object.keys(t).forEach(function (k) {
        el.style.setProperty("--" + k, t[k]);
      });
    });
  }

  /* ---------- 样式 ---------- */
  if (!document.getElementById("hb-game-style")) {
    var style = document.createElement("style");
    style.id = "hb-game-style";
    style.textContent = `
      .hb-game{
        --hb-accent:#ff6b3d;--hb-gold:#e9c98e;--hb-jade:#7fd5bb;
        box-sizing:border-box;position:relative;display:block;overflow:hidden;
        padding:clamp(9px,1.4vw,20px);color:inherit;text-decoration:none;outline:none;
        border:1px solid var(--hb-line,rgba(127,127,127,.22));
        background:
          radial-gradient(110% 150% at 0% 0%,color-mix(in srgb,var(--hb-accent) 8%,transparent),transparent 55%),
          radial-gradient(80% 120% at 100% 100%,rgba(127,213,187,.045),transparent 60%),
          var(--hb-canvas,#05080d);
        transition:border-color .32s,box-shadow .32s;
      }
      .hb-game:hover,.hb-game:focus-visible{
        border-color:color-mix(in srgb,var(--hb-accent) 48%,transparent);
        box-shadow:0 26px 64px -36px color-mix(in srgb,var(--hb-accent) 60%,transparent);
      }
      .hb-game:focus-visible{outline:2px solid var(--hb-accent);outline-offset:3px}
      .hb-game>*{position:relative;z-index:1}

      .hb-game__card{
        display:grid;grid-template-columns:minmax(0,.94fr) minmax(0,1.06fr);
        gap:clamp(18px,2.8vw,44px);align-items:stretch;
        color:inherit;text-decoration:none;
      }

      /* 左：游戏画面预览（桌面端窗口 + 手机端界面） */
      .hb-game__showcase{
        position:relative;display:block;overflow:hidden;
        min-height:clamp(226px,23vw,306px);
        border:1px solid color-mix(in srgb,var(--hb-gold) 22%,transparent);
        background:
          radial-gradient(95% 110% at 12% 0%,rgba(63,152,130,.30),transparent 56%),
          radial-gradient(85% 105% at 100% 100%,rgba(214,159,74,.22),transparent 58%),
          linear-gradient(145deg,#07110f,#090d13 72%);
      }
      .hb-game__showcase:before{
        content:"";position:absolute;inset:0;pointer-events:none;
        background-image:
          linear-gradient(rgba(233,201,142,.06) 1px,transparent 1px),
          linear-gradient(90deg,rgba(233,201,142,.06) 1px,transparent 1px);
        background-size:32px 32px;opacity:.65;
      }
      .hb-game__showcase:after{
        content:"";position:absolute;inset:0;pointer-events:none;
        background:linear-gradient(180deg,rgba(4,9,9,.34),transparent 26%,transparent 68%,rgba(4,9,9,.42));
      }
      .hb-game__desk{
        position:absolute;z-index:1;left:6%;top:13%;width:74%;height:72%;
        overflow:hidden;border-radius:9px;border:1px solid rgba(233,201,142,.32);
        background:#07100f;box-shadow:0 26px 40px -24px rgba(0,0,0,.9);
      }
      .hb-game__desk:before{
        content:"";position:absolute;z-index:3;left:0;right:0;top:0;height:15px;
        background:linear-gradient(#0f1917,#0a1211);border-bottom:1px solid rgba(255,255,255,.07);
      }
      .hb-game__desk:after{
        content:"";position:absolute;z-index:4;top:5px;left:9px;width:4px;height:4px;border-radius:50%;
        background:var(--hb-gold);box-shadow:8px 0 0 #7c5b3d,16px 0 0 #3e7d70;opacity:.85;
      }
      .hb-game__desk img{
        position:absolute;inset:0;display:block;width:100%;height:100%;
        object-fit:cover;object-position:50% 18%;border:0;
      }
      .hb-game__phone{
        position:absolute;z-index:2;right:5%;bottom:7%;
        width:clamp(76px,8.6vw,108px);aspect-ratio:780/1688;
        overflow:hidden;border-radius:18px;border:3px solid #0b1312;background:#050b0a;
        box-shadow:0 20px 34px -14px rgba(0,0,0,.95),0 0 0 1px rgba(233,201,142,.35);
      }
      .hb-game__phone:before{
        content:"";position:absolute;z-index:2;top:5px;left:50%;width:26%;height:4px;
        transform:translateX(-50%);border-radius:999px;background:#0b1312;
        box-shadow:inset 0 0 0 1px rgba(255,255,255,.09);
      }
      .hb-game__phone img{
        display:block;width:100%;height:100%;object-fit:cover;object-position:50% 100%;border:0;
      }
      .hb-game__badge{
        position:absolute;z-index:5;top:12px;left:12px;display:inline-flex;align-items:center;gap:6px;
        padding:5px 10px;border:1px solid rgba(233,201,142,.45);border-radius:999px;
        background:rgba(4,10,9,.76);backdrop-filter:blur(8px);
        font-family:var(--nb-mono,monospace);font-size:8px;line-height:1.2;letter-spacing:.16em;
        text-transform:uppercase;color:#f4e4c2;
      }
      .hb-game__badge:before{
        content:"";width:5px;height:5px;border-radius:50%;
        background:var(--hb-jade);box-shadow:0 0 10px var(--hb-jade);
      }
      .hb-game__cap{
        position:absolute;z-index:5;top:15px;right:14px;display:flex;gap:10px;
        font-family:var(--nb-mono,monospace);font-size:8px;letter-spacing:.16em;
        text-transform:uppercase;color:rgba(240,228,199,.64);
      }

      /* 右：文案与数据 */
      .hb-game__body{
        display:flex;flex-direction:column;align-items:flex-start;justify-content:center;
        gap:10px;min-width:0;padding:2px 0;
      }
      .hb-game__meta{
        display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 14px;width:100%;
        font-family:var(--nb-mono,monospace);font-size:9px;line-height:1.5;letter-spacing:.14em;
        text-transform:uppercase;color:var(--hb-faint,#647a86);
      }
      .hb-game__title{
        margin:0;font-family:var(--nb-serif,"Songti SC","STSong",serif);
        font-size:clamp(30px,3.1vw,46px);font-weight:600;line-height:1.1;letter-spacing:.08em;
        color:var(--hb-ink,#f7f8fa);
      }
      .hb-game__sub{
        font-family:var(--nb-serif,"Songti SC","STSong",serif);
        font-size:clamp(12px,1.15vw,15px);line-height:1.5;letter-spacing:.13em;
        color:color-mix(in srgb,var(--hb-accent) 72%,var(--hb-ink,#f7f8fa));
      }
      .hb-game__desc{
        margin:0;max-width:56ch;font-size:13px;line-height:1.85;color:var(--hb-muted,#93a9b4);
      }
      .hb-game__stats{
        display:flex;width:100%;margin-top:2px;
        border-top:1px solid var(--hb-line,rgba(127,127,127,.24));
        border-bottom:1px solid var(--hb-line,rgba(127,127,127,.24));
      }
      .hb-game__stat{
        flex:1;display:flex;align-items:baseline;gap:6px;min-width:0;
        padding:9px 0 9px 12px;border-left:1px solid var(--hb-line,rgba(127,127,127,.24));
      }
      .hb-game__stat:first-child{border-left:0;padding-left:0}
      .hb-game__stat b{
        font-family:var(--nb-serif,"Songti SC",serif);font-size:17px;font-weight:600;line-height:1;
        color:var(--hb-ink,#f7f8fa);
      }
      .hb-game__stat i{
        font-style:normal;font-family:var(--nb-mono,monospace);font-size:8px;
        letter-spacing:.1em;white-space:nowrap;color:var(--hb-faint,#647a86);
      }
      .hb-game__tags{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}
      .hb-game__tag{
        font-family:var(--nb-mono,monospace);font-size:9px;line-height:1.5;letter-spacing:.12em;
        padding:4px 8px;border:1px solid var(--hb-line,rgba(127,127,127,.24));
        color:var(--hb-faint,#647a86);background:color-mix(in srgb,var(--hb-ink,#fff) 4%,transparent);
      }
      .hb-game__cta-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin-top:3px}
      .hb-game__cta{
        display:inline-flex;align-items:center;gap:9px;min-height:42px;padding:0 20px;border-radius:999px;
        border:1px solid var(--hb-accent);background:var(--hb-accent);color:var(--hb-accent-ink,#0a0d12);
        font-family:var(--nb-mono,monospace);font-size:10px;font-weight:700;
        letter-spacing:.16em;text-transform:uppercase;
        transition:filter .26s,transform .26s;
      }
      .hb-game:hover .hb-game__cta{filter:brightness(1.12);transform:translateY(-1px)}
      .hb-game__cta svg{width:12px;height:12px;transition:transform .3s}
      .hb-game:hover .hb-game__cta svg{transform:translate(2px,-2px)}
      .hb-game__hint{
        font-family:var(--nb-mono,monospace);font-size:9px;line-height:1.6;
        letter-spacing:.12em;color:var(--hb-faint,#647a86);
      }
      .hb-game__note{
        margin:0 0 12px;font-family:var(--nb-mono,monospace);font-size:10px;
        letter-spacing:.22em;text-transform:uppercase;color:var(--hb-faint,#647a86);
      }

      /* 首页里作为整行卡片出现 */
      .nb-works>[data-hb-game=home]{grid-column:1/-1}

      /* 入场：和站点其它卡片同一节奏 */
      .hb-game__reveal{
        opacity:0;transform:translateY(22px);
        transition:opacity .7s cubic-bezier(.22,1,.36,1),transform .7s cubic-bezier(.22,1,.36,1);
      }
      .hb-game__reveal.is-in{opacity:1;transform:none}

      @media (max-width:760px){
        .hb-game{padding:10px}
        .hb-game__card{grid-template-columns:minmax(0,1fr);gap:0}
        .hb-game__showcase{min-height:190px}
        .hb-game__desk{left:5%;top:12%;width:68%;height:74%}
        .hb-game__phone{width:78px;right:5%;bottom:8%;border-radius:15px;border-width:2.5px}
        .hb-game__body{padding:15px 4px 2px;gap:8px}
        .hb-game__title{font-size:clamp(28px,7vw,34px)}
        .hb-game__desc{
          font-size:12.5px;line-height:1.75;display:-webkit-box;-webkit-line-clamp:2;
          -webkit-box-orient:vertical;overflow:hidden;
        }
        .hb-game__stats,.hb-game__tags{display:none}
        .hb-game__meta{font-size:8px}
        .hb-game__badge{top:10px;left:10px;padding:4px 8px;font-size:7px}
        .hb-game__cap{top:12px;right:12px;font-size:7px}
        .hb-game__cta{min-height:38px;padding:0 16px;font-size:9px}
        .hb-game__hint{font-size:8px}
      }
      @media (prefers-reduced-motion:reduce){
        .hb-game__reveal{opacity:1;transform:none;transition:none}
        .hb-game,.hb-game__cta,.hb-game__cta svg{transition:none}
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  /* ---------- 卡片 DOM ---------- */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  var ARROW_SVG =
    '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 15 15 5M7 5h8v8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function buildPreview() {
    var showcase = el("span", "hb-game__showcase");
    showcase.setAttribute("aria-hidden", "true");

    var desk = el("span", "hb-game__desk");
    var deskImg = el("img");
    deskImg.src = previewDesktop;
    deskImg.alt = "";
    deskImg.loading = "lazy";
    deskImg.decoding = "async";
    deskImg.draggable = false;
    desk.appendChild(deskImg);
    showcase.appendChild(desk);

    var phone = el("span", "hb-game__phone");
    var phoneImg = el("img");
    phoneImg.src = previewMobile;
    phoneImg.alt = "";
    phoneImg.loading = "lazy";
    phoneImg.decoding = "async";
    phoneImg.draggable = false;
    phone.appendChild(phoneImg);
    showcase.appendChild(phone);

    showcase.appendChild(el("span", "hb-game__badge", "Playable"));
    showcase.appendChild(el("span", "hb-game__cap", GAME.version + " / " + GAME.en));
    return showcase;
  }

  // 新标签页打不开时退回当前页跳转，避免被拦截后什么都没发生
  function hookOpen(node) {
    node.addEventListener("click", function (event) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var win = null;
      try {
        win = window.open(gameHref, "_blank");
      } catch (e) {
        win = null;
      }
      event.preventDefault();
      if (win) {
        try {
          win.opener = null;
        } catch (e) {}
      } else {
        window.location.href = gameHref;
      }
    });
  }

  function buildCard() {
    var card = el("a", "hb-game");
    paint(card);
    card.setAttribute("href", gameHref);
    card.setAttribute("target", "_blank");
    card.setAttribute("rel", "noopener noreferrer");
    card.setAttribute(
      "aria-label",
      "打开《" + GAME.name + "》游戏（在新标签页中游玩）"
    );

    var inner = el("span", "hb-game__card");
    inner.appendChild(buildPreview());

    var body = el("span", "hb-game__body");

    var meta = el("span", "hb-game__meta");
    meta.appendChild(el("span", null, GAME.category));
    meta.appendChild(el("span", null, "GAME / 04"));
    body.appendChild(meta);

    body.appendChild(el("span", "hb-game__title", GAME.name));
    body.appendChild(el("span", "hb-game__sub", "一念破苍穹 · 万古证帝尊"));
    body.appendChild(el("span", "hb-game__desc", GAME.desc));

    var stats = el("span", "hb-game__stats");
    GAME.stats.forEach(function (s) {
      var stat = el("span", "hb-game__stat");
      stat.appendChild(el("b", null, s.value));
      stat.appendChild(el("i", null, s.label));
      stats.appendChild(stat);
    });
    body.appendChild(stats);

    var tags = el("span", "hb-game__tags");
    GAME.tags.forEach(function (t) {
      tags.appendChild(el("span", "hb-game__tag", t));
    });
    body.appendChild(tags);

    var ctaRow = el("span", "hb-game__cta-row");
    var cta = el("span", "hb-game__cta");
    cta.appendChild(document.createTextNode("进入仙途"));
    cta.insertAdjacentHTML("beforeend", ARROW_SVG);
    ctaRow.appendChild(cta);
    ctaRow.appendChild(el("span", "hb-game__hint", "新标签页打开 · 进度保存在本机"));
    body.appendChild(ctaRow);

    inner.appendChild(body);
    card.appendChild(inner);
    hookOpen(card);
    return card;
  }

  function reveal(node) {
    if (!("IntersectionObserver" in window)) {
      node.classList.add("is-in");
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          node.classList.add("is-in");
          io.disconnect();
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.04 }
    );
    io.observe(node);
  }

  /* ---------- 首页：三张项目卡下方追加整行入口 ---------- */
  function mountHomeWorks() {
    var changed = false;
    document.querySelectorAll("ul.nb-works").forEach(function (list) {
      if (list.querySelector('[data-hb-game="home"]')) return;
      if (list.children.length !== 3) return;
      var li = el("li", "nb-work hb-game__reveal");
      li.setAttribute("data-hb-game", "home");
      li.style.gridColumn = "1 / -1";
      li.appendChild(buildCard());
      list.appendChild(li);
      reveal(li);
      changed = true;
    });

    // 区域标题旁加一个直达入口
    document.querySelectorAll(".nb-band--works .nb-band__head").forEach(function (head) {
      if (head.querySelector('[data-hb-game="head"]')) return;
      var viewAll = head.querySelector(".nb-arrow-link");
      var link = el("a", "nb-arrow-link");
      link.setAttribute("data-hb-game", "head");
      link.setAttribute("href", gameHref);
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
      link.style.whiteSpace = "nowrap";
      link.style.flex = "0 0 auto";
      link.style.marginLeft = "auto";
      link.appendChild(document.createTextNode("试玩游戏"));
      link.insertAdjacentHTML("beforeend", ARROW_SVG);
      hookOpen(link);
      if (viewAll) viewAll.parentNode.insertBefore(link, viewAll);
      else head.appendChild(link);
      changed = true;
    });
    return changed;
  }

  /* ---------- 作品页：项目列表所在的右栏内追加同一条入口 ---------- */
  function mountProjectsPage() {
    var changed = false;
    document.querySelectorAll(".nb-page--works").forEach(function (page) {
      if (page.querySelector('[data-hb-game="projects"]')) return;
      var grid = page.querySelector(".nb-page__grid");
      var body = page.querySelector(".nb-page__body");
      var list = body ? body.querySelector(".nb-work-grid") : null;

      var host = el("div", "hb-game__reveal");
      host.setAttribute("data-hb-game", "projects");
      host.appendChild(el("p", "hb-game__note", "Extra Work / 可直接试玩"));
      host.appendChild(buildCard());

      if (body && list) {
        // 与项目列表同处右栏，读起来是一条完整的作品流
        host.style.marginTop = "0";
        body.insertBefore(host, list.nextSibling);
      } else {
        // 页面结构变化时保留兜底位置
        host.style.marginTop = "clamp(32px,6vh,72px)";
        if (grid && grid.nextSibling) page.insertBefore(host, grid.nextSibling);
        else page.appendChild(host);
      }
      reveal(host);
      changed = true;
    });
    return changed;
  }

  /* ---------- 经典版：首屏加一个按钮，作品页加一张卡片 ---------- */
  function mountClassic() {
    if (document.documentElement.dataset.experience !== "classic") return false;
    var changed = false;

    var home = document.querySelector("section#home");
    if (home && !home.querySelector('[data-hb-game="classic-cta"]')) {
      var contact = home.querySelector('a[href="#/contact"]');
      if (contact) {
        var cta = contact.cloneNode(false);
        cta.setAttribute("data-hb-game", "classic-cta");
        cta.setAttribute("href", gameHref);
        cta.setAttribute("target", "_blank");
        cta.setAttribute("rel", "noopener noreferrer");
        cta.appendChild(document.createTextNode("玩游戏"));
        cta.insertAdjacentHTML(
          "beforeend",
          '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 15 15 5M7 5h8v8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        );
        hookOpen(cta);
        contact.parentNode.insertBefore(cta, contact.nextSibling);
        changed = true;
      }
    }

    var page = document.querySelector("section#projects");
    if (page && !page.classList.contains("nb-page") && !page.querySelector('[data-hb-game="classic-projects"]')) {
      var inner = page.querySelector(".mx-auto") || page;
      var host = el("div", "hb-game__reveal");
      host.setAttribute("data-hb-game", "classic-projects");
      host.style.marginTop = "clamp(32px,6vh,72px)";
      host.appendChild(el("p", "hb-game__note", "Extra Work / 可直接试玩"));
      host.appendChild(buildCard());
      inner.appendChild(host);
      reveal(host);
      changed = true;
    }
    return changed;
  }

  /* ---------- 跟随路由重渲染补挂 ---------- */
  function mount() {
    var a = mountHomeWorks();
    var b = mountProjectsPage();
    var c = mountClassic();
    if (a || b || c) applyAccent();
  }

  function start() {
    mount();

    var scheduled = false;
    function schedule() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(function () {
        scheduled = false;
        mount();
      });
    }

    // 脚本在 React 挂载之前执行，所以观察整页而不是 main
    if ("MutationObserver" in window) {
      new MutationObserver(schedule).observe(document.body, {
        childList: true,
        subtree: true
      });
    }

    window.addEventListener("hashchange", schedule);
    window.addEventListener("resize", schedule);

    // 深浅色切换后重新取一次主题色
    if ("MutationObserver" in window) {
      new MutationObserver(function () {
        applyAccent();
      }).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-experience"]
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
