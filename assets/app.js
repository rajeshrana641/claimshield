/* ClaimShield checker. Runs fully in the browser: nothing typed or uploaded is sent anywhere. */
(function () {
  "use strict";
  var S = CS.SOURCES, R = CS.REASONS;
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { var e = $(id); return e ? (e.value || "").trim() : ""; };
  var radio = function (name) { var e = document.querySelector('input[name="' + name + '"]:checked'); return e ? e.value : ""; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var num = function (id) { var n = parseFloat(val(id).replace(/[, ₹]/g, "")); return isNaN(n) ? null : n; };
  var DAY = 864e5;
  var parseDate = function (id) { var v = val(id); if (!v) return null; var d = new Date(v + "T00:00:00"); return isNaN(d) ? null : d; };
  var fmt = function (d) { return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); };
  var addDays = function (d, n) { return new Date(d.getTime() + n * DAY); };
  var monthsBetween = function (a, b) { return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) - (b.getDate() < a.getDate() ? 1 : 0); };
  var rupees = function (n) { return "₹" + Math.round(n).toLocaleString("en-IN"); };
  var src = function (k) { var s = S[k]; return s ? ' <a class="src" href="' + s.u + '" target="_blank" rel="noopener" title="' + esc(s.t) + '">source</a>' : ""; };

  function track(path) {
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: path, title: path, event: true }); } catch (e) {}
  }

  /* ---------- fill dropdowns ---------- */
  function init() {
    var ins = $("insurer");
    CS.INSURERS.forEach(function (n) { var o = document.createElement("option"); o.value = o.textContent = n; ins.appendChild(o); });
    var rs = $("reason");
    Object.keys(R).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = R[k].name; rs.appendChild(o); });

    var q = new URLSearchParams(location.search);
    if (q.get("reason") && R[q.get("reason")]) { rs.value = q.get("reason"); }
    if (q.get("insurer")) { var m = CS.INSURERS.filter(function (n) { return n.toLowerCase().indexOf(q.get("insurer").toLowerCase()) === 0; })[0]; if (m) ins.value = m; }

    rs.addEventListener("change", showSpecific);
    document.querySelectorAll('input[name="situation"]').forEach(function (r) { r.addEventListener("change", onSituation); });
    $("letterText").addEventListener("input", detectFromText);
    $("letterFile").addEventListener("change", readPdf);
    $("checkBtn").addEventListener("click", run);
    $("outcomeBtn").addEventListener("click", sendOutcome);
    restore();
    showSpecific();
  }

  function onSituation() {
    var s = radio("situation"), rs = $("reason");
    if (s === "cashless") rs.value = "cashless";
    if (s === "pending") rs.value = "delay";
    if (s === "partial" && (rs.value === "cashless" || rs.value === "delay" || !rs.value)) rs.value = "roomrent";
    if (s === "rejected" && (rs.value === "delay" || rs.value === "cashless")) rs.value = "";
    showSpecific();
  }

  function showSpecific() {
    var k = $("reason").value;
    document.querySelectorAll("[data-for]").forEach(function (el) {
      el.hidden = el.getAttribute("data-for").split(" ").indexOf(k) < 0;
    });
  }

  /* ---------- read the rejection letter ---------- */
  function detectFromText() {
    var t = val("letterText").toLowerCase(), best = "", bestN = 0;
    if (t.length < 20) { $("detectNote").textContent = ""; return; }
    Object.keys(R).forEach(function (k) {
      var n = 0; R[k].kw.forEach(function (w) { if (t.indexOf(w) >= 0) n++; });
      if (n > bestN) { bestN = n; best = k; }
    });
    CS.INSURERS.forEach(function (n) {
      var first = n.split(/[ (/]/)[0].toLowerCase();
      if (first.length > 3 && t.indexOf(first) >= 0 && $("insurer").value === "") $("insurer").value = n;
    });
    if (/clause|condition no|section [0-9ivx]|exclusion [0-9]|code[- ]?excl/i.test(t)) setRadio("clause", "yes");
    if (best) {
      $("reason").value = best; showSpecific();
      $("detectNote").textContent = "Looks like: " + R[best].name + ". Change it below if that's wrong.";
    } else {
      $("detectNote").textContent = "Couldn't tell the reason from the text – please pick it below.";
    }
  }
  function setRadio(name, v) { var e = document.querySelector('input[name="' + name + '"][value="' + v + '"]'); if (e) e.checked = true; }

  function readPdf(ev) {
    var f = ev.target.files && ev.target.files[0];
    if (!f) return;
    $("detectNote").textContent = "Reading the PDF on your device…";
    var go = function () {
      var rd = new FileReader();
      rd.onload = function () {
        window.pdfjsLib.getDocument({ data: new Uint8Array(rd.result) }).promise.then(function (pdf) {
          var pages = [], n = Math.min(pdf.numPages, 6);
          for (var i = 1; i <= n; i++) pages.push(pdf.getPage(i).then(function (p) { return p.getTextContent(); }).then(function (c) { return c.items.map(function (x) { return x.str; }).join(" "); }));
          return Promise.all(pages);
        }).then(function (txt) {
          var t = txt.join("\n").trim();
          if (t.length < 20) { $("detectNote").textContent = "This PDF is a scanned image, so no text could be read. Type the reason line from the letter into the box instead."; return; }
          $("letterText").value = t.slice(0, 6000); detectFromText();
        }).catch(function () { $("detectNote").textContent = "Couldn't read that PDF. Paste the reason line from the letter instead."; });
      };
      rd.readAsArrayBuffer(f);
    };
    if (window.pdfjsLib) return go();
    var s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    s.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"; go(); };
    s.onerror = function () { $("detectNote").textContent = "Couldn't load the PDF reader. Paste the reason line instead."; };
    document.head.appendChild(s);
  }

  /* ---------- the rules ---------- */
  function evaluate(c) {
    var pts = [], todo = [], gather = [], score = 0, notes = [];
    var good = function (t, k, w, l) { pts.push({ ok: true, t: t, s: k, l: l }); score += (w || 2); };
    var bad = function (t, k, w) { pts.push({ ok: false, t: t, s: k }); score -= (w || 2); };
    var info = function (t, k) { pts.push({ ok: null, t: t, s: k }); };
    var m = c.months;

    switch (c.reason) {
      case "ped":
        if (m !== null && m >= 60) good("You have " + m + " months of continuous cover. After 60 continuous months (porting counts), IRDAI rules say the insurer can't contest the policy or claim for non-disclosure – only for proven fraud or a permanent exclusion written in the policy.", "moratorium", 5, "The insured has had " + m + " months of continuous cover. Under IRDAI's moratorium rule, after 60 continuous months the policy and claims cannot be contested on grounds of non-disclosure or misrepresentation, except for established fraud or a permanent exclusion specified in the policy. No fraud has been alleged or shown.");
        else if (m !== null) info("You have " + m + " months of continuous cover. The 60-month protection against non-disclosure arguments doesn't apply yet.", "moratorium");
        if (c.pedDisclosed === "yes") {
          if (m !== null && m >= (c.pedMonths || 36)) good("You declared the condition and have served the PED waiting period (" + (c.pedMonths || 36) + " months in your policy). IRDAI caps this waiting period at 36 months.", "irdaiFaq", 4, "The condition was declared in the proposal, and the pre-existing disease waiting period of " + (c.pedMonths || 36) + " months had been completed (" + m + " months of continuous cover) on the date of admission.");
          else good("You declared the condition when buying, so the insurer can't call it non-disclosure. The question is only whether the PED waiting period (max 36 months) is over.", "irdaiFaq", 2, "The condition was declared in the proposal form, so non-disclosure does not arise.");
        } else if (c.pedDisclosed === "no") {
          if (c.pedWhen === "before36") good("The condition was diagnosed or treated more than 36 months before the policy started. Under IRDAI's definition, that is not a pre-existing disease.", "irdaiFaq", 3, "The condition was diagnosed/treated more than 36 months before the policy commenced, so it does not meet IRDAI's definition of a pre-existing disease.");
          else if (c.pedWhen === "never") good("The condition was never diagnosed or treated before the policy began. A disease you didn't know about can't be 'non-disclosed' – ask the insurer for the evidence it relied on.", "lokSabhaRejection", 3, "The condition was neither diagnosed nor treated before the policy commenced, so there was nothing to disclose. Please share the evidence relied on for treating it as pre-existing.");
          else if (m === null || m < 60) bad("You didn't declare a condition that was diagnosed within 36 months before the policy started. Inside the first 60 months, insurers can lawfully reject for this, so this is the hardest kind of case.", "moratorium", 3);
        }
        gather.push("Old prescriptions or reports showing when the condition was first diagnosed (or a doctor's letter saying it was not known before)");
        gather.push("Your proposal form (ask the insurer for a copy – it shows exactly what you were asked)");
        break;

      case "waiting":
        var need = c.waitMonths || null;
        if (need && need > 36) good("Your policy states a " + need + "-month waiting period. IRDAI caps specific-disease and PED waiting periods at 36 months (for existing policies, from renewal after April 2024).", "irdaiFaq", 3, "The waiting period applied (" + need + " months) exceeds the 36-month maximum permitted by IRDAI.");
        if (m !== null && need && m >= Math.min(need, 36)) good("You had " + m + " months of continuous cover at admission, which covers the waiting period.", "irdaiFaq", 4, "On the date of admission the insured had " + m + " months of continuous cover, which covers the applicable waiting period.");
        else if (m !== null && need) bad("You had " + m + " months of cover, less than the " + Math.min(need, 36) + "-month waiting period. Unless earlier cover counts, the rejection may be valid.", "irdaiFaq", 3);
        if (c.ported === "yes") good("You ported or migrated from an earlier policy. The new insurer must credit the waiting period you already served, as long as there was no break.", "portability", 3, "The policy was ported/migrated without a break. Under IRDAI portability rules, credit for the waiting period already served must be given.");
        gather.push("Policy schedules for every year of continuous cover, including the old insurer's if you ported");
        break;

      case "necessity":
        if (c.doctorAdvised === "yes") good("Your treating doctor advised admission. Ask the insurer which policy clause lets it overrule the treating doctor, and get a doctor's letter explaining why admission was needed.", "lokSabhaRejection", 2, "Admission was advised by the treating doctor (certificate enclosed). Please state the policy clause under which the treating doctor's advice has been overruled and the name and qualification of the doctor who reviewed the claim.");
        else bad("Without a doctor's written advice to admit, 'not medically necessary' rejections are hard to beat. Ask the hospital doctor for a letter now.", null, 1);
        if (c.dayCare === "yes") good("It was a day-care procedure. Day-care treatments are covered even without a 24-hour stay if your policy's day-care list includes them – check the list.", null, 1, "The treatment is a day-care procedure, which is payable without 24 hours' hospitalisation under the policy's day-care cover.");
        info("These cases turn on medical records, so outcomes vary. The Ombudsman hears both sides and is free.", "ombudsman");
        gather.push("Treating doctor's letter: why admission was needed and why it couldn't be done as OPD");
        gather.push("Discharge summary, investigation reports and indoor case papers");
        break;

      case "documents":
        good("IRDAI's 2024 master circulars say no claim shall be rejected for 'want of documents' – the insurer should ask only for documents directly related to the claim, not reject.", "noDocsRejection", 4, "Under IRDAI's 2024 master circulars, no claim shall be rejected for want of documents.");
        info("The same rule as reported when the circular came out.", "noDocs2");
        if (c.docsNow === "yes") good("You have the documents now – send them with your complaint and ask for the claim to be reopened.", null, 1, "The documents requested are enclosed. Please reopen and settle the claim.");
        gather.push("The documents the insurer says are missing, plus proof of when you sent earlier documents (email or courier receipt)");
        break;

      case "late":
        info("IRDAI has told insurers that a time limit for informing them should not stop genuine claims when the delay was unavoidable – and the insurer should check whether the claim would have been rejected even if reported on time.", "lateIrdai");
        if (c.lateReason === "yes") good("You had a genuine reason for the delay. The Supreme Court has held that a claim can't be rejected for delay if the delay is satisfactorily explained – explain it with dates in your complaint.", "lateSC", 4, "The delay in intimation was due to the medical emergency and is explained above. IRDAI has directed that genuine claims should not be rejected for delay due to unavoidable circumstances, and the Supreme Court has held that a claim cannot be rejected for delay where the delay is satisfactorily explained. The delay did not affect any fact relevant to the claim.");
        else if (c.lateReason === "no") bad("Without a reason for the delay, a late-intimation rejection is harder to fight. Argue that the delay didn't change the facts of the claim.", "lateIrdai", 1);
        gather.push("Proof of the admission and emergency dates, and when you first informed the insurer or TPA");
        break;

      case "roomrent":
        if (c.deductOnExcluded === "yes") good("Proportionate deduction was applied to medicines, consumables, implants, diagnostics or ICU charges. IRDAI doesn't allow that – those items must be paid in full (subject to other policy terms).", "proportionate", 5, "Proportionate deduction has been applied to pharmacy, consumables, implants, diagnostics and/or ICU charges. Under IRDAI's rules these are not 'associated medical expenses' and cannot be proportionately deducted. Please refund this amount.");
        else if (c.deductOnExcluded === "notsure") info("Ask the insurer for the item-wise deduction sheet. If medicines, consumables, implants, diagnostics or ICU charges were cut in proportion, that part is wrong.", "proportionate2");
        else info("If the deduction touched only room-linked charges (doctor fees, nursing etc.) and you chose a costlier room, the deduction itself is allowed.", "proportionate");
        if (c.eligibleRent && c.actualRent && c.actualRent > c.eligibleRent) info("Your eligible room rent is " + rupees(c.eligibleRent) + " a day against " + rupees(c.actualRent) + " actual, so room-linked charges can be paid at most at " + Math.round(c.eligibleRent / c.actualRent * 100) + "%. Everything outside 'associated medical expenses' should be paid without that cut.", "proportionate");
        gather.push("Final itemised hospital bill and the insurer's item-wise settlement / deduction letter");
        break;

      case "consumables":
        if (c.consumablesCover === "yes") good("Your policy (or an add-on) covers consumables, so these deductions shouldn't be there. Quote the add-on name in your complaint.", null, 4, "The policy includes cover for consumables / non-payable items, so these deductions are not permitted under the policy terms.");
        else if (c.consumablesCover === "no") bad("Without a consumables cover, items on IRDAI's standard non-payable list (gloves, masks, admission kits etc.) can be deducted. Check each item: medicines and implants are not 'consumables'.", null, 2);
        else info("Check your policy schedule for a 'consumables' or 'non-payable items' cover. If you have one, these deductions are wrong.", null);
        gather.push("Item-wise deduction list and your policy schedule (to see if a consumables add-on is listed)");
        break;

      case "cashless":
        info("A cashless denial is not a claim rejection. You can pay the hospital and file a reimbursement claim on the same policy.", "cashless");
        info("IRDAI requires a cashless decision within 1 hour of the request and final discharge approval within 3 hours; extra hospital charges from delays beyond that are the insurer's cost.", "cashless");
        if (c.paidSelf === "yes") good("You paid yourself, so file (or follow up) the reimbursement claim within the time your policy allows, and ask for the denial reason in writing.", null, 2, "Cashless authorisation was denied and the hospital bill was paid by us. Please process the reimbursement claim and state the reason for the cashless denial in writing.");
        gather.push("Cashless denial message/letter, final bill, payment receipts, discharge summary, all reports");
        break;

      case "delay":
        if (c.daysSinceDocs !== null && c.daysSinceDocs > 30) good("It's been " + c.daysSinceDocs + " days since you gave the last document. Insurers must decide within 30 days, and owe interest at bank rate + 2% for any delay.", "rajyaSabhaInterest", 4, "The last document was submitted " + c.daysSinceDocs + " days ago. IRDAI requires a decision within 30 days of the last document and interest at bank rate + 2% for any delay.");
        else if (c.daysSinceDocs !== null) info("It's been " + c.daysSinceDocs + " days since the last document. The insurer has up to 30 days; after that interest at bank rate + 2% starts.", "thirtyDays");
        else info("Insurers must decide within 30 days of the last document, and pay interest at bank rate + 2% for delays. Enter the date you sent the last document to see where you stand.", "rajyaSabhaInterest");
        gather.push("Proof of the date you submitted the last document (email, courier receipt, TPA acknowledgement)");
        break;

      case "fraud":
        if (m !== null && m >= 60) good("After 60 continuous months, the insurer can contest the claim only for fraud it can prove. Ask for the evidence in writing.", "moratorium2", 4, "The insured has had " + m + " months of continuous cover. After 60 months the claim can be contested only on grounds of established fraud. Please provide the evidence of fraud relied on.");
        else info("Within the first 60 months the insurer can also act on non-disclosure. It must still give its reasons and evidence in writing.", "moratorium2");
        gather.push("All bills and reports in original, payment proofs, and any investigator's report the insurer relied on (ask for it)");
        break;

      default:
        info("Exclusions only apply if they're written in your policy. Ask the insurer to quote the exact exclusion and show why it applies to this treatment.", "lokSabhaRejection");
        gather.push("Your full policy wording (not just the schedule) – look up the exclusion number quoted in the letter");
    }

    if (c.reason !== "cashless" && c.reason !== "delay") {
      if (c.clause !== "yes") good("The letter doesn't quote a specific policy clause. A rejection must be explained with reference to the specific terms of the policy and approved by the insurer's claims review committee – ask for both.", "lokSabhaRejection", 2, "Your letter does not cite the specific policy clause relied on. A repudiation must give detailed reasons with reference to the specific terms and conditions of the policy, and requires the approval of the insurer's Product Management Committee / Claims Review Committee.");
      else info("The letter quotes a clause. Read that clause in your policy wording: arguments that it doesn't fit your treatment are the strongest you have.", null);
    }

    if (c.claimed && c.claimed > 5000000) notes.push("Your claim is above ₹50 lakh, which is the Ombudsman's limit. Your route after the insurer is the consumer commission (e-Jagriti)." + src("ejagriti"));
    if (c.decided) {
      var since = Math.floor((c.today - c.decided) / DAY);
      if (since > 300) notes.push("The rejection was " + since + " days ago. The Ombudsman's one-year limit runs from the insurer's rejection of your <em>complaint</em> (or one month after a complaint goes unanswered) – send your written complaint to the insurer now so the clock is clear." + src("ombudsman"));
    }

    gather.unshift("Rejection letter, policy schedule + full wording, claim form copy");
    var level = score >= 4 ? "strong" : score >= 1 ? "fair" : "uphill";
    if (c.reason === "cashless") level = "fair";
    return { level: level, pts: pts, gather: gather, notes: notes };
  }

  /* ---------- letters ---------- */
  function letters(c, ev) {
    var today = fmt(c.today), ins = c.insurer || "[Insurer name]";
    var who = c.name || "[Your name]", pol = c.policy || "[Policy number]", clm = c.claim || "[Claim number]";
    var pat = c.patient || "[Patient name]", hosp = c.hospital || "[Hospital name]";
    var adm = c.admission ? fmt(c.admission) : "[Admission date]";
    var dec = c.decided ? fmt(c.decided) : "[Date of rejection letter]";
    var amt = c.claimed ? rupees(c.claimed) : "[Amount claimed]";
    var paid = c.paid ? rupees(c.paid) : null;
    var gl = ev.pts.filter(function (p) { return p.l; }), grounds = gl.map(function (p, i) { return (i + 1) + ". " + p.l; }).join("\n");
    var what = c.situation === "partial" ? "partial settlement (" + (paid || "[amount paid]") + " paid against " + amt + " claimed)"
      : c.situation === "pending" ? "delay in deciding the claim" : c.situation === "cashless" ? "denial of cashless authorisation" : "rejection of the claim";

    var g = [
      "Date: " + today, "",
      "To,", "The Grievance Redressal Officer", ins, "(email: [grievance email from your policy or rejection letter])", "",
      "Subject: Grievance against " + what + " – Policy No. " + pol + ", Claim No. " + clm, "",
      "Dear Sir/Madam,", "",
      "I am writing about the claim for " + pat + ", admitted to " + hosp + " on " + adm + ", for " + amt + ". By your letter dated " + dec + " you communicated the " + what + (c.reasonName ? ", citing: " + c.reasonName : "") + ".", "",
      "I request a review for the following reasons:", grounds || "1. [Your reasons]", "",
      "I request that you:",
      "a) reconsider and settle the claim in full, with interest at bank rate + 2% for the delay as required by IRDAI;",
      "b) if you maintain the decision, give me in writing the exact policy clause relied on, the evidence for it, and a copy of the approval of your Claims Review Committee.", "",
      "Please reply within 14 days. If the matter is not resolved, I will escalate it to IRDAI's Bima Bharosa portal and the Insurance Ombudsman.", "",
      "Enclosures: rejection letter, policy schedule, " + ev.gather.slice(1).map(function (x) { return x.split(" (")[0].split(":")[0].replace(/^your /i, "").toLowerCase(); }).join("; "), "",
      "Yours faithfully,", who, c.address || "[Address]", c.contact || "[Phone / email]"
    ].join("\n");

    var b = [
      "Policy No.: " + pol + " | Claim No.: " + clm + " | Insurer: " + ins,
      "Complaint: " + what.charAt(0).toUpperCase() + what.slice(1) + " for hospitalisation of " + pat + " at " + hosp + " from " + adm + ". Amount claimed " + amt + (paid ? ", paid " + paid : "") + ".",
      "Insurer's reason (" + dec + "): " + (c.reasonName || "[reason]") + ".",
      "My grounds: " + (gl.map(function (p) { return p.l; }).join(" ") || "[your reasons]"),
      "I complained to the insurer's grievance officer on [date] and [have not received a reply within 14 days / am not satisfied with the reply dated ___].",
      "Relief sought: settlement of the claim in full with interest for the delay."
    ].join("\n\n");

    var o = [
      "FORM OF COMPLAINT TO THE INSURANCE OMBUDSMAN", "(follows the Council for Insurance Ombudsmen specimen form – file online at cioins.co.in)", "",
      "1. Name and address of complainant: " + who + ", " + (c.address || "[Address]"),
      "2. Contact: " + (c.contact || "[Phone / email]"),
      "3. Name of insured / patient: " + pat,
      "4. Insurance company: " + ins,
      "5. Policy number: " + pol + "    Type: Health insurance",
      "6. Claim number: " + clm + "    Amount claimed: " + amt + (paid ? "    Amount paid: " + paid : ""),
      "7. Nature of complaint: " + what.charAt(0).toUpperCase() + what.slice(1) + " – insurer's reason: " + (c.reasonName || "[reason]"),
      "8. Date of insurer's decision: " + dec,
      "9. a) The complaint was lodged with the insurance company on [date] (copy enclosed) and the company has rejected it / not replied even after a month / replied on [date] but the reply is not acceptable to me.",
      "   b) The period of one year has not elapsed from the date of the insurer's rejection or final reply.",
      "   c) The matter is not pending before, and has not been decided by, any court, consumer forum or arbitrator.",
      "10. Facts and grounds:", grounds || "[Your grounds]",
      "11. Relief sought: " + amt + " (less amount already paid) with interest at bank rate + 2% for the delay.", "",
      "Declaration: The information given above is true to the best of my knowledge.", "",
      "Date: " + today + "        Signature: " + who
    ].join("\n");
    return { grievance: g, bima: b, ombudsman: o };
  }

  /* ---------- timeline + calendar ---------- */
  function timeline(c) {
    var t = c.today;
    return [
      { d: t, t: "Send the grievance letter to the insurer's grievance officer (email is fine – keep the sent copy)." },
      { d: addDays(t, 14), t: "No reply or a bad reply? File on Bima Bharosa (bimabharosa.irdai.gov.in, toll-free 155255) with the same text." },
      { d: addDays(t, 31), t: "One month after your complaint with no reply – you can now go to the Insurance Ombudsman (free, up to ₹50 lakh)." },
      { d: addDays(t, 330), t: "Last safe month: the Ombudsman must get your complaint within one year of the insurer's rejection of your complaint (or one year after the one-month reply window)." }
    ];
  }
  function ics(c) {
    var p = function (d) { return d.toISOString().slice(0, 10).replace(/-/g, ""); };
    var ev = timeline(c).slice(1).map(function (x, i) {
      return ["BEGIN:VEVENT", "UID:cs-" + Date.now() + "-" + i + "@claimshield", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
        "DTSTART;VALUE=DATE:" + p(x.d), "DTEND;VALUE=DATE:" + p(addDays(x.d, 1)), "SUMMARY:ClaimShield: claim " + (c.claim || "") + " – next step",
        "DESCRIPTION:" + x.t.replace(/[,;]/g, " "), "END:VEVENT"].join("\r\n");
    });
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ClaimShield//EN"].concat(ev).concat(["END:VCALENDAR"]).join("\r\n");
  }
  function download(name, text, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain" }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- run ---------- */
  function collect() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var first = parseDate("firstDate"), adm = parseDate("admDate"), dec = parseDate("decDate"), last = parseDate("lastDocDate");
    var k = $("reason").value || "other";
    return {
      today: today, situation: radio("situation") || "rejected", insurer: val("insurer"), reason: k, reasonName: R[k] ? R[k].name : "",
      months: first ? monthsBetween(first, adm || today) : null, admission: adm, decided: dec,
      daysSinceDocs: last ? Math.floor((today - last) / DAY) : null,
      claimed: num("amtClaimed"), paid: num("amtPaid"), clause: radio("clause"),
      pedDisclosed: radio("pedDisclosed"), pedWhen: radio("pedWhen"), pedMonths: num("pedMonths"),
      waitMonths: num("waitMonths"), ported: radio("ported"),
      doctorAdvised: radio("doctorAdvised"), dayCare: radio("dayCare"),
      docsNow: radio("docsNow"), lateReason: radio("lateReason"),
      deductOnExcluded: radio("deductOnExcluded"), eligibleRent: num("eligibleRent"), actualRent: num("actualRent"),
      consumablesCover: radio("consumablesCover"), paidSelf: radio("paidSelf"),
      name: val("yName"), address: val("yAddress"), contact: val("yContact"), policy: val("policyNo"), claim: val("claimNo"),
      patient: val("patient"), hospital: val("hospital")
    };
  }

  var LABEL = { strong: ["Strong case", "The rules are on your side. Send the letter below – most people never do."],
    fair: ["Worth fighting", "You have real arguments. The outcome will depend on your documents, so gather them first."],
    uphill: ["Uphill", "The rules lean towards the insurer here. You can still ask for the clause and evidence – it costs nothing and sometimes changes the answer."] };

  function run() {
    var c = collect();
    if (!c.reason) { $("reason").focus(); return; }
    var ev = evaluate(c), L = letters(c, ev), tl = timeline(c);
    var h = '<div class="verdict v-' + ev.level + '"><div class="vt">' + LABEL[ev.level][0] + '</div><p>' + LABEL[ev.level][1] + '</p></div>';
    h += '<h3>Why</h3><ul class="pts">' + ev.pts.map(function (p) { return '<li class="' + (p.ok === true ? "ok" : p.ok === false ? "no" : "info") + '">' + p.t + (p.s ? src(p.s) : "") + "</li>"; }).join("") + "</ul>";
    if (ev.notes.length) h += '<div class="warn">' + ev.notes.join("<br><br>") + "</div>";
    h += "<h3>Gather these</h3><ul class=\"check\">" + ev.gather.map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul>";
    h += '<h3>Your deadlines</h3><ol class="tl">' + tl.map(function (x) { return "<li><b>" + fmt(x.d) + "</b> – " + x.t + "</li>"; }).join("") + "</ol>";
    h += '<p><button class="btn ghost" id="icsBtn" type="button">Add these reminders to my calendar</button></p>';
    h += '<h3>Your letters</h3><p class="muted">Edit anything in square brackets. Nothing here leaves your device.</p>';
    h += '<div class="tabs" role="tablist"><button type="button" class="tab on" data-t="grievance">1. To the insurer</button><button type="button" class="tab" data-t="bima">2. Bima Bharosa</button><button type="button" class="tab" data-t="ombudsman">3. Ombudsman</button></div>';
    h += '<textarea id="letterOut" rows="18" spellcheck="true"></textarea>';
    h += '<div class="row"><button class="btn" type="button" id="copyBtn">Copy</button><button class="btn ghost" type="button" id="dlBtn">Download .txt</button><button class="btn ghost" type="button" id="printBtn">Print / save PDF</button></div>';
    h += '<p class="muted small">Where to send: (1) the grievance email on your policy or rejection letter; (2) <a href="https://bimabharosa.irdai.gov.in/" target="_blank" rel="noopener">bimabharosa.irdai.gov.in</a> or complaints@irdai.gov.in;' + src("bimaBharosa") + ' (3) <a href="https://www.cioins.co.in/" target="_blank" rel="noopener">cioins.co.in</a>' + src("ombudsman") + "</p>";
    $("result").innerHTML = h; $("result").hidden = false; $("outcome").hidden = false;

    var cur = "grievance", out = $("letterOut"); out.value = L.grievance;
    var drafts = { grievance: L.grievance, bima: L.bima, ombudsman: L.ombudsman };
    document.querySelectorAll(".tab").forEach(function (b) {
      b.addEventListener("click", function () {
        drafts[cur] = out.value; cur = b.getAttribute("data-t"); out.value = drafts[cur];
        document.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("on", x === b); });
      });
    });
    $("copyBtn").onclick = function () { out.select(); try { navigator.clipboard.writeText(out.value); } catch (e) { document.execCommand("copy"); } $("copyBtn").textContent = "Copied"; setTimeout(function () { $("copyBtn").textContent = "Copy"; }, 1500); };
    $("dlBtn").onclick = function () { download("claimshield-" + cur + ".txt", out.value); };
    $("printBtn").onclick = function () { var w = window.open("", "_blank"); if (!w) return; w.document.write("<pre style='white-space:pre-wrap;font:14px/1.5 Georgia,serif;max-width:700px;margin:40px auto'>" + esc(out.value) + "</pre>"); w.document.close(); w.print(); };
    $("icsBtn").onclick = function () { download("claimshield-reminders.ics", ics(c), "text/calendar"); track("cs-reminders"); };

    save(c, ev.level);
    track("cs-check/" + c.reason + "/" + ev.level);
    $("result").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- save on device + outcome ---------- */
  var KEY = "claimshield-case";
  function save(c, level) {
    try {
      var keep = {}; document.querySelectorAll("#checker input, #checker select, #checker textarea").forEach(function (e) {
        if (!e.id || e.type === "file" || e.id === "letterText") return;
        if (e.type === "radio") { if (e.checked) keep["r:" + e.name] = e.value; } else keep[e.id] = e.value;
      });
      localStorage.setItem(KEY, JSON.stringify({ v: keep, level: level, reason: c.reason, insurer: c.insurer, saved: Date.now() }));
    } catch (e) {}
  }
  function restore() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || "null"); if (!d || new URLSearchParams(location.search).get("reason")) return;
      Object.keys(d.v).forEach(function (k) { if (k.indexOf("r:") === 0) setRadio(k.slice(2), d.v[k]); else if ($(k)) $(k).value = d.v[k]; });
      $("resumeNote").hidden = false; $("outcome").hidden = false;
    } catch (e) {}
  }
  function slug(s) { return String(s || "other").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function sendOutcome() {
    var stage = val("oStage"), res = val("oResult");
    if (!stage || !res) { $("oNote").textContent = "Pick both options first."; return; }
    var c = collect();
    track("cs-outcome/" + slug(c.insurer) + "/" + c.reason + "/" + stage + "/" + res);
    $("oNote").textContent = "Thank you. Only these four words were counted – insurer, reason, stage and result – with no name, number or document. Once enough people report, the results appear on the Outcomes page.";
    $("outcomeBtn").disabled = true;
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
