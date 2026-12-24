/* AtkaPaisa – portal filing helper and "I've filed it".
   Shows what goes in each box of the official complaint form, then saves the complaint number and works out
   the next deadline. Everything stays in this browser: nothing is sent to a portal, or to us.
   Form boxes checked 23 Dec 2026: EPFiGMS and Bima Bharosa on the live forms; RBI from the complaint form
   annexed to the Integrated Ombudsman Scheme 2026 (the portal's own screens may be ordered differently). */
(function () {
  "use strict";
  var CASES = "atkapaisa-cases", KEY = "atkapaisa-case", DRAFT = "atkapaisa-filing", DAY = 864e5;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); };
  function track(p) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: p, title: p, event: true }); } catch (e) {} }

  /* ---------- dates ---------- */
  function parse(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null; }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function fmt(d) { return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
  function today() { var t = new Date(); t.setHours(0, 0, 0, 0); return t; }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function addYear(d) { var x = new Date(d.getTime()); x.setFullYear(x.getFullYear() + 1); return x; }
  function addWorkdays(d, n) { var x = new Date(d.getTime()); while (n > 0) { x = addDays(x, 1); if (x.getDay() !== 0 && x.getDay() !== 6) n--; } return x; }
  function later(a, b) { return a && b ? (a > b ? a : b) : a || b; }

  /* ---------- stages ---------- */
  var GROUPS = { pf: ["epfigms", "cpgrams"], rbi: ["company", "rbi"], ins: ["company", "bima", "ombudsman"] };
  function groupOf(type) { return type === "pf" ? "pf" : type === "health" || type === "life" ? "ins" : type === "pay" || type === "loan" || type === "credit" ? "rbi" : null; }
  var STAGE = {
    company: { name: "Company first", url: "", no: "Complaint number they gave you", where: "the company" },
    epfigms: { name: "EPFiGMS", url: "https://epfigms.gov.in/Grievance/GrievanceMaster", no: "Registration number", where: "EPFiGMS (EPFO)", limit: 5000 },
    cpgrams: { name: "CPGRAMS", url: "https://pgportal.gov.in/", no: "Registration number", where: "CPGRAMS", limit: 4000 },
    rbi: { name: "RBI Ombudsman", url: "https://cms.rbi.org.in/", no: "Complaint number", where: "RBI's CMS portal", limit: 2000 },
    bima: { name: "Bima Bharosa", url: "https://bimabharosa.irdai.gov.in/RegComplaint/RegisterComplaint", no: "Token number", where: "Bima Bharosa (IRDAI)", limit: 4000 },
    ombudsman: { name: "Insurance Ombudsman", url: "https://www.cioins.co.in/", no: "Complaint number", where: "the Insurance Ombudsman", limit: 8000 }
  };

  /* ---------- text the portals accept ---------- */
  function plain(s) {
    return String(s || "").replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/\u2026/g, "...")
      .replace(/₹\s?/g, "Rs ").replace(/\u00a0/g, " ").replace(/\r\n?/g, "\n").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "");
  }
  var BANNED = /[~!@#$^&;"'\[\]]/;
  function cleanFor(stage, s) {
    var t = plain(s);
    if (stage === "bima") {
      /* the form refuses ~ ! @ # $ ^ & ; " ' [ ] */
      t = t.replace(/\bcan't\b/gi, "cannot").replace(/\bwon't\b/gi, "will not").replace(/n't\b/gi, " not").replace(/\bI'm\b/g, "I am")
        .replace(/'re\b/g, " are").replace(/'ve\b/g, " have").replace(/'ll\b/g, " will").replace(/\b(it|that|there|what)'s\b/gi, "$1 is")
        .replace(/\s*&\s*/g, " and ").replace(/;/g, ",").replace(/(\S)@(\S)/g, "$1 at $2").replace(/#\s*(?=\w)/g, "No. ").replace(/!+/g, ".")
        .replace(/\[/g, "(").replace(/\]/g, ")").replace(/[~@#$^"']/g, "");
    }
    return t.replace(/[ \t]{2,}/g, " ").replace(/ +\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  /* ---------- what we know about the case ---------- */
  function str(x) { return x == null ? "" : String(x).trim(); }
  function money(x) { var n = parseFloat(str(x).replace(/[, ₹]/g, "").replace(/\/-$/, "")); return isFinite(n) && n > 0 ? "Rs " + Math.round(n).toLocaleString("en-IN") : ""; }
  function realCompany(s) { s = str(s); return /^other\b/i.test(s) ? "" : s; }
  function fromCase(c) {
    var v = c && c.v && typeof c.v === "object" ? c.v : {}, contact = str(v.yContact), addr = str(v.yAddress);
    var email = (contact.match(/[^\s,;<>()]+@[^\s,;<>()]+\.[a-z]{2,}/i) || [""])[0];
    var mob = contact.replace(email, "").replace(/[\s-]/g, "").match(/(?:\+?91|0)?([6-9]\d{9})(?!\d)/);
    var pin = addr.match(/(?:^|\D)([1-9]\d{2}\s?\d{3})(?!\d)/);
    var g = groupOf(c.type), d = {
      group: g, type: c.type, reason: str(c.reason), problem: str(c.title), name: str(v.yName), mobile: mob ? mob[1] : "", email: email,
      address: addr, pin: pin ? pin[1].replace(/\s/g, "") : "", uan: str(v.uan).replace(/\s/g, ""), claim: str(v.claimNo), policy: str(v.policyNo),
      claimDate: str(v.pfDate), company: realCompany(c.type === "pay" ? v.bankName : g === "ins" ? v.insurer : v.lender),
      txnDate: str(v.txnDate), txnRef: str(v.txnRef), amount: str(g === "ins" ? v.amtClaimed : v.txnAmt), paid: str(v.amtPaid),
      person: str(v.patient), decided: str(v.decDate), grounds: (Array.isArray(c.g) ? c.g : []).map(str).filter(Boolean), groundsOn: str(c.gOn), relief: str(c.relief),
      complained: "", ref: "", replied: "", repliedOn: ""
    };
    var f = filing(c, "company");
    if (f) { d.complained = f.d; d.ref = f.no; }
    if (c.reply && c.reply.s === "company" && parse(c.reply.d)) { d.replied = "yes"; d.repliedOn = c.reply.d; }
    /* what the person typed on this page last time wins over the checker's answers */
    if (c.file && typeof c.file === "object") EDIT.forEach(function (k) { if (typeof c.file[k] === "string" && c.file[k]) d[k] = c.file[k]; });
    return d;
  }
  var EDIT = ["name", "mobile", "email", "address", "pin", "uan", "claim", "policy", "claimDate", "company", "txnDate", "txnRef", "amount", "person", "complained", "ref", "replied", "repliedOn", "hasClaim", "problem", "why", "relief", "ptype"];
  function filing(c, stage) { return (c && Array.isArray(c.filings) ? c.filings : []).filter(function (f) { return f && f.s === stage && parse(f.d); })[0] || null; }
  function blank(group) { var d = { group: group, type: group === "pf" ? "pf" : group === "ins" ? "health" : "pay", reason: "", grounds: [], groundsOn: "", decided: "", paid: "" }; EDIT.forEach(function (k) { d[k] = d[k] || ""; }); return d; }

  /* ---------- is it time to file? ---------- */
  function dates(d) {
    var comp = parse(d.complained), rep = d.replied === "yes" ? parse(d.repliedOn) : null, wait = comp ? addDays(comp, 30) : null;
    return { comp: comp, rep: rep, wait: wait,
      rbiLast: comp ? addDays(later(wait, rep), 90) : null,
      ombLast: comp ? addYear(rep || wait) : null };
  }
  function gate(stage, d, t, c) {
    t = t || today(); var x = dates(d), W = function (k, h, m) { return { k: k, h: h, m: m }; };
    if (stage === "epfigms") {
      var f = parse(d.claimDate);
      if (f && f > t) return W("fix", "Check the claim date", "It is in the future.");
      if (d.reason === "p_delay" && f && t <= addDays(f, 20)) return W("early", "Not late yet", "EPFO has up to 20 days to settle a complete claim. That runs out on " + fmt(addDays(f, 20)) + ". You can file now, but the delay is a stronger point after that date.");
      return W("ok", "You can file now", "It is free, and there is no waiting period for a PF grievance.");
    }
    if (stage === "cpgrams") {
      var e = filing(c, "epfigms");
      if (!e) return W("early", "File on EPFiGMS first", "CPGRAMS is the next step if EPFO's own portal doesn't fix it. Quote your EPFiGMS number here.");
      var due = addWorkdays(parse(e.d), 7);
      return t <= due ? W("early", "Give EPFO a few more days", "EPFO's own target for a grievance is 7 working days, which ends on " + fmt(due) + ".") : W("ok", "You can file now", "EPFO's 7-working-day target has passed.");
    }
    if (stage === "company") return W("ok", "Start here", d.group === "rbi" ? "RBI won't register a complaint unless you complained to the bank or lender first." : "Write to the insurer's grievance officer first. Every later step asks for the date.");
    if (!x.comp) return W("fix", "Add the date you complained to the company", stage === "rbi" ? "RBI rejects complaints that didn't go to the bank or lender first. No complaint yet? Do step 1." : "The next step depends on it. No complaint yet? Do step 1.");
    if (x.comp > t) return W("fix", "Check the date you complained", "It is in the future.");
    if (d.replied === "yes" && !x.rep) return W("fix", "Add the date of their reply", "Your last date to file is counted from it.");
    if (x.rep && x.rep > t) return W("fix", "Check the date of their reply", "It is in the future.");
    if (x.rep && x.rep < x.comp) return W("fix", "Check the two dates", "Their reply is dated before your complaint.");
    if (stage === "rbi") {
      if (!x.rep && t < x.wait) return W("stop", "Too early – file from " + fmt(x.wait), "With no reply, RBI needs 30 days to pass first (longer for some card and payment disputes). A complaint filed before that can be rejected. If the bank refuses in writing, you can file straight away.");
      if (t > x.rbiLast) return W("late", "The usual last date was " + fmt(x.rbiLast), "RBI's limit is 90 days after the 30-day wait or the bank's last reply, whichever is later. It may refuse a late complaint. The consumer commission (e-Jagriti) is the other route.");
      return W("ok", "You can file now", "Last date: " + fmt(x.rbiLast) + ".");
    }
    if (stage === "bima") {
      if (!x.rep && t < addDays(x.comp, 14)) return W("early", "A little early", "The insurer has about two weeks to sort it out, until " + fmt(addDays(x.comp, 14)) + ". The portal sends your complaint to the same insurer, so waiting usually helps.");
      return W("ok", "You can file now", "The Insurance Ombudsman is the step after this. Last date for that: " + fmt(x.ombLast) + ".");
    }
    if (!x.rep && t < x.wait) return W("stop", "Too early – file from " + fmt(x.wait), "With no reply, the Ombudsman needs one month to pass after your complaint to the insurer.");
    if (t > x.ombLast) return W("late", "The usual last date was " + fmt(x.ombLast), "The limit is one year. Ask the Ombudsman's office whether it will accept a late complaint; otherwise the consumer commission (e-Jagriti) is the other route.");
    return W("ok", "You can file now", "Last date: " + fmt(x.ombLast) + ". The limit for a claim is Rs 50 lakh.");
  }

  /* ---------- the long description box ---------- */
  function why(d) { return str(d.why) ? [str(d.why)] : d.grounds || []; }
  function asOn(d) { var x = parse(d.groundsOn); return !str(d.why) && x ? " (as on " + fmt(x) + ")" : ""; }
  function when(s) { var x = parse(s); return x ? fmt(x) : ""; }
  function join(a) { return a.filter(Boolean).join(" "); }
  function first(d) {
    var x = dates(d); if (!x.comp) return "";
    return "I complained to " + (str(d.company) || "the company") + " on " + fmt(x.comp) + (str(d.ref) ? " (complaint number " + str(d.ref) + ")" : "") + ". " +
      (x.rep ? "They replied on " + fmt(x.rep) + " and I am not satisfied with the reply." : d.replied === "yes" ? "They replied and I am not satisfied with the reply." : "I have not received a reply.");
  }
  function reliefText(d) {
    if (str(d.relief)) return str(d.relief).replace(/\[amount[^\]]*\]/gi, "the amount due").replace(/\[[^\]]*\]/g, "").replace(/ {2,}/g, " ").trim();
    if (d.group === "pf") return d.reason === "p_delay" ? "Settle the claim and pay the interest due for the delay. If any detail is still pending, tell me in writing what it is."
      : "Tell me in writing which detail failed and how to correct it, and settle the claim once it is corrected.";
    return "";
  }
  function build(stage, d, c, n) {
    var g = why(d).slice(0, n), cut = g.length < why(d).length, L = [];
    var points = g.length ? "My reasons" + asOn(d) + ":\n" + (g.length > 1 ? g.map(function (x, i) { return (i + 1) + ". " + x; }).join("\n") : g[0]) : "";
    if (cut) points += "\nMore details are in the letter I have attached.";
    if (stage === "epfigms" || stage === "cpgrams") {
      L.push(join([str(d.uan) && "UAN: " + str(d.uan) + ".", str(d.claim) && "Claim number: " + str(d.claim) + ".", when(d.claimDate) && "Claim filed on: " + when(d.claimDate) + "."]));
      if (str(d.problem)) L.push("Problem: " + str(d.problem) + ".");
      if (stage === "cpgrams") { var e = filing(c, "epfigms"); if (e) L.push("I filed a grievance on EPFiGMS on " + when(e.d) + (e.no ? " (registration number " + e.no + ")" : "") + " and it has not been resolved."); }
    } else if (stage === "rbi") {
      L.push("Complaint against " + (str(d.company) || "the bank") + (str(d.problem) ? ": " + str(d.problem) : "") + ".");
      if (d.type === "pay" || str(d.txnRef)) L.push(join([when(d.txnDate) && "Transaction date: " + when(d.txnDate) + ".", str(d.txnRef) && "Reference: " + str(d.txnRef) + ".", money(d.amount) && "Amount: " + money(d.amount) + "."]));
    } else {
      L.push(join(["Insurer: " + (str(d.company) || "not named") + ".", str(d.policy) && "Policy number: " + str(d.policy) + ".", str(d.claim) && "Claim number: " + str(d.claim) + "."]));
      L.push(join([str(d.person) && (d.type === "life" ? "Life assured: " : "Patient: ") + str(d.person) + ".", money(d.amount) && "Amount claimed: " + money(d.amount) + ".", money(d.paid) && "Amount paid: " + money(d.paid) + "."]));
      if (str(d.problem)) L.push("Problem or reason given by the insurer" + (when(d.decided) ? " (letter dated " + when(d.decided) + ")" : "") + ": " + str(d.problem) + ".");
    }
    L.push(points);
    if (d.group !== "pf") L.push(first(d));
    if (stage === "ombudsman") { var b = filing(c, "bima"); if (b) L.push("I also complained on Bima Bharosa on " + when(b.d) + (b.no ? " (token number " + b.no + ")" : "") + "."); }
    /* RBI's form has a separate box for relief */
    if (stage !== "rbi" && reliefText(d)) L.push("What I am asking for: " + reliefText(d));
    return cleanFor(stage, L.filter(Boolean).join("\n\n"));
  }
  /* fits the box: drops the last points (and says so) rather than cutting a sentence in half */
  function describe(stage, d, c) {
    var n = why(d).length, lim = STAGE[stage].limit, t = build(stage, d, c, n);
    while (t.length > lim && n > 1) t = build(stage, d, c, --n);
    return t;
  }
  function reminder(d, f) {
    return cleanFor("epfigms", "Reminder for grievance" + (f.no ? " " + f.no : "") + " filed on " + when(f.d) + ". " + join([str(d.uan) && "UAN: " + str(d.uan) + ".", str(d.claim) && "Claim number: " + str(d.claim) + "."]) + " The problem is not resolved. EPFO's Citizens' Charter gives 7 working days for a grievance. Please resolve it or give me the reason in writing.");
  }

  /* ---------- the boxes ----------
     how: type = copy it in; pick = choose this option; self = only the person can do it; date = set the date */
  function boxes(stage, d) {
    var B = [], add = function (how, label, o) { o = o || {}; o.how = how; o.label = label; B.push(o); };
    var life = d.type === "life", name = { k: "name", req: 1 }, mob = { k: "mobile", req: 1, mode: "tel", hint: "Use a number you can open now. An OTP may come to it." };
    if (stage === "epfigms") {
      add("pick", "Status", { v: "PF Member" });
      add("pick", "Do you have claim-ID?", { choice: "hasClaim", hint: "The next boxes change with this answer. Choose Yes for a claim you've already filed." });
      if (d.hasClaim !== "no") {
        add("type", "UAN Number", { k: "uan", req: 1, mode: "numeric" });
        add("type", "Claim Number", { k: "claim", req: 1, hint: "On the EPFO member portal: Online Services, then Track Claim Status." });
        add("date", "Claim Date", { k: "claimDate", req: 1, hint: "Careful: the portal fills in today's date. Change it to the day you filed the claim." });
        add("pick", "Covid Claim", { v: "No", hint: "Choose Yes only if it was a Covid advance." });
        add("self", "Submit, then follow the screen", { hint: "Enter any code or OTP yourself. If the next screen asks for a description, use the text below." });
      } else {
        add("type", "Universal Account Number", { k: "uan", req: 1, mode: "numeric" });
        add("self", "Security Code", { hint: "Type the numbers from the picture, tap Get Details, then enter the OTP sent to your UAN mobile number." });
        add("self", "PF account", { hint: "Pick the account (Member ID) of the job this is about." });
        add("pick", "Grievance category", { v: d.reason === "p_delay" || !d.reason ? "The option about claim settlement or withdrawal" : d.reason === "p_kyc" || d.reason === "p_bank" ? "The option about KYC or a rejected claim" : "The option about a rejected claim", hint: "The wording on the portal may differ. Pick the closest one." });
      }
      add("area", d.hasClaim !== "no" ? "Description (if the next screen asks for one)" : "Grievance description", { max: 5000 });
      add("self", "Upload document", { hint: "PDF, up to 1 MB. Attach the claim status page and proof of what's wrong. You can also add it later under Upload Grievance Document.", files: 1 });
    } else if (stage === "cpgrams") {
      add("self", "Sign in or register", { hint: "Use your own mobile number or email. We never ask for passwords or OTPs." });
      add("pick", "Ministry / Department", { v: "Labour and Employment, then EPFO", hint: "Pick the closest option shown." });
      add("area", "Grievance description", { max: 4000 });
      add("self", "Attach", { hint: "The EPFiGMS acknowledgement and any reply, as a PDF.", files: 1 });
    } else if (stage === "rbi") {
      add("self", "File a Complaint", { hint: "On the RBI page tap File a Complaint, type the code from the picture and verify your mobile with the OTP." });
      add("pick", "Complainant category", { v: "Individual", hint: "Choose Senior Citizen or Person with Disabilities if that fits you better." });
      add("type", "Name of the Complainant", name); add("type", "Mobile No", mob); add("type", "E-mail ID", { k: "email", mode: "email" });
      add("type", "Full address", { k: "address", req: 1 }); add("type", "Pin Code", { k: "pin", req: 1, mode: "numeric" });
      add("type", "Name of the Regulated Entity (bank, NBFC, wallet or credit bureau)", { k: "company", req: 1 });
      add("type", "Complaint number given by the bank or lender", { k: "ref", hint: "From their SMS, email or app." });
      add("self", "Branch and account details", { hint: "Type these only on the RBI portal. Never share a PIN, CVV or OTP." });
      add("date", "Date of complaint to the bank or lender", { k: "complained", req: 1 });
      if (d.type === "pay" || str(d.txnRef)) { add("date", "Transaction date", { k: "txnDate" }); add("type", "Transaction reference number", { k: "txnRef" }); }
      add("pick", "Did the bank reply?", { v: d.replied === "yes" ? "Yes – attach the reply" : "No" });
      add("self", "Five Yes / No questions", { hint: "Answer them truthfully. RBI won't register the complaint if a court, tribunal, arbitrator or the Ombudsman already has or decided the same matter, if an advocate files it for you, or if you work for the bank and it's a staff dispute." });
      add("pick", "Nature of complaint", { v: d.type === "loan" || d.type === "credit" ? "Loans and advances" : d.reason === "y_atm" ? "ATM/Debit Cards" : d.reason ? "Internet/Mobile/Electronic Banking" : "The closest one: ATM/Debit Cards, Credit Cards, Internet/Mobile/Electronic Banking, or Loans and advances", hint: d.type === "credit" ? "There's no credit-report option on RBI's form. This fits a wrong loan entry; pick Credit Cards if it's about a card." : "Pick another one if it fits better." });
      add("area", "Brief details of the complaint", { max: 2000, maxNote: "RBI doesn't publish a limit; some guides say 2,000. Put the rest in an attachment." });
      add("type", "Relief sought from the RBI Ombudsman", { k: "relief", req: 1, long: 1 });
      add("self", "Do you want compensation?", { hint: "Choose Yes only if you lost money or time because of this, and keep proof. The caps are Rs 30 lakh for losses and Rs 3 lakh for time, expenses and harassment." });
      add("self", "Upload documents", { hint: "Your complaint to the bank, its reply (if any) and proof such as a statement.", files: 1 });
    } else if (stage === "bima") {
      add("type", "Name", name); add("type", "Mobile Number", mob); add("type", "E-mail of Complainant", { k: "email", mode: "email" });
      add("type", "Pin Code", { k: "pin", req: 1, mode: "numeric", hint: "District and State fill in by themselves." });
      add("pick", "Complaint Against", { v: "The insurance company" });
      add("pick", "Name Of Insurance Company", { v: str(d.company) || "Your insurer", hint: "Not in the list? It may have merged. Use the portal's “click here” link above the list." });
      add("pick", "Policy Type", { choice: "ptype" });
      add("pick", "Complaint Type and Complaint Description Type", { v: "The options about your claim", hint: str(d.problem) ? "Pick the ones closest to: " + str(d.problem) + "." : "Pick the closest ones." });
      add("pick", "Identifier Type", { v: str(d.claim) || !str(d.policy) ? "Claim Number" : "Policy Number", hint: "For a claim complaint the portal wants the claim number." });
      if (str(d.claim) || !str(d.policy)) add("type", "Claim Number", { k: "claim", req: 1 }); else add("type", "Policy Number", { k: "policy", req: 1 });
      add("area", "Complaint Details", { max: 4000, maxNote: "This box refuses ~ ! @ # $ ^ & ; \" ' [ ] – we take them out for you." });
      add("self", "Upload Attachment", { hint: "PDF, JPG or PNG, up to 10 MB. Keep the file name under 24 characters, e.g. rejection.pdf.", files: 1 });
    } else if (stage === "ombudsman") {
      add("self", "Open the Ombudsman's site", { hint: "Choose to register a complaint online and verify your mobile or email." });
      add("type", "Name", name); add("type", "Mobile", mob); add("type", "E-mail", { k: "email", mode: "email" });
      add("type", "Address", { k: "address", req: 1 }); add("type", "Insurance company", { k: "company", req: 1 });
      add("type", "Policy number", { k: "policy", req: 1 }); add("type", "Claim number", { k: "claim" });
      add("date", "Date you complained to the insurer", { k: "complained", req: 1 });
      add("area", "Facts and relief sought", { max: 8000 });
      add("self", "Attach", { hint: "Rejection letter, your complaint to the insurer, its reply (if any) and the policy.", files: 1 });
    }
    return B;
  }
  function bad(k, v) {
    v = str(v); if (!v) return "";
    var n = v.replace(/[\s-]/g, "");
    if (k === "uan" && !/^\d{12}$/.test(n)) return "A UAN has 12 digits. This has " + n.replace(/\D/g, "").length + ".";
    if (k === "mobile" && !/^(\+?91|0)?[6-9]\d{9}$/.test(n)) return "This doesn't look like a 10-digit Indian mobile number.";
    if (k === "pin" && !/^[1-9]\d{5}$/.test(n)) return "A PIN code has 6 digits.";
    if (k === "email" && !/^\S+@\S+\.\S{2,}$/.test(v)) return "Check this email address.";
    if (/Date$|^complained$|^repliedOn$/.test(k)) { var x = parse(v); if (!x) return "Check this date."; if (x > today()) return "This date is in the future."; }
    return "";
  }
  /* full card numbers and secrets don't belong in a complaint */
  function risky(t) {
    return (t.match(/(?:\d[ -]?){13,19}/g) || []).some(function (m) { var s = m.replace(/\D/g, ""), sum = 0; if (s.length < 13 || s.length > 19) return false; for (var i = 0; i < s.length; i++) { var n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } sum += n; } return sum % 10 === 0; });
  }

  /* ---------- after filing: the next dates ---------- */
  function nextSteps(stage, f, d) {
    var x = parse(f.d), R = [], q = dates(d), p = function (dt, t) { R.push({ d: iso(dt), t: t, from: "filed" }); };
    if (stage === "company" && d.group === "rbi") {
      p(addDays(x, 30), "No reply, or a bad one? File with the RBI Ombudsman from today.");
      p(addDays(x, 113), "Last safe week to file with the RBI Ombudsman (the limit is 90 days after the 30-day wait).");
    } else if (stage === "company") {
      p(addDays(x, 14), "No reply, or a bad one? File on Bima Bharosa.");
      p(addDays(x, 30), "Still not settled? You can go to the Insurance Ombudsman from today.");
      p(addYear(addDays(x, 30)), "Last day for the Insurance Ombudsman if the insurer never replied (one year from its reply if it did).");
    } else if (stage === "epfigms") {
      p(addWorkdays(x, 7), "EPFO's target for grievances ends (7 working days). Not solved? Use Send Reminder on EPFiGMS.");
      p(addDays(x, 15), "Still not solved? File on CPGRAMS and quote your EPFiGMS number.");
    } else if (stage === "cpgrams") {
      p(addDays(x, 21), "CPGRAMS target ends (21 days). Check the status. If it was closed without a fix, use the appeal option there.");
    } else if (stage === "bima") {
      p(addDays(x, 15), "Not fixed, or not happy with the answer? Escalate on Bima Bharosa, or go to the Insurance Ombudsman.");
      if (q.ombLast && q.ombLast > addDays(x, 15)) p(q.ombLast, "Last day for the Insurance Ombudsman (one year).");
    } else if (stage === "rbi") {
      p(addDays(x, 15), "The bank's 15 days to answer RBI end about now (RBI can allow more). Check the status on cms.rbi.org.in.");
      p(addDays(x, 45), "Our suggested check-in: look at the status again. If you get an award, you must accept it in writing within 30 days or it lapses.");
    } else if (stage === "ombudsman") {
      p(addDays(x, 30), "Our suggested check-in: ask the Ombudsman's office for the status with your complaint number.");
    }
    return R;
  }
  function applyFiling(c, stage, no, day, d) {
    var f = { s: stage, no: str(no).slice(0, 60), d: day }, t = iso(today());
    c.filings = (Array.isArray(c.filings) ? c.filings : []).filter(function (x) { return x && x.s !== stage; }).concat([f]);
    c.filings.sort(function (a, b) { return String(a.d).localeCompare(String(b.d)); });
    if (stage === "company") { d.complained = day; d.ref = f.no; }
    var label = stage === "company" ? "Complained to " + (str(d.company) || "the company") : "Filed on " + STAGE[stage].name;
    /* keep the history; every upcoming date is replaced by the ones that follow from this filing */
    c.tl = (Array.isArray(c.tl) ? c.tl : []).filter(function (x) { return x && x.d < t && x.from !== "filed" && x.st !== stage; });
    c.tl.push({ d: day, t: label + (f.no ? " – no. " + f.no : "") + ".", from: "filing", st: stage });
    /* correcting an early step mustn't undo a later one: dates and status follow the furthest step filed */
    var last = GROUPS[d.group].filter(function (s) { return filing(c, s); }).pop() || stage;
    c.tl = c.tl.concat(nextSteps(last, filing(c, last), d));
    c.status = last === "company" ? "waiting" : "escalated"; c.updated = Date.now();
    return c;
  }

  /* ---------- storage ---------- */
  function loadAll() { try { var l = JSON.parse(localStorage.getItem(CASES) || "[]"); return Array.isArray(l) ? l.filter(function (c) { return c && typeof c === "object" && c.id; }) : []; } catch (e) { return []; } }
  function storeAll(l) { try { localStorage.setItem(CASES, JSON.stringify(l)); return true; } catch (e) { return false; } }
  function pickEdit(d) { var o = {}; EDIT.forEach(function (k) { if (str(d[k])) o[k] = str(d[k]).slice(0, 4000); }); return o; }

  /* ---------- page ---------- */
  var S = null, timer = null;
  function thisCase() { return S.id ? loadAll().filter(function (c) { return c.id === S.id; })[0] || null : S.c; }
  function persist() {
    clearTimeout(timer); timer = null;
    if (S.id) { var l = loadAll(); l.forEach(function (c) { if (c.id === S.id) { c.file = pickEdit(S.d); c.fileText = S.manual; } }); storeAll(l); }
    else try { localStorage.setItem(DRAFT, JSON.stringify({ group: S.d.group, d: pickEdit(S.d), manual: S.manual, stage: S.stage })); } catch (e) {}
  }
  function later_() { clearTimeout(timer); timer = setTimeout(persist, 400); }
  function firstOpen(c, group) { var G = GROUPS[group]; for (var i = 0; i < G.length; i++) if (!filing(c, G[i])) return G[i]; return G[G.length - 1]; }

  function start(group, c, stage) {
    var d = c ? fromCase(c) : blank(group);
    S = { id: c ? c.id : null, c: c || {}, d: d, manual: c && c.fileText && typeof c.fileText === "object" ? c.fileText : {}, done: {}, stage: "" };
    if (!d.ptype) d.ptype = d.type === "life" ? "life" : "health";
    if (!d.hasClaim) d.hasClaim = "yes";
    /* already has a company complaint, or can't tell: start at the portal – the date boxes there ask for the first complaint */
    S.stage = GROUPS[group].indexOf(stage) >= 0 ? stage : firstOpen(c, group);
    render();
  }

  function choose() {
    S = null;
    var list = loadAll().filter(function (c) { return groupOf(c.type) && c.status !== "won" && c.status !== "closed"; }).slice(0, 5);
    $("fcApp").innerHTML = "<h2>What is the complaint about?</h2>" +
      (list.length ? '<p class="small muted">Your saved cases</p><div class="fc-choose">' + list.map(function (c) { return '<button type="button" data-case="' + esc(c.id) + '"><b>' + esc(c.title || "Saved case") + "</b><span>" + esc(c.who || "Fills in what you already typed") + "</span></button>"; }).join("") + '</div><p class="small muted">Or start fresh</p>' : "") +
      '<div class="fc-choose"><button type="button" data-g="pf"><b>PF / EPF</b><span>EPFiGMS, then CPGRAMS</span></button><button type="button" data-g="rbi"><b>Bank, UPI, card, loan or credit report</b><span>RBI Ombudsman (CMS)</span></button><button type="button" data-g="ins"><b>Health or life insurance</b><span>Bima Bharosa, then the Ombudsman</span></button></div>' +
      '<p class="small">Want your reasons and letters worked out first? <a href="/#check">Check your case</a>, then tap “Fill the official form”.</p>';
    $("fcApp").querySelectorAll("button").forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute("data-case"), c = id ? loadAll().filter(function (x) { return x.id === id; })[0] : null, g = c ? groupOf(c.type) : b.getAttribute("data-g");
        if (!g) return; start(g, c); track("cs-file-start/" + g); top_();
      };
    });
  }
  function top_() { var e = $("fcApp"); if (e.scrollIntoView) e.scrollIntoView({ behavior: "smooth", block: "start" }); }

  var TAG = { type: "Copy this", area: "Copy this", date: "Set this date", pick: "Choose", self: "You do this" };
  function boxHtml(b, i) {
    var id = "fb" + i, v = b.k ? S.d[b.k] : "", h = '<li class="fc-box fc-' + b.how + '" data-i="' + i + '"><div class="fc-top"><span class="fc-lab"' + (b.k || b.how === "area" ? ' id="' + id + 'l"' : "") + ">" + esc(b.label) + '</span><span class="fc-tag">' + TAG[b.how] + "</span></div>";
    if (b.choice === "hasClaim") h += '<div class="choices"><label><input type="radio" name="fcClaim" value="yes"' + (S.d.hasClaim !== "no" ? " checked" : "") + '> Yes</label><label><input type="radio" name="fcClaim" value="no"' + (S.d.hasClaim === "no" ? " checked" : "") + "> No</label></div>";
    else if (b.choice === "ptype") h += '<div class="choices"><label><input type="radio" name="fcPtype" value="health"' + (S.d.ptype !== "life" ? " checked" : "") + '> Health</label><label><input type="radio" name="fcPtype" value="life"' + (S.d.ptype === "life" ? " checked" : "") + "> Life</label></div>";
    else if (b.how === "pick") h += '<p class="fc-val">' + esc(b.v) + "</p>";
    else if (b.how === "date") h += '<input type="date" id="' + id + '" data-k="' + b.k + '" max="' + iso(today()) + '" aria-labelledby="' + id + 'l" value="' + esc(v) + '">';
    else if (b.how === "area" || b.long) h += '<textarea id="' + id + '" rows="' + (b.long ? 3 : 10) + '"' + (b.k ? ' data-k="' + b.k + '"' : ' data-area="1"') + ' aria-labelledby="' + id + 'l">' + esc(b.k ? v : "") + "</textarea>";
    else if (b.how === "type") h += '<input type="text" id="' + id + '" data-k="' + b.k + '"' + (b.mode ? ' inputmode="' + b.mode + '"' : "") + ' autocomplete="off" aria-labelledby="' + id + 'l" value="' + esc(v) + '">';
    if (b.how === "area") h += '<p class="small fc-count"></p>';
    if (b.hint) h += '<p class="hint">' + esc(b.hint) + "</p>";
    if (b.files) h += '<p class="hint">Too big, or a photo? <a href="https://visaphotobooth.com/photos-to-pdf/" target="_blank" rel="noopener">Photos to PDF</a> · <a href="https://visaphotobooth.com/compress-pdf/" target="_blank" rel="noopener">Shrink a PDF</a> · <a href="https://visaphotobooth.com/redact-document/" target="_blank" rel="noopener">Hide account numbers</a></p>';
    if (b.how === "type" || b.how === "area") h += '<div class="fc-act"><button type="button" class="btn ghost fc-copy">Copy</button>' + (b.how === "area" ? '<button type="button" class="linkbtn fc-reset" hidden>Undo my edits</button>' : "") + "</div>";
    return h + '<p class="small fc-msg" role="status"></p></li>';
  }

  function render() {
    var d = S.d, G = GROUPS[d.group], c = thisCase() || {}, st = S.stage, info = STAGE[st], h = "";
    if (d.reason === "" && d.group === "ins") d.type = d.ptype;
    h += '<p class="small"><button type="button" class="linkbtn" id="fcBack">← Choose another complaint</button>' + (S.id ? " · " + esc(c.title || "Saved case") : "") + "</p>";
    h += '<div class="fc-steps" role="group" aria-label="Steps">' + G.map(function (s, i) { var f = filing(c, s); return '<button type="button" data-s="' + s + '" aria-pressed="' + (s === st) + '"' + (f ? ' class="done"' : "") + ">" + (f ? "✓ " : (i + 1) + ". ") + STAGE[s].name + "</button>"; }).join("") + "</div>";
    if (st !== "company" && d.group !== "pf") h += '<div class="fc-first"><b>Your complaint to the ' + (d.group === "ins" ? "insurer" : "bank or lender") + '</b><div class="grid"><div><label for="fcComp">Date you complained</label><input type="date" id="fcComp" data-k="complained" max="' + iso(today()) + '" value="' + esc(d.complained) + '"></div><div><label for="fcRep">Did they reply?</label><select id="fcRep" data-k="replied"><option value="">No reply yet</option><option value="yes"' + (d.replied === "yes" ? " selected" : "") + '>Yes, and I\'m not satisfied</option></select></div><div id="fcRepBox"' + (d.replied === "yes" ? "" : " hidden") + '><label for="fcRepOn">Date of their reply</label><input type="date" id="fcRepOn" data-k="repliedOn" max="' + iso(today()) + '" value="' + esc(d.repliedOn) + '"></div></div></div>';
    h += '<div id="fcGate" aria-live="polite"></div>';
    if (st === "company") {
      h += "<p>" + (S.id ? 'Your letter is ready in the checker. <button type="button" class="linkbtn" id="fcLetter">Open my letter</button>. Send it to the grievance officer' : 'Write to the grievance officer. <a href="/guides/grievance-letter-format/">See the letter format</a>, or <a href="/#check">have the letter written for you</a>. Send it') + ' by email, app or branch, and keep the complaint number. <a href="/cases/#complaintDirectory">Find an official complaint page</a>.</p>';
      if (!S.id) h += '<label for="fcCo">Name of the company</label><input type="text" id="fcCo" data-k="company" value="' + esc(d.company) + '">';
    } else {
      var f0 = filing(c, st);
      if (st === "epfigms" && f0) h += '<div class="fc-first"><b>Need to nudge them?</b><p class="small">On EPFiGMS open Send Reminder, enter your registration number and paste this:</p><textarea id="fcRemind" rows="4" readonly aria-label="Reminder text">' + esc(reminder(d, f0)) + '</textarea><button type="button" class="btn ghost" id="fcRemindCopy">Copy reminder</button></div>';
      if (!d.grounds.length || !str(c.title) || str(d.why)) h += '<div class="fc-first"><b>In your own words</b><p class="small">This goes into the description box below.' + (S.id && !d.groundsOn && c.v ? ' Or <button type="button" class="linkbtn" id="fcLetter">open your case in the checker</button> and save it again to fill in the reasons.' : "") + '</p><label for="fcProb">What went wrong, in one line</label><input type="text" id="fcProb" data-k="problem" maxlength="200" placeholder="e.g. Claim pending for 45 days" value="' + esc(d.problem) + '"><label for="fcWhy">What happened, and why it is wrong</label><textarea id="fcWhy" data-k="why" rows="4" maxlength="4000">' + esc(d.why) + "</textarea></div>";
      else if (d.groundsOn && d.groundsOn !== iso(today()) && !str(d.why)) h += '<p class="note">Your reasons were worked out on ' + esc(when(d.groundsOn)) + '. To update the number of days, <button type="button" class="linkbtn" id="fcLetter">open the case in the checker</button> and save it again.</p>';
      h += '<p><a class="btn big" id="fcOpen" href="' + info.url + '" target="_blank" rel="noopener noreferrer">Open ' + esc(info.where) + " ↗</a></p>" +
        '<p class="small muted">It opens in a new tab. Come back here to copy each box. ' + (st === "rbi" ? "The boxes below follow the form in RBI's 2026 scheme; the portal may show them in a different order." : st === "epfigms" || st === "bima" ? "We checked this form on 23 Dec 2026. Portals change, so follow the screen if a box looks different." : "The portal may word or order these differently. Follow the screen.") + "</p>";
      h += '<p class="small" id="fcProg" role="status"></p><ol class="fc-list">' + (S.boxes = boxes(st, d)).map(boxHtml).join("") + "</ol>";
    }
    h += filedHtml(c, st) + '<div id="fcNext"></div><p class="small muted">Nothing here is sent to the portal or to us. It is kept in this browser only. <button type="button" class="linkbtn" id="fcClear">Clear what I typed</button></p>';
    $("fcApp").innerHTML = h; bind(); refresh();
    var f = filing(c, st); if (f) showNext(c, st, f, false);
  }
  function filedHtml(c, st) {
    var f = filing(c, st), i = STAGE[st];
    return '<div class="fc-filed" id="filed"><h2>' + (f ? "✓ Filed" : st === "company" ? "I've sent my complaint" : "I've filed it") + "</h2><p>" + (f ? "Correct the details here if needed." : "Save the number and we'll work out the next date and get the next form ready.") + '</p><div class="grid"><div><label for="fcNo">' + i.no + '</label><input type="text" id="fcNo" maxlength="60" autocomplete="off" value="' + esc(f ? f.no : st === "company" ? S.d.ref : "") + '"></div><div><label for="fcOn">Date ' + (st === "company" ? "sent" : "filed") + '</label><input type="date" id="fcOn" max="' + iso(today()) + '" value="' + esc(f ? f.d : (st === "company" && parse(S.d.complained)) ? S.d.complained : iso(today())) + '"></div></div><button type="button" class="btn" id="fcSave">' + (f ? "Update" : "Save and show my next date") + '</button><p class="small" id="fcSaveMsg" role="status"></p></div>';
  }

  function refresh() {
    var c = thisCase() || {}, g = gate(S.stage, S.d, null, c), box = $("fcGate");
    box.innerHTML = '<div class="verdict ' + ({ ok: "v-strong", early: "v-uphill", stop: "v-check", late: "v-check", fix: "v-fix" }[g.k]) + '"><b>' + esc(g.h) + "</b><p>" + esc(g.m) + "</p></div>";
    var ta = document.querySelector("[data-area]");
    if (ta) {
      if (typeof S.manual[S.stage] === "string") { if (document.activeElement !== ta) ta.value = S.manual[S.stage]; }
      else ta.value = describe(S.stage, S.d, c);
      count(ta);
    }
    progress();
  }
  function count(ta) {
    var li = ta.closest("li"), b = S.boxes[+li.getAttribute("data-i")], n = cleanFor(S.stage, ta.value).length, over = n > b.max;
    var e = li.querySelector(".fc-count"); e.className = "small fc-count" + (over ? " over" : "");
    e.textContent = n.toLocaleString("en-IN") + " of " + b.max.toLocaleString("en-IN") + " characters." + (over ? " Too long – shorten it before you paste." : "") + (b.maxNote ? " " + b.maxNote : "") + (risky(ta.value) ? " This looks like it has a full card number in it. Please remove it." : "");
    li.querySelector(".fc-reset").hidden = typeof S.manual[S.stage] !== "string";
  }
  function progress() {
    var p = $("fcProg"); if (!p || !S.boxes) return;
    var miss = S.boxes.filter(function (b) { return b.req && b.k && !str(S.d[b.k]); }).map(function (b) { return b.label; });
    p.textContent = miss.length ? "Still to fill in: " + miss.join(", ") + "." : "Everything is ready to copy.";
  }
  function copyText(el, v, ok, no) {
    var fallback = function () { try { el.focus(); el.select(); (document.execCommand && document.execCommand("copy") ? ok : no)(); } catch (e) { no(); } };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(ok, fallback); else fallback(); } catch (e) { fallback(); }
  }
  function openChecker() {
    var c = thisCase(); if (!c) return; persist();
    try { localStorage.setItem(KEY, JSON.stringify({ v: c.v || {}, type: c.type, level: c.level, reason: c.reason, saved: Date.now() })); } catch (e) {}
    location.href = "/#check";
  }

  function bind() {
    var app = $("fcApp");
    $("fcBack").onclick = function () { persist(); choose(); top_(); };
    app.querySelectorAll(".fc-steps button").forEach(function (b) { b.onclick = function () { persist(); S.stage = b.getAttribute("data-s"); render(); top_(); }; });
    app.querySelectorAll("[data-k]").forEach(function (e) {
      var k = e.getAttribute("data-k"), set = function () {
        S.d[k] = e.value; later_();
        /* the same answer can appear twice on the page */
        app.querySelectorAll('[data-k="' + k + '"]').forEach(function (o) { if (o !== e) o.value = e.value; });
        if (k === "replied") { $("fcRepBox").hidden = e.value !== "yes"; if (e.value !== "yes") { S.d.repliedOn = ""; $("fcRepOn").value = ""; } var i = S.boxes.findIndex(function (b) { return b.label === "Did the bank reply?"; }); if (i >= 0) app.querySelector('.fc-box[data-i="' + i + '"] .fc-val').textContent = e.value === "yes" ? "Yes – attach the reply" : "No"; }
        refresh();
      };
      e.addEventListener("input", set); e.addEventListener("change", function () { set(); var li = e.closest("li"); if (li) li.querySelector(".fc-msg").textContent = bad(k, e.value); });
    });
    app.querySelectorAll("[name=fcClaim],[name=fcPtype]").forEach(function (r) { r.onchange = function () { S.d[r.name === "fcClaim" ? "hasClaim" : "ptype"] = r.value; if (r.name === "fcPtype") S.d.type = r.value; persist(); render(); var n = document.querySelector('[name="' + r.name + '"]:checked'); if (n) n.focus(); }; });
    var ta = document.querySelector("[data-area]");
    if (ta) {
      ta.addEventListener("input", function () { S.manual[S.stage] = ta.value; count(ta); later_(); });
      ta.closest("li").querySelector(".fc-reset").onclick = function () { delete S.manual[S.stage]; persist(); refresh(); };
    }
    app.querySelectorAll(".fc-copy").forEach(function (b) {
      b.onclick = function () {
        var li = b.closest("li"), e = li.querySelector("input,textarea"), msg = li.querySelector(".fc-msg"), area = e.hasAttribute("data-area"), v = area ? cleanFor(S.stage, e.value) : str(e.value);
        if (!v) { msg.textContent = "Fill this in first."; e.focus(); return; }
        if (area && v !== e.value) { var had = S.stage === "bima" && BANNED.test(plain(e.value)); e.value = v; S.manual[S.stage] = v; count(e); if (had) msg.textContent = "We took out characters the portal refuses."; }
        copyText(e, v, function () { li.classList.add("copied"); b.textContent = "Copied ✓"; var w = bad(e.getAttribute("data-k"), v); if (w) msg.textContent = "Copied, but check it: " + w; setTimeout(function () { b.textContent = "Copy again"; }, 1800); },
          function () { msg.textContent = "Couldn't copy by itself. Press and hold the text to copy it."; });
      };
    });
    var L = $("fcLetter"); if (L) L.onclick = openChecker;
    var o = $("fcOpen"); if (o) o.addEventListener("click", function () { persist(); track("cs-file-open/" + S.stage); });
    var r = $("fcRemindCopy"); if (r) r.onclick = function () { copyText($("fcRemind"), $("fcRemind").value, function () { r.textContent = "Copied ✓"; }, function () { r.textContent = "Press and hold the text to copy"; }); };
    $("fcClear").onclick = function () {
      if (!confirm(S.id ? "Clear what you typed on this page? Your saved case and complaint numbers stay." : "Clear what you typed on this page?")) return;
      clearTimeout(timer); try { localStorage.removeItem(DRAFT); } catch (e) {}
      if (S.id) { var l = loadAll(); l.forEach(function (c) { if (c.id === S.id) { delete c.file; delete c.fileText; } }); storeAll(l); start(S.d.group, thisCase(), S.stage); } else start(S.d.group, null, S.stage);
    };
    $("fcSave").onclick = saveFiled;
  }

  var askedNo = false;
  function saveFiled() {
    var no = str($("fcNo").value), day = $("fcOn").value, msg = $("fcSaveMsg"), x = parse(day), st = S.stage, q = dates(S.d);
    if (!x) { msg.textContent = "Enter the date."; $("fcOn").focus(); return; }
    if (x > today()) { msg.textContent = "The date can't be in the future."; $("fcOn").focus(); return; }
    if (x.getFullYear() < 2015) { msg.textContent = "Please check the year."; $("fcOn").focus(); return; }
    if (st !== "company" && S.d.group !== "pf" && q.comp && x < q.comp) { msg.textContent = "This is before the date you complained to the company (" + fmt(q.comp) + "). Check the two dates."; return; }
    if (st === "epfigms" && parse(S.d.claimDate) && x < parse(S.d.claimDate)) { msg.textContent = "This is before the date you filed the claim (" + when(S.d.claimDate) + "). Check the two dates."; return; }
    if (!no && st !== "company" && !askedNo) { askedNo = true; msg.textContent = "You'll need the " + STAGE[st].no.toLowerCase() + " to track this. It's on the last screen and in the SMS or email. Tap again to save without it."; $("fcNo").focus(); return; }
    askedNo = false;
    var l = loadAll(), c = S.id ? l.filter(function (y) { return y.id === S.id; })[0] : null, now = Date.now(), isNew = !c;
    if (!c) {
      var d = S.d, v = { yName: d.name, yContact: [d.mobile, d.email].filter(Boolean).join(" / "), yAddress: d.address, uan: d.uan, claimNo: d.claim, policyNo: d.policy, pfDate: d.claimDate, txnDate: d.txnDate, txnRef: d.txnRef };
      if (d.group === "rbi") v.bankName = d.company;
      c = { id: "c" + now.toString(36), created: now, updated: now, type: d.type, reason: d.reason || "", title: str(d.problem) || (d.group === "pf" ? "PF complaint" : d.group === "ins" ? "Insurance complaint" : "Bank or loan complaint"), who: str(d.company) || (d.group === "pf" ? "EPFO" : ""), status: "notsent", tl: [], v: v };
      l.unshift(c);
    }
    applyFiling(c, st, no, day, S.d); c.file = pickEdit(S.d); c.fileText = S.manual;
    if (!storeAll(l.slice(0, 50))) { msg.textContent = "Couldn't save in this browser (private browsing may block it). Write the number down."; return; }
    S.id = c.id; if (isNew) try { localStorage.removeItem(DRAFT); } catch (e) {}
    try { history.replaceState(null, "", "/file-complaint/?case=" + encodeURIComponent(c.id)); } catch (e) {}
    track("cs-filed/" + st);
    render(); var n = $("fcNext"); if (n && n.scrollIntoView) n.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function showNext(c, st, f) {
    var G = GROUPS[S.d.group], nx = G[G.indexOf(st) + 1], steps = nextSteps(st, f, S.d), t = today();
    $("fcNext").innerHTML = '<div class="fc-next"><h2>What happens next</h2><ol class="tl">' + steps.map(function (s) { var x = parse(s.d); return "<li><b>" + fmt(x) + (x < t ? " (passed)" : "") + "</b> – " + esc(s.t) + "</li>"; }).join("") + "</ol>" +
      '<div class="row">' + (nx ? '<button type="button" class="btn" id="fcGo">Next form: ' + STAGE[nx].name + "</button>" : "") + (steps.some(function (s) { return parse(s.d) >= t; }) ? '<button type="button" class="btn ghost" id="fcIcs">Add to my calendar</button>' : "") + '<a class="btn ghost" href="/reply-check/?case=' + esc(c.id) + '">They replied</a><a class="btn ghost" href="/cases/">My cases</a></div></div>';
    var go = $("fcGo"); if (go) go.onclick = function () { persist(); S.stage = nx; render(); top_(); };
    var ib = $("fcIcs"); if (ib) ib.onclick = function () { save_("complaint-dates.ics", ics(c, steps)); track("cs-filed-ics"); };
  }
  function ics(c, steps) {
    var t = iso(today()), stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), tx = function (s) { return String(s).replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n"); }, ev = [];
    steps.filter(function (s) { return s.d >= t; }).forEach(function (s, i) {
      ev.push("BEGIN:VEVENT", "UID:" + c.id + "-f-" + s.d + "-" + i + "@atkapaisa.com", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + s.d.replace(/-/g, ""), "DTEND;VALUE=DATE:" + iso(addDays(parse(s.d), 1)).replace(/-/g, ""),
        "SUMMARY:" + tx("AtkaPaisa: check your complaint"), "DESCRIPTION:" + tx(s.t + "\nhttps://atkapaisa.com/cases/"), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Check your complaint", "TRIGGER:PT9H", "END:VALARM", "END:VEVENT");
    });
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AtkaPaisa//Filed//EN", "CALSCALE:GREGORIAN"].concat(ev, ["END:VCALENDAR", ""]).join("\r\n");
  }
  function save_(name, text) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

  function init() {
    if (!$("fcApp")) return;
    var q = new URLSearchParams(location.search), id = q.get("case"), g = q.get("for"), c = id ? loadAll().filter(function (x) { return x.id === id; })[0] : null, dr = null;
    try { dr = JSON.parse(localStorage.getItem(DRAFT) || "null"); } catch (e) {}
    if (c && groupOf(c.type)) start(groupOf(c.type), c, q.get("step"));
    else {
      if (!Object.prototype.hasOwnProperty.call(GROUPS, g || "")) g = null;
      /* phones often drop a tab while you're on the portal: bring back what was typed */
      if (dr && dr.d && Object.prototype.hasOwnProperty.call(GROUPS, dr.group) && (!g || g === dr.group)) {
        start(dr.group, null, dr.stage); EDIT.forEach(function (k) { if (typeof dr.d[k] === "string") S.d[k] = dr.d[k]; });
        if (dr.manual && typeof dr.manual === "object") S.manual = dr.manual; render();
      } else if (g) start(g, null); else choose();
    }
    if (location.hash === "#filed" && $("filed")) $("filed").scrollIntoView({ block: "start" });
    window.addEventListener("pagehide", function () { if (S && timer) persist(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden && S && timer) persist(); });
  }
  window.AtkaPaisaFiling = { cleanFor: cleanFor, gate: gate, boxes: boxes, describe: describe, nextSteps: nextSteps, applyFiling: applyFiling, fromCase: fromCase, reminder: reminder, bad: bad, risky: risky, groupOf: groupOf, BANNED: BANNED, STAGE: STAGE, GROUPS: GROUPS };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
