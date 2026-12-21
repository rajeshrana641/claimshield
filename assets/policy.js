/* AtkaPaisa – Policy & loan red-flag check.
   Reads a health policy, life policy or loan agreement / Key Fact Statement ON THIS DEVICE (pdf.js text layer,
   or on-device OCR for photos and scans) and looks for a fixed list of known catches. Each catch is tied to a rule
   and a source checked in Dec 2026. Nothing is uploaded. It is a red-flag check, not a legal review. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var ROOT = new URL("../", (document.currentScript && document.currentScript.src) || location.href).href;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function track(p) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: p, title: p, event: true }); } catch (e) {} }

  var SRC = {
    irdaiHealth: ["IRDAI – Health insurance: waiting periods at most 36 months, PED definition", "https://irdai.gov.in/health-dept"],
    master2024: ["IRDAI Master Circular on health insurance (29 May 2024) – summary: 1-hour cashless, 3-hour discharge, 60-month moratorium", "https://www2.deloitte.com/content/dam/Deloitte/in/Documents/tax/in-tax-gbt-insurance-regulator-releases-new-guidelines-noexp.pdf"],
    moratorium: ["IRDAI 2024 – moratorium cut to 60 months (5 years)", "https://www.basunivesh.com/irdas-new-health-insurance-changes-2024/"],
    propDed: ["IRDAI guideline (2020) – no proportionate deduction on pharmacy, consumables, implants, diagnostics or ICU", "https://taxguru.in/?p=725992"],
    freeLook: ["IRDAI Protection of Policyholders' Interests 2024 – 30-day free look", "https://www.legal500.com/intelligence/india/insurance/irdai-regulations-2024-india"],
    lifeLoan: ["IRDAI life insurance master circular 2024 – policy loan, surrender value", "https://www.business-standard.com/finance/news/regulator-irdai-mandates-life-insurers-to-provide-loans-against-policies-124061201161_1.html"],
    misSell: ["IRDAI annual report – mis-selling complaints against life insurers up 14%", "https://www.business-standard.com/finance/insurance/misselling-grievances-against-life-insurers-up-14-in-fy25-says-irdai-126010101087_1.html"],
    sec45: ["ICICI Prudential – text of Section 45, Insurance Act (3-year rule)", "https://campaign.iciciprulife.com/public/pdf/Section_45_Incontestability.pdf"],
    prepay: ["RBI (Pre-payment Charges on Loans) Directions, 2025", "https://rbi.org.in/Scripts/NotificationUser.aspx?Id=12878&Mode=0"],
    penal: ["RBI – Penal charges in loan accounts (Aug 2023, from 1 Jan 2024)", "https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=12527&Mode=0"],
    kfs: ["RBI – Key Facts Statement for loans (Apr 2024): APR, no charges outside the KFS", "https://rbi.org.in/scripts/NotificationUser.aspx?Id=12663&Mode=0"],
    reset: ["RBI – Reset of floating interest rate on EMI loans (updated Oct 2025)", "https://www.rbi.org.in/scripts/BS_ViewMasDirections.aspx?id=12529"],
    gold: ["RBI (Lending Against Gold and Silver Collateral) Directions, 2025 – return pledged gold within 7 working days, ₹5,000/day", "https://rbi.org.in/Scripts/NotificationUser.aspx?Id=12859&Mode=0"],
    docs: ["RBI – return property documents within 30 days of closure, ₹5,000/day", "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12535&Mode=0"]
  };

  /* Each rule: when its pattern is found, it shows a card. level: red = likely to cost you, watch = read carefully, good = in your favour.
     "absent" rules show when a pattern is NOT found. */
  var RULES = {
    health: [
      { id: "roomrent", re: /room\s*rent|room\s*category|single\s*(private|standard)?\s*(a\/c\s*)?room|\b1\s*%\s*of\s*(the\s*)?sum\s*insured/i, not: /no\s+room\s*rent\s+(capping|cap|limit|sub-?limit|restriction)s?|no\s+(capping|cap|limit|sub-?limit|restriction)s?\s+on\s+(the\s+)?room|any\s+room\s+category|room\s+rent\s*[:\-–]\s*(no\s+limit|no\s+cap|nil|not\s+applicable)/i,
        level: "red", t: "Room-rent limit", d: "If you take a room costlier than this limit, the insurer can cut most of the bill in the same proportion – not just the extra rent.", act: "Before admission, ask for a room within the limit. Medicines, consumables, implants, diagnostics and ICU charges must NOT be cut in proportion – check this on any claim.", s: "propDed", link: ["../reasons/room-rent-proportionate-deduction/", "How proportionate deduction works"] },
      { id: "noroom", opp: "roomrent", re: /no\s+room\s*rent\s+(capping|cap|limit|sub-?limit|restriction)s?|no\s+(capping|cap|limit|sub-?limit|restriction)s?\s+on\s+(the\s+)?room|any\s+room\s+category|room\s+rent\s*[:\-–]\s*(no\s+limit|no\s+cap|nil|not\s+applicable)/i, level: "good", t: "No room-rent limit", d: "The policy appears to allow any room category, so the proportionate cut shouldn't apply.", s: "propDed" },
      { id: "copay", re: /co-?\s?pay(ment)?/i, level: "red", t: "Co-payment", d: "You pay a fixed share of every admissible claim yourself, on top of any other deductions.", act: "Check the percentage and whether it applies to all claims or only at a certain age, zone or hospital.", s: "irdaiHealth" },
      { id: "zone", re: /\bzone\b|zonal|geograph\w*\s+(co-?pay|zone)/i, level: "watch", t: "Zone-based pricing", d: "Treatment in a higher-cost city than your 'zone' can trigger an extra co-pay.", act: "Check which zone you bought and the co-pay for treatment in a higher zone." },
      { id: "sublimit", re: /sub-?\s?limit|disease[- ]wise\s+(limit|cap)|capped\s+at\s+(rs\.?|inr|₹|\d+(\.\d+)?\s*%)|limited\s+to\s+(rs\.?|inr|₹|\d+(\.\d+)?\s*%)|maximum\s+of\s+(rs\.?|inr|₹)/i, level: "watch", t: "Sub-limits on treatments", d: "Some treatments (often cataract, knee replacement, hernia) may be capped at a fixed amount, whatever the sum insured.", act: "List each capped treatment and amount – these are the most common reasons for partly paid claims." },
      { id: "ped", re: /pre-?\s?existing/i, level: "watch", months: true, t: "Pre-existing disease waiting period", d: "Illnesses you had before buying are covered only after this waiting period.", act: "IRDAI caps this at 36 months. Make sure every past illness was declared – non-disclosure is the top rejection reason.", s: "irdaiHealth", maxMonths: 36 },
      { id: "specific", re: /specific\s+(disease|illness|ailment|waiting)|named\s+(ailment|illness|disease)|listed\s+(conditions|illnesses)/i, level: "watch", months: true, t: "Waiting period for specific illnesses", d: "Listed illnesses and surgeries aren't covered in the first months or years, even if they start after you buy.", act: "IRDAI caps waiting periods at 36 months. Read the list.", s: "irdaiHealth", maxMonths: 36 },
      { id: "initial", re: /initial\s+waiting|first\s+30\s+days|30[- ]day\s+waiting/i, level: "watch", t: "Initial 30-day wait", d: "Illness claims in the first 30 days are usually not paid (accidents are).", s: "irdaiHealth" },
      { id: "consum", re: /non-?\s?payable|consumables?\s+(are\s+)?(not|excluded)|excluded\s+items|list\s+of\s+(excluded|non-?medical)\s+(items|expenses)/i, not: /consumables?\s+(cover|benefit|rider|add-?on|protect)/i, level: "watch", t: "Consumables not paid", d: "Gloves, masks, kits and similar 'non-medical' items are deducted from claims – often 5–15% of a bill.", act: "Consider a consumables add-on if one is offered." },
      { id: "consumok", opp: "consum", re: /consumables?\s+(cover|benefit|rider|add-?on|protect)/i, level: "good", t: "Consumables cover", d: "An add-on or benefit for consumables was found – those items should be paid." },
      { id: "deduct", re: /\bdeductible\b|aggregate\s+deductible/i, level: "watch", t: "Deductible", d: "You pay the first part of the bills each year before the policy pays (common in top-up plans)." },
      { id: "restore", re: /restor(e|ation)|recharge|reinstat(e|ement)\s+of\s+sum/i, level: "watch", t: "Restore / recharge benefit", d: "Restored cover sometimes can't be used for the same illness or the same person in that year.", act: "Check the conditions before counting on it." },
      { id: "morat96", re: /\b96\s*months|\b(eight|8)\s+(continuous\s+)?years?\s+of\s+continuous|\b(eight|8)\s+continuous\s+years|moratorium[^.]{0,60}\b(eight|8)\s+years|\b(eight|8)\s+years[^.]{0,60}moratorium/i, level: "red", t: "Old 8-year moratorium wording", d: "Since April 2024, after 60 continuous months a claim can't be contested except for proven fraud. Wording saying 8 years is out of date.", act: "If a claim is refused after 5 years of cover, quote the 60-month rule.", s: "moratorium" },
      { id: "morat", okExc: /fraud|permanent(ly)?\s+exclu/i, re: /moratorium|\b(60|sixty)\s+(continuous\s+)?months\s+of\s+continuous|\b(60|sixty)\s+continuous\s+months|\b(5|five)\s+continuous\s+years|continuous\s+(coverage|cover)\s+(of|for)\s+(60|sixty)\s+months/i, not: /\b96\s*months|\b(eight|8)\s+(continuous\s+)?years?\s+of\s+continuous|\b(eight|8)\s+continuous\s+years|moratorium[^.]{0,60}\b(eight|8)\s+years|\b(eight|8)\s+years[^.]{0,60}moratorium/i, level: "good", t: "60-month moratorium", d: "After 5 continuous years, the insurer can't reject a claim for non-disclosure – only for proven fraud.", s: "moratorium" },
      { id: "modern", re: /modern\s+treatment|advanced\s+treatment|robotic|stem\s+cell|immunotherapy/i, level: "watch", t: "Limits on modern treatments", d: "Robotic surgery, immunotherapy and similar treatments are often capped at a percentage of the sum insured." },
      { id: "flook", re: /free\s*-?\s*look/i, level: "good", t: "30-day free look", d: "You can cancel within 30 days of receiving the policy and get a refund (minus small costs).", s: "freeLook" }
    ],
    life: [
      { id: "save", re: /endowment|money\s*back|guaranteed\s+(addition|maturity|income|return)|maturity\s+benefit|reversionary\s+bonus|participating|with[- ]profit/i, level: "red", t: "Savings-type (endowment / money-back) plan", d: "These mix insurance with savings. Returns are usually low and leaving early costs a lot – and 'guaranteed' figures are often less than they sound.", act: "Ask the insurer for the return (IRR) in writing. Mis-selling of such plans is the fastest-growing complaint.", s: "misSell" },
      { id: "ulip", re: /unit[- ]?linked|\bulip\b|fund\s+value|net\s+asset\s+value|\bnav\b|mortality\s+charge|fund\s+management\s+charge/i, level: "watch", t: "Unit-linked plan (ULIP)", d: "Your money goes into market funds with several charges deducted (premium allocation, mortality, fund management). There's a 5-year lock-in.", act: "Ask for the charges table and the fund's past returns." },
      { id: "surr", re: /surrender\s+(value|charge)|discontinu(ance|ed)\s+(charge|fund)|special\s+surrender/i, level: "watch", t: "Surrender / exit charges", d: "Stopping early returns much less than you paid, especially in the first years.", act: "Check the surrender value table for years 1–5 before you commit.", s: "lifeLoan" },
      { id: "excl", re: /hazardous|adventure\s+sports?|aviation|\bwar\b|intoxica|under\s+the\s+influence|criminal\s+act|self[- ]inflicted/i, level: "watch", t: "Exclusions", d: "Deaths from listed activities or causes aren't covered.", act: "Read the exclusions list – declare risky hobbies or jobs now, not after a claim." },
      { id: "suic", re: /suicide/i, level: "watch", t: "Suicide clause", d: "Policies limit the payout for suicide within an initial period. Read the period and what's refunded." },
      { id: "term", re: /term\s+(insurance|plan|assurance)|pure\s+(risk|protection)|no\s+maturity\s+benefit/i, level: "good", t: "Pure protection (term) cover", d: "A term plan gives the most life cover per rupee – there's no savings part." },
      { id: "flook", re: /free\s*-?\s*look/i, level: "good", t: "30-day free look", d: "You can return the policy within 30 days of receiving it and get your premium back (minus small costs).", s: "freeLook" },
      { id: "s45", okExc: /fraud|section\s*45/i, re: /section\s*45|indisputab|call(ed)?\s+in\s+question/i, level: "good", t: "Section 45 protection", d: "After 3 years from issue or revival, the policy can't be questioned on any ground.", s: "sec45" }
    ],
    loan: [
      { id: "prepay", re: /(pre-?\s?payment|fore-?\s?clos\w*|part[- ]?pre-?payment|pre-?closure)[^.]{0,120}(charge|penalty|fee|\d+(\.\d+)?\s*%)/i, level: "red", t: "Pre-payment / foreclosure charge", d: "On floating-rate loans to individuals for non-business use, lenders can't charge this. For floating-rate loans sanctioned or renewed from 1 Jan 2026, most lenders can't charge it on business loans to individuals and small businesses either.", act: "If your loan is floating-rate, ask the lender to remove it in writing. Fixed-rate loans can carry it.", s: "prepay" },
      { id: "penalint", re: /penal\s+interest|default\s+interest|additional\s+interest\s+(of|@|at)|overdue\s+interest/i, level: "red", t: "Penalty charged as extra interest", d: "Since 2024, lenders must charge a flat 'penal charge' for defaults – not add penal interest to your rate – and can't charge interest on penal charges.", act: "Ask the lender to confirm penalties are flat penal charges as RBI requires.", s: "penal" },
      { id: "penal", re: /penal\s+charge/i, level: "watch", t: "Penal charges", d: "A flat charge if you miss an EMI or break a condition. It must be shown in the loan agreement and KFS, and there's no interest on it.", s: "penal" },
      { id: "kfs", re: /key\s+facts?\s+statement|\bkfs\b|annual\s+percentage\s+rate|\bapr\b/i, level: "good", t: "Key Facts Statement / APR", d: "The KFS shows the all-in yearly cost (APR). Fees not listed in it can't be charged later without your consent.", act: "Compare the APR – not just the interest rate – across lenders.", s: "kfs" },
      { id: "nokfs", absent: /key\s+facts?\s+statement|\bkfs\b|annual\s+percentage\s+rate|\bapr\b/i, level: "watch", t: "No Key Facts Statement found", d: "Retail and small-business term loans from 1 Oct 2024 must come with a KFS showing the APR. It may be a separate document.", act: "Ask for the KFS before you sign – any fee not in it can't be charged without your consent.", s: "kfs" },
      { id: "float", re: /floating|external\s+benchmark|repo\s+(rate|linked)|\bmclr\b|\brllr\b|\bebl?r\b/i, level: "watch", t: "Floating rate", d: "Your rate moves with a benchmark. The lender must explain at sanction how changes affect EMI and tenure, tell you immediately when they rise, and not let the loan grow (negative amortisation).", act: "Ask how many times you can switch to a fixed rate, and at what cost.", s: "reset" },
      { id: "flat", re: /flat\s+(rate|interest|basis|method)|\d+(\.\d+)?\s*%\s*(p\.?\s?a\.?\s*)?flat\b|interest\s+on\s+(the\s+)?(original|full)\s+(loan|principal)/i, level: "red", t: "Flat interest rate", d: "A flat rate charges interest on the full loan for the whole term – the real cost is close to double the quoted rate.", act: "Ask for the APR in the KFS and compare.", s: "kfs" },
      { id: "ins", re: /(insurance|credit\s+(life|shield)|loan\s+(protect|cover|suraksha))[^.]{0,80}(premium|financed|added|included|deducted|mandatory|compulsory)/i, level: "watch", t: "Insurance bundled with the loan", d: "An insurance premium is being added to or deducted from the loan. You pay interest on it too.", act: "Ask whether it's optional and whether you can use your own policy." },
      { id: "bounce", re: /bounce|dishono(u)?r|(nach|ecs|mandate)\s+(return|reject|fail)/i, level: "watch", t: "Bounce / dishonour charges", d: "A fee every time an EMI auto-debit fails – it can add up fast.", act: "Check the amount and keep a buffer in the EMI account." },
      { id: "setoff", re: /set[- ]?off|right\s+of\s+lien|general\s+lien|lien\s+on\s+(all|any)|combine\s+(all\s+)?accounts|appropriat\w+\s+(any\s+)?(money|deposit|balance)/i, level: "watch", t: "Right to take money from your other accounts", d: "The lender can use money in your other accounts or deposits with it to recover dues.", act: "Know this before keeping your salary or savings with the same lender." },
      { id: "proc", re: /processing\s+(fee|charge)/i, level: "watch", t: "Processing fee", d: "A one-time fee, usually a percentage of the loan. It's part of the APR.", s: "kfs" },
      { id: "arb", re: /arbitrat/i, level: "watch", t: "Arbitration clause", d: "Disputes may go to an arbitrator instead of a court. You can still complain to the lender and then the RBI Ombudsman." },
      { id: "gold", re: /gold\s+(loan|ornaments?|jewell?ery)|pledged?\s+(gold|silver|ornaments?|jewell?ery)|silver\s+(ornaments?|jewell?ery)/i, level: "good", t: "Your pledged gold or silver", d: "Under RBI's 2025 rules, when you fully repay, the lender must return the pledged items the same day and within 7 working days at most, or pay ₹5,000 a day for its delay. (Loans taken before your lender adopted these rules – by 1 Apr 2026 at the latest – follow the older rules.)", act: "Keep the pledge card listing each item and its weight; check every item when it's returned.", s: "gold" },
      { id: "docs", re: /title\s+deed|sale\s+deed|original\s+(property\s+)?documents|mortgage|hypothecat/i, level: "good", t: "Your original documents", d: "When you fully repay, the lender must return your original papers within 30 days, or pay ₹5,000 a day for its delay.", s: "docs", link: ["../reasons/loan-closed-documents-noc-not-returned/", "Papers not returned after closing?"] }
    ]
  };
  var DETECT = {
    health: /hospitali[sz]ation|sum\s+insured|room\s+rent|\btpa\b|cashless|pre-?existing|mediclaim|day\s*care/gi,
    life: /life\s+assured|sum\s+assured|death\s+benefit|maturity\s+benefit|nominee|premium\s+paying\s+term|surrender\s+value/gi,
    loan: /borrower|\bemi\b|sanction\s+letter|loan\s+amount|rate\s+of\s+interest|repayment\s+schedule|key\s+facts?\s+statement|lender/gi
  };
  var ALWAYS = {
    health: [{ level: "good", t: "Cashless and discharge time limits", d: "By IRDAI's 2024 rules the insurer must decide a cashless request within 1 hour and final discharge within 3 hours – even if the policy doesn't say so.", s: "master2024" },
             { level: "good", t: "30-day free look", d: "New policies can be cancelled within 30 days of receipt for a refund (minus small costs).", s: "freeLook", once: "flook" }],
    life: [{ level: "good", t: "30-day free look", d: "You can return a new life policy within 30 days of receiving it.", s: "freeLook", once: "flook" },
           { level: "good", t: "Section 45 protection", d: "After 3 years from issue or revival, the policy can't be questioned on any ground.", s: "sec45", once: "s45" }],
    loan: []
  };
  var TYPES = { health: "Health insurance policy", life: "Life insurance policy", loan: "Loan agreement / KFS / sanction letter" };

  var KIND = "", TEXT = "", files = [];
  function status(t, busy) { var s = $("pcStatus"); s.textContent = t; s.classList.toggle("busy", !!busy); }

  /* ---------- reading files on this device ---------- */
  function loadScript(u) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  var PDFLIB = null;
  function getPdf() {
    /* pdf.js 4 ships as an ES module, so it must be loaded with import(), not a <script> tag */
    if (PDFLIB) return Promise.resolve(PDFLIB);
    return import(ROOT + "vendor/pdfjs/pdf.min.js").then(function (m) { m.GlobalWorkerOptions.workerSrc = ROOT + "vendor/pdfjs/pdf.worker.min.js"; PDFLIB = m; return m; });
  }

  var ocrWorker = null;
  function getOcr() {
    if (ocrWorker) return Promise.resolve(ocrWorker);
    status("Getting the text reader ready on your phone (first time only, about 7 MB – Wi-Fi is better)…", true);
    var tb = ROOT + "vendor/tesseract/";
    return (window.Tesseract ? Promise.resolve() : loadScript(tb + "tesseract.min.js")).then(function () {
      return window.Tesseract.createWorker("eng", 1, { workerPath: tb + "worker.min.js", corePath: tb, langPath: tb + "lang", workerBlobURL: false,
        logger: function (m) { if (m.status === "recognizing text") status("Reading the text on your device… " + Math.round(m.progress * 100) + "%", true); } });
    }).then(function (w) { ocrWorker = w; return w; });
  }
  function prep(src) {
    var w = src.width || src.naturalWidth, h = src.height || src.naturalHeight, k = w < 1200 ? 2 : 1;
    var c = document.createElement("canvas"); c.width = w * k; c.height = h * k;
    var x = c.getContext("2d"); x.filter = "grayscale(1) contrast(1.3)"; x.drawImage(src, 0, 0, c.width, c.height); return c;
  }
  function ocr(canvases) {
    return getOcr().then(function (w) {
      var out = [], chain = Promise.resolve();
      canvases.forEach(function (c) { chain = chain.then(function () { return w.recognize(c).then(function (r) { out.push(r.data.text); }); }); });
      return chain.then(function () { return out.join("\n"); });
    });
  }
  function readPdf(f) {
    return f.arrayBuffer().then(function (buf) { return getPdf().then(function (lib) { return lib.getDocument({ data: new Uint8Array(buf) }).promise; }); })
      .then(function (pdf) {
        var n = Math.min(pdf.numPages, 60), ps = [];
        for (var i = 1; i <= n; i++) ps.push(pdf.getPage(i));
        return Promise.all(ps).then(function (pages) {
          return Promise.all(pages.map(function (p) { return p.getTextContent().then(function (c) { return c.items.map(function (x) { return x.str; }).join(" "); }); }))
            .then(function (txt) {
              var t = txt.join("\n");
              if (t.replace(/\s/g, "").length > 200) return t + (pdf.numPages > 60 ? "\n[only the first 60 pages were read]" : "");
              status("This PDF is a scan – reading the first pages as pictures…", true);
              return Promise.all(pages.slice(0, 4).map(function (p) {
                var vp = p.getViewport({ scale: 2 }), c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height;
                return p.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise.then(function () { return c; });
              })).then(ocr);
            });
        });
      });
  }
  function readImages(list) {
    return Promise.all(list.map(function (f) { return createImageBitmap(f).then(prep); })).then(ocr);
  }
  function readAll() {
    var pdfs = files.filter(function (f) { return /pdf/.test(f.type) || /\.pdf$/i.test(f.name); });
    var imgs = files.filter(function (f) { return pdfs.indexOf(f) < 0; });
    status("Reading your document on this device…", true);
    var chain = Promise.resolve([]);
    pdfs.forEach(function (f) { chain = chain.then(function (acc) { return readPdf(f).then(function (t) { acc.push(t); return acc; }); }); });
    return chain.then(function (acc) { return imgs.length ? readImages(imgs.slice(0, 8)).then(function (t) { acc.push(t); return acc; }) : acc; })
      .then(function (acc) { return acc.join("\n"); });
  }

  /* ---------- scanning ---------- */
  function guessKind(t) {
    var best = "", n = 0;
    Object.keys(DETECT).forEach(function (k) { var m = t.match(DETECT[k]); var c = m ? m.length : 0; if (c > n) { n = c; best = k; } });
    return n >= 2 ? best : "";
  }
  function snippet(t, m) {
    var i = m.index, a = Math.max(0, i - 70), b = Math.min(t.length, i + m[0].length + 110);
    var s = t.slice(a, b).replace(/\s+/g, " ").trim();
    return (a > 0 ? "…" : "") + s + (b < t.length ? "…" : "");
  }
  /* the period nearest the keyword in the same sentence – before it ("48 months for pre-existing diseases") or after it */
  function monthsNear(t, m) {
    var st = sentenceAt(t, m.index), off = Math.max(0, t.indexOf(st)), rx = /(\d{1,3})\s*(?:\(\w+\)\s*)?(months|month|years|year|yrs)\b/gi, x, best = null, dist = 1e9;
    while ((x = rx.exec(st)) !== null) { var dd = Math.abs(off + x.index - m.index); if (dd < dist) { dist = dd; best = x; } }
    if (!best) { var win = t.slice(m.index, m.index + 260).match(/(\d{1,3})\s*(?:\(\w+\)\s*)?(months|month|years|year|yrs)/i); best = win; }
    if (!best) return null;
    var n = +best[1]; return /year|yr/i.test(best[2]) ? n * 12 : n;
  }
  var NEG_BEFORE = /(\bno\b|\bnil\b|\bnot\b|\bwithout\b|\bzero\b|\bnone\b|\bwaived?\b|\bexempt(?:ed)?\s+from\b|\bfree\s+of\b|n't\b)[^.;\n]{0,25}$/i;
  var NEG_AFTER = /^[^.;\n]{0,40}?(\bnot\s+applicable\b|\bn\.?\s?a\.?(?=\s|$|[.,;])|\bnil\b|\bwaived\b|\bshall\s+not\s+apply|\bdoes\s+not\s+apply|\bwill\s+not\s+apply|\bnot\s+apply|:\s*(?:no|none|nil|0\s*%)\b|\b0\s*%|\bzero\b|\bno\s+(?:limit|cap|restriction)s?\b)/i;
  function negated(t, m) {
    var before = t.slice(Math.max(0, m.index - 40), m.index), after = t.slice(m.index + m[0].length, m.index + m[0].length + 60);
    /* "Part-prepayment is allowed without any penalty": the negation sits inside the matched phrase */
    var inner = m[0].length > 25 && /\b(without|nil|zero|free of|waived|no (penalty|charge|fee)s?|not (charge|levi)\w*)\b/i.test(m[0]);
    return inner || NEG_BEFORE.test(before) || NEG_AFTER.test(after);
  }
  /* Exceptions: "No room-rent limit for shared rooms, but private rooms are capped at ₹2,000". Words like but / except / unless always
     make a clause conditional; "subject to" and "provided that" only when a real limit follows (not "subject to the policy terms"). */
  var EXC_STRONG = /\b(but|except(?:ing)?|unless|however|other\s+than|save\s+for|excluding|only\s+(?:for|if|in|when|where|up\s*to))\b/i;
  var EXC_SOFT = /\b(subject\s+to|provided\s+(?:that|further))\b([^.;\n]*)/i;
  var LIMITISH = /₹|\brs\.?\s*\d|\binr\b|\d\s*%|\d|\b(cap(?:ped)?|limit(?:ed)?|maximum|max\.?|sub-?limit|co-?pay|deduct)/i;
  function sentenceAt(t, i) {
    var a = i, b = i;
    while (a > 0 && !/[;\n]/.test(t[a - 1]) && !(/[.!?]/.test(t[a - 1]) && /\s/.test(t[a] || "") && !/\b(rs|no|nos|sr|dr|viz|etc|i\.e|e\.g)\.$/i.test(t.slice(Math.max(0, a - 5), a)))) a--;
    while (b < t.length && !/[;\n]/.test(t[b]) && !(/[.!?]/.test(t[b]) && (b + 1 >= t.length || /\s/.test(t[b + 1])) && !/\b(rs|no|nos|sr|dr|viz|etc|i\.e|e\.g)$/i.test(t.slice(Math.max(0, b - 4), b)))) b++;
    return t.slice(a, b + 1).trim();
  }
  /* returns the exception part of the sentence ("but private rooms are capped at ₹2,000 per day"), or "" */
  function condition(t, m) {
    var st = sentenceAt(t, m.index), x = st.match(EXC_STRONG);
    if (x) return st.slice(x.index).replace(/[.;]\s*$/, "");
    var y = st.match(EXC_SOFT);
    return y && LIMITISH.test(y[2]) ? st.slice(y.index).replace(/[.;]\s*$/, "") : "";
  }
  function amtNear(t, m) { var mm = sentenceAt(t, m.index).match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)(\s*(?:\/-)?\s*(?:per|a|\/)\s*day)?/i); return mm ? "₹" + mm[1] + (mm[2] ? " per day" : "") : null; }
  function pctNear(t, m) { var mm = t.slice(m.index, m.index + 200).match(/(\d{1,2}(?:\.\d+)?)\s*%/); return mm ? mm[1] + "%" : null; }
  function scan(kind, t) {
    var out = [], seen = {};
    RULES[kind].forEach(function (r) {
      if (r.absent) { if (!r.absent.test(t)) out.push({ r: r }); return; }
      var m = r.re.exec(t); if (!m) return;
      if (r.not) { var nm = r.not.exec(t); if (nm && !condition(t, nm)) return; }
      /* "No co-payment", "co-payment: Nil", "0% co-pay", "waived" – the clause is switched off, not a charge */
      if (r.level !== "good") {
        var all = [], g = new RegExp(r.re.source, r.re.flags.replace("g", "") + "g"), x;
        while ((x = g.exec(t)) !== null) { all.push(x); if (x[0] === "") g.lastIndex++; }
        var live = all.filter(function (mm) { return !negated(t, mm) || condition(t, mm); });
        if (!live.length) {
          seen[r.id] = 1;
          out.push({ r: r, snip: snippet(t, all[0]), level: "good", extra: "", off: true });
          return;
        }
        m = live[0];
      }
      var card = { r: r, snip: snippet(t, m), level: r.level, extra: "" }, cond = condition(t, m);
      if (cond && r.okExc && r.okExc.test(cond)) cond = "";
      if (r.months) { var mo = monthsNear(t, m); if (mo) { card.extra = "Looks like " + mo + " months."; if (r.maxMonths && mo > r.maxMonths) { card.level = "red"; card.extra += " That's longer than IRDAI's 36-month cap – ask the insurer."; } } }
      if (r.id === "copay" || r.id === "proc" || r.id === "prepay") { var p = pctNear(t, m); if (p) card.extra = "Mentions " + p + "."; }
      if (r.id === "prepay" && /fixed\s+rate/i.test(t) && !/floating/i.test(t)) { card.level = "watch"; card.extra += " This looks like a fixed-rate loan, where the charge is allowed."; }
      if (r.id === "roomrent") { var am = amtNear(t, m); if (am) card.extra = "Mentions " + am + "."; }
      if (cond) {
        card.cond = cond;
        if (r.level === "good") { card.level = "watch"; card.extra += (card.extra ? " " : "") + "This only applies in some cases – the same sentence adds: “" + cond + "”."; }
        else card.extra += (card.extra ? " " : "") + "The sentence has an exception: “" + cond + "”. Check which case applies to you.";
      }
      seen[r.id] = 1; out.push(card);
    });
    /* a conditional "good" card is dropped when its opposite warning was found in the same document */
    out = out.filter(function (c) { return !(c.cond && c.r.opp && out.some(function (o) { return o.r && o.r.id === c.r.opp && !o.off; })); });
    (ALWAYS[kind] || []).forEach(function (a) { if (!a.once || !seen[a.once]) out.push({ r: a, level: a.level, always: true }); });
    return out;
  }

  /* ---------- results ---------- */
  var LV = { red: ["🔴", "Red flags", "Likely to cost you money"], watch: ["🟡", "Check these", "Read the exact wording"], good: ["🟢", "In your favour", "Rules or clauses that help you"] };
  function srcLink(k) { var s = SRC[k]; return s ? ' <a class="src" href="' + s[1] + '" target="_blank" rel="noopener" title="' + esc(s[0]) + '">source</a>' : ""; }
  function render(kind, cards, t, demoMode) {
    var g = { red: [], watch: [], good: [] };
    cards.forEach(function (c) { g[c.level || c.r.level].push(c); });
    var h = '<div class="pc-sum" role="status">' + ["red", "watch", "good"].map(function (l) { return '<a href="#pc-' + l + '" class="pc-chip pc-' + l + '"><b>' + g[l].length + "</b> " + LV[l][1] + "</a>"; }).join("") + "</div>";
    h += '<p class="muted small">Scanned as: <b>' + TYPES[kind] + '</b> · about ' + Math.round(t.length / 6).toLocaleString("en-IN") + ' words read on your device. <button type="button" class="linkbtn" id="pcKind">Wrong type?</button></p>';
    ["red", "watch", "good"].forEach(function (l) {
      if (!g[l].length) return;
      h += '<h3 id="pc-' + l + '" class="pc-h">' + LV[l][0] + " " + LV[l][1] + ' <span class="muted small">– ' + LV[l][2] + "</span></h3>";
      g[l].forEach(function (c) {
        var r = c.r;
        if (c.off) {
          h += '<details class="pc-card pc-good"><summary>' + esc(r.t) + ": says it doesn't apply</summary><div class=\"pc-body\"><p>The wording switches this off (for example \"no " + esc(r.t.toLowerCase()) + "\" or \"nil\"), so it shouldn't cost you anything. Check the policy schedule says the same.</p>";
          if (c.snip) h += '<blockquote class="pc-quote"><span class="muted small">Found in your document:</span><br>“' + esc(c.snip) + "”</blockquote>";
          h += "</div></details>"; return;
        }
        h += '<details class="pc-card pc-' + l + '"' + (l === "red" ? " open" : "") + "><summary>" + esc(r.t) + (c.cond ? " – with an exception" : "") + "</summary><div class=\"pc-body\"><p>" + esc(r.d) + (r.s ? srcLink(r.s) : "") + "</p>";
        if (c.extra) h += '<p class="pc-extra">' + esc(c.extra) + "</p>";
        if (c.snip) h += '<blockquote class="pc-quote"><span class="muted small">Found in your document:</span><br>“' + esc(c.snip) + "”</blockquote>";
        if (r.act) h += '<p class="pc-act"><b>What to do:</b> ' + esc(r.act) + "</p>";
        if (r.link) h += '<p><a href="' + r.link[0] + '">' + esc(r.link[1]) + " →</a></p>";
        h += "</div></details>";
      });
    });
    var missing = RULES[kind].filter(function (r) { return !r.absent && r.level !== "good" && !cards.some(function (c) { return c.r === r; }); });
    if (missing.length) h += '<details class="pc-miss"><summary>Not found in the text (' + missing.length + ") – check these yourself</summary><ul>" + missing.map(function (r) { return "<li><b>" + esc(r.t) + "</b> – " + esc(r.d) + "</li>"; }).join("") + "</ul><p class=\"muted small\">Not finding a clause doesn't mean it isn't there – the wording may differ or a scan may be unclear.</p></details>";
    h += '<div class="row pc-actions"><button class="btn" type="button" id="pcShare">Share / copy the summary</button><button class="btn ghost" type="button" id="pcPrint">Print / save PDF</button><button class="btn ghost" type="button" id="pcAgain">Check another document</button></div>';
    h += '<p class="pc-next">Already had a claim rejected or a loan problem? <a href="../#check">Check your case and get the complaint letter →</a></p>';
    h += '<p class="muted small">This is a red-flag check, not a full legal review. Rules were checked against the linked sources in Dec 2026. Your document\'s exact wording decides.</p>';
    var res = $("pcResult"); res.innerHTML = h; res.hidden = false;
    $("pcInput").hidden = true;
    res.scrollIntoView({ behavior: "smooth", block: "start" });
    $("pcKind").addEventListener("click", function () { $("pcInput").hidden = false; res.hidden = true; $("pcInput").scrollIntoView({ behavior: "smooth" }); });
    $("pcAgain").addEventListener("click", reset);
    $("pcPrint").addEventListener("click", function () { document.querySelectorAll(".pc-card").forEach(function (d) { d.open = true; }); window.print(); });
    $("pcShare").addEventListener("click", function () {
      var txt = "Red-flag check – " + TYPES[kind] + " (AtkaPaisa, done on my phone)\n\n" + ["red", "watch", "good"].map(function (l) {
        return g[l].length ? LV[l][1].toUpperCase() + "\n" + g[l].map(function (c) { return "• " + c.r.t + (c.off ? " – the wording says it doesn't apply" : (c.extra ? " (" + c.extra + ")" : "") + " – " + c.r.d); }).join("\n") : "";
      }).filter(Boolean).join("\n\n") + "\n\nCheck yours free: " + location.origin + location.pathname;
      track("pc-share");
      if (navigator.share) navigator.share({ title: "Red-flag check", text: txt }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { $("pcShare").textContent = "Copied ✓"; });
    });
    if (!demoMode) track("pc-result");
  }

  function reset() {
    document.querySelectorAll('input[name="pcKind"]').forEach(function (r) { r.checked = false; });
    files = []; TEXT = ""; $("pcText").value = ""; $("pcFiles").value = ""; $("pcFileList").textContent = ""; status("");
    if ($("pcSampleNote")) $("pcSampleNote").textContent = "";
    $("pcResult").hidden = true; $("pcInput").hidden = false; window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function run() {
    var kind = (document.querySelector('input[name="pcKind"]:checked') || {}).value || "";
    var p = files.length ? readAll() : Promise.resolve($("pcText").value);
    $("pcGo").disabled = true;
    p.then(function (t) {
      t = (t || "") + (files.length && $("pcText").value ? "\n" + $("pcText").value : "");
      TEXT = t;
      if (t.replace(/\s/g, "").length < 80) { status("Couldn't find enough text. Try a clearer photo, the PDF itself, or paste the text."); return; }
      var g = guessKind(t);
      if (!kind) kind = g;
      if (!kind) { status("Which kind of document is it? Pick one above, then tap Scan again."); document.querySelector(".pc-kinds").scrollIntoView({ behavior: "smooth" }); return; }
      var r = document.querySelector('input[name="pcKind"][value="' + kind + '"]'); if (r) r.checked = true;
      status("");
      render(kind, scan(kind, t), t);
    }).catch(function () { status("Couldn't read that file. Try a PDF, clear photos, or paste the text."); })
      .then(function () { $("pcGo").disabled = false; });
  }

  function init() {
    $("pcFiles").addEventListener("change", function (e) {
      files = Array.prototype.slice.call(e.target.files || []);
      $("pcFileList").textContent = files.length ? files.length + " file" + (files.length > 1 ? "s" : "") + " ready: " + files.map(function (f) { return f.name; }).join(", ") : "";
      track("pc-files");
    });
    $("pcGo").addEventListener("click", run);
    var demo = $("pcSample");
    if (demo) {
      demo.hidden = false;
      demo.addEventListener("click", function () {
        var note = $("pcSampleNote");
        if (files.length || $("pcText").value.trim() || $("pcGo").disabled || !$("pcResult").hidden) {
          note.textContent = "Clear your current document or start over before trying the sample.";
          return;
        }
        var sample = "Fictional health insurance policy. A co-payment of 20% applies to each claim. Room rent is limited to 1% of the sum insured per day.";
        note.textContent = "";
        TEXT = sample;
        render("health", scan("health", sample), sample, true);
        ["pcShare","pcKind","pcPrint"].forEach(function (id) { $(id).hidden = true; });
        var banner = document.createElement("p");
        banner.className = "note";
        banner.textContent = "Fictional sample. " + sample.slice(sample.indexOf("A co-payment"));
        $("pcResult").prepend(banner);
        track("pc-sample-view");
      });
    }
    var q = new URLSearchParams(location.search).get("type");
    if (q && RULES[q]) { var r = document.querySelector('input[name="pcKind"][value="' + q + '"]'); if (r) r.checked = true; }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.CS_PC = { scan: scan, guessKind: guessKind };
})();
