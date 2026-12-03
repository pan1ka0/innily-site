// INNILY — © 2026 pan1ka0 (https://github.com/pan1ka0). Все права защищены.
(function () {
  "use strict";
  var LANGS = ["ru", "uz", "en"];
  var APP_READY = true;   // true — когда кабинет app.innily.com опубликован (cabinet/, wrangler deploy)
  var DICT = window.I18N || {};
  var lang = LANGS.indexOf(document.documentElement.lang) >= 0 ? document.documentElement.lang : "ru";

  // ---------- язык ----------
  // Страницы /, /uz/, /en/ — готовый HTML (build_site.py), тексты на странице уже на своём языке.
  // Словарь нужен только для подписей скриншотов, «живых» событий и надписи «Мой кабинет».
  function tr(key) {
    return (DICT[lang] && DICT[lang][key]) || (DICT.ru && DICT.ru[key]) || "";
  }

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* без хранилища — не страшно */ } }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function keep(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* нет — не страшно */ } }
  function read(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }

  // выбор языка запоминаем, но сами никуда не перенаправляем (язык браузера не определяет страницу)
  document.querySelectorAll(".lang a").forEach(function (a) {
    a.addEventListener("click", function () { store("innlyra_lang", a.dataset.lang); });
  });

  // ---------- метки кампании: utm_* и ref переходят в ссылки на кабинет ----------
  // Допустимо только [A-Za-z0-9_-], не длиннее 64 знаков; прочие параметры адреса не передаём.
  var SAFE = /^[A-Za-z0-9_-]{1,64}$/;
  function landingParams() {
    var found = {}, n = 0;
    try {
      new URLSearchParams(location.search).forEach(function (v, k) {
        if ((/^utm_[a-z0-9_]{1,32}$/.test(k) || k === "ref") && SAFE.test(v) && n < 8) { found[k] = v; n++; }
      });
    } catch (e) { /* старый браузер — без меток */ }
    if (n) keep("innily_utm", JSON.stringify(found));
    else { try { found = JSON.parse(read("innily_utm") || "{}"); } catch (e) { found = {}; } }
    return found;
  }
  var CAMPAIGN = landingParams();

  // ссылки на кабинет (app.innily.com) открывают его на том же языке и с метками;
  // пока кабинет не опубликован (APP_READY = false) — ведут к началу страницы
  function appLinks() {
    var qs = "?lang=" + lang;
    Object.keys(CAMPAIGN).forEach(function (k) {
      if (SAFE.test(CAMPAIGN[k])) qs += "&" + encodeURIComponent(k) + "=" + encodeURIComponent(CAMPAIGN[k]);
    });
    document.querySelectorAll("[data-app]").forEach(function (a) {
      a.href = APP_READY ? "https://app.innily.com/" + a.getAttribute("data-app") + qs : "#top";
    });
  }
  appLinks();

  // ---------- меню на телефоне ----------
  var burger = document.getElementById("burger");
  var menu = document.getElementById("menu");
  function closeMenu() { menu.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); }
  burger.addEventListener("click", function () {
    var open = menu.classList.toggle("open");
    burger.setAttribute("aria-expanded", String(open));
  });
  menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });

  // ---------- скриншоты ----------
  var SHOTS = ["dashboard", "chess_timeline", "chess_cells", "card", "finance", "reports"];
  var current = "dashboard";
  var img = document.getElementById("shotImg");
  var cap = document.getElementById("shotCap");
  var tabs = document.querySelectorAll(".tabs button");
  var BASE = (img.getAttribute("src").match(/^(.*?)img\//) || [])[1] || "";   // "" на /, "../" на /uz/ и /en/

  function showShot(name, instant) {
    current = name;
    var i = SHOTS.indexOf(name);
    tabs.forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.shot === name)); });
    cap.textContent = tr("s.c" + (i + 1)) || cap.textContent;
    var src = BASE + "img/" + name + ".webp";
    var set = BASE + "img/" + name + "-800.webp 800w, " + src + " 1680w";   // мобильная и полная картинка
    img.alt = cap.textContent;
    if (img.getAttribute("src") === src) return;
    if (instant) { img.srcset = set; img.src = src; return; }
    img.style.opacity = "0";
    setTimeout(function () {
      img.onload = function () { img.style.opacity = "1"; };
      img.srcset = set;   // srcset главнее src: меняем оба
      img.src = src;
    }, 180);
  }
  tabs.forEach(function (b) { b.addEventListener("click", function () { showShot(b.dataset.shot); }); });
  // стрелки влево/вправо по вкладкам
  document.querySelector(".tabs").addEventListener("keydown", function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    var i = SHOTS.indexOf(current) + (e.key === "ArrowRight" ? 1 : -1);
    i = (i + SHOTS.length) % SHOTS.length;
    showShot(SHOTS[i]);
    tabs[i].focus();
  });
  SHOTS.forEach(function (n) {   // заранее — ту же версию, что выберет браузер
    var p = new Image();
    p.sizes = img.sizes;
    p.srcset = BASE + "img/" + n + "-800.webp 800w, " + BASE + "img/" + n + ".webp 1680w";
    p.src = BASE + "img/" + n + ".webp";
  });

  // крупный просмотр
  var lb = document.getElementById("lightbox");
  var lbImg = document.getElementById("lbImg");
  function openLb(src, alt) { lbImg.src = src; lbImg.alt = alt || ""; lb.hidden = false; document.body.style.overflow = "hidden"; }
  function closeLb() { lb.hidden = true; document.body.style.overflow = ""; }
  document.getElementById("shotOpen").addEventListener("click", function () { openLb(img.src, img.alt); });
  lb.addEventListener("click", closeLb);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !lb.hidden) closeLb(); });

  // заявка — только через регистрацию в кабинете (app.innily.com): формы на сайте нет

  // ---------- вошёл ли посетитель в кабинет: «Регистрация / Войти» → «Мой кабинет (Имя)» (+ «Админ-панель») ----------
  var ME = null;
  function applyMe() {
    if (!ME || !ME.loggedIn) return;
    document.querySelectorAll('[data-app="login"]').forEach(function (a) { a.remove(); });
    document.querySelectorAll('[data-app="register"]').forEach(function (a) {
      if (a.closest(".hero__cta, .cm__side, .plan")) return;          // кнопки в блоках страницы остаются
      a.removeAttribute("data-app");
      a.href = "https://app.innily.com/account";
      a.textContent = tr("js.account") + (ME.name ? " (" + ME.name + ")" : "");
      a.removeAttribute("data-i18n");
    });
    if (ME.admin && !document.getElementById("adminLink")) {
      var right = document.querySelector(".top__right"), btn = right && right.querySelector(".btn--primary");
      if (btn) {
        var adm = document.createElement("a");
        adm.id = "adminLink"; adm.className = "login-link hide-sm"; adm.href = "https://app.innily.com/admin";
        adm.textContent = tr("js.admin");
        right.insertBefore(adm, btn);
      }
    }
  }
  if (APP_READY && window.fetch) {
    fetch("https://app.innily.com/api/me", { credentials: "include" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { ME = j; applyMe(); })
      .catch(function () { /* кабинет недоступен — оставляем «Регистрация / Войти» */ });
  }

  // ---------- анимации ----------
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // полоса прогресса прокрутки и «плотная» шапка
  var bar = document.getElementById("progress");
  var top = document.getElementById("top");
  var ticking = false;
  function onScroll() {
    ticking = false;
    var h = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, scrollY / h) : 0) + ")";
    if (top) top.classList.toggle("scrolled", scrollY > 20);
  }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // счётчики цифр (от 0 до data-to, когда блок виден)
  function countUp(el) {
    var to = +el.getAttribute("data-to") || 0, t0 = null, dur = 1400;
    if (calm) { el.textContent = to; return; }
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e);
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = "0";
    requestAnimationFrame(step);
  }

  // появление при прокрутке: по очереди внутри одного ряда
  var groups = [
    [".grid .card", ""], [".offer__item", ""], [".faq details", ""], [".cm__item", ""],
    [".viewer", "reveal--left"], [".phone", "reveal--right"], [".head", ""],
    [".split > div", ""], [".plan", ""], [".tiers", "reveal--right"], [".fcat", ""], [".stat", ""]
  ];
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        en.target.querySelectorAll(".count").forEach(countUp);
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    groups.forEach(function (g) {
      document.querySelectorAll(g[0]).forEach(function (el, i) {
        if (el.classList.contains("reveal")) return;
        el.classList.add("reveal");
        if (g[1]) el.classList.add(g[1]);
        el.style.setProperty("--d", (Math.min(i, 6) * 0.08) + "s");
        io.observe(el);
      });
    });
  } else {
    document.querySelectorAll(".count").forEach(countUp);
  }

  // скриншот на первом экране поворачивается за мышью
  var win = document.getElementById("heroWindow");
  var hero = document.querySelector(".hero");
  if (win && hero && !calm && window.matchMedia("(hover: hover) and (min-width: 901px)").matches) {
    hero.addEventListener("mousemove", function (e) {
      var r = hero.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      win.style.setProperty("--ry", (-6 + x * 8).toFixed(2) + "deg");
      win.style.setProperty("--rx", (2 - y * 6).toFixed(2) + "deg");
    });
    hero.addEventListener("mouseleave", function () { win.style.removeProperty("--ry"); win.style.removeProperty("--rx"); });
  }

  // «живые» события поверх скриншота — по очереди, на текущем языке
  var lives = document.querySelectorAll(".live");
  if (lives.length) {
    var li = 0, slot = 0;
    var showLive = function () {
      var el = lives[slot % lives.length];
      el.classList.remove("show");
      setTimeout(function () {
        el.querySelector(".live__text").textContent = tr("live." + (li % 6 + 1));
        el.classList.add("show");
        li++; slot++;
      }, calm ? 0 : 450);
    };
    setTimeout(function () { showLive(); setTimeout(showLive, 900); }, calm ? 0 : 1300);
    if (!calm) setInterval(showLive, 3200);
  }
})();
