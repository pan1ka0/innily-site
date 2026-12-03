// INNILY — © 2026 pan1ka0 (https://github.com/pan1ka0). Все права защищены.
// Тема сайта: светлая / тёмная. Подключается в <head> синхронно, чтобы тема встала до первой отрисовки.
// По умолчанию — как в системе (prefers-color-scheme); выбор посетителя — localStorage "innily_theme" (light|dark).
(function () {
  "use strict";
  var KEY = "innily_theme";
  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var COLORS = { light: "#1a0b2e", dark: "#110a1f" };

  function saved() {
    try { var v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : null; } catch (e) { return null; }
  }
  function systemTheme() { return mq && mq.matches ? "dark" : "light"; }

  function apply(theme, explicit) {
    root.setAttribute("data-theme", theme);
    if (explicit) {   // выбрано вручную: цвет адресной строки — под выбранную тему, а не под систему
      document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
        m.removeAttribute("media"); m.setAttribute("content", COLORS[theme]);
      });
    }
    document.querySelectorAll("[data-theme-toggle]").forEach(function (b) {
      b.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    });
  }

  var s = saved();
  root.setAttribute("data-theme", s || systemTheme());
  if (s) {
    // <head> уже разобран только до этого скрипта: метки theme-color ниже ещё не созданы — дождёмся их
    document.addEventListener("DOMContentLoaded", function () { apply(s, true); });
  } else {
    document.addEventListener("DOMContentLoaded", function () { apply(root.getAttribute("data-theme"), false); });
  }

  // смена темы в системе — следуем ей, пока посетитель не выбрал свою
  if (mq && mq.addEventListener) {
    mq.addEventListener("change", function () { if (!saved()) apply(systemTheme(), false); });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-theme-toggle]") : null;
    if (!b) return;
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    try { localStorage.setItem(KEY, next); } catch (err) { /* без хранилища — только на этой странице */ }
    apply(next, true);
  });
})();
