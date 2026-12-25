/* "Reach a human": messages to paste into a shopping or food app's chat, then the company's own
   complaints officer. Runs in the browser; only fixed event names are counted, never what is typed.
   Contacts were read on each company's own site on 25 Dec 2026. */
(function () {
  "use strict";
  var KEY = "atkapaisa-human", KEEP_DAYS = 7;
  var APPS = {
    swiggy: { n: "Swiggy", food: 1, mail: "support@swiggy.in", start: "Open the app's Help section and pick the order.",
      note: "This is the address Swiggy's terms give for its Grievance Officer, Monday to Friday, 9 am to 6 pm. We found no customer phone number in those terms. Instamart is a separate company, so for an Instamart order check the contact in Instamart's own terms.",
      src: "https://www.swiggy.com/terms-and-conditions" },
    zomato: { n: "Zomato", food: 1, mail: "grievance@zomato.com", first: "order@zomato.com", start: "Open the order in the app and start a chat.",
      phone: "011 41171852", hours: "Monday to Friday, 9 am to 6 pm",
      note: "Zomato's order is: chat, then order@zomato.com, then this number, then the Grievance Officer. Quote the ticket number from order@zomato.com when you write to the officer.",
      src: "https://www.zomato.com/policies/terms-of-service/" },
    amazon: { n: "Amazon", mail: "grievance-officer@amazon.in", start: "Open Contact Us in the app or at amazon.in/contact-us and pick the order.",
      note: "This is Amazon.in's Grievance Officer. Amazon Pay has a separate officer, so use the contact in its own terms for wallet problems.",
      src: "https://www.amazon.in/gp/help/customer/display.html?nodeId=GX7NJQ4ZB8MHFRNJ" },
    flipkart: { n: "Flipkart", mail: "grievance.officer@flipkart.com", start: "Open the Help Centre in the app or at flipkart.com/helpcentre and pick the order.",
      phone: "044 45614700", hours: "Monday to Saturday, 9 am to 6 pm",
      note: "This number and email belong to the Grievance Officer, the step after customer care. Flipkart says you should get a Unique ID to track the complaint.",
      src: "https://www.flipkart.com/pages/grievance-redressal-mechanism" },
    meesho: { n: "Meesho", mail: "legalsupport@meesho.com", start: "Open the order in the app and go to Help.",
      note: "This is the address Meesho gives for its Grievance Officer. We could not confirm a current customer phone number.",
      src: "https://www.meesho.com/legal/privacy" }
  };
  var PROBLEMS = {
    missing: { n: "Item missing", s: "an item was missing from my order", ask: "refund" },
    wrong: { n: "Wrong or damaged item", s: "I received a wrong or damaged item", ask: "refund" },
    undelivered: { n: "Never delivered", s: "my order was not delivered", ask: "refund" },
    refund: { n: "Refund not received", s: "I have not received my refund", ask: "refund" },
    fake: { n: "Fake product", s: "the product I received appears to be fake", ask: "refund", shop: 1 }
  };
  var WANT = { refund: "a refund", replace: "a replacement", deliver: "the order delivered" };
  var FIELDS = { order: 60, item: 80, amount: 12, date: 10, ticket: 60, name: 60 };
  var MAXLEVEL = 3;
  var S = blank();

  function blank() { return { app: "", problem: "", want: "refund", level: 1, order: "", item: "", amount: "", date: "", ticket: "", name: "", sent: "" }; }
  var $ = function (id) { return document.getElementById(id); };
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function track(p) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: p, title: p, event: true }); } catch (e) {} }

  /* One line, no control or invisible direction characters, no broken emoji (these break email links). */
  function clean(v, max) {
    var s = Array.from(String(v == null ? "" : v)).filter(function (c) { return !/^[\ud800-\udfff]$/.test(c); }).join("");
    s = s.replace(/[\u0000-\u001f\u007f\u2028\u2029\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]+/g, " ").replace(/\s+/g, " ").trim();
    return Array.from(s).slice(0, max || 80).join("").trim();
  }
  function money(v) {
    var s = clean(v, 20).replace(/[\u0966-\u096f]/g, function (c) { return c.charCodeAt(0) - 0x966; }).replace(/^(₹|rs\.?|inr)\s*/i, "").replace(/\/-$/, "").replace(/[,\s]/g, "");
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(s) || !(parseFloat(s) > 0)) return "";
    var p = s.split("."), r = String(parseInt(p[0], 10)), last = r.slice(-3), rest = r.slice(0, -3);
    return "₹" + (rest ? rest.replace(/\B(?=(\d{2})+$)/g, ",") + "," : "") + last + (p[1] && +p[1] ? "." + (p[1] + "0").slice(0, 2) : "");
  }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function parse(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); return iso(d) === s ? d : null; }
  function today() { return parse(iso(window.HUMAN_NOW ? new Date(window.HUMAN_NOW) : new Date())); }
  function nice(d) { return d.getDate() + " " + ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][d.getMonth()] + " " + d.getFullYear(); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  /* 31 January + one month = 28/29 February, not early March */
  function addMonth(d) { var x = new Date(d.getFullYear(), d.getMonth() + 2, 0); return new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), x.getDate())); }
  function goodDate(s) { var d = parse(s); return d && d <= today() && d.getFullYear() >= 2015 ? d : null; }

  function facts(s) {
    var d = goodDate(s.date), m = money(s.amount);
    return { order: clean(s.order, FIELDS.order), item: clean(s.item, FIELDS.item), ticket: clean(s.ticket, FIELDS.ticket), name: clean(s.name, FIELDS.name), amount: m, date: d ? nice(d) : "" };
  }
  function warnings(s) {
    var w = [];
    if (!clean(s.order)) w.push("Add your order ID. Without it the reply will usually be “please share your order ID”.");
    if (clean(s.amount) && !money(s.amount)) w.push("The amount should be a number, such as 450. It's left out for now.");
    if (s.date && !goodDate(s.date)) w.push("Check the order date. It's in the future or not a real date, so it's left out for now.");
    if (/(?:\d[ -]?){13,19}/.test(clean(s.item) + " | " + clean(s.ticket))) w.push("That looks like a long card or account number. Don't put it in a chat. Remove it unless it's your ticket number.");
    if (/\b(otp|cvv|upi pin)\b/i.test([s.item, s.ticket, s.order].join(" "))) w.push("Never share an OTP, CVV or UPI PIN with customer care.");
    return w;
  }
  function wantOf(s) { return WANT[has(WANT, s.want) ? s.want : "refund"]; }
  function message(s, level) {
    var f = facts(s), p = PROBLEMS[s.problem], id = f.order ? "Order " + f.order : "My order", x = "";
    var det = (f.item ? " Item: " + f.item + "." : "") + (f.amount ? " Amount: " + f.amount + "." : "") + (f.date ? " Ordered on " + f.date + "." : "");
    if (level === 1) return id + ": " + p.s + "." + det + " I want " + wantOf(s) + ". Please connect me to a human agent and give me a ticket number.";
    if (f.ticket) x = " Ticket: " + f.ticket + ".";
    if (level === 2) return "That automated reply does not solve my problem. " + id + ": " + p.s + "." + x + " I want " + wantOf(s) + ". Do not send the same options again. Transfer this chat to a human agent now, or tell me in writing that no agent is available.";
    return "I have asked for a human agent more than once. " + id + ": " + p.s + "." + x + " Please register this as a formal complaint with your Grievance Officer, send me the complaint number, and tell me the date by which you will reply. I am keeping screenshots of this chat.";
  }
  function email(s) {
    var f = facts(s), p = PROBLEMS[s.problem], a = APPS[s.app], L = [];
    L.push("To the Grievance Officer, " + a.n, "", "I am making a formal complaint about my order. In-app support has not solved it.", "");
    L.push("Order ID: " + (f.order || "[add your order ID]"));
    if (f.date) L.push("Order date: " + f.date);
    if (f.item) L.push("Item: " + f.item);
    if (f.amount) L.push("Amount: " + f.amount);
    if (f.ticket) L.push("Ticket number: " + f.ticket);
    L.push("Problem: " + p.s.charAt(0).toUpperCase() + p.s.slice(1) + ".", "What I want: " + wantOf(s) + ".", "");
    L.push("Rule 4(5) of the Consumer Protection (E-Commerce) Rules, 2020 requires the Grievance Officer to acknowledge a consumer complaint within 48 hours and redress it within one month of receiving it. Please send me the complaint number" + (today() >= new Date(2027, 0, 1) ? " and a copy of the complaint as you have recorded it" : "") + ".", "");
    L.push("I can send screenshots of the chat and photos.", "", f.name || "[your name]", "[phone number on your account]");
    return { to: a.mail, subject: "Complaint to Grievance Officer: " + (f.order ? "Order " + f.order : a.n + " order"), body: L.join("\n") };
  }
  function mailto(e) { return "mailto:" + e.to + "?subject=" + encodeURIComponent(e.subject) + "&body=" + encodeURIComponent(e.body.replace(/\n/g, "\r\n")); }
  function helpline(s) {
    var f = facts(s), sent = parse(s.sent);
    return "Company: " + APPS[s.app].n + "\nOrder ID: " + (f.order || "[add]") + (f.amount ? "\nAmount: " + f.amount : "") + "\nProblem: " + PROBLEMS[s.problem].s + ".\nWhat I want: " + wantOf(s) + "." + (f.ticket ? "\nCompany ticket: " + f.ticket : "") +
      (sent ? "\nI wrote to the company's Grievance Officer on " + nice(sent) + "." : "") + "\nIn-app support has not solved it.";
  }
  function dates(sent) { return { ack: addDays(sent, 2), end: addMonth(sent) }; }
  function ics(s) {
    var sent = parse(s.sent), d = dates(sent), a = APPS[s.app].n, st = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AtkaPaisa//Human//EN", "CALSCALE:GREGORIAN"];
    [[addDays(d.ack, 1), "Did " + a + " acknowledge your complaint? The 48 hours are over."], [addDays(d.end, 1), "Has " + a + " solved your complaint? The one month is over."]].forEach(function (e, i) {
      out.push("BEGIN:VEVENT", "UID:human-" + s.app + "-" + s.sent + "-" + i + "@atkapaisa.com", "DTSTAMP:" + st, "DTSTART;VALUE=DATE:" + iso(e[0]).replace(/-/g, ""), "DTEND;VALUE=DATE:" + iso(addDays(e[0], 1)).replace(/-/g, ""), "SUMMARY:" + a + " complaint: check for a reply", "DESCRIPTION:" + e[1] + "\\nhttps://atkapaisa.com/reach-a-human/", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Check your complaint", "TRIGGER:PT10H", "END:VALARM", "END:VEVENT");
    });
    return out.concat(["END:VCALENDAR", ""]).join("\r\n");
  }

  /* Phones often drop this tab while the shopping app is open, so what was typed is kept on the device. */
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), s: S })); } catch (e) {} }
  function restore() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!d || !d.s || typeof d.s !== "object") return;
      if (!(Date.now() - d.t < KEEP_DAYS * 864e5)) { localStorage.removeItem(KEY); return; }
      Object.keys(S).forEach(function (k) { if (typeof d.s[k] === typeof S[k]) S[k] = d.s[k]; });
    } catch (e) {}
    fix();
  }
  function fix() {
    if (!has(APPS, S.app)) S.app = "";
    if (!has(PROBLEMS, S.problem) || (PROBLEMS[S.problem].shop && S.app && APPS[S.app].food)) S.problem = "";
    if (!has(WANT, S.want)) S.want = "refund";
    if ([1, 2, 3].indexOf(S.level) < 0) S.level = 1;
    if (S.sent && !goodDate(S.sent)) S.sent = "";
  }

  function chips(name, set, cur, ok) {
    return '<div class="choices">' + Object.keys(set).filter(ok || function () { return true; }).map(function (k) {
      return '<label><input type="radio" name="' + name + '" value="' + k + '"' + (cur === k ? " checked" : "") + "> " + esc(set[k].n || set[k]) + "</label>";
    }).join("") + "</div>";
  }
  function input(k, label, attr) { return '<div><label for="h_' + k + '">' + label + '</label><input type="' + (k === "date" ? "date" : "text") + '" id="h_' + k + '" data-f="' + k + '" maxlength="' + (k === "date" ? 10 : FIELDS[k]) + '" autocomplete="off" value="' + esc(S[k]) + '"' + (attr || "") + "></div>"; }
  function tel(p) { return "tel:+91" + p.replace(/\D/g, "").replace(/^0/, ""); }

  function render() {
    var box = $("humanApp"); if (!box) return;
    var a = APPS[S.app], ready = a && PROBLEMS[S.problem], h = "";
    h += '<fieldset class="hu"><legend>1. Which app?</legend>' + chips("happ", APPS, S.app) + "</fieldset>";
    if (a) h += '<fieldset class="hu"><legend>2. What went wrong?</legend>' + chips("hproblem", PROBLEMS, S.problem, function (k) { return !(a.food && PROBLEMS[k].shop); }) + "</fieldset>";
    if (ready) {
      h += '<fieldset class="hu"><legend>3. Your order</legend><div class="grid">' + input("order", "Order ID") + input("item", "Item (optional)") + input("amount", "Amount in ₹ (optional)", ' inputmode="decimal"') + input("date", "Order date (optional)", ' max="' + iso(today()) + '"') + "</div>" +
        '<p class="hu-l">What do you want?</p>' + chips("hwant", { refund: "Refund", replace: "Replacement", deliver: "Delivery" }, S.want) + '<div id="hWarn" role="status"></div></fieldset>';
      h += '<section class="hu-box" id="hChat"><h2>Paste this in the ' + a.n + ' chat</h2><p class="small muted">' + esc(a.start) + '</p><p class="hu-step" id="hLevel" role="status"></p><p class="hu-msg" id="hMsg" tabindex="0"></p>' +
        '<div class="row"><button type="button" class="btn" id="hCopy">Copy message</button><button type="button" class="btn ghost" id="hAgain">Same answer again</button></div><p class="hint" id="hNote" role="status"></p>' +
        '<p class="small"><button type="button" class="linkbtn" id="hBack">Back to the first message</button></p></section>';
      h += '<section class="hu-box" id="hMail"><h2>Bot still won\'t help? Write to the complaints officer</h2><p>Every shopping and food app must have a Grievance Officer. They have 48 hours to acknowledge your complaint and one month to resolve it.</p>';
      if (a.first) h += "<p><b>First:</b> email <a href=\"mailto:" + a.first + '">' + a.first + "</a> to get a ticket number, if you don't have one.</p>";
      if (a.phone) h += '<p><b>Phone:</b> <a href="' + tel(a.phone) + '" id="hTel">' + a.phone + "</a> (" + a.hours + ")</p>";
      h += '<p class="small muted">' + esc(a.note) + ' <a href="' + a.src + '" target="_blank" rel="noopener">' + a.n + "'s own page</a>, checked 25 December 2026.</p>";
      h += '<div class="grid">' + input("ticket", "Ticket number (if you have one)") + input("name", "Your name (for the email)") + "</div>";
      h += '<p class="small"><b>To:</b> <span id="hTo"></span><br><b>Subject:</b> <span id="hSub"></span></p><pre class="hu-mail" id="hBody" tabindex="0"></pre><div class="row"><a class="btn" id="hOpen" href="#">Open in my email app</a><button type="button" class="btn ghost" id="hCopyMail">Copy email</button><button type="button" class="btn ghost" id="hCopyTo">Copy address</button></div><p class="hint" id="hMailNote" role="status"></p>';
      h += '<div id="hSentBox"></div></section>';
      h += '<details class="hu-last" id="hLast"' + (S.sent ? " open" : "") + '><summary>Company ignored that too?</summary><p>As a last step, the National Consumer Helpline is free. Call <a href="tel:1915">1915</a> (8 am to 8 pm, except national holidays) or WhatsApp <a href="https://wa.me/918800001915" target="_blank" rel="noopener">88000 01915</a>.<a class="src" href="https://consumerhelpline.gov.in/public/contact" target="_blank" rel="noopener">official source</a></p><pre class="hu-mail" id="hHelp" tabindex="0"></pre><button type="button" class="btn ghost" id="hCopyHelp">Copy these details</button><p class="hint" id="hHelpNote" role="status"></p></details>';
      h += '<p class="muted small">🔒 What you type stays in this browser for ' + KEEP_DAYS + ' days, in case your phone closes this page. <button type="button" class="linkbtn" id="hWipe">Delete it now</button></p>';
    }
    box.innerHTML = h; wire(); if (ready) paint();
  }
  function paint() {
    var w = warnings(S), e = email(S);
    $("hWarn").innerHTML = w.map(function (x) { return '<p class="warn">' + esc(x) + "</p>"; }).join("");
    $("hMsg").textContent = message(S, S.level);
    $("hLevel").textContent = "Message " + S.level + " of " + MAXLEVEL + (S.level === 1 ? "" : S.level === 2 ? ": firmer" : ": formal complaint");
    $("hAgain").hidden = S.level >= MAXLEVEL; $("hBack").hidden = S.level === 1;
    $("hTo").textContent = e.to; $("hSub").textContent = e.subject; $("hBody").textContent = e.body; $("hOpen").href = mailto(e); $("hHelp").textContent = helpline(S);
    var sent = parse(S.sent), b = $("hSentBox");
    if (!sent) b.innerHTML = '<button type="button" class="linkbtn" id="hSent">I\'ve sent the email today</button>';
    else { var d = dates(sent); b.innerHTML = '<div class="note"><b>Sent on ' + nice(sent) + ".</b> They should acknowledge it by " + nice(d.ack) + " and resolve it by " + nice(d.end) + '.<br><button type="button" class="linkbtn" id="hIcs">Add reminders to my calendar</button> · <button type="button" class="linkbtn" id="hUnsent">Undo</button></div>'; }
    if ($("hSent")) $("hSent").onclick = function () { S.sent = iso(today()); $("hLast").open = true; track("cs-human-sent/" + S.app); save(); paint(); };
    if ($("hUnsent")) $("hUnsent").onclick = function () { S.sent = ""; save(); paint(); };
    if ($("hIcs")) $("hIcs").onclick = function () { file(S.app + "-complaint.ics", ics(S)); track("cs-human-ics"); };
  }
  function file(name, text) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function copy(text, note, ok, done) {
    var good = function () { note.textContent = ok; if (done) done(); }, bad = function () { note.textContent = "Couldn't copy by itself. Press and hold the text to copy it."; };
    var old = function () {
      var t = document.createElement("textarea"), r = false; t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px"; document.body.appendChild(t);
      try { t.select(); t.setSelectionRange(0, text.length); r = !!(document.execCommand && document.execCommand("copy")); } catch (e) {}
      t.remove(); (r ? good : bad)();
    };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(good, old); else old(); } catch (e) { old(); }
  }
  function radio(name, fn) { document.querySelectorAll('#humanApp input[name="' + name + '"]').forEach(function (r) { r.addEventListener("change", function () { fn(r.value); fix(); save(); render(); var n = document.querySelector('#humanApp input[name="' + name + '"]:checked'); if (n) n.focus({ preventScroll: true }); }); }); }
  function wire() {
    radio("happ", function (v) { if (v !== S.app) { S.level = 1; S.sent = ""; S.order = S.ticket = S.item = S.amount = S.date = ""; } S.app = v; track("cs-human-app/" + v); });
    radio("hproblem", function (v) { S.problem = v; S.level = 1; });
    radio("hwant", function (v) { S.want = v; });
    if (!$("hMsg")) return;
    document.querySelectorAll("#humanApp [data-f]").forEach(function (i) { i.addEventListener("input", function () { S[i.getAttribute("data-f")] = i.value; save(); paint(); }); });
    $("hCopy").onclick = function () { var l = S.level; copy(message(S, l), $("hNote"), "Copied. Paste it in the " + APPS[S.app].n + " chat.", function () { track("cs-human-copy/" + S.app + "/" + l); }); };
    $("hAgain").onclick = function () { S.level = Math.min(MAXLEVEL, S.level + 1); $("hNote").textContent = ""; save(); paint(); track("cs-human-again/" + S.level); $("hMsg").focus(); };
    $("hBack").onclick = function () { S.level = 1; $("hNote").textContent = ""; save(); paint(); $("hMsg").focus(); };
    $("hOpen").addEventListener("click", function () { save(); track("cs-human-email/" + S.app); $("hMailNote").textContent = "Attach your screenshots before you send. If nothing opened, use Copy email."; });
    $("hCopyMail").onclick = function () { var e = email(S); copy("Subject: " + e.subject + "\n\n" + e.body, $("hMailNote"), "Copied. Send it to " + e.to + ".", function () { track("cs-human-email/" + S.app); }); };
    $("hCopyTo").onclick = function () { copy(email(S).to, $("hMailNote"), "Address copied."); };
    $("hCopyHelp").onclick = function () { copy(helpline(S), $("hHelpNote"), "Copied.", function () { track("cs-human-helpline/" + S.app); }); };
    $("hWipe").onclick = function () { S = blank(); try { localStorage.removeItem(KEY); } catch (e) {} render(); };
  }
  function init() {
    if (init.done || !$("humanApp")) return; init.done = true;
    restore();
    var q = ""; try { q = (new URLSearchParams(location.search).get("app") || "").toLowerCase(); } catch (e) {}
    if (has(APPS, q) && q !== S.app) { S = blank(); S.app = q; }
    render();
  }
  window.HUMAN = { APPS: APPS, PROBLEMS: PROBLEMS, WANT: WANT, message: message, email: email, mailto: mailto, helpline: helpline, ics: ics, money: money, clean: clean, dates: dates, iso: iso, warnings: warnings, blank: blank };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
