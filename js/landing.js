// INNILY — © 2026 pan1ka0 (https://github.com/pan1ka0). Все права защищены.
// SEO-страницы (landing.html): меню на телефоне и ссылки на кабинет с языком и метками кампании.
(function () {
  "use strict";
  var lang = document.documentElement.lang || "ru";
  var SAFE = /^[A-Za-z0-9_-]{1,64}$/;
  var found = {}, n = 0;
  try {
    new URLSearchParams(location.search).forEach(function (v, k) {
      if ((/^utm_[a-z0-9_]{1,32}$/.test(k) || k === "ref") && SAFE.test(v) && n < 8) { found[k] = v; n++; }
    });
    if (n) sessionStorage.setItem("innily_utm", JSON.stringify(found));
    else found = JSON.parse(sessionStorage.getItem("innily_utm") || "{}");
  } catch (e) { found = {}; }
  var qs = "?lang=" + encodeURIComponent(lang);
  Object.keys(found).forEach(function (k) {
    if (SAFE.test(k) && SAFE.test(found[k])) qs += "&" + encodeURIComponent(k) + "=" + encodeURIComponent(found[k]);
  });
  document.querySelectorAll("[data-app]").forEach(function (a) {
    a.href = "https://app.innily.com/" + a.getAttribute("data-app") + qs;
  });

  var burger = document.getElementById("burger");
  var menu = document.getElementById("menu");
  if (burger && menu) {
    burger.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      burger.setAttribute("aria-expanded", String(open));
    });
  }
})();
