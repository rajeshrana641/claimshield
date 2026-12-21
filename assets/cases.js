/* AtkaPaisa – My cases. Everything stays in this browser (localStorage); nothing is sent anywhere. */
(function () {
  "use strict";
  var CASES = "atkapaisa-cases", KEY = "atkapaisa-case";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); };
  var DAY = 864e5;
  var STATUS = [
    ["notsent", "Not sent yet"],
    ["waiting", "Sent – waiting for a reply"],
    ["replied", "Got a reply – need to check it"],
    ["escalated", "Escalated (Ombudsman / RBI / authority)"],
    ["won", "Resolved – paid or fixed"],
    ["closed", "Closed / stopped"]
  ];
  /* Outcome records stay on this device. */
  var STAGES = {
    insurance: [["insurer", "Insurer replied"], ["bima-bharosa", "After Bima Bharosa"], ["ombudsman", "Insurance Ombudsman decided"], ["court", "Consumer commission"]],
    pf: [["epfo", "EPFO settled / replied"], ["refiled", "Filed the claim again"], ["epfigms", "After EPFiGMS grievance"]],
    bank: [["bank", "Bank / lender replied"], ["rbi-ombudsman", "RBI Ombudsman decided"], ["court", "Consumer commission"]],
    credit: [["bureau", "Credit bureau corrected / replied"], ["lender", "Lender replied"], ["rbi-ombudsman", "RBI Ombudsman decided"]],
    job: [["employer", "Employer replied / paid"], ["labour", "Labour authority"], ["court", "Court / tribunal"]],
    train: [["irctc", "IRCTC refunded / replied"], ["railmadad", "After Rail Madad"], ["court", "Consumer commission"]],
    flight: [["airline", "Airline paid / replied"], ["airsewa", "After AirSewa"], ["court", "Consumer commission"]],
    money: [["found-paid", "Found it – claim paid"], ["found-pending", "Found it – claim pending"], ["not-found", "Nothing found"]]
  };
  var RESULTS = [["paid-full", "Paid / fixed in full"], ["paid-part", "Partly paid / fixed"], ["still-rejected", "Still refused"], ["no-reply", "No reply"]];
  function stageKey(t) { return t === "health" || t === "life" ? "insurance" : t === "pay" || t === "loan" ? "bank" : STAGES[t] ? t : "insurance"; }
  function slug(x) { return String(x || "na").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "na"; }
  /* organisation only – the first part of "who", and only where that part is an organisation's name */
  function org(c) { return ["health", "life", "pay", "loan", "credit", "flight", "pf"].indexOf(c.type) >= 0 && c.who ? slug(c.who.split(" · ")[0]) : "na"; }
  function askOutcome(c) {
    if (c.reported) return false;
    var n = next(c);
    return c.status === "won" || c.status === "closed" || c.status === "replied" || c.status === "escalated" || !!(n && n.over);
  }
  function outcomeBox(c) {
    if (c.reported) return '<p class="small">Saved outcome: ' + esc(c.reported) + "</p>";
    if (!askOutcome(c)) return "";
    var k = stageKey(c.type), money = c.type === "money";
    return '<div class="cs-out"><b>How did it end?</b> <span class="small muted">Save the outcome only in this browser.</span>' +
      '<div class="row"><select class="cs-ostage" aria-label="Where are you now"><option value="">' + (money ? "What happened?" : "Where are you now?") + "</option>" + STAGES[k].concat(money ? [] : [["gave-up", "I stopped pursuing it"]]).map(function (x) { return '<option value="' + x[0] + '">' + x[1] + "</option>"; }).join("") + "</select>" +
      (money ? "" : '<select class="cs-oresult" aria-label="Result"><option value="">Result?</option>' + RESULTS.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + "</option>"; }).join("") + "</select>") +
      '<button type="button" class="btn ghost cs-osend">Save outcome</button></div><p class="small cs-onote" aria-live="polite"></p></div>';
  }
  var LEVEL = { strong: "Strong case", fair: "Fair chance", fix: "Fixable", uphill: "Uphill", wait: "Not due yet", none: "Nothing owed" };
  function track(p) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: p, title: p, event: true }); } catch (e) {} }
  /* saved data can be old, partial or damaged (other tabs, backups, browser tools): keep what's usable, never crash */
  function clean(c) {
    if (!c || typeof c !== "object" || !c.id || !c.type) return null;
    var now = Date.now();
    c.id = String(c.id); c.title = String(c.title || "Saved case"); c.who = c.who ? String(c.who) : "";
    c.created = isFinite(+c.created) && +c.created > 0 ? +c.created : now; c.updated = isFinite(+c.updated) && +c.updated > 0 ? +c.updated : c.created;
    c.status = STATUS.some(function (x) { return x[0] === c.status; }) ? c.status : "notsent";
    c.note = typeof c.note === "string" ? c.note : "";
    c.reported = typeof c.reported === "string" ? c.reported : "";
    c.tl = (Array.isArray(c.tl) ? c.tl : []).filter(function (x) { return x && typeof x.d === "string" && parse(x.d); }).map(function (x) { return { d: x.d, t: String(x.t || ""), from: x.from }; });
    return c;
  }
  function load() { try { var l = JSON.parse(localStorage.getItem(CASES) || "[]"); return Array.isArray(l) ? l.map(clean).filter(Boolean) : []; } catch (e) { return []; } }
  function store(l) { try { localStorage.setItem(CASES, JSON.stringify(l)); return true; } catch (e) { return false; } }
  function parse(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getMonth() === +m[2] - 1 ? d : null; }
  function fmt(d) { return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
  function today() { var t = new Date(); t.setHours(0, 0, 0, 0); return t; }
  function done(c) { return c.status === "won" || c.status === "closed"; }

  /* the next deadline still ahead; if all have passed, the last one (shown as overdue) */
  function next(c) {
    var t = today(), tl = (c.tl || []).map(function (x) { return { d: parse(x.d), t: x.t }; }).filter(function (x) { return x.d; });
    tl.sort(function (a, b) { return a.d - b.d; });
    var up = tl.filter(function (x) { return x.d >= t; })[0];
    if (up) return { d: up.d, t: up.t, days: Math.round((up.d - t) / DAY), over: false };
    var last = tl[tl.length - 1];
    return last ? { d: last.d, t: last.t, days: Math.round((last.d - t) / DAY), over: true } : null;
  }
  function sortKey(c) { var n = next(c); return (done(c) ? 2e13 : 0) + (n ? (n.over ? -1e12 : 0) + n.d.getTime() : 1e13); }

  var view = "all";
  function group(c) {
    if (done(c)) return "finished";
    var n = next(c);
    return n && (n.over || n.days <= 3) ? "urgent" : "active";
  }
  function caseSummary(c, note) {
    var status = STATUS.find(function (s) { return s[0] === c.status; });
    var dates = c.tl.slice().sort(function (a,b) { return a.d.localeCompare(b.d); });
    return [c.title, c.who, status ? status[1] : "", "", "Saved timeline (check dates against original records)",
      dates.map(function (x) { return x.d + " — " + x.t; }).join("\n") || "No dates saved",
      "", "My notes", note || "No notes", "", "Personal copy. Review and redact private details before sharing."
    ].join("\n");
  }
  function render() {
    var list = load(), box = $("casesList");
    $("casesCount").textContent = list.length ? list.length + (list.length === 1 ? " case" : " cases") + " saved on this phone" : "";
    $("casesTools").hidden = !list.length;
    var panel = $("caseFilters");
    if (!panel) {
      panel = document.createElement("div"); panel.id = "caseFilters"; panel.className = "row";
      panel.setAttribute("role","group"); panel.setAttribute("aria-label","Filter saved cases");
      box.before(panel);
    }
    panel.hidden = !list.length;
    panel.replaceChildren();
    if (!list.length) {
      view = "all";
      box.innerHTML = '<div class="note">No saved cases yet. Check a case, then tap <b>📌 Save to My cases</b> under the deadlines.</div><p><a class="btn" href="/#check">Check a case</a></p>';
      return;
    }
    var groups = [["all","All"],["urgent","Overdue or due within 3 days"],["active","Other open"],["finished","Resolved or closed"]];
    if (!list.some(function (c) { return group(c) === view; })) view = "all";
    groups.forEach(function (g) {
      var count = list.filter(function (c) { return g[0] === "all" || group(c) === g[0]; }).length;
      var b = document.createElement("button"); b.type = "button";
      b.className = view === g[0] ? "btn" : "btn ghost";
      b.setAttribute("aria-pressed",String(view === g[0]));
      b.textContent = g[1] + " (" + count + ")"; b.disabled = !count;
      b.onclick = function () { view = g[0]; render(); panel.querySelector('[aria-pressed="true"]').focus(); };
      panel.appendChild(b);
    });
    if (view !== "all") list = list.filter(function (c) { return group(c) === view; });
    list.sort(function (a, b) { return sortKey(a) - sortKey(b); });
    box.innerHTML = list.map(function (c) {
      var n = next(c), when = "";
      if (done(c)) when = '<p class="muted small">' + (c.status === "won" ? "🎉 Resolved." : "Closed.") + "</p>";
      else if (n) when = '<p class="cs-next ' + (n.over ? "over" : n.days <= 3 ? "soon" : "") + '"><b>' + (n.over ? "Overdue since " + fmt(n.d) : n.days === 0 ? "Today" : n.days === 1 ? "Tomorrow" : "In " + n.days + " days – " + fmt(n.d)) + ":</b> " + esc(n.t) + "</p>" +
        (n.over ? '<p class="small">All the dates for this case have passed. If you still have no answer, escalate now – <a href="/reply-check/?case=' + esc(c.id) + '">check what to do next</a>.</p>' : "");
      return '<article class="cs-card" data-id="' + esc(c.id) + '">' +
        '<div class="cs-head"><h2>' + esc(c.title) + "</h2>" + (c.level && LEVEL[c.level] ? '<span class="cs-lvl v-' + esc(c.level) + '">' + LEVEL[c.level] + "</span>" : "") + "</div>" +
        (c.who ? '<p class="muted">' + esc(c.who) + "</p>" : "") + when + outcomeBox(c) +
        '<label class="small">Where things stand<select class="cs-status">' + STATUS.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === c.status ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + "</select></label>" +
        '<label class="small">My notes (complaint numbers, who I spoke to)<textarea class="cs-note" rows="2" maxlength="2000">' + esc(c.note || "") + "</textarea></label>" +
        '<div class="row"><button type="button" class="btn ghost cs-open">' + (c.type === "money" ? "Open my money plan" : "Open in checker") + '</button><a class="btn ghost" href="/reply-check/?case=' + esc(c.id) + '">They replied – check it</a><button type="button" class="btn ghost cs-summary">Download private summary (.txt)</button><button type="button" class="linkbtn cs-del">Delete</button></div>' +
        '<details class="small"><summary>All dates</summary><ol class="tl">' + (c.tl || []).map(function (x) { var d = parse(x.d); return "<li><b>" + (d ? fmt(d) : esc(x.d)) + "</b> – " + esc(x.t) + "</li>"; }).join("") + '</ol><p class="muted">Saved ' + fmt(new Date(c.created)) + (c.updated !== c.created ? ", updated " + fmt(new Date(c.updated)) : "") + "</p></details>" +
        "</article>";
    }).join("");
    bind();
  }

  function update(id, f) { var l = load(); l.forEach(function (c) { if (c.id === id) { f(c); c.updated = Date.now(); } }); store(l); }
  function bind() {
    document.querySelectorAll(".cs-card").forEach(function (el) {
      var id = el.getAttribute("data-id");
      el.querySelector(".cs-status").addEventListener("change", function (e) { update(id, function (c) { c.status = e.target.value; }); render(); });
      var t; el.querySelector(".cs-note").addEventListener("input", function (e) { clearTimeout(t); var v = e.target.value; t = setTimeout(function () { update(id, function (c) { c.note = v; }); }, 400); });
      el.querySelector(".cs-summary").addEventListener("click", function () {
        var c = load().find(function (x) { return x.id === id; });
        if (c) download("case-summary.txt", caseSummary(c, el.querySelector(".cs-note").value), "text/plain;charset=utf-8");
      });
      el.querySelector(".cs-open").addEventListener("click", function () {
        var c = load().filter(function (x) { return x.id === id; })[0]; if (!c) return;
        if (c.type === "money") { location.href = "/forgotten-money/"; return; }
        try { localStorage.setItem(KEY, JSON.stringify({ v: c.v || {}, type: c.type, level: c.level, reason: c.reason, saved: Date.now() })); } catch (e) {}
        location.href = "/#check";
      });
      var os = el.querySelector(".cs-osend");
      if (os) os.addEventListener("click", function () {
        var c = load().filter(function (x) { return x.id === id; })[0]; if (!c) return;
        var st = el.querySelector(".cs-ostage").value, rsEl = el.querySelector(".cs-oresult"), rs = rsEl ? rsEl.value : "na";
        if (!st || !rs) { el.querySelector(".cs-onote").textContent = "Pick " + (rsEl ? "both options" : "one option") + " first."; return; }

        update(id, function (x) { x.reported = st + "/" + rs; });
        el.querySelector(".cs-out").innerHTML = '<p class="small">Outcome saved on this device.</p>';
      });
      el.querySelector(".cs-del").addEventListener("click", function () {
        if (!confirm("Delete this case from this phone? This can't be undone.")) return;
        store(load().filter(function (c) { return c.id !== id; })); track("cs-case-delete"); render();
      });
    });
  }

  /* calendar file with every upcoming date of every open case */
  function ics() {
    var t = today(), stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    var ev = [];
    load().filter(function (c) { return !done(c); }).forEach(function (c) {
      (c.tl || []).forEach(function (x, i) {
        var d = parse(x.d); if (!d || d < t) return;
        var ds = x.d.replace(/-/g, ""), de = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), dn = de.getFullYear() + ("0" + (de.getMonth() + 1)).slice(-2) + ("0" + de.getDate()).slice(-2);
        var txt = function (s) { return String(s).replace(/[\\;,]/g, function (m) { return "\\" + m; }).replace(/\n/g, "\\n"); };
        ev.push(["BEGIN:VEVENT", "UID:" + c.id + "-" + i + "@atkapaisa.com", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + ds, "DTEND;VALUE=DATE:" + dn,
          "SUMMARY:" + txt("AtkaPaisa: " + c.title + (c.who ? " (" + c.who + ")" : "")), "DESCRIPTION:" + txt(x.t + "\nOpen My cases: https://atkapaisa.com/cases/"),
          "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + txt(x.t), "TRIGGER:-PT15H", "END:VALARM", "END:VEVENT"].join("\r\n"));
      });
    });
    return ev.length ? ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AtkaPaisa//My cases//EN", "CALSCALE:GREGORIAN"].concat(ev, ["END:VCALENDAR"]).join("\r\n") : null;
  }
  function download(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function init() {
    if (!$("casesList")) return;
    render();
    $("casesIcs").addEventListener("click", function () {
      var f = ics(); if (!f) { $("casesMsg").textContent = "No upcoming dates in your open cases."; return; }
      download("atkapaisa-deadlines.ics", f, "text/calendar"); track("cs-cases-ics");
    });
    $("casesExport").addEventListener("click", function () { download("atkapaisa-my-cases.json", JSON.stringify(load(), null, 2), "application/json"); track("cs-cases-export"); });
    $("casesImport").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var inc = JSON.parse(r.result); if (!Array.isArray(inc)) throw 0;
          var l = load(), ids = {}; l.forEach(function (c) { ids[c.id] = 1; });
          var add = inc.map(clean).filter(function (c) { return c && !ids[c.id]; });
          store(add.concat(l)); $("casesMsg").textContent = add.length + " case(s) added."; render();
        } catch (x) { $("casesMsg").textContent = "That file isn't an AtkaPaisa cases file."; }
        e.target.value = "";
      };
      r.readAsText(f);
    });
    $("casesWipe").addEventListener("click", function () {
      if (!confirm("Delete all saved cases from this phone?")) return;
      try { localStorage.removeItem(CASES); localStorage.removeItem(KEY); } catch (x) {}
      track("cs-cases-wipe"); render();
    });
  }
  /* coming Back from another page shows a cached copy – redraw from storage so dates and status are current */
  window.addEventListener("pageshow", function (e) { if (e.persisted && $("casesList")) render(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && $("casesList")) render(); });
  window.addEventListener("storage", function (e) { if (e.key === CASES && $("casesList")) render(); });
  window.AtkaPaisaCases = { org: org, askOutcome: askOutcome, next: next, ics: ics, load: load, STATUS: STATUS };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
