/* Three-tap feedback. Only the fixed option codes below can be sent: there is no text box,
   so nobody can post a policy number or name by mistake. */
(function () {
  "use strict";
  var ASK = {
    clear: ["yes", "partly", "no", "not-tried"],
    stuck: ["nowhere", "picking-problem", "questions", "result", "letter", "form", "not-working"],
    next: ["none", "motor-insurance", "shopping-refund", "rent-deposit", "tax-refund", "online-fraud", "telecom-bill", "builder-refund", "other"]
  };
  var $ = function (id) { return document.getElementById(id); };
  function pick(name) {
    var e = document.querySelector('input[name="' + name + '"]:checked');
    return e && ASK[name].indexOf(e.value) >= 0 ? e.value : "";
  }
  function path() { return "cs-feedback/" + ["clear", "stuck", "next"].map(function (n) { return pick(n) || "skipped"; }).join("/"); }
  /* The counter script loads separately and may be slow, or blocked by an ad blocker. */
  function counter(ms) {
    return new Promise(function (ok, no) {
      var end = Date.now() + ms;
      (function look() {
        var g = window.goatcounter;
        if (g && typeof g.url === "function") return ok(g);
        if (Date.now() >= end) return no(new Error("blocked"));
        setTimeout(look, 100);
      })();
    });
  }
  function send(p) {
    return counter(window.FEEDBACK_WAIT || 5000).then(function (g) {
      if (typeof g.filter === "function" && g.filter()) throw new Error("not counted");
      var u = g.url({ path: p, title: "Feedback", event: true });
      if (!u) throw new Error("not counted");
      return fetch(u, { mode: "no-cors", keepalive: true, credentials: "omit" });
    });
  }
  function init() {
    if (init.done) return; init.done = true;
    var form = $("fbForm"), btn = $("fbSend"), note = $("fbNote"), busy = false;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (busy) return;
      if (!pick("clear")) { note.textContent = "Please answer the first question. The other two are optional."; document.querySelector('input[name="clear"]').focus(); return; }
      busy = true; btn.disabled = true; note.textContent = "Sending…";
      send(path()).then(function () {
        form.hidden = true; $("fbDone").hidden = false; $("fbDone").focus();
      }, function () {
        busy = false; btn.disabled = false;
        note.textContent = "That didn't send. You may be offline, or an ad blocker may be stopping it. Your choices are still here, so you can try again.";
      });
    });
    form.querySelectorAll("input").forEach(function (i) { i.addEventListener("change", function () { if (!busy) note.textContent = ""; }); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
