/* AtkaPaisa – Forgotten Money Finder. One question per screen, then a personal plan:
   where to search, what to bring, how to claim, the rule that protects you, and ready letters.
   Runs only in this browser – nothing typed here is sent anywhere. */
(function () {
  "use strict";
  var S = (window.CS && CS.SOURCES) || {};
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var OFFICIAL = /(\.gov\.in|\.nic\.in|rbi\.org\.in)$/;
  function src(k) {
    var s = S[k]; if (!s) return "";
    var off = OFFICIAL.test(new URL(s.u).hostname);
    return ' <a class="src ' + (off ? "off" : "news") + '" href="' + s.u + '" target="_blank" rel="noopener" title="' + esc(s.t) + '">' + (off ? "official source" : "source (news)") + "</a>";
  }
  function track(p) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: p, title: p, event: true }); } catch (e) {} }
  var fmt = function (d) { return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); };
  var addDays = function (d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; };
  var VP = "https://visaphotobooth.com/";
  /* the right free VisaPhotoBooth tool for a document the claim needs (files stay on the phone) */
  function tool(n) {
    if (/passport-size photo/i.test(n)) return ["passport-size-photo/", "Make it free"];
    if (/death certificate|passbook|receipt|bond|certificates|salary slips|statement/i.test(n)) return ["photos-to-pdf/", "Photos → one PDF"];
    if (/kyc|pan|aadhaar|id and address/i.test(n)) return ["watermark-id-copy/", "Safe ID copy (watermarked)"];
    if (/cheque|bank proof|bank details/i.test(n)) return ["redact-document/", "Hide extra numbers"];
    return null;
  }
  function needLi(n) { var t = tool(n); return "<li>" + esc(n) + (t ? ' <a class="item-tool vpb" href="' + VP + t[0] + '" target="_blank" rel="noopener" data-h="' + t[0] + '">' + t[1] + " →</a>" : "") + "</li>"; }
  var A = function (u, t, cls) { return '<a class="' + (cls || "btn ghost go") + '" href="' + u + '" target="_blank" rel="noopener">' + t + " →</a>"; };

  var ASSETS = ["bank", "insurance", "mf", "shares", "pf", "locker"];
  var LABEL = { bank: "Bank account / fixed deposit", insurance: "Life insurance / LIC policy", mf: "Mutual funds", shares: "Shares and dividends", pf: "PF from an old job", locker: "Bank locker" };

  /* ---------- answers ---------- */
  function answers() {
    var who = (document.querySelector('input[name="mfWho"]:checked') || {}).value || "";
    var picked = Array.prototype.map.call(document.querySelectorAll('input[name="mfAsset"]:checked'), function (i) { return i.value; });
    if (picked.indexOf("all") >= 0 || !picked.length) picked = ASSETS.slice();
    picked = picked.filter(function (a) { return a !== "all" && (a !== "locker" || who === "late"); });
    return {
      who: who, assets: picked, nominee: (document.querySelector('input[name="mfNom"]:checked') || {}).value || "",
      me: ($("mfMe") || {}).value || "", holder: ($("mfHolder") || {}).value || "", rel: ($("mfRel") || {}).value || "",
      contact: ($("mfContact") || {}).value || "", address: ($("mfAddr") || {}).value || "", today: new Date()
    };
  }

  /* ---------- the plan for each kind of money ---------- */
  function sign(a) { return ["", "Yours faithfully,", a.me || "[Your name]", a.address || "[Address]", a.contact || "[Phone / email]"].join("\n"); }
  function holderLine(a) {
    var h = a.holder || (a.who === "me" ? a.me : "") || "[Account holder's name]";
    return a.who === "late" ? "Name of the deceased: " + h + "   Date of death: [date]   My relationship: " + (a.rel || "[relationship]") + (a.nominee === "yes" ? " (nominee)" : "") : "Name of the holder: " + h;
  }
  function plan(k, a) {
    var late = a.who === "late", today = fmt(a.today);
    if (k === "bank") {
      var p = {
        icon: "🏦", title: "Old bank accounts and FDs",
        why: "Deposits untouched for 10 years move to RBI's DEA Fund – but there's no time limit to claim them." + src("yourMoney") + " That fund held ₹98,073 crore in Jan 2026." + src("deaTotal"),
        go: [["https://udgam.rbi.org.in/unclaimed-deposits/#/login", "Search on UDGAM (RBI)"]],
        steps: [
          "Register on <b>UDGAM</b> with a name and mobile number." + src("udgamFaq"),
          "Search with the account holder's <b>name</b>, the <b>bank(s)</b> and any one of: PAN, driving licence, voter ID, passport number or date of birth." + src("udgamFaq"),
          "If something shows up, note the <b>UDRN</b> (reference number) – the branch uses it to find and settle the account." + src("udgamFaq"),
          "UDGAM only searches; it doesn't pay. Take the UDRN, KYC and the bank's claim form to <b>any branch of that bank</b>." + src("udgamFaq"),
          "Not every bank is on UDGAM yet (30 banks covering about 90% of the money were, in Mar 2024). For other banks, write to the branch where the account was." + src("udgamFaq")
        ],
        need: late ? ["Death certificate", "Your ID and address proof (KYC)", "Bank's claim form", "Recent passport-size photo of the claimant, if the form asks for one", a.nominee === "yes" ? "Proof you are the nominee (passbook / FD receipt naming you), if you have it" : "Legal heir certificate, or the bank's declaration form signed by an independent person who knows the family (for smaller amounts)", "Old passbook, cheque book or FD receipt, if any"] : ["Your ID and address proof (KYC) and PAN", "Old passbook, cheque book or FD receipt, if any", "The UDRN from UDGAM"]
      };
      if (late) {
        p.rule = "RBI's 2025 directions: a bank must settle a deceased customer's claim within <b>15 calendar days</b> of getting all documents. If it's late, it pays interest at <b>Bank Rate + 4% a year</b> for the delay." + src("rbiDeceased2") + src("rbiDeceased") +
          (a.nominee === "yes" ? " With a nominee, the bank pays the nominee." : " Without a nominee, banks must use a simplified procedure up to a limit they set (at least ₹15 lakh) – a legal heir certificate or a declaration by a person known to the family is enough; above it, a succession certificate may be asked for." + src("rbiDeceased3"));
        p.letter = ["To the bank – claim for a deceased depositor", ["Date: " + today, "", "To,", "The Branch Manager", "[Bank name, branch]", "", "Subject: Claim for the deposits of a deceased customer – RBI (Settlement of Claims in respect of Deceased Customers of Banks) Directions, 2025", "", "Dear Sir/Madam,", "",
          holderLine(a), "Account / FD number (if known): [number]   UDGAM reference (UDRN), if found: [UDRN]", "",
          "I enclose the death certificate, my KYC documents and the claim form" + (a.nominee === "yes" ? " as nominee" : ", with the documents required under the simplified procedure") + ". Please settle the claim within 15 calendar days of receiving these documents, as the RBI directions require, and pay interest at Bank Rate + 4% per annum for any delay.", "",
          "Please give me an acknowledgement with the date you received the documents, and tell me in writing if anything else is needed.", sign(a)].join("\n")];
      } else {
        p.rule = "No time limit: you or your legal heirs can claim even after the money has gone to RBI's DEA Fund, with interest where it was payable." + src("yourMoney");
        p.letter = ["To the bank – claim an unclaimed deposit", ["Date: " + today, "", "To,", "The Branch Manager", "[Bank name, branch]", "", "Subject: Claim for unclaimed deposit / inoperative account – UDRN [number]", "", "Dear Sir/Madam,", "",
          holderLine(a), "UDGAM reference (UDRN): [UDRN]   Account / FD number (if known): [number]", "",
          "My search on RBI's UDGAM portal shows an unclaimed deposit in my name with your bank. I enclose my KYC documents. Please pay the amount with any interest due to my account [account number, IFSC], or reactivate the account, and confirm in writing.", sign(a)].join("\n")];
      }
      return p;
    }
    if (k === "insurance") return {
      icon: "🛡️", title: "Life insurance and LIC policies",
      why: "Maturity money, survival benefits or death claims that nobody collected. Insurers held ₹8,973.89 crore unclaimed in Feb 2026." + src("unclaimedStats"),
      go: [["https://bimabharosa.irdai.gov.in/", "Search via Bima Bharosa (IRDAI)"]],
      steps: [
        "Open <b>Bima Bharosa</b> – it links to every insurer's unclaimed-amount search. You can also search on the insurer's own website (look for \"Unclaimed amount\")." + src("yourMoney"),
        "Search with the policy number if you have it, or the policyholder's name, date of birth and PAN.",
        "Money is \"unclaimed\" 12 months after it fell due. After 10 years it moves to the Senior Citizens' Welfare Fund – and can still be claimed for <b>25 years</b> after that." + src("yourMoney"),
        "Claim directly with the insurer – there is no fee, and you don't need an agent or \"claim consultant\"." + src("yourMoney"),
        late ? "If the insurer delays or refuses a death claim, check it free in the AtkaPaisa <a href=\"/?type=life#check\">life insurance checker</a> (15-day settlement rule, Section 45)." : "If the insurer delays, write to its Grievance Officer, then Bima Bharosa."
      ],
      need: late ? ["Death certificate", "Policy bond or policy number (old premium receipts help)", "Claimant's KYC and bank details", a.nominee === "yes" ? "Proof you are the nominee" : "Legal heir certificate / succession documents if there's no nominee"] : ["Policy number or old premium receipts", "Your KYC, PAN and bank details (cancelled cheque)"],
      rule: "Insurers must show unclaimed amounts and pay them with the interest earned; after 10 years the money stays claimable from the Senior Citizens' Welfare Fund for 25 more years." + src("yourMoney"),
      letter: ["To the insurer – claim an unclaimed amount", ["Date: " + today, "", "To,", "The Grievance Redressal Officer", "[Insurer name]", "", "Subject: Request to pay unclaimed policy amount – Policy no. [number]", "", "Dear Sir/Madam,", "",
        holderLine(a), "Policy number: [number]   Date of birth of the policyholder: [date]", "",
        "Your unclaimed-amount search shows an amount payable under this policy" + (late ? ". I am claiming it as " + (a.nominee === "yes" ? "the nominee" : "legal heir") + " and enclose the death certificate and my KYC documents" : "") + ". Please pay it, with the interest earned on it, to the bank account below and confirm in writing.", "", "Bank account: [number], IFSC [code]", sign(a)].join("\n")]
    };
    if (k === "mf") return {
      icon: "📈", title: "Mutual funds",
      why: "Folios with no transaction for 10 years are treated as inactive even if units are still there. About ₹3,749 crore sat unclaimed in Feb 2026." + src("unclaimedStats") + src("yourMoney"),
      go: [["https://app.mfcentral.com/investor/signin", "Search on MITRA (MF Central)"]],
      steps: [
        "Use <b>MITRA</b> on MF Central (SEBI's tool) to trace inactive or unclaimed folios across fund houses." + src("yourMoney"),
        "Note the fund house (AMC) and folio number for each one found.",
        late ? "Ask the AMC or its registrar (CAMS / KFintech) for a <b>transmission</b> – moving the units to the nominee or legal heir." + src("yourMoney") : "Contact the AMC or its registrar (CAMS / KFintech) to update KYC and bank details, then redeem or keep the units." + src("yourMoney")
      ],
      need: late ? ["Death certificate", "Folio number(s)", "Claimant's KYC, PAN and bank proof", a.nominee === "yes" ? "Nominee proof" : "Legal heir / succession documents"] : ["PAN and KYC", "Folio number(s)", "Bank proof (cancelled cheque)"],
      rule: "Unclaimed redemptions and dividends are moved to designated unclaimed schemes – the money is held for you, not lost." + src("yourMoney"),
      letter: ["To the fund house – unclaimed folio", ["Date: " + today, "", "To,", "Investor Service Centre", "[AMC name] / [CAMS or KFintech]", "", "Subject: " + (late ? "Transmission of units" : "Unclaimed / inactive folio") + " – Folio no. [number]", "", "Dear Sir/Madam,", "",
        holderLine(a), "Folio number(s): [numbers]   PAN: [PAN]", "",
        late ? "Please transmit the units and any unclaimed redemption or dividend amounts in these folios to me as " + (a.nominee === "yes" ? "nominee" : "legal heir") + ". The death certificate and my KYC documents are enclosed." : "My MITRA search shows these folios as inactive / unclaimed. Please update my KYC and bank details (enclosed) and pay any unclaimed redemption or dividend amounts to my bank account.", sign(a)].join("\n")]
    };
    if (k === "shares") return {
      icon: "📜", title: "Shares and dividends (paper or demat)",
      why: "Dividends unclaimed for 7 years – and the shares behind them – are moved to the IEPF Authority. About ₹9,000 crore of dividends sit there." + src("yourMoney"),
      go: [["https://www.iepf.gov.in/content/iepf/global/master/Home/Home.html", "Search on IEPF"]],
      steps: [
        "Search on <b>IEPF</b> by PAN or name, or by company name with the folio / demat ID." + src("yourMoney"),
        "Write to the company's registrar or its Nodal Officer (IEPF) for an <b>Entitlement Letter</b> listing the shares and dividends due to you." + src("iepfSteps"),
        "File <b>Form IEPF-5</b> online with the entitlement letter." + src("iepfSteps"),
        "Send the signed IEPF-5 printout, its acknowledgement (SRN), the entitlement letter and documents to the company's Nodal Officer in an envelope marked \"Claim for refund from IEPF Authority\"." + src("iepfRefund"),
        "The company verifies it and IEPF transfers the shares / money to you electronically. There is no fee." + src("iepfRefund") + src("yourMoney")
      ],
      need: late ? ["Death certificate", "Share certificates or demat statement, if any", "Claimant's PAN, Aadhaar, demat account and bank proof", a.nominee === "yes" ? "Nominee proof" : "Succession / legal heir documents"] : ["Share certificates or the folio / demat ID", "PAN, Aadhaar and a demat account in your name", "Bank proof (cancelled cheque)"],
      rule: "You can claim back shares and dividends from IEPF at any time after they were transferred." + src("yourMoney"),
      letter: ["To the company – request for Entitlement Letter", ["Date: " + today, "", "To,", "The Nodal Officer (IEPF)", "[Company name], [registered office] / [Registrar name]", "", "Subject: Request for Entitlement Letter – claim for refund from IEPF Authority – Folio / DP-Client ID [number]", "", "Dear Sir/Madam,", "",
        holderLine(a), "Folio / DP ID–Client ID: [number]   Number of shares (if known): [number]", "",
        "The shares and/or dividends in this folio appear to have been transferred to the IEPF Authority. " + (late ? "I am the " + (a.nominee === "yes" ? "nominee" : "legal heir") + " of the shareholder. " : "") + "Please issue the Entitlement Letter listing the shares and dividends I can claim, so that I can file Form IEPF-5. My documents are enclosed.", sign(a)].join("\n")]
    };
    if (k === "pf") return {
      icon: "🧾", title: "PF from old jobs",
      why: "Accounts from past employers often sit unlinked. About 31.8 lakh inoperative accounts held over ₹10,900 crore in early 2026." + src("epfOldStats"),
      go: [["https://unifiedportal-mem.epfindia.gov.in/memberinterface/", "EPFO member portal"]],
      steps: [
        "Log in to the EPFO member portal with the UAN and check <b>Service History</b> – every employer should be listed." + src("epfOld"),
        "Missing employer or a pre-UAN account? Ask the old employer for the member ID, or use EPFO's Aadhaar-based <b>e-PRAAPTI</b> facility to trace and link it." + src("epfOld"),
        "Then <b>transfer</b> it to your current account, or <b>withdraw</b> with Form 19 (and 10C for pension) online or at an EPFO office." + src("epfOld2"),
        late ? "For a member who has died, the family claims PF, pension and insurance benefits through EPFO – ask the last employer's HR or the EPFO office for the death-claim forms." : "Claim rejected or stuck? Check it in the AtkaPaisa <a href=\"/?type=pf#check\">PF checker</a> (EPFO's settlement deadlines and penal interest)."
      ],
      need: late ? ["Death certificate", "Member's UAN or PF number (old salary slips show it)", "Family members' Aadhaar and bank details"] : ["UAN with Aadhaar linked", "Old salary slips or appointment letters showing the PF number", "Bank account in your name with IFSC"],
      rule: "Your PF stays yours however old it is – and settlement delays by EPFO can be escalated on EPFiGMS." + src("epfOld2")
    };
    if (k === "locker") return {
      icon: "🔐", title: "Bank locker",
      why: "Lockers and items kept in safe custody are covered by the same RBI directions as deposits.",
      go: [],
      steps: [
        "Ask the branch in writing for access to the locker as " + (a.nominee === "yes" ? "nominee" : "legal heir") + ", with the death certificate and your KYC.",
        "The bank must process it and fix a date for the inventory of the contents within <b>15 calendar days</b> of getting the documents." + src("rbiDeceased2"),
        "If the bank is late, it must pay <b>₹5,000 for each day</b> of delay." + src("rbiDeceased2") + src("rbiDeceased")
      ],
      need: ["Death certificate", "Locker key and locker number, if available", "Your KYC", "Recent passport-size photo, if the bank's form asks for one", a.nominee === "yes" ? "Nominee proof" : "Legal heir documents (the bank's form)"],
      rule: "15 days to act on a locker claim; ₹5,000 per day for delay." + src("rbiDeceased2"),
      letter: ["To the bank – locker access for a deceased hirer", ["Date: " + today, "", "To,", "The Branch Manager", "[Bank name, branch]", "", "Subject: Claim for access to locker no. [number] of a deceased customer", "", "Dear Sir/Madam,", "",
        holderLine(a), "Locker number: [number]", "",
        "I enclose the death certificate and my KYC documents. Under the RBI (Settlement of Claims in respect of Deceased Customers of Banks) Directions, 2025, please process this claim and fix a date for the inventory within 15 calendar days of receiving these documents. The directions provide compensation of ₹5,000 per day for delay.", sign(a)].join("\n")]
    };
    return null;
  }

  /* ---------- render ---------- */
  var current = null;
  function render() {
    var a = answers(); current = a;
    var plans = a.assets.map(function (k) { var p = plan(k, a); if (p) p.k = k; return p; }).filter(Boolean);
    var letters = plans.filter(function (p) { return p.letter; }).map(function (p) { return p.letter; });
    var h = '<div class="verdict v-strong"><div class="vt">Your money-hunt plan</div><p>' + plans.length + " place" + (plans.length === 1 ? "" : "s") + " to check" + (a.who === "late" ? " for " + esc(a.holder || "your family member") : a.who === "living" ? " for " + esc(a.holder || "your relative") + " (they claim it themselves – you can help)" : "") + ". Searching is free and takes a few minutes each.</p></div>";
    h += '<div class="mf-sum">' + plans.map(function (p) { return "<span>" + p.icon + " " + esc(p.title) + "</span>"; }).join("") + "</div>";
    if (a.who === "late" && a.nominee === "other") h += '<div class="warn">Someone else in the family is the nominee, so <b>they</b> make the claim – banks and insurers pay the nominee. Share this plan with them; the letters below can be signed in their name.</div>';
    if (a.who === "late") h += '<div class="note">Gather these first – almost every claim asks for them: <b>death certificate</b> (several copies), <b>your ID and address proof</b>, <b>PAN</b>, a <b>cancelled cheque</b> of your bank account, and – if you aren\'t the nominee – a <b>legal heir certificate</b> from the local revenue office.</div>';
    plans.forEach(function (p) {
      h += '<section class="mf-plan" id="mf-' + p.k + '"><h3>' + p.icon + " " + esc(p.title) + '</h3><p class="why">' + p.why + "</p>" +
        (p.go.length ? p.go.map(function (g) { return A(g[0], g[1], "btn go"); }).join("") : "") +
        "<h4>Steps</h4><ol>" + p.steps.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ol>" +
        "<h4>Keep ready</h4><ul class=\"check\">" + p.need.map(needLi).join("") + "</ul>" +
        (p.rule ? '<p class="small"><b>The rule on your side:</b> ' + p.rule + "</p>" : "") + "</section>";
    });
    h += '<div class="helpers"><b>Get your claim papers ready</b> <span class="muted small">– free tools on VisaPhotoBooth, files stay on your phone</span><div class="hl-row">' +
      [["passport-size-photo/", "🧑", "Passport-size photo for claim forms"], ["watermark-id-copy/", "🪪", "Safe copy of Aadhaar / PAN"], ["photos-to-pdf/", "📷", "Certificates & passbooks → one PDF"], ["sign-pdf/", "✍️", "Sign a letter or form"]]
      .map(function (x) { return '<a class="hl-btn vpb" href="' + VP + x[0] + '" target="_blank" rel="noopener" data-h="' + x[0] + '"><span>' + x[1] + "</span>" + x[2] + "</a>"; }).join("") + "</div></div>";
    h += '<div class="note small">Also worth a look: post office savings (ask at the post office where the account was kept), unpaid <a href="/?type=job#check">final salary or gratuity</a> from an old employer, and money stuck in <a href="/?type=pay#check">failed UPI payments</a>.</div>';
    if (letters.length) {
      h += '<h3>Your letters</h3><p class="muted">Edit anything in square brackets. Nothing here leaves your device.</p><div class="tabs" role="tablist">' + letters.map(function (l, i) { return '<button type="button" class="tab' + (i ? "" : " on") + '" data-t="' + i + '">' + (i + 1) + ". " + esc(l[0].replace(/^To the /, "")) + "</button>"; }).join("") + "</div>" +
        '<textarea id="mfLetter" rows="16" spellcheck="true" aria-label="Letter text – edit before sending"></textarea>' +
        '<div class="row"><button class="btn" type="button" id="mfShare">Share / send</button><button class="btn ghost" type="button" id="mfCopy">Copy</button></div>';
    }
    h += '<div class="pack"><div><b>📦 Your money-hunt pack</b><p class="small">Every place to search, what to bring, a tick-list and the letters – one printable page. Keep it with the papers.</p></div><button class="btn" type="button" id="mfPack">Get my pack</button></div>';
    h += '<div class="savecase"><button class="btn ghost" id="mfSave" type="button">📌 Save to My cases</button> <button class="btn ghost" id="mfIcs" type="button">⏰ Remind me to follow up</button> <span class="muted small" id="mfSaveNote">Saved only on this phone.</span></div>';
    $("mfResult").innerHTML = h; $("mfResult").hidden = false;
    var cur = 0, out = $("mfLetter"), drafts = letters.map(function (l) { return l[1]; });
    if (out) {
      out.value = drafts[0];
      document.querySelectorAll("#mfResult .tab").forEach(function (b) {
        b.addEventListener("click", function () { drafts[cur] = out.value; cur = +b.getAttribute("data-t"); out.value = drafts[cur]; document.querySelectorAll("#mfResult .tab").forEach(function (x) { x.classList.toggle("on", x === b); }); });
      });
      $("mfCopy").onclick = function () { out.select(); try { navigator.clipboard.writeText(out.value); } catch (e) { document.execCommand("copy"); } $("mfCopy").textContent = "Copied"; setTimeout(function () { $("mfCopy").textContent = "Copy"; }, 1500); };
      $("mfShare").onclick = function () { var t = out.value; if (navigator.share) navigator.share({ title: letters[cur][0], text: t }).catch(function () {}); else location.href = "mailto:?subject=" + encodeURIComponent(letters[cur][0]) + "&body=" + encodeURIComponent(t.slice(0, 1800)); track("mf-share"); };
    }
    $("mfPack").onclick = function () { if (out) drafts[cur] = out.value; if (pack(a, plans, letters.map(function (l, i) { return [l[0], drafts[i]]; }))) track("mf-pack"); };
    $("mfSave").onclick = function () { $("mfSaveNote").textContent = saveCase(a, plans) ? "Saved to My cases on this phone." : "Couldn't save (private browsing may block it)."; track("mf-save"); };
    $("mfIcs").onclick = function () { download("forgotten-money-follow-up.ics", ics(a)); track("mf-ics"); };
    document.querySelectorAll("#mfResult .vpb").forEach(function (l) { l.addEventListener("click", function () { track("mf-to-vpb/" + l.getAttribute("data-h").replace(/\//g, "")); }); });
    document.querySelectorAll("#mfResult .go").forEach(function (l) { l.addEventListener("click", function () { track("mf-go/" + l.closest(".mf-plan").id); }); });
    track("mf-plan/" + a.who + "/" + a.assets.join("-"));
    $("mfResult").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function timeline(a) {
    var t = new Date(a.today.getTime()); t.setHours(0, 0, 0, 0);
    var tl = [{ d: t, t: "Search each portal in your plan and note every reference number (UDRN, policy, folio, SRN)." }];
    if (a.who === "late") tl.push({ d: addDays(t, 15), t: "15 days after giving the bank all documents: the claim should be settled. If not, ask for interest at Bank Rate + 4% (and ₹5,000/day for a locker), then complain to the bank's grievance officer." });
    tl.push({ d: addDays(t, 30), t: "Follow up any claim with no reply. Banks: after 30 days with no answer you can go to the RBI Ombudsman (cms.rbi.org.in). Insurers: Bima Bharosa." });
    return tl;
  }
  function saveCase(a, plans) {
    try {
      var KEY = "atkapaisa-cases", list = JSON.parse(localStorage.getItem(KEY) || "[]"); if (!Array.isArray(list)) list = [];
      var now = Date.now(), who = a.holder || (a.who === "me" ? "My own money" : "Family member");
      var iso = function (d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
      var rec = { id: "m" + now.toString(36), created: now, updated: now, type: "money", reason: "money", title: "Forgotten money: " + plans.map(function (p) { return p.title.split(" ")[0]; }).join(", "), who: who, level: "fair", status: "notsent", tl: timeline(a).map(function (x) { return { d: iso(x.d), t: x.t }; }) };
      var same = list.filter(function (x) { return x.type === "money" && x.who === who; })[0];
      if (same) { rec.id = same.id; rec.created = same.created; rec.status = same.status; rec.note = same.note; list = list.map(function (x) { return x.id === same.id ? rec : x; }); } else list.unshift(rec);
      localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50))); return true;
    } catch (e) { return false; }
  }
  function ics(a) {
    var stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    var p = function (d) { return d.getFullYear() + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2); };
    var ev = timeline(a).slice(1).map(function (x, i) {
      return ["BEGIN:VEVENT", "UID:mf-" + Date.now() + "-" + i + "@atkapaisa.com", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + p(x.d), "DTEND;VALUE=DATE:" + p(addDays(x.d, 1)),
        "SUMMARY:AtkaPaisa: follow up forgotten money claims", "DESCRIPTION:" + x.t.replace(/([,;])/g, "\\$1") + "\\nhttps://atkapaisa.com/forgotten-money/", "END:VEVENT"].join("\r\n");
    });
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AtkaPaisa//Forgotten money//EN"].concat(ev, ["END:VCALENDAR"]).join("\r\n");
  }
  function download(name, text) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function strip(h) { var d = document.createElement("div"); d.innerHTML = h; return (d.textContent || "").replace(/\s*(official source|source \(news\))/g, "").replace(/\s+/g, " ").trim(); }
  function pack(a, plans, letters) {
    var w = window.open("", "_blank"); if (!w) return false;
    var css = "body{font:14px/1.5 Georgia,serif;max-width:760px;margin:28px auto;padding:0 18px;color:#111}h1{font-size:22px;margin:0}h2{font-size:17px;margin:22px 0 4px;border-bottom:1px solid #999}h3{font-size:14px;margin:10px 0 2px}pre{white-space:pre-wrap;font:13px/1.5 Georgia,serif;border:1px solid #bbb;padding:12px;break-inside:auto}ul{list-style:none;padding-left:4px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:6px;height:22px;text-align:left}.m{color:#555;font-size:12px}@media print{.np{display:none}}";
    var h = "<!doctype html><html><head><meta charset='utf-8'><title>AtkaPaisa – forgotten money pack</title><style>" + css + "</style></head><body><p class='np'><button onclick='window.print()' style='font-size:16px;padding:8px 16px'>Print / Save as PDF</button></p>" +
      "<h1>Forgotten money: search and claim pack</h1><p class='m'>" + esc(a.holder ? "For: " + a.holder + " · " : "") + "Made on " + esc(fmt(a.today)) + " with AtkaPaisa (atkapaisa.com/forgotten-money/) – free; nothing was uploaded.</p>";
    plans.forEach(function (p, i) {
      h += "<h2>" + (i + 1) + ". " + esc(p.title) + "</h2>" + (p.go.length ? "<p>Search here: <b>" + esc(p.go[0][0]) + "</b></p>" : "") +
        "<h3>Steps</h3><ul>" + p.steps.map(function (s) { return "<li>☐ " + esc(strip(s)) + "</li>"; }).join("") + "</ul>" +
        "<h3>Keep ready</h3><ul>" + p.need.map(function (n) { return "<li>☐ " + esc(n) + "</li>"; }).join("") + "</ul>" + (p.rule ? "<p><b>Rule:</b> " + esc(strip(p.rule)) + "</p>" : "") +
        "<table><tr><th>Found? (amount)</th><th>Reference no. (UDRN / policy / folio / SRN)</th><th>Claim sent on</th><th>Paid on</th></tr><tr><td></td><td></td><td></td><td></td></tr></table>";
    });
    letters.forEach(function (l) { h += "<h2>Letter: " + esc(l[0]) + "</h2><pre>" + esc(l[1]) + "</pre>"; });
    h += "<p class='m'>Free tools for clean copies (files stay on your phone): visaphotobooth.com/passport-size-photo/, /watermark-id-copy/, /photos-to-pdf/, /sign-pdf/.</p><p class='m'>Sources and the latest version of this plan: atkapaisa.com/forgotten-money/. AtkaPaisa is a free self-help tool, not a law firm or claims agent – you never need to pay anyone a share of your money to claim it.</p></body></html>";
    w.document.write(h); w.document.close(); return true;
  }

  /* ---------- one question per screen ---------- */
  function steps() { return Array.prototype.filter.call(document.querySelectorAll("#finder .mf-step"), function (s) { return !(s.hasAttribute("data-late") && answers().who !== "late"); }); }
  var at = 0;
  function show(i) {
    var L = steps(); at = Math.max(0, Math.min(i, L.length - 1));
    document.querySelectorAll("#finder .mf-step").forEach(function (s) { s.classList.toggle("on", s === L[at]); });
    $("mfCount").textContent = "Step " + (at + 1) + " of " + L.length;
    $("mfFill").style.width = Math.round((at + 1) / L.length * 100) + "%";
    $("mfBack").hidden = at === 0;
    $("mfNext").textContent = at === L.length - 1 ? "Show my plan ›" : (L[at].hasAttribute("data-optional") ? "Skip ›" : "Next ›");
    $("mfMsg").textContent = "";
  }
  function next() {
    var L = steps(), s = L[at];
    if (s.querySelector('input[name="mfWho"]') && !document.querySelector('input[name="mfWho"]:checked')) { $("mfMsg").textContent = "Pick one to continue."; return; }
    if (s.querySelector('input[name="mfAsset"]') && !document.querySelector('input[name="mfAsset"]:checked')) { $("mfMsg").textContent = "Tick at least one – or \"Not sure – show me everything\"."; return; }
    if (at === L.length - 1) { render(); return; }
    show(at + 1);
  }
  function init() {
    if (!$("finder")) return;
    $("mfNext").addEventListener("click", next);
    $("mfBack").addEventListener("click", function () { show(at - 1); });
    var tm = null;
    document.querySelectorAll('#finder input[type="radio"]').forEach(function (r) { r.addEventListener("change", function () { clearTimeout(tm); var st = r.closest(".mf-step"); tm = setTimeout(function () { if (st && st.classList.contains("on")) next(); }, 220); }); });
    document.querySelectorAll('#finder input[name="mfAsset"]').forEach(function (c) {
      c.addEventListener("change", function () {
        if (c.value === "all" && c.checked) document.querySelectorAll('#finder input[name="mfAsset"]').forEach(function (x) { if (x !== c) x.checked = false; });
        else if (c.checked) { var all = document.querySelector('#finder input[name="mfAsset"][value="all"]'); if (all) all.checked = false; }
        var lk = document.querySelector('#finder input[name="mfAsset"][value="locker"]'); if (lk) lk.closest("label").hidden = answers().who !== "late";
      });
    });
    document.querySelectorAll('#finder input[name="mfWho"]').forEach(function (r) { r.addEventListener("change", function () { var lk = document.querySelector('#finder input[name="mfAsset"][value="locker"]'); if (lk) { lk.closest("label").hidden = r.value !== "late"; if (r.value !== "late") lk.checked = false; } }); });
    var q = new URLSearchParams(location.search);
    if (q.get("who")) { var r = document.querySelector('#finder input[name="mfWho"][value="' + q.get("who").replace(/[^a-z]/g, "") + '"]'); if (r) r.checked = true; }
    (q.get("asset") || "").split(",").forEach(function (v) { var c = document.querySelector('#finder input[name="mfAsset"][value="' + v.replace(/[^a-z]/g, "") + '"]'); if (c) { c.checked = true; c.dispatchEvent(new Event("change")); } });
    show(0);
  }
  window.AtkaPaisaMoney = { plan: plan, answers: answers, render: render, timeline: timeline, ASSETS: ASSETS };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
