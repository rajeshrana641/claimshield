/* AtkaPaisa: one question per screen.
   Sits on top of the checker in index.html without changing how answers are read:
   it only adds/removes CSS classes (never the `hidden` attribute, which app.js uses
   to decide which answers count). Without this file the page works as a long form. */
(function () {
  "use strict";
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else setTimeout(start, 0);
  function start() {
  var ck = document.getElementById("checker");
  if (!ck || !window.AtkaPaisa) return;
  var $ = function (id) { return document.getElementById(id); };
  var units = [], cur = null, busy = false, lastDir = 1;

  /* ---------- 1. cut the form into screens ---------- */
  var isQ = function (e) { return e.tagName === "LABEL" ? !e.classList.contains("filepick") : e.tagName === "DIV" && !e.classList.contains("choices") && !e.classList.contains("step"); };
  function wrapLoose(el) {
    var kids = Array.prototype.slice.call(el.children);
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (k.tagName !== "LABEL" || k.classList.contains("filepick")) continue;
      var nx = k.nextElementSibling;
      if (!nx || !(nx.classList.contains("choices") || /^(INPUT|SELECT|TEXTAREA)$/.test(nx.tagName))) continue;
      var w = document.createElement("div"); w.className = "wz-q";
      el.insertBefore(w, k); w.appendChild(k); w.appendChild(nx);
      var h = w.nextElementSibling; if (h && h.tagName === "P" && h.classList.contains("hint")) w.appendChild(h);
    }
  }
  function split(el, title) {
    var atomic = el.classList.contains("grid") || el.tagName === "DETAILS" || el.hasAttribute("data-next") || el.classList.contains("types");
    var qs = atomic ? 0 : Array.prototype.filter.call(el.children, isQ).length;
    if (atomic || qs <= 1) { units.push({ el: el, title: title }); return; }
    wrapLoose(el);
    Array.prototype.slice.call(el.children).forEach(function (k) {
      if (k.classList.contains("step")) { k.classList.add("wz-x"); title = k.textContent.trim(); return; }
      if (k.tagName === "DIV") split(k, title);
    });
  }
  var section = "";
  Array.prototype.slice.call(ck.children).forEach(function (k) {
    if (k.id === "result" || k.id === "resumeNote" || k.tagName === "H2" || k.tagName === "A" || k.id === "wzNext") return;
    if (k.classList.contains("step")) { k.classList.add("wz-x"); section = k.textContent.trim(); return; }
    if (k.classList.contains("pickfirst") || k.classList.contains("stick")) { k.classList.add("wz-x"); return; }
    if (k.tagName === "P") return; // privacy line stays under every screen
    if (k.classList.contains("types")) { units.push({ el: k, title: section, type: true }); return; }
    if (k.querySelector(".step")) section = "";
    split(k, k.classList.contains("grid") ? section : "");
  });
  units.forEach(function (u) { u.el.classList.add("wz-u"); });

  /* ---------- 2. the frame: progress bar on top, buttons below ---------- */
  var head = document.createElement("div"); head.className = "wz-head";
  head.innerHTML = '<div class="wz-meta"><span id="wzCount"></span><button type="button" class="linkbtn" id="wzRestart" hidden>Start again</button></div><div class="wz-bar"><i id="wzFill"></i></div><p class="wz-title" id="wzTitle"></p>';
  ck.querySelector("h2").insertAdjacentElement("afterend", head);
  var nav = document.createElement("div"); nav.className = "wz-nav";
  nav.innerHTML = '<button type="button" class="btn ghost" id="wzBack">‹ Back</button><button type="button" class="btn" id="wzGo">Next ›</button>';
  var priv = ck.querySelector("p.muted.small.center"); ck.insertBefore(nav, priv);
  var alt = document.createElement("p"); alt.className = "wz-alt"; alt.id = "wzAlt";
  alt.innerHTML = '<button type="button" class="linkbtn" id="wzLetter">📷 Not sure? Add the letter or SMS and we\'ll work it out</button>';
  ck.insertBefore(alt, nav);
  var msg = document.createElement("p"); msg.className = "wz-msg"; msg.id = "wzMsg"; msg.setAttribute("aria-live", "polite");
  ck.insertBefore(msg, nav);
  var edit = document.createElement("div"); edit.className = "wz-edit"; edit.id = "wzEdit";
  edit.innerHTML = '<button type="button" class="btn ghost" id="wzChange">✎ Change my answers</button><button type="button" class="btn ghost" id="wzNew">＋ Check another problem</button>';
  $("result").insertAdjacentElement("beforebegin", edit);
  var next = document.createElement("div"); next.id = "wzNext"; next.className = "wz-next";
  $("result").insertAdjacentElement("afterend", next);
  ck.classList.add("wiz");

  /* ---------- 3. which screens apply right now ---------- */
  var inHidden = function (el) { for (var e = el; e && e !== ck; e = e.parentElement) if (e.hidden) return true; return false; };
  var noType = function () { return ck.classList.contains("notype"); };
  var typeChosen = function () { return !!ck.querySelector('input[name="ctype"]:checked') && !noType(); };
  function live() {
    return units.filter(function (u) {
      if (inHidden(u.el)) return false;
      if (noType() && !u.type && !u.el.hasAttribute("data-next")) return false;
      return !!Array.prototype.some.call(u.el.querySelectorAll("input,select,textarea"), function (i) { return !inHidden(i); });
    });
  }
  function hasLetter() { return !!($("letterText").value.trim() || ($("letterFile").files && $("letterFile").files.length)); }
  var controls = function (u) { return Array.prototype.filter.call(u.el.querySelectorAll("input,select,textarea"), function (i) { return !inHidden(i) && i.type !== "file"; }); };
  function pureChoice(u) {
    var cs = controls(u); if (!cs.length) return false;
    if (cs.some(function (i) { return i.type !== "radio"; })) return false;
    var names = {}; cs.forEach(function (i) { names[i.name] = 1; });
    return Object.keys(names).every(function (n) { return !!u.el.querySelector('input[name="' + n + '"]:checked'); });
  }
  var filled = function (u) { return controls(u).some(function (i) { return i.type === "radio" ? i.checked : !!i.value; }); };

  /* ---------- 4. show one screen ---------- */
  function show(u, dir) {
    var L = live();
    if (!u || L.indexOf(u) < 0) u = L[0];
    cur = u; lastDir = dir || 0; msg.textContent = "";
    document.body.classList.toggle("wz-flow", !u.type);
    units.forEach(function (x) { x.el.classList.toggle("wz-on", x === u); x.el.classList.remove("wz-in", "wz-back"); });
    if (dir) { void u.el.offsetWidth; u.el.classList.add("wz-in"); if (dir < 0) u.el.classList.add("wz-back"); }
    var i = L.indexOf(u), n = L.length, last = i === n - 1;
    $("wzCount").textContent = u.type ? "Takes about 2 minutes" : "Step " + (i + 1) + " of " + n;
    $("wzFill").style.width = Math.round(((i + (u.type ? 0 : 1)) / n) * 100) + "%";
    $("wzTitle").textContent = u.el.querySelector(".step") ? "" : (u.title || "");
    $("wzTitle").hidden = !$("wzTitle").textContent;
    $("wzRestart").hidden = i < 2;
    $("wzBack").hidden = i === 0;
    alt.hidden = !u.type;
    var go = $("wzGo");
    if (last && !noType()) { go.textContent = "See my result ›"; go.classList.add("wz-final"); }
    else {
      go.classList.remove("wz-final");
      var optional = u.el.hasAttribute("data-next") || u.el.tagName === "DETAILS";
      go.textContent = optional && !filled(u) ? "Skip ›" : "Next ›";
    }
    go.hidden = u.type && !typeChosen();
    nav.classList.toggle("wz-solo", $("wzBack").hidden || go.hidden);
    if (u.el.tagName === "DETAILS") u.el.open = true;
  }
  function focusTop() {
    var r = ck.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.6) ck.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function move(step) {
    var L = live(), i = L.indexOf(cur);
    if (step > 0 && cur) {
      if (cur.type && !typeChosen()) { msg.textContent = "Pick one to continue."; return; }
      if (cur.el.querySelector("#reason") && !inHidden($("reason")) && !$("reason").value) { msg.textContent = "Choose what went wrong to continue."; $("reason").focus(); return; }
      if (cur.el.hasAttribute("data-next") && noType()) { show(L[0], -1); msg.textContent = hasLetter() ? "Couldn't tell what this is about from the text – pick one above." : "Pick what it's about to continue."; return; }
      if (i === L.length - 1) { $("checkBtn").click(); return; }
    }
    var t = L[i + step]; if (!t) return;
    show(t, step); focusTop();
    if (step > 0 && !pureChoice(t)) { var f = controls(t)[0]; if (f && f.type !== "radio" && f.type !== "date" && window.matchMedia && !window.matchMedia("(max-width:700px)").matches) try { f.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ---------- 5. result mode ---------- */
  var REL = {
    health: [["/forgotten-money/", "🔎", "Any forgotten money in the family?", "Old bank accounts, LIC policies, shares, PF – find them free"], ["/policy-check/", "🚩", "Scan your policy for hidden limits", "Room rent, co-pay, waiting periods – before the next claim"], ["/reply-check/", "📨", "Got a reply from the insurer?", "Paste it – see if it answers your points"]],
    life: [["/reply-check/", "📨", "Got a reply from the insurer?", "Paste it – see if it answers your points"], ["/policy-check/", "🚩", "Check your own policy's fine print", "Exclusions and conditions in plain words"]],
    pf: [["/?type=job#check", "💼", "Left a job? Check your F&F and gratuity", "Final salary is due in 2 working days"], ["/reply-check/", "📨", "EPFO replied?", "See if the reply is good enough"]],
    pay: [["/?type=credit#check", "📉", "Wrong entry on your CIBIL report?", "Must be fixed within 30 days – or ₹100/day is owed"], ["/reply-check/", "📨", "Bank replied?", "See if the reply settles it"]],
    credit: [["/?type=loan#check", "📄", "Closed a loan but no NOC or papers?", "₹5,000 a day after 30 days"], ["/reply-check/", "📨", "Lender or bureau replied?", "See if the reply settles it"]],
    job: [["/?type=pf#check", "🏦", "PF claim stuck or rejected?", "Check it against EPFO's own timelines"], ["/reply-check/", "📨", "Employer replied?", "See if the reply settles it"]],
    loan: [["/?type=credit#check", "📉", "Is the closed loan still on your CIBIL?", "Get it corrected – free"], ["/policy-check/", "🚩", "Taking a new loan? Read the red flags first", "Prepayment and penal charges, in plain words"]],
    flight: [["https://visaphotobooth.com/visa-document-checklist/", "🛂", "Rebooking a trip abroad?", "Visa document checklist and photo sizes – free on VisaPhotoBooth"], ["/forgotten-money/", "🔎", "Find forgotten money in your family", "Old bank accounts, LIC policies, shares, PF – one plan"], ["/reply-check/", "📨", "Airline replied?", "See if the reply settles it"]],
    train: [["/?type=pay#check", "💸", "Money stuck in a failed UPI payment?", "Banks owe ₹100/day after the deadline"], ["/reply-check/", "📨", "IRCTC replied to your TDR?", "See if the reply settles it"]]
  };
  function done() {
    var t = (ck.querySelector('input[name="ctype"]:checked') || {}).value || "";
    var err = !!$("result").querySelector(".v-check");
    $("wzChange").textContent = err ? "✎ Fix my answers" : "✎ Change my answers";
    $("wzNew").hidden = err;
    var rel = (REL[t] || []).concat([["/cases/", "📌", "Track it in My cases", "Deadlines and replies, saved on this phone only"]]);
    next.innerHTML = err ? "" : '<h3>While you\'re here</h3><div class="wz-cards">' + rel.map(function (r) {
      return '<a class="wz-card" href="' + r[0] + '"' + (/^https:/.test(r[0]) ? ' target="_blank" rel="noopener"' : "") + ' data-h="' + r[0].replace(/^https:\/\/[^/]+/, "vpb").replace(/[^a-z]+/g, "") + '"><span class="wz-ic" aria-hidden="true">' + r[1] + "</span><span><b>" + r[2] + "</b>" + r[3] + "</span><span class=\"wz-arr\" aria-hidden=\"true\">›</span></a>";
    }).join("") + "</div>";
    next.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { try { window.goatcounter && goatcounter.count({ path: "cs-wz-next/" + t + "/" + a.getAttribute("data-h"), event: true }); } catch (e) {} }); });
  }
  function sync() {
    var res = !$("result").hidden;
    ck.classList.toggle("wz-done", res); if (res) document.body.classList.add("wz-flow");
    if (res) done();
  }
  new MutationObserver(sync).observe($("result"), { attributes: true, attributeFilter: ["hidden"], childList: true });

  /* ---------- 6. wiring ---------- */
  $("wzGo").addEventListener("click", function () { move(1); });
  $("wzBack").addEventListener("click", function () { move(-1); });
  $("wzRestart").addEventListener("click", function () { show(live()[0], -1); focusTop(); });
  $("wzLetter").addEventListener("click", function () {
    var u = units.filter(function (x) { return x.el.hasAttribute("data-next"); })[0];
    if (u) { show(u, 1); focusTop(); }
  });
  $("wzChange").addEventListener("click", function () {
    $("result").hidden = true;
    var L = live(), err = $("result").querySelector(".v-check");
    var dates = L.filter(function (u) { return u.el.querySelector('input[type=date]'); })[0];
    show(err ? (dates || L[Math.min(1, L.length - 1)]) : L[L.length - 1], -1); focusTop();
  });
  $("wzNew").addEventListener("click", function () {
    $("result").hidden = true; $("outcome").hidden = true;
    ck.querySelectorAll('input[name="ctype"]').forEach(function (r) { r.checked = false; });
    ck.classList.add("notype"); show(live()[0], -1); focusTop();
  });
  // Already-selected radios fire click without change after Back.
  ck.addEventListener("click", function (ev) {
    var t = ev.target, screen = cur;
    if (busy || !screen || t.type !== "radio" || !screen.el.contains(t)) return;
    setTimeout(function () {
      if (!busy && cur === screen && t.checked && pureChoice(screen)) move(1);
    }, 0);
  });
  ck.addEventListener("change", function (ev) {
    var t = ev.target; if (!cur || busy) return;
    if (t.name === "ctype") { busy = true; setTimeout(function () { busy = false; var L = live(); show(L[1] || L[0], 1); focusTop(); }, 220); return; }
    if (t.type === "radio" && cur.el.contains(t)) {
      if (pureChoice(cur)) { busy = true; setTimeout(function () { busy = false; move(1); }, 260); }
      else show(cur, 0);
      return;
    }
    show(cur, 0);
  });
  ck.addEventListener("input", function (ev) { if (cur && ev.target.id === "letterText") setTimeout(function () { show(cur, 0); }, 0); });
  ck.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter" || ck.classList.contains("wz-done")) return;
    var t = ev.target; if (!t.matches || !t.matches("input[type=text],input[type=number],input[type=date],input[type=time],select")) return;
    ev.preventDefault(); move(1);
  });

  /* start: on the type picker, or one step in when the type is already known (link from a guide, restored case, shared text) */
  var L0 = live();
  var first = typeChosen() ? (L0[1] || L0[0]) : L0[0];
  /* From "Tell us in your own words": the problem is known, so skip the letter, and the problem list if nothing else is on that screen. Back still reaches both. */
  if (typeChosen() && /[?&]go=1(&|$)/.test(location.search)) {
    var rest = L0.filter(function (u) { return !u.type && !u.el.hasAttribute("data-next") && !(u.el.querySelector("#reason") && $("reason").value && controls(u).length === 1); });
    first = rest[0] || first;
  }
  show(first, 0);
  sync();
  window.AtkaPaisaWizard = { units: units, live: live, show: show, move: move, current: function () { return cur; } };
  }
})();
