/* AtkaPaisa – reply checker. Reads the company's reply on this device, says what kind of reply it is,
   what is missing, and the next step with its deadline. Nothing is uploaded. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); };
  var DAY = 864e5, CASES = "atkapaisa-cases";
  var addDays = function (d, n) { return new Date(d.getTime() + n * DAY); };
  var addYear = function (d) { var x = new Date(d.getTime()); x.setFullYear(x.getFullYear() + 1); return x; };
  var fmt = function (d) { return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); };
  var parse = function (s) { if (!s) return null; var d = new Date(s + "T00:00:00"); return isNaN(d) ? null : d; };
  function track(p) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: p, title: p, event: true }); } catch (e) {} }

  /* which body you escalate to, by kind of case */
  var ROUTE = {
    insurance: { who: "the insurer", body: "Insurance Ombudsman (Bima Lokpal)", url: "https://www.cioins.co.in/", also: 'You can also log it on IRDAI\'s <a href="https://bimabharosa.irdai.gov.in/" target="_blank" rel="noopener">Bima Bharosa</a> portal.', guide: "/guides/insurance-ombudsman-complaint/" },
    rbi: { who: "the bank / lender / credit bureau", body: "RBI Ombudsman", url: "https://cms.rbi.org.in/", also: "Free, online at cms.rbi.org.in, or by email to crpc@rbi.org.in.", guide: "/guides/rbi-ombudsman-complaint/" },
    pf: { who: "EPFO", body: "EPFiGMS (EPFO's grievance portal)", url: "https://epfigms.gov.in/", also: 'If EPFiGMS doesn\'t resolve it, you can raise it on the government\'s <a href="https://pgportal.gov.in/" target="_blank" rel="noopener">CPGRAMS</a> portal.' },
    job: { who: "your employer", body: "the labour authority (section 45 claim, Code on Wages – or the gratuity controlling authority)", url: "", also: "A claim can be filed within three years." },
    train: { who: "IRCTC / the railway", body: "Rail Madad, then the consumer commission (e-Jagriti)", url: "https://railmadad.indianrailways.gov.in/", also: 'For the consumer commission, file on <a href="https://e-jagriti.gov.in/" target="_blank" rel="noopener">e-Jagriti</a>.' }
  };
  var TYPES = [["insurance", "Health or life insurance claim"], ["bank", "Bank / UPI / ATM / card payment"], ["loan", "Loan papers, NOC or recovery"], ["credit", "Credit report (CIBIL etc.)"], ["pf", "PF / EPF claim"], ["job", "Salary, F&F or gratuity from an employer"], ["train", "Train ticket refund (TDR)"]];
  function route(t) { return t === "insurance" ? ROUTE.insurance : t === "bank" || t === "loan" || t === "credit" ? ROUTE.rbi : ROUTE[t]; }
  function fromCaseType(t) { return t === "health" || t === "life" ? "insurance" : t === "pay" ? "bank" : t; }

  /* ---------- what kind of reply is this? ---------- */
  var K = {
    paid: /\b(credited|refunded|reversed|has been (paid|settled|released|disbursed)|settled the claim|claim (is|has been) (approved|settled)|amount of (rs\.?|inr|₹)\s?[\d,]+[^.]{0,40}(paid|credited|transferred)|returned (your|the) (documents|papers|gold|ornaments)|(record|report|account status) (has been|is) (updated|corrected|rectified))\b/i,
    partial: /\b(partial(ly)?|part[- ]payment|balance amount|deduct(ed|ion)s?|disallow(ed|ance)|non[- ]?payable|less(er)? (amount|than)|proportionate|co-?pay(ment)?)\b/i,
    rejected: /\b(repudiat\w*|reject(ed|ion)|regret (to inform|that we are unable)|unable to (accede|consider|process|honou?r|accept|admit)|not (payable|admissible|tenable|covered)|declin(e|ed)|denied|(decision|stand) (is )?(upheld|maintained|stands|remains)|no (further )?(refund|compensation|amount) (is )?(due|payable)|we (stand|reiterate))\b/i,
    docs: /\b(submit|provide|share|furnish|send|upload|forward)\b[^.]{0,60}\b(documents?|papers|reports?|certificates?|proofs?|bills?|statements?|copy|copies|details)\b|\b(documents?|papers) (are |is )?(pending|awaited|required|missing)\b/i,
    holding: /\b(under (process|review|examination|investigation|verification)|being (examined|looked into|processed|reviewed)|forwarded (it |your \w+ )?to|(will|shall) (revert|get back|update you|contact you)|within \d+ (working |business )?days|in progress|we are (checking|looking into|working on))\b/i,
    closed: /\b(complaint|request|ticket|grievance|case)\b[^.]{0,30}\b(has been |is |stands )?(closed|resolved|disposed)\b/i
  };
  function classify(t) {
    var s = { paid: 0, partial: 0, rejected: 0, docs: 0, holding: 0, closed: 0 };
    Object.keys(K).forEach(function (k) { var m = t.match(new RegExp(K[k].source, "gi")); s[k] = m ? m.length : 0; });
    if (s.paid && s.partial) return "partial";
    if (s.rejected && s.paid) return s.rejected > s.paid ? "rejected" : "paid";
    if (s.rejected) return "rejected";
    if (s.paid) return "paid";
    if (s.docs) return "docs";
    if (s.holding) return "holding";
    if (s.closed) return "closed";
    return "unclear";
  }
  var KIND = {
    paid: ["Paid / fixed", "v-strong", "They say the money was paid or the problem fixed."],
    partial: ["Paid in part", "v-fair", "They paid or allowed only part of what you asked for."],
    rejected: ["Refused again", "v-uphill", "They have kept their decision against you."],
    docs: ["Asking for documents", "v-wait", "They want more documents or details before deciding."],
    holding: ["Holding reply", "v-wait", "They haven't decided – it's a 'we're looking into it' reply."],
    closed: ["Closed without a fix", "v-fix", "They've closed your complaint, but the reply doesn't say it was fixed."],
    unclear: ["Couldn't tell", "v-fix", "We couldn't tell from the text what they decided. Read it for words like rejected, paid, credited or pending."],
    none: ["No reply yet", "v-wait", "You haven't had an answer."]
  };

  function analyse(o) {
    var r = route(o.type), pts = [], kind = o.noReply ? "none" : o.text ? classify(o.text) : "unclear";
    var t = o.text || "", today = o.today || new Date(); today.setHours(0, 0, 0, 0);
    var wait = o.type === "insurance" ? 30 : o.type === "pf" || o.type === "job" || o.type === "train" ? 30 : 30;
    var opens = o.complained ? addDays(o.complained, wait) : null, deadline = null, nextStep = "", canEscalate = false;

    /* checks on the reply's content */
    if (!o.noReply && t) {
      if (kind === "rejected" || kind === "partial" || kind === "closed") {
        var specific = /\b(clause|condition\s*(no\.?|number)?\s*\d|exclusion\s*(no\.?|code)?\s*[\w\d]|section\s*\d|rule\s*\d|policy (term|wording|condition)|circular|regulation)\b/i.test(t);
        if (!specific) pts.push([true, "The reply doesn't name the exact rule, policy clause or term it relies on. A refusal should give specific reasons – point this out when you escalate."]);
        else pts.push([null, "It quotes a specific clause or rule. Check that it really fits your facts – that is usually where these replies go wrong."]);
        if (/\b(as per (our|company|bank|the) (norms|policy|procedure|records)|on (careful|due|detailed) (consideration|examination|scrutiny)|we regret)\b/i.test(t) && !specific) pts.push([true, "It reads like a standard template reply, without dealing with the points you raised."]);
      }
      if (kind === "docs") pts.push([null, "Send exactly what they asked for, by email or with a courier receipt, and keep proof of the date. " + (o.type === "insurance" ? "Under IRDAI's 2024 rules a claim can't be rejected just for want of documents, and the insurer should ask only for documents that relate to the claim." : "")]);
      if (kind === "paid") pts.push([null, "Check your statement that the full amount actually arrived. " + (o.type === "insurance" ? "If it was paid late, you can ask for interest at bank rate + 2% for the delay." : o.type === "bank" || o.type === "credit" || o.type === "loan" ? "If it was late, RBI's compensation (₹100 a day for failed payments and credit reports, ₹5,000 a day for loan papers) is owed too – ask if it wasn't included." : "")]);
      var mentions = /ombudsman|bima bharosa|cms\.rbi|lokpal|epfigms|consumer commission|e-?jagriti|labour (commissioner|authority)/i.test(t);
      if ((kind === "rejected" || kind === "closed" || kind === "partial") && !mentions) pts.push([null, "The reply doesn't tell you where to go next. You can still escalate – see below."]);
      if (/\b(full and final|final settlement|in full (and final )?settlement|no further claim)\b/i.test(t)) pts.push([false, "It calls the payment 'full and final'. Don't sign or reply accepting that if you disagree with the amount – write that you accept it 'under protest' and keep your right to claim the rest."]);
    }

    /* next step and deadline */
    if (kind === "paid") nextStep = "If everything you asked for has arrived, you're done. If something is missing (interest, compensation, part of the amount), write back once, then escalate.";
    else if (kind === "docs") nextStep = "Send the documents now and note the date. If they still don't decide, escalate.";
    else if (kind === "none") {
      if (!o.complained) nextStep = "Enter the date you complained to see when you can escalate.";
      else if (today < opens) nextStep = "Wait until " + fmt(opens) + " (" + Math.ceil((opens - today) / DAY) + " day(s)). If there's still no reply then, you can escalate.";
      else { canEscalate = true; nextStep = "It's been more than " + wait + " days without a reply, so you can escalate now."; }
    } else { canEscalate = true; nextStep = kind === "holding" ? "A holding reply doesn't stop the clock. If there's no real decision within " + wait + " days of your complaint, you can escalate." : "You can escalate now."; }

    if (o.type === "insurance") {
      /* Insurance Ombudsman Rules 2017, rule 14(3): within one year of the insurer's rejection / reply, or of one month passing with no reply */
      var base = !o.noReply && o.replied ? o.replied : opens;
      if (base) deadline = { d: addYear(base), t: "Last day to file with the Insurance Ombudsman (one year from " + (!o.noReply && o.replied ? "the insurer's reply" : "the end of the one-month wait") + ")." };
      if (o.type === "insurance" && kind === "holding" && opens && today < opens) canEscalate = false;
    } else if (o.type === "bank" || o.type === "loan" || o.type === "credit") {
      /* RB-IOS 2026: within 90 days from the date the 30-day timeline expires or the last communication, whichever is later */
      var later = opens && o.replied && !o.noReply ? (o.replied > opens ? o.replied : opens) : opens || (!o.noReply && o.replied) || null;
      if (later) deadline = { d: addDays(later, 90), t: "Last day to file with the RBI Ombudsman (90 days from the 30-day mark or their last reply, whichever is later)." };
      if (kind === "holding" && opens && today < opens) canEscalate = false;
    } else if (o.type === "job" && o.since) {
      deadline = { d: addDays(o.since, 365 * 3), t: "Claims under section 45 of the Code on Wages must be filed within three years." };
    }
    if (deadline && deadline.d < today) pts.push([false, "The usual last date (" + fmt(deadline.d) + ") has passed. You can still file and explain the delay – the authority may accept it – but do it now."]);

    var opensLater = opens && today < opens && (kind === "none" || kind === "holding") ? opens : null;
    return { kind: kind, pts: pts, next: nextStep, deadline: deadline, opens: opensLater, canEscalate: canEscalate && kind !== "paid", route: r };
  }

  function escalationText(o, a) {
    var r = a.route, lines = [];
    lines.push("To: " + r.body);
    lines.push("Complaint against: " + (o.who || "[name of the company]"));
    lines.push("");
    lines.push("1. I complained to " + r.who + (o.complained ? " on " + fmt(o.complained) : " on [date]") + (o.ref ? " (complaint no. " + o.ref + ")" : " (complaint no. [number])") + ".");
    if (o.noReply) lines.push("2. I have received no reply" + (o.complained ? " in " + Math.floor((new Date() - o.complained) / DAY) + " days" : "") + ".");
    else lines.push("2. Their reply" + (o.replied ? " dated " + fmt(o.replied) : "") + " " + { rejected: "refused my request", partial: "settled only part of my claim", closed: "closed the complaint without fixing the problem", holding: "only said the matter is under process, without a decision", docs: "asked for documents, which I have provided", unclear: "did not resolve the problem", paid: "did not include everything due" }[a.kind] + " (copy attached).");
    var n = 3;
    a.pts.filter(function (p) { return p[0] === true; }).forEach(function (p) { lines.push(n++ + ". " + p[1].replace(/ – point this out when you escalate\./, ".").replace(/^The reply/, "The reply")); });
    lines.push(n++ + ". [Explain in two or three lines why their decision is wrong – the facts and the rule. AtkaPaisa's checker gives you these points.]");
    lines.push("");
    lines.push("Relief sought: [the amount / correction you want], with interest or compensation for the delay as the rules provide.");
    lines.push("Attached: my original complaint, their reply" + (o.noReply ? " (none received)" : "") + ", and supporting documents.");
    return lines.join("\n");
  }

  /* ---------- page ---------- */
  var current = null;
  function loadCase(id) { try { return (JSON.parse(localStorage.getItem(CASES) || "[]") || []).filter(function (c) { return c.id === id; })[0] || null; } catch (e) { return null; } }
  function readForm() {
    var none = $("rcNoReply").checked;
    return { type: $("rcType").value, who: $("rcWho").value.trim(), ref: $("rcRef").value.trim(), complained: parse($("rcComplained").value),
      noReply: none, replied: none ? null : parse($("rcReplied").value), text: none ? "" : $("rcText").value.trim(), since: current && current.v && current.v.lastDay ? parse(current.v.lastDay) : null };
  }
  function run() {
    var o = readForm(), out = $("rcOut");
    if (!o.type) { out.innerHTML = '<p class="warn">Pick what the complaint is about.</p>'; return; }
    if (!o.noReply && !o.text) { out.innerHTML = '<p class="warn">Paste the reply (or tick "No reply yet").</p>'; return; }
    if (o.complained && o.replied && o.replied < o.complained) { out.innerHTML = '<p class="warn">The reply date is before the date you complained – please check the dates.</p>'; return; }
    var a = analyse(o), k = KIND[a.kind], r = a.route;
    var h = '<div class="verdict ' + k[1] + '"><div class="vt">' + k[0] + "</div><p>" + k[2] + "</p></div>";
    if (a.pts.length) h += '<h3>What we noticed</h3><ul class="pts">' + a.pts.map(function (p) { return '<li class="' + (p[0] === true ? "ok" : p[0] === false ? "no" : "info") + '">' + esc(p[1]) + "</li>"; }).join("") + "</ul>";
    h += "<h3>Next step</h3><p>" + esc(a.next) + "</p>";
    if (a.canEscalate) h += "<p>Escalate to <b>" + esc(r.body) + "</b>" + (r.url ? ' – <a href="' + r.url + '" target="_blank" rel="noopener">' + esc(r.url.replace(/^https:\/\/|\/$/g, "")) + "</a>" : "") + ". " + r.also + (r.guide ? ' <a href="' + r.guide + '">How it works →</a>' : "") + "</p>";
    if (a.deadline) h += '<p class="cs-next' + (a.deadline.d < new Date() ? " over" : "") + '"><b>' + fmt(a.deadline.d) + ":</b> " + esc(a.deadline.t) + "</p>";
    if (a.canEscalate) {
      h += '<h3>Draft for your escalation</h3><p class="muted small">Edit the parts in square brackets. Nothing here leaves your device.</p><textarea id="rcDraft" rows="12">' + esc(escalationText(o, a)) + "</textarea>";
      h += '<div class="row"><button class="btn ghost" type="button" id="rcCopy">Copy</button></div>';
    }
    if (current) h += '<div class="savecase"><button class="btn" type="button" id="rcSave">📌 Add this to my case</button> <span class="muted small" id="rcSaveNote">Updates “' + esc(current.title) + "” in My cases.</span></div>";
    h += '<p class="muted small">This reads the words in the reply; it can miss things. Always read the reply yourself. Not legal advice.</p>';
    out.innerHTML = h;
    track("cs-reply/" + o.type + "/" + a.kind);
    var cp = $("rcCopy"); if (cp) cp.onclick = function () { var ta = $("rcDraft"); ta.select(); try { navigator.clipboard.writeText(ta.value); } catch (e) { document.execCommand("copy"); } cp.textContent = "Copied"; };
    var sv = $("rcSave"); if (sv) sv.onclick = function () {
      try {
        var list = JSON.parse(localStorage.getItem(CASES) || "[]");
        list.forEach(function (c) {
          if (c.id !== current.id) return;
          c.status = a.kind === "paid" ? "won" : a.canEscalate ? "replied" : c.status === "notsent" ? "waiting" : c.status;
          var line = (o.noReply ? "No reply" : "Reply" + (o.replied ? " " + fmt(o.replied) : "")) + ": " + k[0] + ".";
          c.note = (c.note ? c.note + "\n" : "") + line;
          var isoOf = function (d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
          if (a.deadline || a.opens) {
            var t0 = new Date(); t0.setHours(0, 0, 0, 0); var todayIso = isoOf(t0);
            /* keep the history (past dates); drop every upcoming date, which the reply has made out of date */
            c.tl = (c.tl || []).filter(function (x) { return x.d < todayIso; });
            if (a.opens && a.opens >= t0) c.tl.push({ d: isoOf(a.opens), t: "No reply by now? You can escalate from today.", from: "reply" });
            if (a.deadline) c.tl.push({ d: isoOf(a.deadline.d), t: a.deadline.t, from: "reply" });
          }
          c.updated = Date.now();
        });
        localStorage.setItem(CASES, JSON.stringify(list));
        $("rcSaveNote").innerHTML = 'Saved. <a href="/cases/">Open My cases</a>'; sv.disabled = true; track("cs-reply-saved");
      } catch (e) { $("rcSaveNote").textContent = "Couldn't save on this phone."; }
    };
    out.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function init() {
    if (!$("rcType")) return;
    $("rcType").innerHTML = '<option value="">Choose…</option>' + TYPES.map(function (t) { return '<option value="' + t[0] + '">' + t[1] + "</option>"; }).join("");
    var id = new URLSearchParams(location.search).get("case");
    current = id ? loadCase(id) : null;
    if (current) {
      $("rcType").value = fromCaseType(current.type);
      $("rcWho").value = current.who || "";
      $("rcCaseNote").hidden = false; $("rcCaseNote").innerHTML = "Checking a reply for your saved case: <b>" + esc(current.title) + "</b>" + (current.who ? " – " + esc(current.who) : "") + ".";
    }
    var sync = function () { $("rcReplyBox").hidden = $("rcNoReply").checked; };
    $("rcNoReply").addEventListener("change", sync); sync();
    $("rcGo").addEventListener("click", run);
  }
  window.AtkaPaisaReply = { classify: classify, analyse: analyse, escalationText: escalationText };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
