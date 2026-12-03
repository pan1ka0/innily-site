// INNILY — © 2026 pan1ka0 (https://github.com/pan1ka0). Все права защищены.
// Конверсия: калькулятор цены, форма заявки (POST https://app.innily.com/lead), видео с ленивой загрузкой.
// Без JS страница остаётся полноценной: таблица тарифов видна, форма скрыта (есть <noscript> с почтой).
(function () {
  "use strict";

  // Тот же прайс и та же формула, что Web/cabinet/src/pricing.js (PRICING + monthly) — сверяет tests/conv_pricing_check.js
  var PRICING = {
    base: 290000, baseRooms: 10,
    tiers: [{ upTo: 30, perRoom: 22000 }, { upTo: 60, perRoom: 16000 }, { upTo: Infinity, perRoom: 11000 }],
    yearMonths: 10, maxRooms: 500
  };
  function monthly(rooms) {
    var r = Math.max(1, Math.min(PRICING.maxRooms, Math.floor(rooms) || 1));
    var sum = PRICING.base, from = PRICING.baseRooms;
    for (var i = 0; i < PRICING.tiers.length; i++) {
      var tier = PRICING.tiers[i];
      if (r <= from) break;
      var n = Math.min(r, tier.upTo) - from;
      sum += n * tier.perRoom;
      from = tier.upTo;
    }
    return { rooms: r, month: sum, perRoom: Math.round(sum / r), year: sum * PRICING.yearMonths, yearFull: sum * 12 };
  }
  if (typeof module !== "undefined" && module.exports) { module.exports = { monthly: monthly, PRICING: PRICING }; }
  if (typeof document === "undefined") return;

  var lang = ["ru", "uz", "en"].indexOf(document.documentElement.lang) >= 0 ? document.documentElement.lang : "ru";
  var DICT = window.I18N || {};
  function tr(key) { return (DICT[lang] && DICT[lang][key]) || (DICT.ru && DICT.ru[key]) || ""; }
  function $(id) { return document.getElementById(id); }
  function money(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }

  // ---------- калькулятор ----------
  var calc = $("cvCalc");
  if (calc) {
    var num = $("cvRooms"), rng = $("cvRange"), max = +calc.getAttribute("data-max") || 300;
    var show = function () {
      var r = Math.max(1, Math.min(max, Math.floor(+num.value) || 1)), p = monthly(r);
      $("cvMonth").textContent = money(p.month);
      $("cvRoom").textContent = money(p.perRoom);
      $("cvYear").textContent = money(p.year);
      $("cvSave").textContent = money(p.yearFull - p.year);
      rng.value = r;
    };
    num.addEventListener("input", show);
    num.addEventListener("change", function () { num.value = Math.max(1, Math.min(max, Math.floor(+num.value) || 1)); show(); });
    rng.addEventListener("input", function () { num.value = rng.value; show(); });
    show();
    calc.hidden = false;
  }

  // ---------- форма заявки ----------
  var wrap = $("cvLead"), form = $("cvForm");
  if (wrap && form) {
    wrap.hidden = false;
    var msg = $("cvMsg"), btn = $("cvSend"), sendText = btn.textContent, busy = false;
    var say = function (text, kind) { msg.textContent = text; msg.className = "cv-msg" + (kind ? " cv-msg--" + kind : ""); };
    var digits = function (s) { return String(s || "").replace(/\D/g, ""); };
    var campaign = function () {
      var raw = null, found = {};
      try { raw = sessionStorage.getItem("innily_utm"); } catch (e) { raw = null; }
      try { found = JSON.parse(raw || "{}") || {}; } catch (e) { found = {}; }
      return Object.keys(found).map(function (k) { return k + "=" + found[k]; }).join(" ");
    };
    var ERR = { required: "cv.js.err_required", consent: "cv.js.err_consent", rate: "cv.js.err_rate", too_long: "cv.js.err_long" };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      var f = form.elements;
      if (!f.name.value.trim() || digits(f.phone.value).length < 7) { say(tr("cv.js.err_required"), "err"); (f.name.value.trim() ? f.phone : f.name).focus(); return; }
      if (!f.consent.checked) { say(tr("cv.js.err_consent"), "err"); f.consent.focus(); return; }
      var body = new URLSearchParams();      // application/x-www-form-urlencoded: без предзапроса CORS, как ждёт сервер
      body.set("name", f.name.value.trim());
      body.set("phone", f.phone.value.trim());
      body.set("hotel", f.hotel.value.trim());
      body.set("city", f.city.value.trim());
      body.set("rooms", f.rooms.value.trim());
      body.set("topic", "demo");
      body.set("lang", lang);
      body.set("consent", "yes");
      body.set("consent_version", "2026-11-19");     // CONSENT_VERSIONS в Web/cabinet/src/i18n.js
      body.set("_honey", f._honey.value);
      var utm = campaign();                          // сервер метки не хранит — кладём в текст сообщения
      if (utm) body.set("message", "Метки с сайта: " + utm);
      busy = true; btn.disabled = true; btn.textContent = tr("cv.js.sending"); say("", "");
      var done = function () { busy = false; btn.disabled = false; btn.textContent = sendText; };
      var fail = function (key) { done(); say(tr(key), "err"); };
      if (!window.fetch) { fail("cv.js.err_net"); return; }
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
      fetch("https://app.innily.com/lead", { method: "POST", body: body, mode: "cors", credentials: "omit", signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json().catch(function () { return null; }); })
        .then(function (j) {
          clearTimeout(timer);
          if (j && j.ok) { done(); form.reset(); say(tr("cv.js.ok"), "ok"); return; }
          fail(ERR[j && j.error] || "cv.js.err_net");
        })
        .catch(function () { clearTimeout(timer); fail("cv.js.err_net"); });
    });
  }

  // ---------- видео: iframe создаётся только после щелчка ----------
  var vbox = $("cvVideo");
  if (vbox) {
    var vid = vbox.getAttribute("data-video") || "";
    var play = vbox.querySelector(".cv-video__play");
    if (/^[A-Za-z0-9_-]{11}$/.test(vid) && play) {
      play.addEventListener("click", function () {
        var fr = document.createElement("iframe");
        fr.src = "https://www.youtube-nocookie.com/embed/" + vid + "?autoplay=1&rel=0";
        fr.title = tr("cv.js.video");
        fr.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        fr.allowFullscreen = true;
        fr.referrerPolicy = "strict-origin-when-cross-origin";
        vbox.replaceChildren(fr);
      });
    }
  }
})();
