/* AtkaPaisa checker. Runs fully in the browser: nothing typed or uploaded is sent anywhere. */
(function () {
  "use strict";
  var S = CS.SOURCES, R = CS.REASONS;
  var ROOT = new URL("../", (document.currentScript && document.currentScript.src) || location.href).href;
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { var e = $(id); return e && (!e.closest || !e.closest("#checker [hidden]")) ? (e.value || "").trim() : ""; };
  /* a field hidden for this case type or reason must not count: values typed before switching type would otherwise block or change the result */
  var shown = function (e) { return !!e && !(e.closest && e.closest("#checker [hidden]")); };
  var radio = function (name) { var e = document.querySelector('input[name="' + name + '"]:checked'); return e && shown(e) ? e.value : ""; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var num = function (id) { var n = parseFloat(val(id).replace(/[, ₹]/g, "")); return isNaN(n) ? null : n; };
  var DAY = 864e5;
  var parseDate = function (id) { var v = val(id); if (!v) return null; var d = new Date(v + "T00:00:00"); return isNaN(d) ? null : d; };
  var fmt = function (d) { return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); };
  var addDays = function (d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; };
  var monthsBetween = function (a, b) { return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) - (b.getDate() < a.getDate() ? 1 : 0); };
  var rupees = function (n) { return "₹" + Math.round(n).toLocaleString("en-IN"); };
  var OFFICIAL = /(\.gov\.in|\.nic\.in|rbi\.org\.in|cioins\.co\.in|sansad\.in)$/;
  var src = function (k) {
    var s = S[k]; if (!s) return "";
    var off = OFFICIAL.test(new URL(s.u).hostname);
    return ' <a class="src ' + (off ? "off" : "news") + '" href="' + s.u + '" target="_blank" rel="noopener" title="' + esc(s.t) + " – checked " + (window.CS_CHECKED || "") + '">' + (off ? "official source" : "source (news)") + "</a>";
  };

  function track(path) {
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: path, title: path, event: true }); } catch (e) {}
  }

  /* ---------- type, dropdowns, show/hide ---------- */
  var TYPE = "health";
  function fill(sel, items, first) {
    sel.innerHTML = '<option value="">' + (first || "Choose…") + "</option>";
    items.forEach(function (it) { var o = document.createElement("option"); o.value = it[0]; o.textContent = it[1]; sel.appendChild(o); });
  }
  function setType(t, keep) {
    TYPE = CS.REASONS_BY_TYPE[t] ? t : "health";
    $("checker").classList.remove("notype");
    setRadio("ctype", TYPE);
    var insList = TYPE === "life" ? CS.LIFE_INSURERS : CS.INSURERS, ins = $("insurer"), iv = ins.value, rv = $("reason").value;
    fill(ins, insList.map(function (n) { return [n, n]; }));
    fill($("reason"), CS.REASONS_BY_TYPE[TYPE].map(function (k) { return [k, R[k].name]; }));
    if (keep) { if (insList.indexOf(iv) >= 0) ins.value = iv; if (CS.REASONS_BY_TYPE[TYPE].indexOf(rv) >= 0) $("reason").value = rv; }
    document.querySelectorAll("[data-type]").forEach(function (el) { el.hidden = el.getAttribute("data-type").split(" ").indexOf(TYPE) < 0; });
    var nx = document.querySelector('[data-next]'); if (nx && !keep && document.activeElement && document.activeElement.name === "ctype") setTimeout(function () { nx.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80);
    $("result").hidden = true;
    setOutcome(TYPE);
    showSpecific();
  }
  function init() {
    var q = new URLSearchParams(location.search), qr = q.get("reason"), qt = q.get("type");
    if (qr && R[qr]) Object.keys(CS.REASONS_BY_TYPE).forEach(function (t) { if (CS.REASONS_BY_TYPE[t].indexOf(qr) >= 0) qt = t; });
    document.querySelectorAll('input[name="ctype"]').forEach(function (r) { r.addEventListener("change", function () { setType(r.value, false); }); });
    $("reason").addEventListener("change", showSpecific);
    document.querySelectorAll('input[name="siUp"], input[name="loanKind"], input[name="fIntl"]').forEach(function (r) { r.addEventListener("change", showSpecific); });
    document.querySelectorAll('input[name="situation"]').forEach(function (r) { r.addEventListener("change", onSituation); });
    $("letterText").addEventListener("input", function () { detectAll(); });
    $("letterFile").addEventListener("change", function (ev) { var f = ev.target.files && ev.target.files[0]; if (f) readFile(f); });
    mobileInit();
    $("checkBtn").addEventListener("click", run);
    $("outcomeBtn").addEventListener("click", sendOutcome);
    var restored = (qr || qt) ? null : restore();
    var t0 = qt || (restored && restored.type) || "";
    if (t0) setType(t0, false);
    else { TYPE = ""; $("checker").classList.add("notype"); document.querySelectorAll('input[name="ctype"]').forEach(function (r) { r.checked = false; }); }
    if (restored) { applyValues(restored.v); showSpecific(); }
    if (qr && R[qr]) $("reason").value = qr;
    if (q.get("loan")) { setRadio("loanKind", q.get("loan")); showSpecific(); }
    if (q.get("insurer")) { var m = CS.INSURERS.concat(CS.LIFE_INSURERS).filter(function (n) { return n.toLowerCase().indexOf(q.get("insurer").toLowerCase()) === 0; })[0]; if (m) $("insurer").value = m; }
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
    var si = document.querySelector("[data-si]"); if (si) si.hidden = radio("siUp") !== "yes";
    var ii = document.querySelector("[data-intl]"); if (ii && !ii.hidden) ii.hidden = radio("fIntl") !== "intl";
    var gd = document.querySelector("[data-gold]"); if (gd) gd.hidden = !(radio("loanKind") === "gold" && (k === "n_docs" || k === "n_noc"));
  }

  /* ---------- read the rejection letter ---------- */
  function kwHit(t, w) {
    var e = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(^|[^a-z0-9])" + e + (w.length <= 4 ? "(?![a-z0-9])" : ""), "i").test(t);
  }
  function detectFromText() {
    var t = val("letterText").toLowerCase(), best = "", bestN = 0;
    if (t.length < 20) { $("detectNote").textContent = ""; return; }
    CS.REASONS_BY_TYPE[TYPE].forEach(function (k) {
      var n = 0; R[k].kw.forEach(function (w) { if (kwHit(t, w)) n++; });
      if (n > bestN) { bestN = n; best = k; }
    });
    (TYPE === "life" ? CS.LIFE_INSURERS : CS.INSURERS).forEach(function (n) {
      var first = n.split(/[ (/]/)[0].toLowerCase();
      if ((first.length > 3 || first === "lic") && kwHit(t, first) && $("insurer").value === "") $("insurer").value = n;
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

  /* ---------- reading letters, SMS and screenshots on this device ---------- */
  var note = function (t) { $("detectNote").textContent = t; };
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
    note("Getting the text reader ready on your phone (first time only, about 7 MB – Wi-Fi is better)…");
    var tb = ROOT + "vendor/tesseract/";
    return (window.Tesseract ? Promise.resolve() : loadScript(tb + "tesseract.min.js")).then(function () {
      return window.Tesseract.createWorker("eng", 1, { workerPath: tb + "worker.min.js", corePath: tb, langPath: tb + "lang", workerBlobURL: false,
        logger: function (m) { if (m.status === "recognizing text") note("Reading the text on your device… " + Math.round(m.progress * 100) + "%"); } });
    }).then(function (w) { ocrWorker = w; track("cs-ocr-ready"); return w; });
  }
  function prep(src) {
    var w = src.width || src.naturalWidth, h = src.height || src.naturalHeight, k = w < 1200 ? 2 : 1;
    var c = document.createElement("canvas"); c.width = w * k; c.height = h * k;
    var x = c.getContext("2d"); x.filter = "grayscale(1) contrast(1.3)"; x.drawImage(src, 0, 0, c.width, c.height); return c;
  }
  function ocrCanvases(cs) {
    return getOcr().then(function (w) {
      var out = [], chain = Promise.resolve();
      cs.forEach(function (c) { chain = chain.then(function () { return w.recognize(c).then(function (r) { out.push(r.data.text); }); }); });
      return chain.then(function () { return out.join("\n"); });
    });
  }
  function gotText(t, how) {
    t = (t || "").replace(/[ \t]+/g, " ").trim();
    if (t.length < 15) { note("Couldn't read any text " + how + ". Type the reason line from the letter or SMS instead."); return; }
    $("letterText").value = t.slice(0, 6000); detectAll(true);
  }
  function fileNudge(f) {
    var el = $("fileNudge");
    if (!el) { el = document.createElement("p"); el.id = "fileNudge"; el.className = "attach-nudge"; $("detectNote").insertAdjacentElement("afterend", el); }
    var isPdf = /pdf/.test(f.type) || /\.pdf$/i.test(f.name), big = f.size > 2 * 1024 * 1024;
    var t = isPdf ? (big ? ["compress-pdf/", "This PDF is " + (f.size / 1048576).toFixed(1) + " MB. Complaint portals often reject big files –", "shrink it for free"] : ["merge-pdf/", "Have more papers for this case?", "Combine them into one PDF"])
      : ["photos-to-pdf/", "Photographed your bills or letter?", "Turn the photos into one PDF"];
    el.innerHTML = "📎 " + t[1] + ' <a class="item-tool" href="https://visaphotobooth.com/' + t[0] + '" target="_blank" rel="noopener">' + t[2] + " →</a> <span class=\"muted small\">(VisaPhotoBooth, stays on your device)</span>";
    el.querySelector("a").addEventListener("click", function () { track("cs-to-vpb/upload-" + t[0].replace(/\//g, "")); });
  }
  function readFile(f) {
    try { fileNudge(f); } catch (e) {}
    track("cs-file/" + (/pdf/.test(f.type) || /\.pdf$/i.test(f.name) ? "pdf" : "image"));
    if (/pdf/.test(f.type) || /\.pdf$/i.test(f.name)) {
      note("Reading the PDF on your device…");
      return f.arrayBuffer().then(function (buf) { return getPdf().then(function (lib) { return lib.getDocument({ data: new Uint8Array(buf) }).promise; }); })
        .then(function (pdf) {
          var n = Math.min(pdf.numPages, 4), ps = [];
          for (var i = 1; i <= n; i++) ps.push(pdf.getPage(i));
          return Promise.all(ps).then(function (pages) {
            return Promise.all(pages.map(function (p) { return p.getTextContent().then(function (c) { return c.items.map(function (x) { return x.str; }).join(" "); }); }))
              .then(function (txt) {
                var t = txt.join("\n").trim();
                if (t.length >= 20) return gotText(t, "in this PDF");
                note("This PDF is a scan – reading it as a picture…");
                return Promise.all(pages.slice(0, 2).map(function (p) {
                  var vp = p.getViewport({ scale: 2 }), c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height;
                  return p.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise.then(function () { return c; });
                })).then(ocrCanvases).then(function (t2) { gotText(t2, "in this scanned PDF"); });
              });
          });
        }).catch(function () { note("Couldn't read that PDF. Type the reason line instead."); });
    }
    if (/^image\//.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name)) {
      note("Opening the picture…");
      return createImageBitmap(f).then(function (bmp) { return ocrCanvases([prep(bmp)]); }).then(function (t) { gotText(t, "in this picture"); })
        .catch(function () { note("Couldn't read that picture. Try a sharper photo, or type the reason line."); });
    }
    note("Choose a PDF, a photo or a screenshot.");
  }

  /* ---------- work out the case type and details from the text ---------- */
  var TYPE_KW = {
    pf: /\b(uan|epfo|epf|provident fund|pf claim|pf withdrawal|form[- ]?(19|31|10c|10d|13)|date of exit|member id)\b/g,
    pay: /\b(upi|imps|neft|atm|utr|rrn|debited|txn|transaction (failed|declined|pending)|vpa|@ok|@ybl|@paytm)\b/g,
    job: /\b(full and final|f&f|fnf|final settlement|relieving|last working day|resign\w*|gratuity|notice period|leave encashment|salary not paid)\b/g,
    loan: /\b(noc|no objection|no dues|foreclos\w*|loan closure|closed the loan|loan (is|was) closed|(fully |loan )repaid|repaid (the|my|your) loan|clos(ed|ing) (my|the|your) loan|loan (closed|closure)|recovery agents?|loan account|title deed|sale deed|original documents|hypothecation|form 35|gold loan|pledged?)\b/g,
    flight: /\b(flight|airline|airport|boarding pass|indigo|air india|akasa|spicejet|vistara|alliance air|credit shell|offloaded|denied boarding|dgca|airsewa|6e ?\d{2,4}|ai ?\d{3,4}|qp ?\d{3,4}|sg ?\d{3,4}|ix ?\d{3,4})\b/g,
    train: /\b(irctc|pnr|tdr|train (no\.?\s*)?\d{4,5}|train|rail madad|coach|berth|journey|tte)\b/g,
    credit: /\b(cibil|credit report|credit score|experian|equifax|crif|dpd|credit information)\b/g,
    life: /\b(death|life assured|life insurance|lic|nominee|section 45|deceased|term plan)\b/g,
    health: /\b(hospital|hospitali[sz]ation|cashless|tpa|pre-existing|room rent|mediclaim|health insurance|admission|discharge|ailment|treatment)\w*/g
  };
  function detectType(t) {
    var best = "", n = 0, cnt = {};
    Object.keys(TYPE_KW).forEach(function (k) { var m = t.match(TYPE_KW[k]); var c = m ? m.length : 0; cnt[k] = c; if (c > n) { n = c; best = k; } });
    return cnt[TYPE] > 0 ? TYPE : best; /* never override a type the text also fits */
  }
  function isoDate(t) {
    var M = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
    var re = /\b(\d{1,2})(?:st|nd|rd|th)?[-\/ .]([a-z]{3,9}|\d{1,2})[-\/ .,]+(\d{2,4})\b/gi, m, best = "", bestScore = -99;
    while ((m = re.exec(t)) !== null) {
      var d = +m[1], mo = isNaN(+m[2]) ? M[m[2].slice(0, 3).toLowerCase()] : +m[2], y = +m[3]; if (y < 100) y += 2000;
      if (!mo || mo > 12 || d > 31 || y < 2015 || y > 2035) continue;
      var dt = new Date(y, mo - 1, d); if (dt.getMonth() !== mo - 1) continue;   /* 31/02 etc. */
      var before = t.slice(Math.max(0, m.index - 30), m.index).toLowerCase(), score = 0;
      if (/(dated|on|of|transaction|txn|debited|journey|travel|last (working )?day|relieved|repaid|closed|exit)\W*$/.test(before)) score += 2;
      if (/(^|\W)(date|letter date|message date|printed on|generated on|sent on)\W*$/.test(before) || /^\s*date\b/i.test(before)) score -= 2;
      if (score > bestScore) { bestScore = score; best = y + "-" + ("0" + mo).slice(-2) + "-" + ("0" + d).slice(-2); }
    }
    return best;
  }
  function fillIfEmpty(id, v) { if (v && $(id) && !$(id).value) $(id).value = v; }
  function detectAll(fromFile) {
    var t = val("letterText"), lt = t.toLowerCase();
    if (lt.length < 15) { note(""); return; }
    var ty = detectType(lt);
    if (ty && ty !== TYPE) setType(ty, false);
    if (!TYPE) { note("Couldn't tell what this is about – pick one of the options above."); return; }
    if (TYPE === "pay") {
      var amt = t.match(/(?:rs\.?|inr|₹)\s?([\d,]+(?:\.\d{1,2})?)/i); if (amt) fillIfEmpty("txnAmt", amt[1].replace(/,/g, ""));
      var ref = t.match(/\b(\d{12})\b/); if (ref) fillIfEmpty("txnRef", ref[1]);
      fillIfEmpty("txnDate", isoDate(t));
      var lw = lt; if (/\b(atm|cash withdrawal|cash not dispensed|cash)\b/.test(lw)) $("reason").value = "y_atm"; else if (/\b(merchant|paid to|payment to|purchase|pos)\b/.test(lw) && !/\b(beneficiary|transfer to|sent to)\b/.test(lw)) $("reason").value = "y_merchant"; else $("reason").value = "y_upi";
      showSpecific(); note("Looks like a failed payment. Check the date and amount below, then tap Check."); return;
    }
    if (TYPE === "credit") {
      var cr = /\b(not mine|never (took|taken|applied)|don'?t recogni[sz]e|unknown (loan|account|card)|identity theft|fraud(ulent)?)\b/.test(lt) ? "c_notmine"
        : /\b(closed|repaid|closure|paid off|no dues|noc)\b/.test(lt) && /\b(open|active|overdue|outstanding|not updated|still show\w*)\b/.test(lt) ? "c_closed"
        : /\b(dpd|days past due|late payment|written off|settled status)\b/.test(lt) ? "c_late" : "";
      if (cr) { $("reason").value = cr; showSpecific(); note("Looks like: " + R[cr].name + ". Change it below if that's wrong."); }
      else note("Looks like a credit report problem. Pick what's wrong below.");
      return;
    }
    if (TYPE === "job") { if (/\bgratuity/.test(lt)) $("reason").value = "j_gratuity"; else if (/\b(deduct\w*|recover\w*|less than|lesser|short ?paid|shortfall)\b/.test(lt)) $("reason").value = "j_short"; else $("reason").value = "j_ff"; fillIfEmpty("lastDay", isoDate(t)); showSpecific(); note("Looks like dues after leaving a job. Add your last working day below, then tap Check."); return; }
    if (TYPE === "loan") { if (/\b(recovery|overdue|emi debit\w*|emis?\b.{0,20}(debit|deduct)|bounce\w*|recovery agent|agents? (call|visit))/.test(lt) && !/\b(no (emi|dues|overdue)|nil (overdue|dues))\b/.test(lt)) $("reason").value = "n_recovery"; else if (/\b(deed|original|papers|documents|hypothecation|form 35|gold|ornaments?|jewell?ery)\b/.test(lt)) { $("reason").value = "n_docs"; if (/gold|ornament|jewell?ery/.test(lt)) setRadio("loanKind", "gold"); } else $("reason").value = "n_noc"; showSpecific(); note("Looks like a closed-loan problem. Add the date you repaid it, then tap Check."); return; }
    if (TYPE === "pf") { var u = t.match(/\b(\d{12})\b/); if (u) fillIfEmpty("uan", u[1]); }
    if (TYPE === "flight") {
      var fn = t.match(/\b(6E|AI|QP|SG|IX|9I|S5|IC)[ -]?(\d{2,4})\b/i); if (fn) fillIfEmpty("flightNo", fn[1].toUpperCase() + " " + fn[2]);
      var fp = t.match(/\b(?:pnr|booking ref(?:erence)?)\W{0,6}([A-Z0-9]{6})\b/i); if (fp) fillIfEmpty("fPnr", fp[1].toUpperCase());
      ["IndiGo", "Air India Express", "Air India", "Akasa Air", "SpiceJet", "Alliance Air"].some(function (a) { if (lt.indexOf(a.toLowerCase()) >= 0) { fillIfEmpty("airline", a); return true; } return false; });
      fillIfEmpty("flightDate", isoDate(t));
      var fr = /credit shell|voucher|refund/.test(lt) && !/cancell?ed by|has been cancell?ed|stands cancell?ed/.test(lt) ? "f_refund" : /denied boarding|offload|overbook/.test(lt) ? "f_denied" : /downgrad/.test(lt) ? "f_downgrade" : /cancell?ed|cancellation/.test(lt) ? "f_cancel" : /delay|rescheduled|revised (departure|time)/.test(lt) ? "f_delay" : "";
      if (fr) { $("reason").value = fr; showSpecific(); note("Looks like: " + R[fr].name + ". Change it below if that's wrong."); } else note("Looks like a flight problem. Pick what happened below.");
      return;
    }
    if (TYPE === "train") { var pn = t.match(/\bpnr\D{0,6}(\d{10})\b/i); if (pn) fillIfEmpty("pnr", pn[1]); var tn = t.match(/\btrain\D{0,8}(\d{5})\b/i); if (tn) fillIfEmpty("trainNo", tn[1]); fillIfEmpty("depDate", isoDate(t)); }
    detectFromText();
  }

  /* ---------- the rules ---------- */
  function evalHealth(c) {
    var pts = [], todo = [], gather = [], score = 0, notes = [];
    var good = function (t, k, w, l) { pts.push({ ok: true, t: t, s: k, l: l }); score += (w || 2); };
    var bad = function (t, k, w) { pts.push({ ok: false, t: t, s: k }); score -= (w || 2); };
    var info = function (t, k) { pts.push({ ok: null, t: t, s: k }); };
    var m = c.months;

    if (c.siUp === "yes" && ["ped", "waiting", "fraud"].indexOf(c.reason) >= 0) {
      var siM = c.siDate ? monthsBetween(c.siDate, c.admission || c.today) : null;
      var above = c.siOld && c.claimed ? c.claimed > c.siOld : null;
      if (siM !== null && siM >= 60) info("Your sum insured was increased " + siM + " months ago, so the increased amount has its own 60 months of cover too.", "moratorium");
      else {
        notes.push("Your sum insured was increased" + (c.siDate ? " on " + fmt(c.siDate) + " (" + siM + " months before the claim)" : "") + ". IRDAI's 60-month protection and the waiting periods count separately for the <b>increased part</b> – from the date of the increase – while the original amount keeps its full history." +
          (above === true ? " Your claim (" + rupees(c.claimed) + ") is more than the old sum insured (" + rupees(c.siOld) + "), so the insurer can apply the newer clock to the part above " + rupees(c.siOld) + ". Ask it to pay at least up to " + rupees(c.siOld) + " on the original cover's terms." :
           above === false ? " Your claim is within the old sum insured (" + rupees(c.siOld) + "), so the original cover's longer history should apply to all of it." :
           " Enter the old sum insured and the amount claimed to see whether this affects your claim.") + src("moratorium"));
        if (above === true) score -= 1;
      }
    }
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
          else if (c.pedWhen === "notsure" || !c.pedWhen) info("Find out when the condition was first diagnosed or treated (old prescriptions, reports). That decides this case: more than 36 months before the policy, or never before it, is in your favour.", "irdaiFaq");
          else if (m === null || m < 60) bad("You didn't declare a condition that was diagnosed within 36 months before the policy started. Inside the first 60 months, insurers can lawfully reject for this, so this is the hardest kind of case.", "moratorium", 3);
        }
        else info("Check your proposal form (ask the insurer for a copy) to see whether this condition was declared – that decides most of this case.", "irdaiFaq");
        gather.push("Old prescriptions or reports showing when the condition was first diagnosed (or a doctor's letter saying it was not known before)");
        gather.push("Your proposal form (ask the insurer for a copy – it shows exactly what you were asked)");
        break;

      case "waiting":
        var need = c.waitMonths || null;
        if (need && need > 36) good("Your policy states a " + need + "-month waiting period. IRDAI caps specific-disease and PED waiting periods at 36 months (for existing policies, from renewal after April 2024).", "irdaiFaq", 3, "The waiting period applied (" + need + " months) exceeds the 36-month maximum permitted by IRDAI.");
        if (m !== null && need && m >= Math.min(need, 36)) good("You had " + m + " months of continuous cover at admission, which covers the waiting period.", "irdaiFaq", 4, "On the date of admission the insured had " + m + " months of continuous cover, which covers the applicable waiting period.");
        else if (m !== null && need) bad("You had " + m + " months of cover, less than the " + Math.min(need, 36) + "-month waiting period. Unless earlier cover counts, the rejection may be valid.", "irdaiFaq", 3);
        if (!need) info("Enter the waiting period your policy or the letter states – that's what decides whether it was over at admission. IRDAI caps it at 36 months.", "irdaiFaq");
        else if (m === null) info("Enter the policy start date (or months of continuous cover) to check whether the " + Math.min(need, 36) + "-month waiting period was over.", "irdaiFaq");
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
        good("IRDAI's 2024 master circulars say no claim shall be rejected for 'want of documents' – the insurer should ask only for documents directly related to the claim, not reject.", "noDocsRejection", c.docsSent === "yes" ? 4 : 2, "Under IRDAI's 2024 master circulars, no claim shall be rejected for want of documents.");
        info("The same rule as reported when the circular came out.", "noDocs2");
        if (c.docsSent === "no") info("You hadn't sent everything it asked for. The rejection still shouldn't stand, but the insurer can't pay without the papers it genuinely needs – send them now and ask it to reopen the claim.", "noDocsRejection");
        else if (c.docsSent === "notsure") info("Check your emails or courier receipts for what you sent and when. If you had sent everything, say so with dates – that makes your complaint much stronger.", null);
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
        else if (c.daysSinceDocs !== null) info("It's been " + c.daysSinceDocs + " days since the last document. The insurer has up to 30 days; after that interest at bank rate + 2% starts.", "rajyaSabhaInterest");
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
      if (c.clause === "no") good("The letter doesn't quote a specific policy clause. A rejection must be explained with reference to the specific terms of the policy and approved by the insurer's claims review committee – ask for both.", "lokSabhaRejection", 2, "Your letter does not cite the specific policy clause relied on. A repudiation must give detailed reasons with reference to the specific terms and conditions of the policy, and requires the approval of the insurer's Product Management Committee / Claims Review Committee.");
      else if (c.clause === "yes") info("The letter quotes a clause. Read that clause in your policy wording: arguments that it doesn't fit your treatment are the strongest you have.", null);
      else info("Check whether the letter names a specific policy clause or exclusion number. If it doesn't, that's a point in your favour – a rejection must say which term it relies on.", "lokSabhaRejection");
    }

    if (c.claimed && c.claimed > 5000000) notes.push("Your claim is above ₹50 lakh, which is the Ombudsman's limit. Your route after the insurer is the consumer commission (e-Jagriti)." + src("ejagriti"));
    if (c.decided) {
      var since = Math.round((c.today - c.decided) / DAY);
      if (since > 300) notes.push("The rejection was " + since + " days ago. The Ombudsman's one-year limit runs from the insurer's rejection of your <em>complaint</em> (or one month after a complaint goes unanswered) – send your written complaint to the insurer now so the clock is clear." + src("ombudsman"));
    }

    gather.unshift("Rejection letter, policy schedule + full wording, claim form copy");
    var level = score >= 4 ? "strong" : score >= 1 ? "fair" : "uphill";
    if (c.reason === "cashless") level = "fair";
    if (c.reason === "documents" && c.docsSent === "no" && level === "strong") level = "fair";
    if (c.reason === "delay" && c.daysSinceDocs !== null && c.daysSinceDocs <= 30) level = "wait";
    return { level: level, pts: pts, gather: gather, notes: notes };
  }

  /* ---------- letters ---------- */
  function lettersIns(c, ev) {
    var today = fmt(c.today), ins = c.insurer || "[Insurer name]";
    var who = c.name || "[Your name]", pol = c.policy || "[Policy number]", clm = c.claim || "[Claim number]";
    var pat = c.patient || (c.type === "life" ? "[Name of the life assured]" : "[Patient name]"), hosp = c.hospital || "[Hospital name]";
    var adm = c.admission ? fmt(c.admission) : "[Admission date]";
    var dec = c.decided ? fmt(c.decided) : "[Date of rejection letter]";
    var amt = c.claimed ? rupees(c.claimed) : "[Amount claimed]";
    var paid = c.paid ? rupees(c.paid) : null;
    var gl = ev.pts.filter(function (p) { return p.l; }), grs = gl.map(function (p, i) { return (i + 1) + ". " + p.l; }).join("\n");
    var what = c.situation === "partial" ? "partial settlement (" + (paid || "[amount paid]") + " paid against " + amt + " claimed)"
      : c.situation === "pending" ? "delay in deciding the claim" : c.situation === "cashless" ? "denial of cashless authorisation" : "rejection of the claim";

    var g = [
      "Date: " + today, "",
      "To,", "The Grievance Redressal Officer", ins, "(email: " + (insurerEmail(c) || "[grievance email from your policy or rejection letter]") + ")", "",
      "Subject: Grievance against " + what + " – Policy No. " + pol + ", Claim No. " + clm, "",
      "Dear Sir/Madam,", "",
      (c.type === "life" ? "I am writing about the claim under the life insurance policy of " + pat + (c.event ? " (date of death " + fmt(c.event) + ")" : "") + ", for " + amt + "." : "I am writing about the claim for " + pat + ", admitted to " + hosp + " on " + adm + ", for " + amt + ".") + " By your letter dated " + dec + " you communicated the " + what + (c.reasonName ? ", citing: " + c.reasonName : "") + ".", "",
      "I request a review for the following reasons:", grs || "1. [Your reasons]", "",
      "I request that you:",
      c.situation === "cashless" ? "a) settle my reimbursement claim for the bill I paid, and state in writing why cashless was refused;" :
      c.situation === "partial" ? "a) pay the balance of the claim, with interest at bank rate + 2% if it is paid after the 30 days IRDAI allows;" :
      "a) reconsider and settle the claim in full, with interest at bank rate + 2% for the delay as required by IRDAI;",
      "b) if you maintain the decision, give me in writing the exact policy clause relied on, the evidence for it, and a copy of the approval of your Claims Review Committee.", "",
      "Please reply within 14 days. If the matter is not resolved, I will escalate it to IRDAI's Bima Bharosa portal and the Insurance Ombudsman.", "",
      "Enclosures: rejection letter, policy schedule, " + ev.gather.slice(1).map(function (x) { return x.split(" (")[0].split(":")[0].replace(/^your /i, "").toLowerCase(); }).join("; "), "",
      "Yours faithfully,", who, c.address || "[Address]", c.contact || "[Phone / email]"
    ].join("\n");

    var b = [
      "Policy No.: " + pol + " | Claim No.: " + clm + " | Insurer: " + ins,
      "Complaint: " + what.charAt(0).toUpperCase() + what.slice(1) + (c.type === "life" ? " under the life insurance policy of " + pat : " for hospitalisation of " + pat + " at " + hosp + " from " + adm) + ". Amount claimed " + amt + (paid ? ", paid " + paid : "") + ".",
      "Insurer's reason (" + dec + "): " + (c.reasonName || "[reason]") + ".",
      "My grounds: " + (gl.map(function (p) { return p.l; }).join(" ") || "[your reasons]"),
      "I complained to the insurer's grievance officer on [date] and [have not received a reply within 14 days / am not satisfied with the reply dated ___].",
      "Relief sought: " + (c.situation === "cashless" ? "settlement of the reimbursement claim for the bill I paid, and the reason for the cashless denial in writing." : c.situation === "partial" ? "payment of the balance of the claim, with interest for the delay." : "settlement of the claim in full with interest for the delay.")
    ].join("\n\n");

    var o = [
      "FORM OF COMPLAINT TO THE INSURANCE OMBUDSMAN", "(follows the Council for Insurance Ombudsmen specimen form – file online at cioins.co.in)", "",
      "1. Name and address of complainant: " + who + ", " + (c.address || "[Address]"),
      "2. Contact: " + (c.contact || "[Phone / email]"),
      "3. Name of insured / " + (c.type === "life" ? "life assured" : "patient") + ": " + pat,
      "4. Insurance company: " + ins,
      "5. Policy number: " + pol + "    Type: " + (c.type === "life" ? "Life insurance" : "Health insurance"),
      "6. Claim number: " + clm + "    Amount claimed: " + amt + (paid ? "    Amount paid: " + paid : ""),
      "7. Nature of complaint: " + what.charAt(0).toUpperCase() + what.slice(1) + " – insurer's reason: " + (c.reasonName || "[reason]"),
      "8. Date of insurer's decision: " + dec,
      "9. a) The complaint was lodged with the insurance company on [date] (copy enclosed) and the company has rejected it / not replied even after a month / replied on [date] but the reply is not acceptable to me.",
      "   b) The period of one year has not elapsed from the date of the insurer's rejection or final reply.",
      "   c) The matter is not pending before, and has not been decided by, any court, consumer forum or arbitrator.",
      "10. Facts and grounds:", grs || "[Your grounds]",
      "11. Relief sought: " + amt + (paid ? " (less " + paid + " already paid)" : c.situation === "partial" ? " (less amount already paid)" : "") + (c.situation === "cashless" ? " as reimbursement of the bill paid." : " with interest at bank rate + 2% for the delay."), "",
      "Declaration: The information given above is true to the best of my knowledge.", "",
      "Date: " + today + "        Signature: " + who
    ].join("\n");
    return [["To the insurer", g], ["Bima Bharosa", b], ["Ombudsman", o]];
  }


  /* ---------- other claim types ---------- */
  function mk() {
    var o = { pts: [], gather: [], notes: [], score: 0 };
    o.good = function (t, k, w, l) { o.pts.push({ ok: true, t: t, s: k, l: l }); o.score += (w || 2); };
    o.bad = function (t, k, w) { o.pts.push({ ok: false, t: t, s: k }); o.score -= (w || 2); };
    o.info = function (t, k, l) { o.pts.push({ ok: null, t: t, s: k, l: l }); };
    o.done = function (lvl) { return { level: lvl || (o.score >= 4 ? "strong" : o.score >= 1 ? "fair" : "uphill"), pts: o.pts, gather: o.gather, notes: o.notes }; };
    return o;
  }

  function evalLife(c) {
    var e = mk(), m = c.months;
    if (c.reason === "l_nondisc" || c.reason === "l_fraud") {
      if (m !== null && m >= 36) e.good("The policy had run " + m + " months (from issue, revival or rider addition, whichever is later). Under Section 45 of the Insurance Act, a life policy can't be called in question on any ground after three years.", "sec45", 5,
        "The policy had been in force for " + m + " months from the date of issue/revival. Under Section 45 of the Insurance Act, 1938 (as amended in 2015), no policy of life insurance can be called in question on any ground after three years.");
      if (m !== null && m >= 36) e.info("IRDAI has told life insurers the same: after three years, even suppression of facts can't be used to reject.", "sec45b");
      if (m !== null && m < 36) e.info("The policy is under three years old, so the insurer may act on fraud or on a misstatement of a fact that was material to the risk. It must give you the grounds and the material in writing.", "sec45",
        "Please give in writing the specific grounds and the material relied on, and show how the alleged misstatement was material to the risk, as Section 45 requires.");
      if (m === null) e.info("Enter the policy's issue or revival date: Section 45 makes the policy unquestionable after three years.", "sec45");
      e.gather.push("Policy document and proposal form copy (ask the insurer for the proposal form)", "Medical records the insurer relied on – ask for them in writing");
    } else if (c.reason === "l_lapse") {
      e.info("Check the premium dates against the grace period in your policy: a death within the grace period is normally covered under the policy wording.", null, "The death occurred within the grace period for the premium due, so the policy was in force under its terms.");
      e.gather.push("Premium receipts or bank statements showing each payment", "The policy's grace-period clause");
    } else if (c.reason === "l_delay") {
      var d = c.daysSinceDocs;
      if (d !== null && d > 45) e.good("It's been " + d + " days since you gave the claim papers. IRDAI wants death claims settled in 15 days, or 45 days if investigated, and interest at bank rate + 2% for delays.", "lifeTimelines", 4,
        "The claim was intimated " + d + " days ago. IRDAI's timeline is 15 days (45 days where investigation is required), with interest at bank rate + 2% from intimation for any delay.");
      else if (d !== null && d > 15) e.info("It's been " + d + " days. Without an investigation the limit is 15 days; with one, 45 days. Ask whether an investigation was started.", "lifeTimelines",
        "The claim was intimated " + d + " days ago, beyond IRDAI's 15-day timeline. Please confirm whether an investigation was initiated, and settle the claim with interest for the delay.");
      else if (d !== null) { e.info("It's been " + d + " days. The insurer has 15 days (45 if it investigates), so it isn't late yet.", "lifeTimelines"); e.gather.push("Proof of the date you submitted the claim papers"); e.gather.unshift("Claim form copy, death certificate, policy document"); return e.done("wait"); }
      else e.info("IRDAI's timeline is 15 days from the claim papers (45 if investigated). Enter the date you submitted them to check.", "lifeTimelines");
      e.gather.push("Proof of the date you submitted the claim papers");
    } else {
      e.info("Ask the insurer for the exact policy clause and evidence in writing. A life policy over three years old can't be questioned on any ground.", "sec45");
    }
    e.gather.unshift("Rejection letter, policy document, death certificate, claim form copy");
    if (c.clause === "no" && c.reason !== "l_delay") e.good("The letter doesn't quote the exact ground and clause. Ask for both in writing.", "sec45", 1);
    if (c.claimed && c.claimed > 5000000) e.notes.push("The claim is above ₹50 lakh, the Ombudsman's limit. After the insurer, the route is the consumer commission (e-Jagriti)." + src("ejagriti"));
    /* past the 15-day limit but possibly under investigation, or a grace-period lapse: depends on the papers, not a lost cause */
    if (c.reason === "l_delay" && c.daysSinceDocs !== null && c.daysSinceDocs > 15 && c.daysSinceDocs <= 45) return e.done("fair");
    if (c.reason === "l_lapse") return e.done("fair");
    return e.done();
  }

  function evalPf(c) {
    var e = mk(), d = c.daysSinceDocs;
    switch (c.reason) {
      case "p_kyc": e.info("Name, date of birth and Aadhaar mismatches are among the most common reasons EPFO gives. Make your EPFO details match your Aadhaar (your employer may need to approve the change), then file the claim again.", "epfReasons"); e.gather.push("Aadhaar, PAN, and a document showing the correct name/date of birth"); break;
      case "p_bank": e.info("Wrong or unverified bank details are a common reason. Check the account number and IFSC in your KYC, make sure the account is active and in your name, then file again.", "epfReasons"); e.gather.push("Cancelled cheque or bank passbook page with your name, account number and IFSC"); break;
      case "p_exit": e.info("If the date of exit is missing, you can update it yourself on the EPFO member portal – you don't have to wait for the old employer.", "epfExit"); e.gather.push("Relieving letter or last payslip showing your leaving date"); break;
      case "p_elig": e.bad("This is about eligibility, not a mistake in details. Withdrawal rules changed under EPF Scheme 2026, so check you chose the right claim type and purpose before filing again.", "epfNew", 1); e.gather.push("Proof for the purpose you're claiming for (e.g. hospital estimate, admission letter)"); break;
      case "p_delay":
        if (d !== null && d > 20) e.good("Your claim has been pending " + d + " days. Under EPF Scheme 2026, complete claims must be settled within 20 days at most, and unjustified delay attracts 12% a year penal interest.", "epfNew2", 5,
          "My claim, complete in all respects, was submitted " + d + " days ago. Under the EPF Scheme 2026 it should have been settled within the prescribed timeline (20 days at most). I request immediate settlement along with penal interest at 12% per annum for the delay.");
        else if (d !== null && d > 3) e.info("It's been " + d + " days. Complete claims that need no extra checks are meant to be settled in 3 days, with a 20-day outer limit.", "epfNew",
          "My claim was submitted " + d + " days ago and is complete in all respects. I request settlement within the timeline under the EPF Scheme 2026.");
        else e.info("Complete claims are meant to be settled in 3 days, with a 20-day outer limit. Enter the date you filed to check.", "epfNew");
        e.gather.push("Claim ID and the date you filed it");
        break;
      default: e.info("Read the exact rejection remark in the claim status on the member portal – it names the field that failed. Fix that field and file again.", "epfReasons");
    }
    e.gather.unshift("UAN, the rejection remark (claim status page), Aadhaar and bank details");
    if (c.reason === "p_delay") return e.done(d !== null && d > 20 ? "strong" : d !== null && d <= 3 ? "wait" : "fair");
    return e.done(c.reason === "p_elig" ? "uphill" : "fix");
  }

  var TAT = { y_atm: [5, "ATM debit without cash: reversal within T+5 days"], y_upi: [1, "UPI/IMPS not credited to the receiver: reversal within T+1 day"], y_merchant: [5, "Payment to a merchant not confirmed: reversal within T+5 days"] };
  function evalPay(c) {
    var e = mk(), t = TAT[c.reason] || TAT.y_merchant;
    if (!c.txn) { e.info("Enter the transaction date to work out what the bank owes you.", "rbiTat"); return e.done("fair"); }
    var due = addDays(c.txn, t[0]), end = c.reversed || c.today, late = Math.round((end - due) / DAY);
    c.due = due;
    if (late > 0) {
      e.good(t[1] + " (due " + fmt(due) + "). " + (c.reversed ? "It came back " + late + " day(s) late" : "It's " + late + " day(s) late and still not back") + ", so RBI's rules entitle you to ₹100 a day: " + rupees(late * 100) + " so far.", "rbiTat", 5,
        "The transaction dated " + fmt(c.txn) + (c.amount ? " for " + rupees(c.amount) : "") + " failed. Under RBI's circular on TAT for failed transactions (DPSS.CO.PD No.629/02.01.014/2019-20), it should have been reversed by " + fmt(due) + ". " + (c.reversed ? "It was reversed only on " + fmt(c.reversed) : "It has still not been reversed") + ", a delay of " + late + " day(s). I request " + (c.reversed ? "" : "immediate reversal and ") + "compensation of ₹100 per day of delay (" + rupees(late * 100) + " so far).");
      e.info("Banks are supposed to credit this compensation on their own, without you asking. If it isn't there, complain.", "rbiTat");
    } else if (c.reversed) {
      e.info(t[1] + ". The money came back on " + fmt(c.reversed) + ", within the deadline (" + fmt(due) + "), so RBI's ₹100-a-day compensation does not apply.", "rbiTat");
      return e.done("none");
    } else {
      e.info(t[1] + ". Your deadline is " + fmt(due) + " – if the money isn't back by then, ₹100 a day compensation starts.", "rbiTat",
        "The transaction dated " + fmt(c.txn) + (c.amount ? " for " + rupees(c.amount) : "") + " failed and the amount has not been credited back. Under RBI's circular on TAT for failed transactions it must be reversed by " + fmt(due) + ". Please reverse it by then; after that date compensation of ₹100 per day applies.");
    }
    e.gather.push("Bank statement or app screenshot of the debit, with the transaction reference (UTR/RRN)", "Complaint number from your bank");
    return e.done(late > 0 ? "strong" : "wait");
  }

  function evalCredit(c) {
    var e = mk();
    if (!c.dispute) { e.info("File a dispute with the credit bureau (and the lender) first. From that date, they have 30 days in total to fix it; after that you're owed ₹100 a day.", "rbiCredit"); e.gather.push("Your credit report with the wrong entry marked", "Loan closure letter / NOC or payment proof"); return e.done("fair"); }
    var end = c.fixed || c.today, days = Math.round((end - c.dispute) / DAY), late = days - 30;
    if (late > 0) e.good((c.fixed ? "Your report was corrected " + days + " days after your dispute (filed " + fmt(c.dispute) + ")" : "Your dispute was filed " + days + " days ago (" + fmt(c.dispute) + ") and still isn't fixed") + ". RBI says complaints must be resolved within 30 days, then ₹100 per day is payable: " + rupees(late * 100) + " so far.", "rbiCredit", 5,
      "I raised a dispute about incorrect credit information on " + fmt(c.dispute) + ". It was " + (c.fixed ? "corrected only on " + fmt(c.fixed) : "still not corrected") + ", " + late + " day(s) beyond the 30 days allowed under RBI's framework for compensation for delayed updation/rectification of credit information (RBI/2023-24/72). I request " + (c.fixed ? "" : "immediate correction and ") + "compensation of ₹100 per calendar day of delay (" + rupees(late * 100) + " so far).");
    else if (c.fixed) { e.info("Your report was corrected on " + fmt(c.fixed) + ", " + days + " day(s) after the dispute – within RBI's 30-day limit, so no compensation is due.", "rbiCredit"); return e.done("none"); }
    else e.info("It's been " + days + " days since your dispute. The 30-day limit ends on " + fmt(addDays(c.dispute, 30)) + "; after that, compensation of ₹100 a day applies.", "rbiCredit",
      "I raised a dispute on " + fmt(c.dispute) + ". Please correct the record within the 30 days allowed under RBI's framework (RBI/2023-24/72).");
    e.info("Both CIBIL and the lender owe their share – the bureau's own page confirms the ₹100/day rule.", "cibilComp");
    if (c.reason === "c_notmine") e.info("For a loan that isn't yours, also ask the lender in writing for the KYC documents used to open it.", null);
    e.gather.push("Your credit report with the wrong entry marked", "Loan closure letter / NOC or payment proof", "Dispute ID from the bureau");
    return e.done(late > 0 ? "strong" : "wait");
  }

  /* ---------- salary / F&F after leaving a job ---------- */
  var WAGE_CODE_START = new Date(2025, 10, 21);
  function addWorkdays(d, n) { var x = new Date(d.getTime()); while (n > 0) { x = addDays(x, 1); var w = x.getDay(); if (w !== 0 && w !== 6) n--; } return x; }
  function evalJob(c) {
    var e = mk();
    if (c.empType === "govt") {
      e.bad("The wage-payment chapter of the Code on Wages doesn't apply to government establishments (section 25). Your service rules decide the timeline – use your department's grievance cell or pgportal.gov.in.", "wages17", 3);
      e.gather.push("Your relieving / retirement order and the last pay slip");
      return e.done("uphill");
    }
    if (!c.lastDay) { e.info("Enter your last working day to work out the deadline and how late the payment is.", "wages17"); e.gather.push("Resignation acceptance / relieving letter showing your last working day"); return e.done("fair"); }
    var end = c.paidOn || c.today;
    if (c.reason === "j_gratuity") {
      var yrs = c.years, ft = c.fixedTerm === "yes", need = ft ? 1 : 5;
      c.due = addDays(c.lastDay, 30);
      /* 4 years + 240 days: the Code says five years, but High Courts (e.g. Madras, Karnataka) have counted 240 days in the fifth year as a year */
      if (!ft && yrs !== null && yrs >= 4 + 240 / 365 && yrs < 5) {
        e.info("You have " + yrs + " years – short of five, but more than 4 years and 240 days. Several High Courts have counted 240 days worked in the fifth year as a full year, so many employers pay. It isn't automatic: if your employer refuses, you can take it to the controlling authority.", "gratuity240",
          "I have completed more than four years and 240 days of continuous service. Courts have held that 240 days of service in the fifth year count as a year of continuous service for gratuity, so I request payment of gratuity.");
        e.gather.push("Appointment letter and relieving letter (exact dates of service)", "Attendance or salary records for the last year (to show 240 days)");
        c.due = addDays(c.lastDay, 30);
        return e.done("fair");
      }
      if (yrs !== null && yrs < need) {
        e.bad("Gratuity needs " + need + " year" + (need > 1 ? "s" : "") + " of continuous service" + (ft ? " for a fixed-term employee" : "") + " (the limit doesn't apply on death or disablement). You entered " + yrs + ".", "gratuityLKS", 4);
        e.gather.push("Appointment letter and relieving letter showing your dates of service");
        return e.done("uphill");
      }
      var full = yrs === null ? null : Math.floor(yrs) + (yrs - Math.floor(yrs) > 0.5 ? 1 : 0), est = (full && c.basic) ? Math.min(2000000, c.basic * 15 / 26 * full) : null;
      var gl = Math.round((end - c.due) / DAY);
      if (gl > 0) e.good("Gratuity must be paid within 30 days of becoming payable (by " + fmt(c.due) + "). It's " + gl + " day(s) late" + (c.paidOn ? "" : " and still unpaid") + ", so simple interest is owed for the delay.", "gratuity", 5,
        "My employment ended on " + fmt(c.lastDay) + " after " + (yrs !== null ? yrs + " years of " : "") + "continuous service. Under sections 53 and 56 of the Code on Social Security, 2020, gratuity was payable within 30 days, i.e. by " + fmt(c.due) + ". It " + (c.paidOn ? "was paid only on " + fmt(c.paidOn) : "has still not been paid") + ", a delay of " + gl + " day(s). I request " + (c.paidOn ? "" : "immediate payment of the gratuity and ") + "simple interest for the delay as the Code provides.");
      else if (c.paidOn) { e.info("Your gratuity was paid on " + fmt(c.paidOn) + ", within the 30 days allowed (by " + fmt(c.due) + "), so no interest for delay is due. If the amount looks short, check it against the estimate.", "gratuity"); if (est) e.info("Rough estimate for comparison: " + rupees(est) + " (15 days' wages × " + full + " completed years).", "gratuityLKS"); return e.done("none"); }
      else e.info("The employer has 30 days from your exit to pay gratuity – until " + fmt(c.due) + ". After that, interest is due.", "gratuity", "Please pay my gratuity by " + fmt(c.due) + ", within the 30 days the Code on Social Security, 2020 allows.");
      if (est) e.info("Rough estimate: 15 days' wages for each completed year (a part-year over six months counts) = " + rupees(c.basic) + " × 15 ÷ 26 × " + full + " = " + rupees(est) + (est >= 2000000 ? " (capped at ₹20 lakh, the limit the Central Government has notified)" : "") + ". The new codes count more of your pay as wages, so the real figure can be higher.", est >= 2000000 ? "gratuityCap" : "gratuityLKS",
        "By my calculation the gratuity payable is about " + rupees(est) + " (15 days' wages × " + full + " completed years).");
      e.gather.push("Appointment letter and relieving letter (your dates of service)", "Last 3 pay slips (basic + DA)", "Your written request for gratuity (email is fine)");
      return e.done(gl > 0 ? "strong" : "wait");
    }
    c.due = addWorkdays(c.lastDay, 2);
    var late = Math.round((end - c.due) / DAY);
    if (c.lastDay < WAGE_CODE_START) e.info("You left before 21 Nov 2025, when the two-day rule started. Older exits fall under the old law, so the deadline is less clear – the claim route below still works.", "wagesLL");
    else if (late > 0) e.good("Since 21 Nov 2025, wages due when you resign or are removed must be paid within two working days (section 17(2), Code on Wages). Yours were due by about " + fmt(c.due) + " – " + late + " day(s) late" + (c.paidOn ? "" : " and still unpaid") + ".", "wagesLL", 5,
      "My last working day was " + fmt(c.lastDay) + ". Under section 17(2) of the Code on Wages, 2019 (in force from 21 November 2025), the wages payable on resignation had to be paid within two working days, i.e. by " + fmt(c.due) + ". " + (c.paidOn ? "They were paid only on " + fmt(c.paidOn) : "They have still not been paid") + ", " + late + " day(s) late.");
    else if (c.paidOn && c.reason !== "j_short") { e.info("Your final wages were paid on " + fmt(c.paidOn) + ", within two working days of your last day (by " + fmt(c.due) + "), so they weren't late. If something is missing from the amount, pick \"F&F paid, but less / unexplained deductions\" instead.", "wagesLL"); return e.done("none"); }
    else e.info("Your wages are due within two working days of your last day – about " + fmt(c.due) + ".", "wagesLL", "Please pay my final wages by " + fmt(c.due) + ", within the two working days required by section 17(2) of the Code on Wages, 2019.");
    if (c.lastDay >= WAGE_CODE_START) e.info("Working days here are Monday to Friday. If your office works Saturdays the deadline is a day earlier; a holiday pushes it later.", "wagesLL");
    e.info("This applies to every employee, whatever the salary or designation – not only to workers.", "wagesAll");
    e.info("If it isn't paid, you can file a claim yourself before the authority under section 45. It can order compensation of up to ten times the amount, and you have three years to file.", "wages45",
      "If the amount is not paid within 7 days, I will file a claim before the authority under section 45 of the Code on Wages, 2019, which may also award compensation.");
    if (c.reason === "j_short") e.info("Deductions from wages are allowed only under the heads the Code lists (fines, absence, damage, advances, loans and the like). Ask for an itemised statement of every deduction.", "wages17",
      "Please give me an itemised statement of my dues and of every deduction made, with the basis for each, as deductions from wages are permitted only under the Code.");
    e.info("Gratuity and some other items may have their own timelines – gratuity is due within 30 days. Ask HR for an itemised F&F statement.", "wagesParts");
    if (c.dues) e.notes.push("Amount you say is owed: " + rupees(c.dues) + ". Keep proof of how you worked it out (offer letter, last pay slips, leave balance).");
    e.gather.push("Resignation acceptance / relieving letter showing your last working day", "Offer letter and last 3 pay slips", "Leave balance and any F&F statement HR sent", "Emails asking HR for the payment");
    if (c.lastDay < WAGE_CODE_START) return e.done("fair");
    if (c.reason === "j_short") return e.done(late > 0 ? "strong" : "fair");
    return e.done(late > 0 ? "strong" : "wait");
  }

  /* ---------- loan closed: papers, NOC, recovery ---------- */
  var DOCS_RULE_START = new Date(2023, 11, 1);
  function evalLoan(c) {
    var e = mk(), secured = c.loanKind && c.loanKind !== "personal";
    if (c.reason === "n_recovery") {
      e.good("Recovery calls or EMI debits after you have fully repaid are a service failure. RBI's Ombudsman found most recovery complaints are exactly this – action continuing after repayment or closure.", "rbiOmbReport", 3,
        "I fully repaid / settled the loan" + (c.closed ? " on " + fmt(c.closed) : "") + ". Despite this, I am still receiving recovery calls / debits. Please stop all recovery action at once, refund any amount debited after closure, and confirm the closure in writing.");
      e.info("Also check your credit report – a closed loan still shown open can be disputed, and ₹100 a day is owed if it isn't fixed in 30 days.", "rbiCredit");
      e.gather.push("Closure / foreclosure letter or final payment receipt", "Bank statement showing the debits after closure", "Call log or messages from recovery agents");
      return e.done("fair");
    }
    if (c.reason === "n_noc" && !secured) {
      e.info("For an unsecured loan there are no papers to hold back, and RBI's ₹5,000/day rule doesn't apply. Ask for the NOC / closure letter in writing – lenders follow a fair practices code.", "rbiDocs",
        "I fully repaid the loan" + (c.closed ? " on " + fmt(c.closed) : "") + ". Please issue the No Objection Certificate / closure letter and report the closure to all credit bureaus.");
      e.info("What matters most is your credit report. If the loan still shows open, dispute it – after 30 days, ₹100 a day is owed.", "rbiCredit");
      e.gather.push("Final payment receipt / statement showing nil balance");
      return e.done("fair");
    }
    if (!c.closed) { e.info("Enter the date you fully repaid the loan to work out the deadline and compensation.", "rbiDocs"); e.gather.push("Closure letter or final payment receipt"); return e.done("fair"); }
    if (c.loanKind === "gold") return evalGold(c, e);
    var extra = c.docsLost === "yes" ? 30 : 0;
    c.due = addDays(c.closed, 30 + extra);
    if (addDays(c.closed, 30) < DOCS_RULE_START) {
      c.due = null;
      e.info("RBI's ₹5,000/day rule covers cases where the papers fell due on or after 1 Dec 2023. Yours were due earlier, so ask for them under the fair practices code – the letter below still works.", "rbiDocs",
        "I fully repaid the loan on " + fmt(c.closed) + ". Please release all my original property documents and remove the charge without further delay.");
      e.gather.push("Closure letter or final payment receipt", "Loan sanction letter");
      return e.done("fair");
    }
    var end = c.docsGot || c.today, late = Math.round((end - c.due) / DAY);
    if (late > 0) e.good("Lenders must return all original property papers and remove the charge within 30 days of full repayment" + (extra ? " (60 days if papers were lost and duplicates are needed)" : "") + " – here by " + fmt(c.due) + ". It's " + late + " day(s) late, so RBI's rule makes the lender pay ₹5,000 a day for its delay: " + rupees(late * 5000) + " so far.", "rbiDocs", 5,
      "I fully repaid the loan on " + fmt(c.closed) + ". Under RBI's circular DoR.MCS.REC.38/01.01.001/2023-24 dated 13 September 2023, the original documents had to be released and the charge removed within 30 days" + (extra ? " (plus 30 days where duplicates are needed)" : "") + ", i.e. by " + fmt(c.due) + ". " + (c.docsGot ? "They were released only on " + fmt(c.docsGot) : "They have still not been released") + ", " + late + " day(s) late. I request " + (c.docsGot ? "" : "immediate release and ") + "compensation of ₹5,000 for each day of delay (" + rupees(late * 5000) + " so far), and the reasons for the delay in writing.");
    else if (c.docsGot) { e.info("Your papers were returned on " + fmt(c.docsGot) + ", within the deadline (" + fmt(c.due) + "), so RBI's ₹5,000-a-day compensation doesn't apply. Check that the charge is removed from the property / RC and that your credit report shows the loan closed.", "rbiDocs"); return e.done("none"); }
    else e.info("Your papers are due by " + fmt(c.due) + " (30 days after repayment" + (extra ? ", plus 30 days for duplicates" : "") + "). After that, the lender owes ₹5,000 a day for any delay it causes.", "rbiDocs",
      "I fully repaid the loan on " + fmt(c.closed) + ". Please release all original documents and remove the charge by " + fmt(c.due) + ", as RBI's circular of 13 September 2023 requires.");
    if (c.loanKind === "vehicle") e.info("For a vehicle loan, ask for the NOC and Form 35 so the RTO can remove the hypothecation from your RC.", null);
    if (extra) e.info("If the papers were lost or damaged, the lender must help you get duplicate or certified copies and bear the cost, in addition to the compensation.", "rbiDocs");
    e.info("The compensation is for delay caused by the lender. You can collect the papers from the branch where the loan was serviced or another office that holds them.", "rbiDocs");
    e.gather.push("Closure / foreclosure letter or final payment receipt", "Loan sanction letter (it states where and when papers are returned)", "Loan account statement showing nil balance");
    return e.done(late > 0 ? "strong" : "wait");
  }

  /* gold / silver jewellery loans: RBI (Lending Against Gold and Silver Collateral) Directions, 2025 – in force no later than 1 Apr 2026.
     Loans sanctioned before a lender adopted them stay under the older instructions, which set no fixed number of days. */
  var GOLD_RULE_START = new Date(2026, 3, 1);
  function evalGold(c, e) {
    e.gather.push("Gold loan pledge card / receipt listing each item and its weight", "Closure receipt or statement showing the loan fully repaid");
    if (c.goldTaken === "before" || c.closed < GOLD_RULE_START) {
      e.info("RBI's 7-working-day rule (with ₹5,000 a day for delay) covers gold loans taken under its 2025 directions, which lenders had to adopt by 1 Apr 2026. " + (c.goldTaken === "before" ? "Your loan was taken earlier" : "Your loan was closed before then") + ", so the older instructions apply and they set no fixed number of days – unless your lender adopted the new rules earlier. Ask in writing for the gold to be returned at once.", "rbiGold",
        "I fully repaid my gold loan on " + fmt(c.closed) + ". Please return all my pledged jewellery immediately, in the same condition, and tell me in writing the date on which it will be handed back.");
      return e.done("fair");
    }
    c.due = addWorkdays(c.closed, 7);
    var end = c.docsGot || c.today, late = Math.round((end - c.due) / DAY), unsure = c.goldTaken !== "after";
    if (late > 0) e.good("After full repayment, RBI's gold-loan rules say the pledged gold must be returned the same day, and within <b>7 working days</b> at most – here by about " + fmt(c.due) + ". It's " + late + " day(s) late" + (c.docsGot ? "" : " and still not returned") + ", so the lender owes ₹5,000 for each day of delay it caused: " + rupees(late * 5000) + " so far.", "rbiGold", 5,
      "I fully repaid my gold loan on " + fmt(c.closed) + ". Under the Reserve Bank of India (Lending Against Gold and Silver Collateral) Directions, 2025, the pledged collateral had to be released on the day of repayment and in any case within seven working days, i.e. by " + fmt(c.due) + ". " + (c.docsGot ? "It was returned only on " + fmt(c.docsGot) : "It has still not been returned") + ", " + late + " day(s) late. I request " + (c.docsGot ? "" : "immediate return of all my pledged items and ") + "compensation of ₹5,000 for each day of delay (" + rupees(late * 5000) + " so far).");
    else if (c.docsGot) { e.info("Your gold was returned on " + fmt(c.docsGot) + ", within 7 working days (by " + fmt(c.due) + "), so the ₹5,000-a-day compensation doesn't apply. Check every item against your pledge card.", "rbiGold"); return e.done("none"); }
    else e.info("Your gold should come back the same day you repay, and within 7 working days at most – by about " + fmt(c.due) + ". After that the lender owes ₹5,000 a day for any delay it causes.", "rbiGold",
      "I fully repaid my gold loan on " + fmt(c.closed) + ". Please return all my pledged items by " + fmt(c.due) + ", within the seven working days RBI's gold-loan directions allow.");
    e.info("Working days here are Monday to Friday; a bank holiday can push the date by a day. If any item is lost, damaged or lighter than when you pledged it, RBI requires the lender's policy to pay you fair compensation – ask for it in writing.", "rbiGold");
    if (unsure) e.notes.push("This rule covers gold loans taken after your lender adopted RBI's 2025 directions (by 1 Apr 2026 at the latest). If you took the loan before that, the older instructions apply and set no fixed number of days – check the date on your pledge card." + src("rbiGold"));
    if (late > 0) return e.done(unsure ? "fair" : "strong");
    return e.done("wait");
  }

  /* ---------- train ticket refunds (Railway refund rules, 2015, as amended) ---------- */
  var HOUR = 36e5;
  function fmtT(d) { return fmt(d) + (d.timeKnown === false ? "" : ", " + d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })); }
  var HOW_FILE = "On IRCTC (app or website): My Bookings → choose the ticket → Cancel / File TDR. If it asks for a reason, pick <b>Train Late More Than Three Hours and Passenger Not Travelled</b>.";
  function evalTrain(c) {
    var e = mk(), r = c.reason, counter = c.ticketKind === "counter", fareTxt = c.fare ? rupees(c.fare) : "the full fare";
    var where = counter ? "Surrender the ticket at a station reservation counter" : "Cancel the ticket or file a TDR online";
    e.notes.push("Railways announced in March 2026 that e-ticket refunds would no longer need a separate TDR – on some screens you simply cancel. Either way, the deadline below is the same." + src("rail2026"));
    if (r === "t_late") {
      if (c.tdrStatus === "rejected" || c.tdrStatus === "pending") return trainAfter(c, e);
      if (c.travelled === "yes") {
        e.bad("You travelled on the train. The late-running refund is only for passengers who don't travel, so the delay itself doesn't earn a refund.", "railRule13", 3);
        e.info("If the AC failed or you were moved to a lower class on the way, pick that problem instead – those have their own refunds.", "railTdrTimes");
        return e.done("uphill");
      }
      if (c.delayHrs === null) {
        e.info("If the train is running <b>more than 3 hours late at your boarding station</b> and you decide not to travel, you get " + fareTxt + " back – no cancellation charge or clerkage, even on Tatkal, RAC and waitlisted tickets.", "railRule13");
        e.info("Check the live delay on NTES, Where is my Train or RailOne, then come back – or set the free reminder below.", "ntes");
        return e.done("wait");
      }
      if (c.delayHrs <= 3) {
        e.info("It's " + c.delayHrs + " hour(s) late. The rule needs <b>more than 3 hours</b> at your boarding station, so you can't claim the full refund yet. Delays often grow – check again before departure.", "railRule13");
        return e.done("wait");
      }
      e.good("The train is " + c.delayHrs + " hours late at your boarding station – more than the 3-hour limit. If you don't travel, you're entitled to " + fareTxt + " back, with no cancellation charge or clerkage.", "railRule13", 5,
        "Train " + (c.trainNo || "[train no.]") + (c.dep ? " scheduled to depart on " + fmtT(c.dep) : "") + " was running " + c.delayHrs + " hours late at my boarding station, and I did not travel. Under rule 13 of the Railway Passengers (Cancellation of Ticket and Refund of Fare) Rules, 2015, the full fare is refundable without cancellation charge or clerkage where the journey is not undertaken because the train runs more than three hours late.");
      e.good("<b>Deadline: before the train actually leaves your boarding station.</b> " + where + " before it departs – after that, no refund is allowed.", "railLate", 3);
      if (!counter) e.info(HOW_FILE, "railRules");
      if (c.dep) {
        var leaves = new Date(c.dep.getTime() + c.delayHrs * HOUR);
        e.info("At " + c.delayHrs + " hours late, it's expected to leave around " + fmtT(leaves) + ". Don't wait till the last minute – the delay can shrink.", "ntes");
        if (c.dep.timeKnown && c.now > leaves) {
          e.notes.push("If the train has already left your station, the full-refund window has closed. If you cancelled or filed before it left, pick \"Yes – refund pending\" or \"Yes – rejected\" above.");
          e.bad("By the times entered, the train has probably already left (expected around " + fmtT(leaves) + "), and the refund can only be claimed before it departs.", "railLate", 9);
          return e.done("uphill");
        }
      }
      e.gather.push("Screenshot of the live running status showing the delay at your station (NTES / Where is my Train), with the time", "Your ticket / PNR");
      return e.done("strong");
    }
    if (r === "t_cancelled") {
      if (counter) { e.good("A train cancelled by the Railways gets a full refund. For a counter ticket, surrender it at a reservation counter within 3 days of the scheduled departure.", "railRules", 4); return e.done("strong"); }
      e.good("A train cancelled by the Railways gets a full refund, and for e-tickets it's credited automatically – no cancellation or TDR needed.", "railRules", 4,
        "Train " + (c.trainNo || "[train no.]") + (c.dep ? " of " + fmt(c.dep) : "") + " was cancelled by the Railways. The full fare is refundable automatically on e-tickets, but I have not received it.");
      var since = c.dep ? Math.floor((c.today - c.dep) / (24 * HOUR)) : null;
      if (since !== null && since >= 0) e.info("It's been " + since + " day(s) since the journey date. Check IRCTC → My Transactions → Refund history first; if the refund isn't there after about a week, complain.", "railMadad");
      e.gather.push("Screenshot of the cancelled-train message / PNR status", "Bank statement showing the ticket payment");
      return e.done(since !== null && since > 7 ? "strong" : "fix");
    }
    if (r === "t_connect") {
      if (c.tdrStatus === "rejected" || c.tdrStatus === "pending") return trainAfter(c, e);
      if (c.linked === "yes") {
        e.good("Your tickets were booked as a connecting journey (linked PNRs). If you missed the second train because the first was late, you're refunded the fare for the part you couldn't travel.", "railConnect", 5,
          "My tickets were booked as a connecting journey with linked PNRs. The first train, " + (c.trainNo || "[train no.]") + ", ran late" + (c.delayHrs ? " by " + c.delayHrs + " hours" : "") + ", so I missed the connecting train. The fare for the untravelled portion is refundable.");
        e.info("File the TDR for the connecting ticket with the reason <b>Missing the connecting train due to late running of first train</b>, as soon as you reach the connecting station. IRCTC shows the time limit on the form.", "railConnect");
        e.gather.push("Both PNRs", "Running status of the first train showing its late arrival at the connecting station");
        return e.done("strong");
      }
      e.bad("Separate tickets are treated as separate journeys. Missing the second train because the first was late doesn't give a refund on the second ticket by itself.", "railConnect", 2);
      e.info("You may still get a full refund on the first ticket if it was running more than 3 hours late at your starting station and you didn't board it. For next time, book via IRCTC's \"Connecting journey\" option so the tickets are linked.", "railRule13");
      return e.done(c.linked === "notsure" ? "fair" : "uphill");
    }
    if (r === "t_ac" || r === "t_lower") {
      if (c.tdrStatus === "rejected" || c.tdrStatus === "pending") return trainAfter(c, e);
      if (r === "t_lower" && c.travelled === "no") {
        e.good("If you were given a lower class (or no room) and chose not to travel, the fare is refundable – but the TDR must be filed <b>within 3 hours of the train's actual departure</b> from your station.", "railTdrTimes", 4,
          "I was not provided accommodation in the class booked on train " + (c.trainNo || "[train no.]") + (c.dep ? " of " + fmt(c.dep) : "") + " and did not travel. The fare is refundable under the Railway refund rules.");
        if (c.dep) {
          var lim = new Date(c.dep.getTime() + ((c.delayHrs || 0) + 3) * HOUR);
          if (c.dep.timeKnown && c.now > lim && c.delayHrs === null) { e.info("If the train left on time, the 3-hour window closed at about " + fmtT(lim) + ". If it left late, you have 3 hours from when it actually left – enter the delay above to check.", "railTdrTimes"); return e.done("fair"); }
          if (c.dep.timeKnown && c.now > lim) { e.bad("By the times entered, the 3-hour window after the train left (until about " + fmtT(lim) + ") has passed. You can still write to IRCTC and Rail Madad, but a late claim is usually refused.", "railTdrTimes", 7); return e.done("uphill"); }
          e.good("<b>Deadline: file by about " + fmtT(lim) + "</b> – 3 hours after the train's actual departure" + (c.delayHrs ? " (it left about " + c.delayHrs + " hours late)" : "") + ".", "railTdrTimes", 2);
        }
        return e.done("strong");
      }
      var what = r === "t_ac" ? "the AC didn't work" : "you had to travel in a lower class";
      e.good("If " + what + ", you're refunded the difference in fare for that distance.", "railRules", 3,
        (r === "t_ac" ? "The AC in my coach on train " : "I was made to travel in a lower class than booked on train ") + (c.trainNo || "[train no.]") + (c.dep ? " of " + fmt(c.dep) : "") + ". Under the Railway refund rules I am entitled to a refund of the difference in fare for the distance concerned.");
      if (c.tteCert === "yes") e.good("You have the TTE's certificate. After filing the TDR online, post the <b>original</b> certificate to IRCTC as the TDR screen instructs.", "railTdrTimes", 2);
      else e.bad("A refund normally needs a certificate from the ticket examiner (TTE). Ask for one on the train if you still can; without it, claims are often rejected.", "railTdrTimes", 2);
      if (c.arr) {
        var limit = new Date(c.arr.getTime() + 20 * HOUR), left = (limit - c.now) / HOUR;
        if (left > 0) e.good("<b>Deadline: file the TDR by " + fmtT(limit) + "</b> – 20 hours after the train reached your destination.", "railTdrTimes", 2);
        else { e.bad("The 20-hour TDR window after arrival (until " + fmtT(limit) + ") has passed. You can still write to IRCTC and Rail Madad, but a late claim is usually refused.", "railTdrTimes", 4); return e.done("uphill"); }
      } else e.info("File the TDR within <b>20 hours of the train's arrival</b> at your destination.", "railTdrTimes");
      e.gather.push("TTE certificate (original)", "Ticket / PNR", "Photos or video of the problem, with time");
      return e.done();
    }
    if (r === "t_diverted") {
      if (c.travelled === "yes") { e.info("If you travelled on the diverted route, there's no refund for the diversion itself; extra fare charged for it can be questioned.", "railDivert"); return e.done("uphill"); }
      e.good("If the train was diverted and didn't pass your boarding or destination station (or you chose not to travel), the fare is refundable.", "railDivert", 4,
        "Train " + (c.trainNo || "[train no.]") + (c.dep ? " of " + fmt(c.dep) : "") + " was diverted and I did not travel. The fare is refundable under the Railway refund rules.");
      if (c.dep) {
        var dl = new Date(c.dep.getTime() + 72 * HOUR);
        if (c.now < dl) e.good("<b>Deadline: file the TDR by " + fmtT(dl) + "</b> – 72 hours after the scheduled departure.", "railDivert", 2);
        else { e.bad("The 72-hour TDR window (until " + fmtT(dl) + ") has passed.", "railDivert", 4); return e.done("uphill"); }
      } else e.info("File the TDR within <b>72 hours of the scheduled departure</b>.", "railDivert");
      return e.done("strong");
    }
    return trainAfter(c, e);
  }
  /* after filing: refund pending or rejected */
  function trainAfter(c, e) {
    var days = c.tdrDate ? Math.floor((c.today - c.tdrDate) / (24 * HOUR)) : null;
    var lateOk = c.reason !== "t_late" && c.reason !== "t_rejected" || (c.delayHrs !== null && c.delayHrs > 3);
    if (c.tdrStatus === "rejected" || c.reason === "t_rejected" && c.tdrStatus !== "pending") {
      if (lateOk && c.travelled !== "yes") {
        e.good("Your refund was rejected, but from what you entered the rule was met" + (c.delayHrs ? " – the train was " + c.delayHrs + " hours late" : "") + " and you didn't travel. Rejections like \"passenger travelled\" are often wrong and can be challenged.", "railRule13", 4,
          "My TDR / refund request" + (c.tdrDate ? " filed on " + fmt(c.tdrDate) : "") + " for PNR " + (c.pnr || "[PNR]") + " was rejected. " + (c.delayHrs ? "The train was running " + c.delayHrs + " hours late at my boarding station and " : "") + "I did not travel, so the refund is due under the Railway Passengers (Cancellation of Ticket and Refund of Fare) Rules, 2015. Please re-examine and pay the refund.");
      } else if (c.travelled === "yes") {
        e.bad("You travelled on the train, which is the usual reason such refunds are rejected.", "railRule13", 3);
      } else {
        e.info("Ask IRCTC for the exact reason in writing. If the train was more than 3 hours late and you didn't travel, add the running-status screenshot as proof.", "railRule13");
      }
      e.info("Complain on Rail Madad (or call 139) quoting the PNR. If that fails, the consumer commission (e-Jagriti) is free to approach for small amounts.", "railMadad");
      e.gather.push("Running-status screenshot showing the delay before departure", "TDR / cancellation confirmation and the rejection message", "Ticket / PNR");
      return e.done();
    }
    if (days === null) { e.info("Refunds after a TDR are decided by the zonal railway and often take 60 days or more. Enter the date you filed it to see where you stand.", "railSlow"); return e.done("wait"); }
    if (days <= 60) { e.info("You filed it " + days + " day(s) ago. TDR refunds often take 60 days or more, so it's not unusual yet. Check the TDR status under My Transactions on IRCTC.", "railSlow"); return e.done("wait"); }
    e.good("You filed it " + days + " days ago and still haven't been paid – longer than the usual 60 days. It's time to escalate.", "railSlow", 3,
      "I filed my TDR / refund request for PNR " + (c.pnr || "[PNR]") + " on " + fmt(c.tdrDate) + ", " + days + " days ago, and have not received the refund or any decision. Please process it without further delay.");
    e.info("Complain on Rail Madad (or call 139) quoting the PNR and TDR number.", "railMadad");
    return e.done("strong");
  }

  /* ---------- flights (DGCA CAR Section 3, Series M, Part IV – compensation; Part II – refunds, in force 26 Mar 2026) ---------- */
  var CANCEL_CAP = { "1": 5000, "2": 7500, "3": 10000 };
  var REFUND_RULES_START = new Date(2026, 2, 26);
  function cashNote(e) { e.info("Compensation must be paid in cash or by bank transfer. A travel voucher is allowed only if you agree to it in writing – you can say no.", "dgcaCarText", "Under para 3.6.1 of the CAR the compensation is to be paid in cash or by bank transfer; I do not agree to a voucher."); }
  function evalFlight(c) {
    var e = mk(), fare = c.fBasic, fareTxt = fare ? rupees(fare) : null;
    var fl = (c.airline || "[airline]") + " flight " + (c.flightNo || "[flight no.]") + (c.fDate ? " of " + fmt(c.fDate) : "");
    e.gather.push("Ticket / e-ticket with the fare breakup (base fare and fuel charge)");
    if (c.reason === "f_cancel") {
      e.gather.push("The airline's cancellation SMS / email – with the date and time it reached you");
      if (c.fNotice === "2w" || c.fNotice === "24h") {
        if (c.fNotice === "2w") e.info("You were told at least two weeks before the flight. The airline only has to offer another flight or a full refund – no cash compensation is due.", "dgcaCar");
        else e.info("You were told less than two weeks but more than 24 hours before. The airline must offer another flight leaving within 2 hours of your original time, or a full refund – no cash compensation is due in this window.", "dgcaCar");
        if (c.fChose === "alt") return e.done("none");
        e.good("Because the airline cancelled, you're owed a <b>full refund</b> – including taxes and fees – with no cancellation charge.", "dgcaRefund", 3,
          fl + " was cancelled by the airline. I request a full refund of the ticket, including all taxes and fees, to my original payment method.");
        e.info("Refund deadlines: credit card within 7 days, bookings through an agent/app within 14 working days. Pick \"Refund not received\" above to work out your date.", "dgcaRefund");
        return e.done("fair");
      }
      if (!c.fNotice) { e.info("When you were told decides everything: under 24 hours (or no notice) brings cash compensation; 24 hours to 2 weeks means another flight within 2 hours or a full refund; 2 weeks or more means a refund or another flight only.", "dgcaCar"); return e.done("fair"); }
      /* less than 24 hours or no notice */
      if (c.fChose === "alt") { e.info("You took the airline's other flight. Compensation is for passengers who don't get an acceptable alternative, so it usually isn't due once you've flown on the replacement. If the replacement was much later and you only took it because there was no other way, say so in your letter.", "dgcaRights"); return e.done("none"); }
      var cap = CANCEL_CAP[c.fBlock], amt = cap ? (fare ? Math.min(cap, fare) : cap) : null;
      if (c.fCause === "outside") {
        e.bad("The airline says the cancellation was caused by weather, air traffic control, security or a strike. Under the DGCA rules these 'extraordinary circumstances' don't earn cash compensation.", "dgcaCarText", 3);
        e.good("You still get a <b>full refund</b> (taxes included) or another flight, as you choose.", "dgcaRefund", 2, fl + " was cancelled. I request a full refund of the ticket, including taxes and fees.");
        e.info("Ask the airline to state the exact reason in writing. A 'technical' or 'operational' reason is not an extraordinary circumstance.", "dgcaCarText");
        return e.done("fair");
      }
      e.good("The airline cancelled " + (c.fNotice === "none" ? "without telling you in advance" : "less than 24 hours before departure") + ". Unless it was caused by something outside its control, you're owed a <b>full refund plus compensation</b>" + (amt ? " of <b>" + rupees(amt) + "</b>" + (cap && fare && fare < cap ? " (your basic fare + fuel charge, which is lower than the " + rupees(cap) + " cap)" : " (the cap for this flight time" + (fare ? "" : "; it is lower if your basic fare + fuel charge is lower") + ")") : " – ₹5,000, ₹7,500 or ₹10,000 depending on flight time, or your basic fare + fuel charge if that's less") + ".", "dgcaCar", 5,
        fl + " was cancelled by the airline " + (c.fNotice === "none" ? "and I was not informed in advance" : "and I was informed less than 24 hours before the scheduled departure") + ". I was not provided an acceptable alternate flight. Under para 3.3.2 of DGCA CAR Section 3, Series M, Part IV, I am entitled to a full refund and compensation of " + (amt ? rupees(amt) : "[₹5,000 / ₹7,500 / ₹10,000 – by block time, or the basic fare plus fuel charge if less]") + ".");
      if (!c.fBlock) e.info("Add the flight time above to see the exact amount: up to 1 hour ₹5,000, 1–2 hours ₹7,500, more than 2 hours ₹10,000 – or your basic fare + fuel charge if that's less.", "dgcaCar");
      if (!fare) e.info("Enter your basic fare + fuel charge: if it's below the cap, that is the compensation.", "dgcaCarText");
      if (c.fCause === "unknown" || !c.fCause) e.info("Weather, air traffic control, security risks and strikes are excluded. Ask the airline to put the reason in writing – a technical or crew problem is the airline's responsibility.", "dgcaCarText");
      e.info("The same applies if the cancellation made you miss a connecting flight booked on the same ticket.", "dgcaCarText");
      cashNote(e);
      e.gather.push("Proof of what you spent at the airport (meals, taxi, hotel) if the airline didn't provide them");
      return e.done(c.fCause === "airline" ? "strong" : "fair");
    }
    if (c.reason === "f_denied") {
      e.gather.push("Boarding pass or check-in confirmation with the time", "Anything in writing from the airline about the offload / other flight");
      if (c.fVolunteer === "yes") { e.info("You gave up your seat voluntarily in exchange for a benefit. The fixed compensation is for passengers denied boarding against their will, so you get what you agreed with the airline.", "dgcaCarText"); return e.done("none"); }
      if (c.fCheckin === "no") { e.bad("The compensation is for passengers with a confirmed ticket who reported for the flight on time. If you were late for check-in, the airline can refuse.", "dgcaCarText", 4); return e.done("uphill"); }
      var pct = { "24h": [2, 10000], more: [4, 20000], none: [4, 20000] }[c.fDbAlt];
      if (c.fDbAlt === "1h") { e.info("The airline put you on a flight leaving within 1 hour of your original time, so no compensation is due.", "dgcaCar"); return e.done("none"); }
      if (!pct) { e.good("Being denied boarding on a confirmed ticket (overbooking) earns compensation: 200% of your one-way basic fare + fuel charge (up to ₹10,000) if the other flight leaves within 24 hours, 400% (up to ₹20,000) if later – and a full refund plus 400% (up to ₹20,000) if no flight is arranged.", "dgcaCar", 4); e.info("Pick when the other flight left to see your exact amount.", "dgcaCar"); return e.done("fair"); }
      var dAmt = fare ? Math.min(pct[0] * fare, pct[1]) : null;
      e.good("You were denied boarding with a confirmed ticket. " + (c.fDbAlt === "none" ? "No other flight was arranged (or you didn't take it), so you're owed a <b>full refund plus</b> " : "The other flight left " + (c.fDbAlt === "24h" ? "within 24 hours" : "more than 24 hours later") + ", so you're owed ") + (pct[0] * 100) + "% of your one-way basic fare + fuel charge, up to " + rupees(pct[1]) + (dAmt ? ": <b>" + rupees(dAmt) + "</b>" : "") + ".", "dgcaCar", 5,
        "I held a confirmed ticket on " + fl + " and reported for the flight in time, but was denied boarding. Under para 3.2.2 of DGCA CAR Section 3, Series M, Part IV, I am entitled to " + (c.fDbAlt === "none" ? "a full refund and " : "") + "compensation of " + (pct[0] * 100) + "% of the booked one-way basic fare plus fuel charge, subject to " + rupees(pct[1]) + (dAmt ? ", i.e. " + rupees(dAmt) : "") + ".");
      if (!fare) e.info("Enter your basic fare + fuel charge above to work out the exact amount.", "dgcaCar");
      e.info("If you missed a connection because of it and reached your final destination 3+ hours late, the airline of the first flight compensates you.", "dgcaCarText");
      cashNote(e);
      return e.done("strong");
    }
    if (c.reason === "f_delay") {
      var h = c.fDelayHrs, need = { s: 2, m: 3, l: 4 }[c.fDelayBlock];
      e.info("The DGCA rules give <b>no fixed cash compensation for a delay alone</b>. They give care and, after long delays, a refund.", "dgcaRights");
      if (need) e.info("Meals and refreshments are due once the delay reaches " + need + " hours for your flight time" + (h !== null ? (h >= need ? " – yours did." : " – yours didn't.") : "") + " A hotel is due if the delay is more than 24 hours, and for an overnight wait.", "dgcaCarText");
      e.gather.push("Screenshot or SMS showing the original and revised departure times", "Receipts for food, taxi or hotel you paid for yourself");
      if (h !== null && h > 6 && c.fIntl !== "intl") {
        if (c.fFlew === "no") {
          e.good("Your domestic flight was delayed by more than 6 hours. The airline must offer another flight within 6 hours or a <b>full refund</b> – and you chose not to fly, so ask for the full refund, taxes included.", "dgcaCarText", 5,
            fl + " was delayed by about " + h + " hours. Under para 3.4.2 of DGCA CAR Section 3, Series M, Part IV, for a delay of more than 6 hours the airline must offer an alternate flight or a full refund. I opted not to travel and request a full refund of the ticket, including taxes and fees.");
          return e.done("strong");
        }
        e.info("For a domestic delay of more than 6 hours you could have taken another flight or a full refund. You flew, so the refund doesn't apply.", "dgcaCarText");
      }
      if (h !== null && h > 6 && c.fIntl === "intl" && c.fFlew === "no") { e.info("The 6-hour refund rule in the DGCA rules is written for domestic flights. For international flights, ask the airline for a refund under its conditions of carriage; EU or UK rules may give more if the flight left from there.", "dgcaCarText"); return e.done("fair"); }
      if (c.fCare === "no" && need && h !== null && h >= need) {
        e.good("The airline didn't give the meals" + (h > 24 ? " / hotel" : "") + " it owed you. Ask it to reimburse what you spent, with receipts.", "dgcaCarText", 3,
          fl + " was delayed by about " + h + " hours. The airline did not provide the meals and refreshments" + (h > 24 ? " and hotel accommodation" : "") + " required under para 3.4 of DGCA CAR Section 3, Series M, Part IV. I request reimbursement of the expenses I incurred (receipts enclosed).");
        return e.done("fair");
      }
      if (h === null) { e.info("Enter how late the flight was to see what you're owed.", "dgcaRights"); return e.done("fair"); }
      return e.done("none");
    }
    if (c.reason === "f_downgrade") {
      var pc = c.fIntl === "intl" ? { s: 30, m: 50, l: 75 }[c.fDist] : c.fIntl === "dom" ? 75 : null, dg = pc && c.fTotal ? c.fTotal * pc / 100 : null;
      e.good("If the airline moves you to a lower class against your wishes, it must refund part of the ticket, including taxes: 75% on domestic flights; 30%, 50% or 75% on international flights (up to 1,500 km, 1,500–3,500 km, longer)" + (pc ? ". For you: <b>" + pc + "%</b>" + (dg ? " = <b>" + rupees(dg) + "</b>" : " of the ticket price") : "") + ".", "dgcaDowngrade", 5,
        "I was involuntarily downgraded on " + fl + ". Under DGCA's rules on downgrading I am entitled to a refund of " + (pc ? pc + "%" : "[75% / 30% / 50%]") + " of the ticket cost including taxes" + (dg ? ", i.e. " + rupees(dg) : "") + ".");
      if (!c.fIntl) e.info("Say whether it was domestic or international to work out the percentage.", "dgcaDowngrade");
      e.gather.push("Boarding pass showing the lower class");
      return e.done("strong");
    }
    /* refund not received / credit shell */
    var mode = c.fPaidVia, base = c.fCancelDate, due = null;
    if (c.fWho === "me") e.info("You cancelled, so the airline can keep a cancellation charge – but never more than the basic fare + fuel charge, and <b>all taxes and airport fees must be refunded</b>, even on non-refundable and no-show tickets.", "dgcaRefund",
      "I cancelled / did not use the ticket. Under DGCA CAR Section 3, Series M, Part II, the cancellation charge cannot exceed the basic fare plus fuel charge, and all statutory taxes and fees, including UDF, ADF and passenger service fee, are refundable.");
    else e.good("The airline cancelled, so you're owed a <b>full refund</b>, taxes included.", "dgcaRefund", 3, fl + " was cancelled by the airline, so a full refund including taxes and fees is due.");
    if (c.fShell === "yes") e.good("Airlines can't put your refund into a credit shell or voucher by default – that's your choice. Ask for the money back to your original payment method.", "dgcaRefund", 3,
      "The refund was placed in a credit shell / voucher without my consent. Under the revised CAR, a credit shell is only at the passenger's option. I do not consent and ask for the refund to my original payment method.");
    if (base) {
      due = mode === "card" ? addDays(base, 7) : mode === "cash" ? base : addWorkdays(base, 14);
      c.due = due;
      var end = c.fRefund || c.today, late = Math.round((end - due) / DAY);
      if (base < REFUND_RULES_START) e.info("Your ticket was cancelled before 26 Mar 2026, when the current refund rules started. The older rules applied then, so the exact deadline may differ – the letter still works.", "dgcaRefund");
      var how = mode === "card" ? "7 days for a credit card" : mode === "cash" ? "immediately for cash" : mode === "agent" ? "14 working days for bookings through an agent or app – and the airline, not the agent, is responsible" : "14 working days (we use the agent-booking limit – the rules we checked don't list a separate time for UPI, debit cards or net banking, so treat it as the outer date)";
      if (late > 0) e.good("The refund deadline is " + how + " – here by " + fmt(due) + ". It's " + late + " day(s) late" + (c.fRefund ? "" : " and still not paid") + ".", mode === "agent" ? "dgcaRefund2" : "dgcaRefund", 4,
        "The ticket was cancelled on " + fmt(base) + ". The refund had to be completed by " + fmt(due) + " (" + how.replace(/ \(.*\)$/, "") + "), but it " + (c.fRefund ? "came only on " + fmt(c.fRefund) : "has still not been received") + ".");
      else if (c.fRefund) { e.info("Your refund came on " + fmt(c.fRefund) + ", within the deadline (" + fmt(due) + "). If the amount is short, check that every tax and fee was refunded.", "dgcaRefund"); return e.done("none"); }
      else e.info("The airline has until " + fmt(due) + " (" + how + "). If it slips, come back – your letter will be ready.", "dgcaRefund", "Please complete the refund by " + fmt(due) + ".");
      e.gather.push("Cancellation confirmation / email with the date", "Bank or card statement showing the payment (and no refund)");
      if (mode === "agent") e.gather.push("The travel app's booking and refund status screen");
      return e.done(late > 0 || c.fShell === "yes" ? "strong" : "wait");
    }
    e.gather.push("Cancellation confirmation / email with the date");
    return e.done(c.fShell === "yes" ? "strong" : "fair");
  }

  function evaluate(c) {
    if (c.type === "flight") return evalFlight(c);
    if (c.type === "train") return evalTrain(c);
    if (c.type === "job") return evalJob(c);
    if (c.type === "loan") return evalLoan(c);
    if (c.type === "life") return evalLife(c);
    if (c.type === "pf") return evalPf(c);
    if (c.type === "pay") return evalPay(c);
    if (c.type === "credit") return evalCredit(c);
    return evalHealth(c);
  }

  function grounds(ev) { return ev.pts.filter(function (p) { return p.l; }).map(function (p, i) { return (i + 1) + ". " + p.l; }).join("\n"); }
  function sign(c) { return ["", "Yours faithfully,", c.name || "[Your name]", c.address || "[Address]", c.contact || "[Phone / email]"].join("\n"); }

  function letters(c, ev) {
    var today = fmt(c.today), gr = grounds(ev) || "1. [Your reasons]";
    if (c.type === "pf") {
      return [["EPFiGMS grievance", ["Grievance category: Claim – settlement / rejection", "UAN: " + (c.uan || "[UAN]") + "    Claim ID: " + (c.claim || "[Claim ID]") + "    Filed on: " + (c.filed ? fmt(c.filed) : "[date]"),
        "Issue: " + c.reasonName + ".", "", (grounds(ev) || "My claim was rejected with the remark shown in the claim status. I have since corrected the detail concerned."), "", "I have corrected/verified my details (Aadhaar, bank account, date of exit) and request that the claim be settled without further delay. Please share the specific reason in writing if any detail is still pending.", "", (c.name || "[Your name]") + ", " + (c.contact || "[Phone / email]")].join("\n")],
        ["To employer / HR", ["Date: " + today, "", "To,", "The HR / PF team", "[Employer name]", "", "Subject: Request to approve my PF KYC / update my EPFO details – UAN " + (c.uan || "[UAN]"), "", "Dear Sir/Madam,", "",
          "My PF claim was rejected by EPFO with the remark: \"" + (c.reasonName || "[remark]") + "\". Please approve the pending KYC / correction request on the EPFO employer portal" + (c.reason === "p_exit" ? " and update my date of exit" : "") + " so I can file the claim again.", "",
          "My details: name as per Aadhaar [name], date of birth [DOB], bank account [account no., IFSC].", sign(c)].join("\n")]];
    }
    if (c.type === "pay") {
      return [["To the bank", ["Date: " + today, "", "To,", "The Grievance Redressal Officer", c.bank || "[Bank name]", "", "Subject: Failed transaction – reversal and compensation under RBI TAT circular – Ref " + (c.txnRef || "[UTR/RRN]"), "", "Dear Sir/Madam,", "", gr, "",
          "Account: [last 4 digits]   Transaction reference: " + (c.txnRef || "[UTR/RRN]") + "   Amount: " + (c.amount ? rupees(c.amount) : "[amount]"), "", "Please resolve within 30 days. Otherwise I will approach the RBI Ombudsman under the Integrated Ombudsman Scheme.", sign(c)].join("\n")],
        ["RBI Ombudsman (CMS)", ["Complaint against: " + (c.bank || "[Bank name]"), "Category: Failed transaction / non-reversal and compensation (RBI TAT circular, 20 Sept 2019)", "", gr, "",
          "I complained to the bank on [date], complaint no. [number], and [received no reply within 30 days / the reply dated ___ is not satisfactory].", "Relief sought: reversal of " + (c.amount ? rupees(c.amount) : "[amount]") + " (if pending) and compensation of ₹100 per day of delay."].join("\n")]];
    }
    if (c.type === "credit") {
      var body = [gr, "", "Account / loan no.: " + (c.claim || "[account no.]") + "   Lender: " + (c.lender || "[lender]") + "   Bureau dispute ID: [ID]"].join("\n");
      return [["To the lender", ["Date: " + today, "", "To,", "The Grievance Redressal / Nodal Officer", c.lender || "[Lender name]", "", "Subject: Incorrect credit information – correction and compensation", "", "Dear Sir/Madam,", "", "Issue: " + c.reasonName + ".", "", body, "", "Please send the corrected information to all credit bureaus and confirm in writing.", sign(c)].join("\n")],
        ["To the credit bureau", ["Dispute: " + c.reasonName, "", body, "", "Please update my report and pay compensation for any delay beyond 30 days, as RBI requires."].join("\n")],
        ["RBI Ombudsman (CMS)", ["Complaint against: " + (c.lender || "[lender]") + " and [credit bureau]", "Category: Incorrect credit information not corrected", "", body, "", "Relief sought: correction of my credit report and compensation of ₹100 per day of delay beyond 30 days."].join("\n")]];
    }
    if (c.type === "job") {
      var emp = c.employer || "[Employer name]", amt = c.dues ? rupees(c.dues) : "[amount]";
      if (c.reason === "j_gratuity") return [["To employer (gratuity)", ["Date: " + today, "", "To,", "The HR Head / Employer", emp, "", "Subject: Application for payment of gratuity – Code on Social Security, 2020", "", "Dear Sir/Madam,", "", gr, "",
          "Employee ID: " + (c.claim || "[ID]") + "   Last working day: " + (c.lastDay ? fmt(c.lastDay) : "[date]"), "", "Please pay the gratuity with any interest due, with a statement of the calculation.", sign(c)].join("\n")],
        ["To the controlling authority", ["To,", "The Controlling Authority (gratuity) under the Code on Social Security, 2020", "[Labour department office for the district where the establishment is]", "", "Subject: Non-payment of gratuity by " + emp, "", gr, "",
          "I applied to the employer on [date] and the gratuity has not been paid. I request that the authority determine the gratuity payable and direct the employer to pay it with interest.", sign(c)].join("\n")]];
      return [["To HR", ["Date: " + today, "", "To,", "The HR / Payroll team", emp, "", "Subject: Full and final settlement – payment due under section 17(2), Code on Wages, 2019", "", "Dear Sir/Madam,", "", gr, "",
          "Employee ID: " + (c.claim || "[ID]") + "   Amount due (my estimate): " + amt, "", "Please pay the amount due within 7 days and send an itemised statement of my dues (final salary, leave encashment, bonus, gratuity if eligible, and any deductions).", sign(c)].join("\n")],
        ["Claim (section 45)", ["Before the Authority under section 45 of the Code on Wages, 2019", "[District / office of the state labour department]", "", "Claimant: " + (c.name || "[Your name]") + ", " + (c.address || "[Address]"), "Employer: " + emp + ", [address]", "", "Claim: wages payable on " + (c.reason === "j_short" ? "resignation paid short / deducted without basis" : "resignation not paid"), "",
          gr, "", "I asked the employer in writing on [date] but have not been paid. Amount claimed: " + amt + ".", "Relief sought: payment of " + amt + " with compensation as the Authority may determine under section 45(2).", "", "Documents: offer letter, pay slips, resignation acceptance / relieving letter, emails to HR.", sign(c)].join("\n")]];
    }
    if (c.type === "loan") {
      var ln = c.lender || "[Lender name]";
      return [["To the lender", ["Date: " + today, "", "To,", "The Grievance Redressal / Nodal Officer", ln, "", "Subject: " + c.reasonName + " – loan account " + (c.claim || "[loan account no.]"), "", "Dear Sir/Madam,", "", gr, "",
          "Loan account: " + (c.claim || "[loan account no.]") + "   Fully repaid on: " + (c.closed ? fmt(c.closed) : "[date]"), "", "Please resolve within 30 days. Otherwise I will approach the RBI Ombudsman under the Integrated Ombudsman Scheme.", sign(c)].join("\n")],
        ["RBI Ombudsman (CMS)", ["Complaint against: " + ln, "Category: Loans – " + c.reasonName, "", gr, "",
          "I complained to the lender on [date], complaint no. [number], and [received no reply within 30 days / the reply dated ___ is not satisfactory].",
          "Relief sought: " + (c.reason === "n_recovery" ? "stop recovery, refund of wrong debits and written confirmation of closure" : (c.loanKind === "gold" ? "return of my pledged gold" : "release of my documents / NOC") + (c.loanKind === "gold" && (c.goldTaken === "before" || (c.closed && c.closed < GOLD_RULE_START)) ? "" : c.reason !== "n_noc" || c.loanKind !== "personal" ? " and compensation of ₹5,000 per day of delay" : "")) + "."].join("\n")]];
    }
    if (c.type === "flight") {
      var al = c.airline || "[Airline]", fLine = "Airline: " + al + "   Flight: " + (c.flightNo || "[flight no.]") + "   Date: " + (c.fDate ? fmt(c.fDate) : "[date]") + "   PNR: " + (c.fPnr || "[PNR]");
      return [["To the airline", ["Date: " + today, "", "To,", "The Nodal Officer / Customer Care", al, "", "Subject: " + c.reasonName + " – claim under DGCA Civil Aviation Requirements – PNR " + (c.fPnr || "[PNR]"), "", "Dear Sir/Madam,", "", fLine, "", gr, "",
          "Please pay the amount due within 15 days to my original payment method / bank account, and give me the complaint reference number. If this is not resolved, I will file a grievance on AirSewa and approach the consumer commission.", sign(c)].join("\n")],
        ["AirSewa grievance", ["Category: " + (c.reason === "f_refund" ? "Refund" : c.reason === "f_delay" ? "Flight delay" : c.reason === "f_denied" ? "Denied boarding" : c.reason === "f_downgrade" ? "Downgrading" : "Flight cancellation"), fLine, "", gr, "",
          "I complained to " + al + " on [date], reference [number], and [received no reply / the reply was not satisfactory].", "Relief sought: payment as per DGCA CAR Section 3, Series M, Parts II and IV."].join("\n")],
        ["Consumer complaint (e-Jagriti)", ["Opposite party: " + al + ", through its Nodal Officer / registered office", "", fLine, "", gr, "",
          "I complained to the airline on [date] and on AirSewa on [date], reference [number], without result.", "Relief sought: the refund / compensation due under the DGCA rules with interest, and compensation for the harassment and cost of this complaint."].join("\n")]];
    }
    if (c.type === "train") {
      var pnrLine = "PNR: " + (c.pnr || "[PNR]") + "   Train: " + (c.trainNo || "[train no.]") + "   Journey date: " + (c.dep ? fmt(c.dep) : "[date]") + "   Fare: " + (c.fare ? rupees(c.fare) : "[amount]");
      return [["To IRCTC", ["Date: " + today, "", "To,", "IRCTC Customer Care", "Indian Railway Catering and Tourism Corporation", "", "Subject: Refund of train fare – " + c.reasonName + " – PNR " + (c.pnr || "[PNR]"), "", "Dear Sir/Madam,", "", pnrLine, "", gr, "",
          "I request the refund of " + (c.fare ? rupees(c.fare) : "the fare") + " to my original payment account within 30 days, or the specific reason in writing if it is refused.", sign(c)].join("\n")],
        ["Rail Madad complaint", ["Category: Refund of tickets", pnrLine, "", gr, "", "Relief sought: refund of " + (c.fare ? rupees(c.fare) : "the fare") + " as per the Railway refund rules."].join("\n")],
        ["Consumer complaint (e-Jagriti)", ["Opposite parties: Indian Railways (through the General Manager of the zonal railway) and IRCTC", "", pnrLine, "", gr, "",
          "I complained to IRCTC on [date] and on Rail Madad on [date], reference [number], without result.", "Relief sought: refund of " + (c.fare ? rupees(c.fare) : "the fare") + " with interest, and compensation for the harassment and cost of the complaint."].join("\n")]];
    }
    return lettersIns(c, ev);
  }

  /* ---------- timeline + calendar ---------- */
  function timeline(c) {
    var t = c.today;
    if (c.type === "flight") {
      var ft = [];
      if (c.reason === "f_refund" && c.due) ft.push({ d: c.due, t: "Airline's deadline to complete your refund." });
      return ft.concat([
        { d: t, t: "Send the letter to the airline (customer care, then its Nodal Officer) and note the complaint reference number." },
        { d: addDays(t, 15), t: "No proper answer? File the same text on AirSewa (airsewa.gov.in or the app) – it goes to the airline's nodal officer." },
        { d: addDays(t, 30), t: "Still not paid? File a consumer complaint on e-Jagriti (or call the National Consumer Helpline, 1915)." }]);
    }
    if (c.type === "train") {
      var dep = c.dep || t;
      if (c.reason === "t_late" && c.tdrStatus === "no") return [
        { d: dep, t: "Before the train actually leaves your boarding station: cancel / file TDR (\"Train late more than three hours\"). After it leaves, no refund." },
        { d: addDays(t, 60), t: "No refund yet? Check TDR status on IRCTC, then complain on Rail Madad (139) with the letter below." },
        { d: addDays(t, 90), t: "Still unpaid or wrongly rejected? File with the consumer commission on e-Jagriti." }];
      var base = c.tdrDate || t;
      return [
        { d: base, t: "Refund claim (cancellation / TDR) filed – keep the confirmation." },
        { d: addDays(base, 60), t: "Usual outer time for TDR refunds. Not paid? Send the letter to IRCTC and complain on Rail Madad (139)." },
        { d: addDays(base, 90), t: "Still unpaid or wrongly rejected? File with the consumer commission on e-Jagriti." }];
    }
    if (c.type === "pf" && c.reason === "p_delay" && c.filed) {
      var f3 = addDays(c.filed, 3), f20 = addDays(c.filed, 20), past = function (x) { return x < t ? "Passed – " : ""; };
      var pfl = [
        { d: c.filed, t: "You filed the claim." },
        { d: f3, t: past(f3) + "A complete claim that needs no extra checks should be settled in about 3 days." },
        { d: f20, t: past(f20) + "20-day outer limit for EPFO to settle (12% penal interest after that)." }];
      if (f20 < t) pfl.push({ d: t, t: "Today: file (or follow up) the EPFiGMS grievance asking for settlement and 12% penal interest – the deadline has already passed." });
      return pfl;
    }
    if (c.type === "pf") return [
      { d: t, t: "Fix the detail named in the rejection (or ask HR to approve it), then file the claim again. If EPFO is at fault, file the grievance on epfigms.gov.in." },
      { d: addDays(t, 3), t: "A complete claim that needs no extra checks should be settled in about 3 days." },
      { d: addDays(t, 20), t: "20-day outer limit. Still nothing? File (or follow up) the EPFiGMS grievance asking for settlement and 12% penal interest." }];
    if (c.type === "pay") return [
      { d: c.due || t, t: "Bank's deadline to put the money back. After this, ₹100 per day compensation is due." },
      { d: t, t: "Complain to your bank (app, branch or email) and note the complaint number." },
      { d: addDays(t, 30), t: "No reply in 30 days, or a bad reply? File on cms.rbi.org.in (RBI Ombudsman, free)." },
      { d: addDays(t, 30 + 85), t: "Last safe week: RBI won't take complaints filed more than 90 days after the bank's deadline or last reply." }];
    if (c.type === "job") {
      var jd = c.due || t;
      return [
        { d: jd, t: c.reason === "j_gratuity" ? "Employer's deadline to pay gratuity (30 days). After this, interest is due." : "Employer's deadline for your final wages (two working days)." },
        { d: t, t: "Email HR the letter below and ask for payment within 7 days, with an itemised statement." },
        { d: addDays(t, 8), t: "Still not paid? File the claim with the labour department's authority (" + (c.reason === "j_gratuity" ? "controlling authority for gratuity" : "section 45, Code on Wages") + ")." },
        { d: addDays(jd, 365 * 3 - 30), t: "Last safe month: claims under section 45 must be filed within three years (later only with a good reason)." }];
    }
    if (c.type === "loan") {
      var ld = c.due || t;
      return [
        { d: ld, t: c.reason === "n_recovery" ? "Ask the lender to stop recovery and confirm closure in writing."
          : !c.due ? (c.loanKind === "gold" ? "Ask the lender in writing to return your pledged gold now." : "Ask the lender in writing for your NOC / closure letter and papers now.")
          : c.loanKind === "gold" ? "Lender's deadline to return your pledged gold (7 working days). After this, ₹5,000 a day is owed for its delay."
          : "Lender's deadline to return your papers. After this, ₹5,000 a day is owed for its delay." },
        { d: t, t: "Send the letter to the lender's grievance / nodal officer and note the complaint number." },
        { d: addDays(t, 30), t: "No reply in 30 days, or a bad reply? File on cms.rbi.org.in (RBI Ombudsman, free)." },
        { d: addDays(t, 30 + 85), t: "Last safe week to file with the RBI Ombudsman (90 days after the timeline ends or the last reply)." }];
    }
    if (c.type === "credit") {
      var dd = c.dispute || t;
      return [
        { d: dd, t: "Raise the dispute with the credit bureau and write to the lender (keep the dispute ID)." },
        { d: addDays(dd, 30), t: "30-day limit. Not fixed? ₹100 per day compensation starts, and you can complain on cms.rbi.org.in." },
        { d: addDays(dd, 30 + 85), t: "Last safe week to file with the RBI Ombudsman (90 days after the timeline ends or the last reply)." }];
    }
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
      return ["BEGIN:VEVENT", "UID:cs-" + Date.now() + "-" + i + "@atkapaisa", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
        "DTSTART;VALUE=DATE:" + p(x.d), "DTEND;VALUE=DATE:" + p(addDays(x.d, 1)), "SUMMARY:AtkaPaisa: claim " + (c.claim || "") + " – next step",
        "DESCRIPTION:" + x.t.replace(/[,;]/g, " "), "END:VEVENT"].join("\r\n");
    });
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AtkaPaisa//EN"].concat(ev).concat(["END:VCALENDAR"]).join("\r\n");
  }
  function download(name, text, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain" }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- input checks: impossible or contradictory answers ---------- */
  var LBL = { first: "policy start date", admission: "admission date", decided: "rejection letter date", lastDoc: "date you sent the last document", event: "date of death", polLife: "policy issue / revival date",
    filed: "date you filed the claim", txn: "transaction date", reversed: "date the money came back", lastDay: "last working day", paidOn: "date you were paid",
    closed: "date you repaid the loan", docsGot: "date you got the papers back", dispute: "date you raised the dispute", fixed: "date it was corrected", tdrDate: "date you filed the TDR / cancelled", arrived: "arrival date", fCancel: "date the ticket was cancelled", fRefund: "date the refund came", siDate: "date the sum insured was increased" };
  var NEEDED = {
    pay: [["txn", "the transaction date"]], credit: [["dispute", "the date you raised the dispute"]], job: [["lastDay", "your last working day"]],
    loan: [["closed", "the date you repaid the loan"]], flight: [["fCancel", "the date the ticket was cancelled", ["f_refund"]]], pf: [["filed", "the date you filed the claim", ["p_delay"]]]
  };
  function validate(c) {
    var err = [], d = c.dates || {};
    (NEEDED[c.type] || []).forEach(function (n) {
      if (n[2] && n[2].indexOf(c.reason) < 0) return;
      if (c.reason === "n_recovery") return;
      if (!d[n[0]]) err.push("Please enter " + n[1] + " – every deadline and amount is worked out from it.");
    });
    if (c.type === "train" && c.reason === "t_late" && c.delayHrs > 3 && !c.travelled && c.tdrStatus === "no") err.push("Please say whether you travelled on the train – the full refund is only for passengers who don't travel.");
    Object.keys(d).forEach(function (k) {
      var x = d[k]; if (!x) return;
      if (x > c.today) err.push("The " + LBL[k] + " (" + fmt(x) + ") is in the future.");
      else if (x.getFullYear() < 1950) err.push("The " + LBL[k] + " (" + fmt(x) + ") looks wrong – please check the year.");
    });
    var before = function (a, b, msg) { if (d[a] && d[b] && d[b] < d[a]) err.push(msg.replace("%a", fmt(d[a])).replace("%b", fmt(d[b]))); };
    before("txn", "reversed", "The money can't come back (%b) before the transaction (%a).");
    before("lastDay", "paidOn", "You were paid (%b) before your last working day (%a). If you were paid in advance, leave the payment date empty.");
    before("closed", "docsGot", "You got the papers back (%b) before you repaid the loan (%a).");
    before("fCancel", "fRefund", "The refund (%b) can't come before the ticket was cancelled (%a).");
    before("dispute", "fixed", "It was corrected (%b) before you raised the dispute (%a).");
    before("admission", "decided", "The rejection letter (%b) is dated before the admission (%a).");
    before("first", "admission", "The admission (%b) is before the policy started (%a). Treatment before the policy began isn't covered – check the dates.");
    before("polLife", "event", "The date of death (%b) is before the policy started (%a) – check the dates.");
    document.querySelectorAll('#checker input[inputmode="numeric"], #checker input[inputmode="decimal"], #checker input[type="number"]').forEach(function (e) {
      var v = (e.value || "").trim();
      if (!v || !shown(e)) return;
      if (isNaN(parseFloat(v.replace(/[, ₹]/g, "").replace(/\/-$/, "")))) { var lb = document.querySelector('label[for="' + e.id + '"]'); err.push("We couldn't read “" + v.slice(0, 30) + "” as a number" + (lb ? " in “" + lb.textContent.replace(/\s*\(.*$/, "").trim() + "”" : "") + ". Please enter digits only, e.g. 25000."); }
    });
    if (c.amount !== null && c.amount <= 0) err.push("The amount must be more than zero.");
    if (c.claimed !== null && c.claimed <= 0) err.push("The amount claimed must be more than zero.");
    if (c.claimed > 0 && c.paid !== null && c.paid > c.claimed) err.push("The amount paid (" + rupees(c.paid) + ") is more than the amount claimed (" + rupees(c.claimed) + ").");
    if (c.years !== null && (c.years < 0 || c.years > 60)) err.push("Years of service should be between 0 and 60.");
    if (c.delayHrs !== null && c.delayHrs !== undefined && (c.delayHrs < 0 || c.delayHrs > 72)) err.push("The delay should be in hours, between 0 and 72.");
    if (c.fDelayHrs !== null && c.fDelayHrs !== undefined && (c.fDelayHrs < 0 || c.fDelayHrs > 96)) err.push("The flight delay should be in hours, between 0 and 96.");
    if (c.fBasic !== null && c.fBasic !== undefined && c.fBasic <= 0 || c.fTotal !== null && c.fTotal !== undefined && c.fTotal <= 0) err.push("The fare must be more than zero.");
    if (c.fare !== null && c.fare !== undefined && c.fare <= 0) err.push("The fare must be more than zero.");
    if (c.dep && c.arr && c.arr < c.dep) err.push("The arrival (" + fmt(c.arr) + ") is before the departure (" + fmt(c.dep) + ").");
    if (c.basic !== null && c.basic < 0) err.push("Monthly basic pay can't be negative.");
    if (c.eligibleRent !== null && c.eligibleRent < 0 || c.actualRent !== null && c.actualRent < 0) err.push("Room rent can't be negative.");
    return err;
  }

  /* ---------- run ---------- */
  function parseDateTime(dId, tId) {
    var d = parseDate(dId); if (!d) return null;
    var t = val(tId).match(/^(\d{1,2}):(\d{2})/);
    d = new Date(d.getTime()); if (t) d.setHours(+t[1], +t[2], 0, 0); else d.setHours(23, 59, 0, 0);
    d.timeKnown = !!t; return d;
  }
  function collect() {
    if (!TYPE) return { type: "", today: new Date(), dates: {} };
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var first = parseDate("firstDate"), adm = parseDate("admDate"), dec = parseDate("decDate"), last = parseDate("lastDocDate");
    var k = $("reason").value || (TYPE === "health" ? "other" : CS.REASONS_BY_TYPE[TYPE].slice(-1)[0]);
    var pol = parseDate("lifeDate"), ev = parseDate("eventDate");
    if (TYPE === "life") { first = pol; adm = ev; last = parseDate("lifeDocDate"); }
    if (TYPE === "pf") last = parseDate("pfDate");
    return {
      type: TYPE, event: ev, filed: parseDate("pfDate"), txn: parseDate("txnDate"), reversed: parseDate("revDate"), amount: num("txnAmt"),
      lastDay: parseDate("lastDay"), paidOn: parseDate("paidDate"), dues: num("duesAmt"), employer: val("employer"), years: num("svcYears"), basic: num("lastBasic"),
      empType: radio("empType"), fixedTerm: radio("fixedTerm"), closed: parseDate("closeDate"), docsGot: parseDate("docsDate"), loanKind: radio("loanKind"), docsLost: radio("docsLost"), goldTaken: radio("goldTaken"),
      dispute: parseDate("dispDate"), fixed: parseDate("fixDate"), uan: val("uan"), bank: val("bankName"), txnRef: val("txnRef"), lender: val("lender"),
      today: today, situation: radio("situation") || "rejected", insurer: val("insurer"), reason: k, reasonName: R[k] ? R[k].name : "",
      months: first ? monthsBetween(first, adm || today) : null, admission: adm, decided: dec,
      daysSinceDocs: last ? Math.round((today - last) / DAY) : null,
      claimed: num("amtClaimed"), paid: num("amtPaid"), clause: radio("clause"),
      pedDisclosed: radio("pedDisclosed"), pedWhen: radio("pedWhen"), pedMonths: num("pedMonths"),
      waitMonths: num("waitMonths"), ported: radio("ported"),
      doctorAdvised: radio("doctorAdvised"), dayCare: radio("dayCare"),
      docsNow: radio("docsNow"), docsSent: radio("docsSent"), lateReason: radio("lateReason"),
      deductOnExcluded: radio("deductOnExcluded"), eligibleRent: num("eligibleRent"), actualRent: num("actualRent"),
      consumablesCover: radio("consumablesCover"), paidSelf: radio("paidSelf"),
      name: val("yName"), address: val("yAddress"), contact: val("yContact"), policy: val("policyNo"), claim: val("claimNo"),
      patient: val("patient"), hospital: val("hospital"),
      siUp: radio("siUp"), siOld: num("siOld"), siDate: parseDate("siDate"),
      now: new Date(), trainNo: val("trainNo"), pnr: val("pnr"), dep: parseDateTime("depDate", "depTime"), arr: parseDateTime("arrDate", "arrTime"),
      delayHrs: num("delayHrs"), fare: num("fare"), travelled: radio("travelled"), linked: radio("linked"), tteCert: radio("tteCert"),
      airline: val("airline"), flightNo: val("flightNo"), fPnr: val("fPnr"), fDate: parseDate("flightDate"), fBasic: num("fBasic"), fTotal: num("fTotal"),
      fBlock: radio("fBlock"), fNotice: radio("fNotice"), fChose: radio("fChose"), fCause: radio("fCause"), fCheckin: radio("fCheckin"), fVolunteer: radio("fVolunteer"), fDbAlt: radio("fDbAlt"),
      fDelayHrs: num("fDelayHrs"), fDelayBlock: radio("fDelayBlock"), fFlew: radio("fFlew"), fCare: radio("fCare"), fIntl: radio("fIntl"), fDist: radio("fDist"),
      fWho: radio("fWho"), fPaidVia: radio("fPaidVia"), fShell: radio("fShell"), fCancelDate: parseDate("fCancelDate"), fRefund: parseDate("fRefDate"),
      ticketKind: radio("ticketKind") || "eticket", tdrStatus: radio("tdrStatus") || "no", tdrDate: parseDate("tdrDate"),
      dates: TYPE === "life" ? { polLife: pol, event: ev, lastDoc: last, decided: dec }
        : TYPE === "health" ? { first: first, admission: adm, decided: dec, lastDoc: last, siDate: parseDate("siDate") }
        : TYPE === "pf" ? { filed: last } : TYPE === "pay" ? { txn: parseDate("txnDate"), reversed: parseDate("revDate") }
        : TYPE === "job" ? { lastDay: parseDate("lastDay"), paidOn: parseDate("paidDate") }
        : TYPE === "loan" ? { closed: parseDate("closeDate"), docsGot: parseDate("docsDate") }
        : TYPE === "credit" ? { dispute: parseDate("dispDate"), fixed: parseDate("fixDate") }
        : TYPE === "train" ? { tdrDate: parseDate("tdrDate"), arrived: parseDate("arrDate") }
        : TYPE === "flight" ? { fCancel: parseDate("fCancelDate"), fRefund: parseDate("fRefDate") } : {}
    };
  }

  var A = function (u, t) { return '<a href="' + u + '" target="_blank" rel="noopener">' + t + "</a>"; };
  var WHERE = {
    train: "(1) IRCTC app or website → My Bookings / My Transactions → Cancel / File TDR (counter tickets: any station reservation counter)" + src("railRules") + "; (2) " + A("https://railmadad.indianrailways.gov.in/", "Rail Madad") + " or helpline 139" + src("railMadad") + "; (3) " + A("https://e-jagriti.gov.in/", "e-Jagriti") + " (consumer commission)" + src("ejagriti") + ".",
    flight: "(1) the airline's customer care, then its Nodal Officer and Appellate Authority (every airline must appoint them – details on its website); ask for the complaint reference number" + src("dgcaCarText") + "; (2) " + A("https://airsewa.gov.in/", "AirSewa") + " (portal or app)" + src("airsewa") + "; (3) " + A("https://e-jagriti.gov.in/", "e-Jagriti") + " (consumer commission)" + src("ejagriti") + ".",
    health: "(1) the grievance email on your policy or rejection letter; (2) " + A("https://bimabharosa.irdai.gov.in/", "bimabharosa.irdai.gov.in") + " or complaints@irdai.gov.in;" + src("bimaBharosa") + " (3) " + A("https://www.cioins.co.in/", "cioins.co.in") + src("ombudsman"),
    pf: "(1) " + A("https://epfigms.gov.in/", "epfigms.gov.in") + " (log in with your UAN)" + src("epfigms") + "; (2) your employer's HR or payroll team.",
    pay: "(1) your bank's app, branch or grievance email – note the complaint number; (2) after 30 days, " + A("https://cms.rbi.org.in/", "cms.rbi.org.in") + " or crpc@rbi.org.in" + src("rbiIos"),
    job: "(1) HR / payroll, in writing (email is fine – keep the sent copy); (2) if unpaid, the authority under section 45 of the Code on Wages at your state labour department (for gratuity, the controlling authority under the Code on Social Security)" + src("wages45") + "; (3) government employees: your department's grievance cell or " + A("https://pgportal.gov.in/", "pgportal.gov.in") + ".",
    loan: "(1) the lender's grievance / nodal officer (details on its website); (2) after 30 days, " + A("https://cms.rbi.org.in/", "cms.rbi.org.in") + src("rbiIos"),
    credit: "(1) the lender's grievance/nodal officer; (2) the dispute form on the credit bureau's website; (3) after 30 days, " + A("https://cms.rbi.org.in/", "cms.rbi.org.in") + src("rbiIos")
  };
  var LABEL = { strong: ["Strong case", "The rules are on your side. Send the letter below – most people never do."],
    fair: ["Worth fighting", "You have real arguments. The outcome will depend on your documents, so gather them first."],
    fix: ["Fixable", "This is usually a details problem, not a final no. Fix it and file again – the steps are below."],
    uphill: ["Uphill", "The rules lean the other way here. You can still ask for the reason and evidence in writing – it costs nothing and sometimes changes the answer."],
    wait: ["Not due yet", "The deadline hasn't passed. Note the date below – if it slips, come back and your letter will be ready."],
    none: ["Nothing owed", "From the dates you entered, the rule was followed, so no compensation is due. If something else went wrong, pick that problem instead."] };

  function run() {
    var c = collect();
    if (!c.reason) { $("reason").focus(); return; }
    var errs = validate(c);
    if (errs.length) {
      $("result").innerHTML = '<div class="verdict v-check"><div class="vt">Please check your answers</div><p>Something is missing or can\'t be right, so we haven\'t worked anything out yet – a guessed deadline could cost you money.</p></div><ul class="pts">' + errs.map(function (x) { return '<li class="no">' + esc(x) + "</li>"; }).join("") + "</ul>";
      $("result").hidden = false; $("outcome").hidden = true;
      track("cs-input-error/" + c.type);
      $("result").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    var ev = evaluate(c), L = letters(c, ev), tl = timeline(c);
    var h = '<div class="verdict v-' + ev.level + '"><div class="vt">' + LABEL[ev.level][0] + '</div><p>' + LABEL[ev.level][1] + '</p></div>';
    h += '<h3>Why</h3><ul class="pts">' + ev.pts.map(function (p) { return '<li class="' + (p.ok === true ? "ok" : p.ok === false ? "no" : "info") + '">' + p.t + (p.s ? src(p.s) : "") + "</li>"; }).join("") + "</ul>";
    if (ev.notes.length) h += '<div class="warn">' + ev.notes.join("<br><br>") + "</div>";
    if (ev.level === "none") {
      h += reportBox(c);
      $("result").innerHTML = h; $("result").hidden = false; $("outcome").hidden = true; bindReport(c);
      track("cs-check/" + c.type + "/" + c.reason + "/none");
      $("result").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    h += reminderBox(c);
    var VP = "https://visaphotobooth.com/";
    var itemTool = function (g) {
      if (/ticket|boarding pass|screenshot|sms|cancellation (sms|confirmation)/i.test(g)) return ["photos-to-pdf/", "Screenshots → one PDF"];
      if (/aadhaar|pan\b|bank statement|passbook|cheque|credit report|statement or app screenshot|account statement/i.test(g)) return ["redact-document/", "Hide account / Aadhaar numbers first"];
      if (/pay slips|relieving|offer letter|sanction letter|closure|sale deed/i.test(g)) return ["merge-pdf/", "Combine these into one PDF"];
      if (/bill|receipt|discharge|report|prescription|certificate/i.test(g)) return ["photos-to-pdf/", "Photos of these → one PDF"];
      return null;
    };
    h += "<h3>Gather these</h3><ul class=\"check\">" + ev.gather.map(function (g) { var t = itemTool(g); return "<li>" + esc(g) + (t ? ' <a class="item-tool" href="' + VP + t[0] + '" target="_blank" rel="noopener" data-h="item-' + t[0] + '">' + t[1] + " →</a>" : "") + "</li>"; }).join("") + "</ul>";
    if (c.type !== "train") h += '<div class="helpers"><b>Get your documents ready</b> <span class="muted small">– free tools on VisaPhotoBooth, files stay on your device</span><div class="hl-row">' +
      [["photos-to-pdf/", "📷", "Photos of bills → one PDF"], ["merge-pdf/", "🗂️", "Combine PDFs into one"], ["compress-pdf/", "📉", "Shrink a PDF under the upload limit"], ["redact-document/", "🙈", "Hide Aadhaar / account numbers"]]
      .map(function (x) { return '<a class="hl-btn" href="' + VP + x[0] + '" target="_blank" rel="noopener" data-h="' + x[0] + '"><span>' + x[1] + "</span>" + x[2] + "</a>"; }).join("") + "</div></div>";
    h += '<h3>Your deadlines</h3><ol class="tl">' + tl.map(function (x) { return "<li><b>" + fmt(x.d) + "</b> – " + x.t + "</li>"; }).join("") + "</ol>";
    h += '<p><button class="btn ghost" id="icsBtn" type="button">Add these reminders to my calendar</button></p>';
    h += '<div class="savecase"><button class="btn" id="saveCaseBtn" type="button">📌 Save to My cases</button> <span class="muted small" id="saveCaseNote">Keeps the deadlines and lets you track replies – only on this phone. <a href="/cases/">My cases</a></span></div>';
    h += contactBox(c);
    h += '<h3>Your letters</h3><p class="muted">Edit anything in square brackets. Nothing here leaves your device.</p>';
    h += '<div class="tabs" role="tablist">' + L.map(function (x, i) { return '<button type="button" class="tab' + (i ? "" : " on") + '" data-t="' + i + '">' + (i + 1) + ". " + x[0] + "</button>"; }).join("") + "</div>";
    h += '<textarea id="letterOut" rows="18" spellcheck="true" aria-label="Letter text – edit before sending"></textarea>';
    var toAddr = sendTo(c);
    if (FILE_AT[c.type]) h += '<div class="pack"><div><b>📝 Filing on ' + FILE_AT[c.type] + '?</b><p class="small">See what goes in each box of the official form, with a Copy button for each. Then save your complaint number to get the next date.</p></div><button class="btn" type="button" id="fileBtn">Fill the official form</button></div>';
    h += '<div class="pack"><div><b>📦 Your claim pack</b><p class="small">One printable file with everything: the letter, your deadlines, what to attach and a log of what you sent. Print it or save it as PDF – that\'s your whole case in one place.</p></div><button class="btn" type="button" id="packBtn">Get my claim pack</button></div>';
    h += '<div class="row"><button class="btn" type="button" id="shareBtn">Share / send</button>' + (toAddr ? '<a class="btn ghost" id="mailBtn" href="#">✉️ Email to ' + esc(toAddr) + "</a>" : "") + '<button class="btn ghost" type="button" id="copyBtn">Copy</button><button class="btn ghost" type="button" id="dlBtn">Download .txt</button><button class="btn ghost" type="button" id="printBtn">Print / save PDF</button></div>';
    h += '<p class="attach-nudge">📎 <b>Attaching documents to this complaint?</b> Portals and emails often limit file size. <a class="item-tool" href="' + VP + 'merge-pdf/" target="_blank" rel="noopener" data-h="letter-merge-pdf/">Combine them into one PDF</a> · <a class="item-tool" href="' + VP + 'compress-pdf/" target="_blank" rel="noopener" data-h="letter-compress-pdf/">shrink it</a> · <a class="item-tool" href="' + VP + 'sign-pdf/" target="_blank" rel="noopener" data-h="letter-sign-pdf/">sign the letter</a> – free, on your device.</p>';
    h += '<p class="muted small">Where to send: ' + WHERE[c.type === "life" ? "health" : c.type] + "</p>";
    h += reportBox(c);
    $("result").innerHTML = h; $("result").hidden = false; $("outcome").hidden = false; setOutcome(c.type); bindReport(c); bindReminder(c);
    $("saveCaseBtn").addEventListener("click", function () {
      var r; try { r = saveCase(c, ev, tl, L).how; } catch (e) { $("saveCaseNote").textContent = "Couldn't save on this phone (private browsing may block it)."; return; }
      $("saveCaseNote").innerHTML = (r === "updated" ? "Updated in" : "Saved to") + ' <a href="/cases/">My cases</a> on this phone.';
      $("saveCaseBtn").disabled = true; track("cs-case-" + r + "/" + c.type);
    });
    if ($("fileBtn")) $("fileBtn").addEventListener("click", function () {
      var r; try { r = saveCase(c, ev, tl, L); } catch (e) { track("cs-file-nosave"); location.href = "/file-complaint/?for=" + FILE_GROUP[c.type]; return; }
      track("cs-file-from-result/" + c.type); location.href = "/file-complaint/?case=" + encodeURIComponent(r.id);
    });
    document.querySelectorAll("#result .ct-link").forEach(function (l) { l.addEventListener("click", function () { track("cs-contact/" + l.getAttribute("data-ct").replace(/[^a-z0-9]+/gi, "-").toLowerCase()); }); });
    document.querySelectorAll("#result .hl-btn, #result .item-tool").forEach(function (l) { l.addEventListener("click", function () { track("cs-to-vpb/" + l.getAttribute("data-h").replace(/\//g, "")); }); });

    var cur = 0, out = $("letterOut"); out.value = L[0][1];
    var drafts = L.map(function (x) { return x[1]; });
    document.querySelectorAll(".tab").forEach(function (b) {
      b.addEventListener("click", function () {
        drafts[cur] = out.value; cur = +b.getAttribute("data-t"); out.value = drafts[cur];
        document.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("on", x === b); });
      });
    });
    $("copyBtn").onclick = function () { out.select(); try { navigator.clipboard.writeText(out.value); } catch (e) { document.execCommand("copy"); } $("copyBtn").textContent = "Copied"; setTimeout(function () { $("copyBtn").textContent = "Copy"; }, 1500); };
    $("shareBtn").onclick = function () {
      var t = out.value;
      if (navigator.share) { navigator.share({ title: "AtkaPaisa – " + L[cur][0], text: t }).then(function () { track("cs-share-letter"); }).catch(function () {}); }
      else { location.href = "mailto:?subject=" + encodeURIComponent(L[cur][0]) + "&body=" + encodeURIComponent(t.slice(0, 1800)); }
    };
    $("dlBtn").onclick = function () { download("atkapaisa-" + slug(L[cur][0]) + ".txt", out.value); };
    if ($("mailBtn")) $("mailBtn").onclick = function (e) { e.preventDefault(); drafts[cur] = out.value; location.href = mailHref(toAddr, out.value); track("cs-mail-direct/" + c.type); };
    $("packBtn").onclick = function () { drafts[cur] = out.value; if (claimPack(c, ev, tl, L[cur][0], out.value, toAddr)) track("cs-claim-pack/" + c.type + "/" + c.reason); };
    $("printBtn").onclick = function () { var w = window.open("", "_blank"); if (!w) return; w.document.write("<pre style='white-space:pre-wrap;font:14px/1.5 Georgia,serif;max-width:700px;margin:40px auto'>" + esc(out.value) + "</pre>"); w.document.close(); w.print(); };
    $("icsBtn").onclick = function () { download("atkapaisa-reminders.ics", ics(c), "text/calendar"); track("cs-reminders"); };

    save(c, ev.level);
    track("cs-check/" + c.type + "/" + c.reason + "/" + ev.level);
    $("result").scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(installBar, 4000);
  }

  /* ---------- claim pack: everything for one case on one printable page ---------- */
  function strip(h) { var d = document.createElement("div"); d.innerHTML = String(h || ""); return (d.textContent || "").replace(/\s+/g, " ").trim(); }
  function sendTo(c) {
    var k = contactsFor(c)[0]; if (!k || k.kind === "bureau") return null;
    if (!k.kind) return k.ok >= 1 && k.email ? k.email : null;
    return k.gro || k.pno || null;
  }
  function mailHref(to, body) {
    var lines = body.split("\n"), subj = (lines.filter(function (l) { return /^Subject:/.test(l); })[0] || "Complaint").replace(/^Subject:\s*/, "");
    return "mailto:" + encodeURIComponent(to || "").replace(/%40/g, "@") + "?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(body.slice(0, 1800));
  }
  function claimPack(c, ev, tl, letterName, letterText, toAddr) {
    var w = window.open("", "_blank"); if (!w) return false;
    var title = (c.reasonName || CS.TYPE_LABEL[c.type] || "My case"), who = caseWho(c);
    var why = ev.pts.map(function (p) { var s = p.s && S[p.s] ? " [Source: " + S[p.s].t + " – " + S[p.s].u + "]" : ""; return "<li>" + (p.ok === true ? "✔ " : p.ok === false ? "✖ " : "• ") + esc(strip(p.t)) + '<span class="s">' + esc(s) + "</span></li>"; }).join("");
    var css = "body{font:14px/1.5 Georgia,serif;max-width:760px;margin:28px auto;padding:0 18px;color:#111}h1{font-size:22px;margin:0}h2{font-size:16px;margin:22px 0 6px;border-bottom:1px solid #999;padding-bottom:3px}.s{color:#555;font-size:11px}.v{border:2px solid #111;padding:8px 12px;margin:12px 0;font-weight:bold}pre{white-space:pre-wrap;font:13px/1.5 Georgia,serif;border:1px solid #bbb;padding:12px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:6px;text-align:left;height:22px}ul.chk{list-style:none;padding-left:4px}.m{color:#555;font-size:12px}@media print{.np{display:none}h2{break-after:avoid}pre{break-inside:auto}}";
    var html = "<!doctype html><html><head><meta charset='utf-8'><title>AtkaPaisa claim pack – " + esc(title) + "</title><style>" + css + "</style></head><body>" +
      "<p class='np'><button onclick='window.print()' style='font-size:16px;padding:8px 16px'>Print / Save as PDF</button></p>" +
      "<h1>Claim pack: " + esc(title) + "</h1><p class='m'>" + esc(who ? who + " · " : "") + "Made on " + esc(fmt(c.today)) + " with AtkaPaisa (atkapaisa.com) – free, nothing was uploaded. Rules checked " + esc(window.CS_CHECKED || "") + ".</p>" +
      "<div class='v'>" + esc(LABEL[ev.level][0]) + " – " + esc(LABEL[ev.level][1]) + "</div>" +
      "<h2>1. What the rules say</h2><ul>" + why + "</ul>" + (ev.notes.length ? "<p>" + esc(strip(ev.notes.join(" "))) + "</p>" : "") +
      "<h2>2. Send this – " + esc(letterName) + "</h2>" + (toAddr ? "<p>To: <b>" + esc(toAddr) + "</b></p>" : "") + "<pre>" + esc(letterText) + "</pre>" +
      "<p><b>Where to send:</b> " + esc(strip(WHERE[c.type === "life" ? "health" : c.type] || "")) + "</p>" +
      "<h2>3. Attach these</h2><ul class='chk'>" + ev.gather.map(function (g) { return "<li>☐ " + esc(g) + "</li>"; }).join("") + "</ul>" +
      "<h2>4. Your deadlines</h2><table><tr><th>Date</th><th>What to do</th><th>Done?</th></tr>" + tl.map(function (x) { return "<tr><td>" + esc(fmt(x.d)) + "</td><td>" + esc(strip(x.t)) + "</td><td></td></tr>"; }).join("") + "</table>" +
      "<h2>5. Log of what you sent and heard back</h2><table><tr><th>Date</th><th>Sent to / heard from</th><th>Complaint / reference no.</th><th>What they said</th></tr>" + "<tr><td></td><td></td><td></td><td></td></tr>".repeat(6) + "</table>" +
      "<p class='m'>Need clean copies to attach? Free tools that keep files on your phone: visaphotobooth.com/photos-to-pdf/ (photos → PDF), /merge-pdf/, /compress-pdf/, /redact-document/ (hide Aadhaar / account numbers), /sign-pdf/.</p>" +
      "<p class='m'>Keep this with copies of everything you send. Track replies and get the next step at atkapaisa.com/cases/ (My cases – saved on your phone only). AtkaPaisa is a free self-help tool, not a law firm, and this is not legal advice.</p></body></html>";
    w.document.write(html); w.document.close();
    return true;
  }

  /* ---------- free departure reminder (train): phone calendar, no server, no sign-up ---------- */
  function trainReminder(c) {
    if (!c.dep || !c.dep.timeKnown) return null;
    var at = new Date(c.dep.getTime() - 4 * HOUR), at2 = new Date(c.dep.getTime() - 1 * HOUR);
    if (at2 < c.now) return null;
    if (at < c.now) at = new Date(c.now.getTime() + 5 * 60000);
    var title = "Check train " + (c.trainNo || "") + " – late 3+ hrs? Cancel/TDR before it leaves";
    var body = "Check the live delay at your station: https://enquiry.indianrail.gov.in/mntes/ . If the train is MORE than 3 hours late and you won't travel, cancel the ticket / file TDR on IRCTC BEFORE it actually leaves – you get the full fare back. Help: https://atkapaisa.com/?type=train";
    return { at: at, at2: at2, title: title, body: body };
  }
  function utc(d) { return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); }
  function trainIcs(rm, c) {
    var ev = function (d, i, t) {
      return ["BEGIN:VEVENT", "UID:ap-train-" + d.getTime() + "-" + i + "@atkapaisa.com", "DTSTAMP:" + utc(new Date()), "DTSTART:" + utc(d), "DTEND:" + utc(new Date(d.getTime() + 15 * 60000)),
        "SUMMARY:" + t, "DESCRIPTION:" + rm.body.replace(/([,;])/g, "\\$1"), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + t, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"].join("\r\n");
    };
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AtkaPaisa//Train reminder//EN", "METHOD:PUBLISH",
      ev(rm.at, 1, rm.title), ev(rm.at2, 2, "Last check: train " + (c.trainNo || "") + " – cancel/TDR now if 3+ hrs late"), "END:VCALENDAR"].join("\r\n");
  }
  function gcalLink(rm) {
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(rm.title) + "&dates=" + utc(rm.at) + "/" + utc(new Date(rm.at.getTime() + 15 * 60000)) + "&details=" + encodeURIComponent(rm.body);
  }
  /* ---------- where to send it: official grievance contacts ---------- */
  function contactsFor(c) {
    var C = CS.CONTACTS || [], out = [];
    if ((c.type === "health" || c.type === "life") && c.insurer) C.forEach(function (k) { if (!k.kind && k.n === c.insurer) out.push(k); });
    var typed = (c.type === "pay" ? c.bank : c.type === "credit" || c.type === "loan" ? c.lender : "") || "";
    typed = typed.trim();
    if (typed) C.forEach(function (k) { if (k.m && k.kind !== "bureau" && k.m.test(typed)) out.push(k); });
    if (c.type === "credit") C.forEach(function (k) { if (k.kind === "bureau") out.push(k); });
    return out;
  }
  function insurerEmail(c) { var k = contactsFor(c)[0]; return k && !k.kind && k.ok >= 1 && k.email ? k.email : null; }
  function mailto(e) { return '<a href="mailto:' + esc(e) + '">' + esc(e) + "</a>"; }
  function srcName(k) { return CS.CONTACT_SRC[k] && CS.CONTACT_SRC[k][1] ? '<a href="' + CS.CONTACT_SRC[k][1] + '" target="_blank" rel="noopener">' + esc(CS.CONTACT_SRC[k][0]) + "</a>" : "the company's own website"; }
  function contactBox(c) {
    var ks = contactsFor(c), checked = fmt(new Date(CS.CONTACTS_CHECKED + "T00:00:00")), h = "";
    ks.forEach(function (k) {
      h += '<div class="ct"><b>' + esc(k.n) + "</b>" + (k.note ? ' <span class="muted small">(' + esc(k.note) + ")</span>" : "");
      if (k.email) h += "<p>Grievance Redressal Officer: " + mailto(k.email) + ' <span class="ct-ok ct-' + (k.ok === 2 ? "2" : "1") + '">' + (k.ok === 2 ? "✓ matches in two official lists" : "from one official list – check it against your policy or letter") + "</span></p>";
      if (k.alt) h += "<p>The official lists show different addresses:</p><ul class=\"small\">" + k.alt.map(function (a) { return "<li>" + mailto(a[0]) + " – " + srcName(a[1]) + "</li>"; }).join("") + "</ul><p class=\"small\">Use the one printed on your policy, rejection letter or the company's website. Sending to both is fine.</p>";
      if (k.gro) h += "<p>Grievance Redressal Officer: " + mailto(k.gro) + "</p>";
      if (k.pno) h += "<p>Principal Nodal Officer" + (k.gro ? "" : " (escalate here if the first reply doesn't solve it)") + ": " + mailto(k.pno) + "</p>";
      if (k.phone) h += '<p class="small">Grievance helpline: <a href="tel:' + k.phone.replace(/\s/g, "") + '">' + esc(k.phone) + "</a></p>";
      if (k.url) h += '<p><a class="ct-link" href="' + k.url + '" target="_blank" rel="noopener" data-ct="' + esc(k.n) + '">' + (k.kind === "bureau" ? "Raise a dispute on " + esc(k.n) + "'s website" : "Official grievance page") + " →</a></p>";
      h += '<p class="muted small">Source: ' + k.src.map(srcName).join(" · ") + " · checked " + checked + "</p></div>";
    });
    if (!ks.length || (c.type !== "credit" && !ks.some(function (k) { return k.kind !== "bureau"; }))) {
      if (c.type === "health" || c.type === "life") h += '<p class="small">Find your insurer\'s Grievance Redressal Officer on ' + srcName(c.type === "life" ? "cioLife" : "irdai") + ", or use the address printed on your policy or rejection letter.</p>";
      else if (c.type === "flight") h += '<p class="small">Every airline must appoint a <b>Nodal Officer</b> and an <b>Appellate Authority</b> for passenger complaints and give each complaint a reference number. Search the airline\'s website for "Nodal Officer" and email them the letter below.' + src("dgcaCarText") + ' If they don\'t sort it out, file on <a class="ct-link" data-ct="airsewa" href="https://airsewa.gov.in/" target="_blank" rel="noopener">AirSewa →</a></p>';
      else if (c.type === "pay" || c.type === "loan" || c.type === "credit") h += '<p class="small">RBI requires every bank to show its Principal Nodal Officer\'s name, email and phone on its website – search the bank\'s site for "Principal Nodal Officer". ' + (c.type === "pay" || c.type === "loan" ? "Type the bank's name above to see its details if we have them." : "") + "</p>";
      else return "";
    }
    return '<div class="contacts"><h3>📮 Where to send it</h3>' + h + "</div>";
  }

  function reminderBox(c) {
    if (c.type !== "train" || ["t_late", "t_connect"].indexOf(c.reason) < 0 || c.tdrStatus !== "no") return "";
    var rm = trainReminder(c);
    if (!rm) return '<div class="remind"><h3>⏰ Free reminder before departure</h3><p class="small">Enter the departure date <b>and time</b> above (for a journey that hasn\'t left yet) and check again – we\'ll set a reminder on your phone to check the delay 4 hours and 1 hour before the train is due, so you never miss the refund window.</p></div>';
    return '<div class="remind"><h3>⏰ Free reminder before departure</h3><p class="small">Your phone will remind you at <b>' + esc(fmtT(rm.at)) + "</b> and <b>" + esc(fmtT(rm.at2)) + "</b> to check the live delay – with the link and what to do. Nothing is sent to us; no sign-up.</p>" +
      '<p><button class="btn" type="button" id="trIcs">Add to phone calendar</button> <a class="btn ghost" id="trGcal" href="' + gcalLink(rm) + '" target="_blank" rel="noopener">Google Calendar</a></p></div>';
  }
  function bindReminder(c) {
    var b = $("trIcs"); if (!b) return;
    var rm = trainReminder(c);
    b.onclick = function () { download("train-" + (c.trainNo || "reminder") + "-check.ics", trainIcs(rm, c), "text/calendar"); track("cs-train-reminder/ics"); };
    $("trGcal").addEventListener("click", function () { track("cs-train-reminder/gcal"); });
  }

  /* ---------- report wrong information (anonymous: rule + issue only) ---------- */
  function reportBox(c) {
    return '<details class="report"><summary>Something here wrong or out of date? Tell us</summary><p class="small muted">Only the problem type and what\'s wrong are counted – nothing you typed. We re-check the rule against the official source.</p>' +
      '<select id="rIssue" aria-label="What looks wrong in this result"><option value="">What\'s wrong?</option><option value="rule-changed">A rule or deadline has changed</option><option value="wrong-amount">The amount or days look wrong</option><option value="bad-link">A source link is broken</option><option value="wrong-advice">The advice doesn\'t fit my case</option><option value="letter">Problem with the letter</option></select> ' +
      '<button class="btn ghost" type="button" id="rSend">Send</button><span class="hint" id="rNote"></span></details>';
  }
  function bindReport(c) {
    var b = $("rSend"); if (!b) return;
    b.onclick = function () {
      var i = val("rIssue"); if (!i) { $("rNote").textContent = " Pick one first."; return; }
      track("cs-report/" + c.type + "/" + c.reason + "/" + i); b.disabled = true; $("rNote").textContent = " Thank you – we'll re-check this rule.";
    };
  }

  /* ---------- outcome form: stages that fit the problem ---------- */
  var STAGES = {
    insurance: [["insurer", "Insurer replied"], ["bima-bharosa", "After Bima Bharosa"], ["ombudsman", "Insurance Ombudsman decided"], ["court", "Consumer commission"]],
    pf: [["epfo", "EPFO settled / replied"], ["refiled", "Filed the claim again"], ["epfigms", "After EPFiGMS grievance"], ["cpgrams", "After CPGRAMS"]],
    bank: [["bank", "Bank / lender replied"], ["rbi-ombudsman", "RBI Ombudsman decided"], ["court", "Consumer commission"]],
    credit: [["bureau", "Credit bureau corrected / replied"], ["lender", "Lender replied"], ["rbi-ombudsman", "RBI Ombudsman decided"]],
    job: [["employer", "Employer replied / paid"], ["labour", "Labour authority / controlling authority"], ["court", "Court / tribunal"]],
    train: [["irctc", "IRCTC refunded / replied"], ["railmadad", "After Rail Madad"], ["court", "Consumer commission"]],
    flight: [["airline", "Airline paid / replied"], ["airsewa", "After AirSewa"], ["court", "Consumer commission"]]
  };
  var RESULTS = [["paid-full", "Paid / fixed in full"], ["paid-part", "Partly paid / fixed"], ["still-rejected", "Still refused"], ["no-reply", "No reply"]];
  var OTEXT = { insurance: "the insurer, Bima Bharosa or the Ombudsman", pf: "EPFO", bank: "the bank, lender or RBI Ombudsman", credit: "the bureau, lender or RBI Ombudsman", job: "your employer or the labour authority", train: "IRCTC, the zonal railway or Rail Madad", flight: "the airline or AirSewa" };
  function stageKey(t) { return t === "health" || t === "life" ? "insurance" : t === "pay" || t === "loan" ? "bank" : STAGES[t] ? t : "insurance"; }
  function setOutcome(t) {
    var k = stageKey(t), st = $("oStage"), rs = $("oResult"); if (!st || !rs) return;
    fill(st, STAGES[k].concat([["gave-up", "I stopped pursuing it"]]));
    fill(rs, RESULTS);
    var p = $("oIntro"); if (p) p.textContent = "Come back when you hear from " + OTEXT[k] + ". Your report (just the organisation, problem, stage and result) builds the only public table of how these disputes end.";
    $("oNote").textContent = ""; $("outcomeBtn").disabled = false;
  }

  /* ---------- save on device + outcome ---------- */
  var KEY = "atkapaisa-case";
  function formValues() {
    var keep = {}; document.querySelectorAll("#checker input, #checker select, #checker textarea").forEach(function (e) {
      if (e.type === "radio") { if (e.checked && e.name !== "ctype") keep["r:" + e.name] = e.value; return; }
      if (!e.id || e.type === "file" || e.id === "letterText" || /^(rIssue|oStage|oResult)$/.test(e.id)) return;
      keep[e.id] = e.value;
    });
    return keep;
  }
  function save(c, level) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: formValues(), type: c.type, level: level, reason: c.reason, insurer: c.insurer, saved: Date.now() })); } catch (e) {}
  }

  /* ---------- My cases: several cases kept on this device only ---------- */
  var CASES = "atkapaisa-cases";
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function caseWho(c) { return c.type === "flight" ? [c.airline, c.flightNo, c.fPnr ? "PNR " + c.fPnr : ""].filter(Boolean).join(" · ") : c.type === "train" ? (c.trainNo ? "Train " + c.trainNo : "") + (c.pnr ? " · PNR " + c.pnr : "") : c.insurer && !/Other/.test(c.insurer) ? c.insurer : c.bank || c.lender || c.employer || (c.type === "pf" ? "EPFO" : ""); }
  var FILE_AT = { pf: "the EPFO portal (EPFiGMS)", pay: "the RBI Ombudsman portal", loan: "the RBI Ombudsman portal", credit: "the RBI Ombudsman portal", health: "Bima Bharosa", life: "Bima Bharosa" };
  var FILE_GROUP = { pf: "pf", pay: "rbi", loan: "rbi", credit: "rbi", health: "ins", life: "ins" };
  /* two claims with the same company and problem are the same case unless their claim / transaction numbers differ */
  function sameRef(a, b) { return ["claimNo", "txnRef", "policyNo"].every(function (k) { var x = String((a || {})[k] || "").trim().toLowerCase(), y = String((b || {})[k] || "").trim().toLowerCase(); return !x || !y || x === y; }); }
  function saveCase(c, ev, tl, L) {
    var list = []; try { list = JSON.parse(localStorage.getItem(CASES) || "[]"); } catch (e) {}
    if (!Array.isArray(list)) list = [];
    var who = caseWho(c), now = Date.now();
    var rec = { id: "c" + now.toString(36), created: now, updated: now, type: c.type, reason: c.reason, title: c.reasonName || CS.TYPE_LABEL[c.type] || c.type,
      who: who, level: ev.level, status: "notsent", tl: tl.map(function (x) { return { d: iso(x.d), t: x.t.replace(/<[^>]+>/g, "") }; }), v: formValues() };
    /* for the filing helper: the reasons in plain sentences, the day they were worked out, and what to ask for */
    rec.g = ev.pts.filter(function (p) { return p.l; }).map(function (p) { return p.l; }); rec.gOn = iso(c.today);
    var rl = (L || []).map(function (x) { return (/^Relief sought: (.+)$/m.exec(x[1]) || [])[1]; }).filter(Boolean)[0]; if (rl) rec.relief = rl;
    var same = list.filter(function (x) { return x && x.type === rec.type && x.reason === rec.reason && x.who === rec.who && sameRef(x.v, rec.v); })[0];
    if (same) { rec.id = same.id; rec.created = same.created; rec.status = same.status; rec.note = same.note;
      ["followUp", "reported", "filings", "reply", "file", "fileText"].forEach(function (k) { if (same[k] !== undefined) rec[k] = same[k]; });
      /* once a complaint is filed or answered, the dates follow from that, not from the checker */
      if ((Array.isArray(same.filings) && same.filings.length || same.reply) && Array.isArray(same.tl)) rec.tl = same.tl;
      list = list.map(function (x) { return x.id === same.id ? rec : x; }); }
    else list.unshift(rec);
    localStorage.setItem(CASES, JSON.stringify(list.slice(0, 50)));
    return { how: same ? "updated" : "saved", id: rec.id };
  }
  function restore() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || "null"); if (!d || !d.v) return null;
      $("resumeNote").hidden = false; $("outcome").hidden = false; return d;
    } catch (e) { return null; }
  }
  function applyValues(v) {
    Object.keys(v).forEach(function (k) { if (k === "r:ctype") return; if (k.indexOf("r:") === 0) setRadio(k.slice(2), v[k]); else if ($(k)) $(k).value = v[k]; });
  }
  function slug(s) { return String(s || "other").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function sendOutcome() {
    var stage = val("oStage"), res = val("oResult");
    if (!stage || !res) { $("oNote").textContent = "Pick both options first."; return; }
    var c = collect();
    track("cs-outcome/" + c.type + "/" + slug(c.insurer || c.bank || c.lender || c.airline || "na") + "/" + c.reason + "/" + stage + "/" + res);
    $("oNote").textContent = "Thank you. Only four words were counted – organisation, problem, stage and result – with no name, number or document. Once enough people report, the results appear on the Outcomes page.";
    $("outcomeBtn").disabled = true;
  }

  /* ---------- app mode, shared files, privacy controls ---------- */
  var deferred = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; });
  window.addEventListener("appinstalled", function () { track("cs-pwa-installed"); var b = $("cs-install"); if (b) b.remove(); });
  function standalone() { return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone; }
  function installBar() {
    try { if ($("cs-install") || standalone() || localStorage.getItem("cs-noinstall")) return; } catch (e) { return; }
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (!deferred && !ios) return;
    var b = document.createElement("div"); b.id = "cs-install"; b.className = "installbar"; b.setAttribute("role", "dialog");
    b.innerHTML = deferred ? '<span><b>Add AtkaPaisa to your home screen.</b> Opens like an app, works offline, and your case stays on this phone.</span><button class="btn" id="cs-inst" type="button">Install</button><button class="x" id="cs-x" type="button" aria-label="Close">×</button>'
      : '<span><b>Keep it handy:</b> tap <b>Share</b> ⬆︎ then <b>Add to Home Screen</b>. Works offline; your case stays on this phone.</span><button class="x" id="cs-x" type="button" aria-label="Close">×</button>';
    document.body.appendChild(b);
    if (deferred) $("cs-inst").onclick = function () { track("cs-pwa-install-click"); deferred.prompt(); deferred = null; b.remove(); };
    $("cs-x").onclick = function () { try { localStorage.setItem("cs-noinstall", "1"); } catch (e) {} b.remove(); };
  }
  function wipe() {
    try { localStorage.removeItem(KEY); localStorage.removeItem(CASES); localStorage.removeItem("atkapaisa-filing"); localStorage.removeItem("atkapaisa-human"); } catch (e) {}
    if (window.caches) caches.delete("cs-share");
    document.querySelectorAll("#checker input, #checker textarea").forEach(function (e) { if (e.type === "radio") e.checked = false; else if (e.type !== "file") e.value = ""; else e.value = null; });
    $("result").hidden = true; $("resumeNote").hidden = true; $("outcome").hidden = true;
    setType("health", false); note("Everything saved on this device has been deleted.");
    track("cs-wipe");
  }
  function mobileInit() {
    document.querySelectorAll(".wipe").forEach(function (b) { b.addEventListener("click", wipe); });
    var h = location.hash;
    if (h.indexOf("#t=") === 0) {
      try { $("letterText").value = decodeURIComponent(h.slice(3)); } catch (e) {}
      history.replaceState(null, "", location.pathname + "#check");
      setTimeout(function () { detectAll(true); $("checker").scrollIntoView(); }, 50);
      track("cs-share-text");
    }
    if (/shared=1/.test(location.search) && window.caches) {
      caches.open("cs-share").then(function (c) { return c.match(new Request(new URL("__shared/0", ROOT).href)).then(function (r) {
        if (!r) return; return r.blob().then(function (b) {
          caches.delete("cs-share"); $("checker").scrollIntoView();
          if (/^text\//.test(b.type)) return b.text().then(function (t) { track("cs-share-text"); $("letterText").value = t; detectAll(true); });
          track("cs-share-file"); readFile(new File([b], /pdf/.test(b.type) ? "shared.pdf" : "shared.jpg", { type: b.type }));
        });
      }); });
    }
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      window.addEventListener("load", function () { navigator.serviceWorker.register(ROOT + "sw.js").catch(function () {}); });
    }
  }

  window.AtkaPaisa = { claimPack: claimPack, sendTo: sendTo, mailHref: mailHref, evaluate: evaluate, validate: validate, letters: letters, timeline: timeline, collect: collect, contactsFor: contactsFor, contactBox: contactBox };
  /* homepage: keep the loading layout until wizard.js takes over (index.html styles .wzwait), or show the long form if it never does */
  if (document.querySelector('script[src*="/wizard.js"]') && $("checker")) {
    $("checker").classList.add("wzwait");
    setTimeout(function () { $("checker").classList.remove("wzwait"); }, 2000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
