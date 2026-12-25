/* "Tell us in your own words": matches a typed problem (English, Hinglish or Hindi, with typos) to the
   right screen. Runs in the browser. What is typed is never sent; only the name of the chosen route is counted. */
(function () {
  "use strict";
  /* Ideas people express. A space inside a word means a phrase; single words also match small typos. */
  var W = {
    fraud: "fraud|froud|scam|scammer|scammed|cheated|hacked|hack|phishing|thagi|thag|thug|digital arrest|dhokha|otp share|otp de diya|fake call|फ्रॉड|फ्राड|ठगी|धोखा|ठग",
    wrong: "wrong number|wrong person|wrong account|wrong upi|galat number|galat account|galat upi|galat insaan|kisi aur ko|dusre ko|mistakenly sent|sent by mistake|गलत नंबर|गलत खाते|गलत अकाउंट",
    shopapp: "swiggy|zomato|instamart|amazon|flipkart|meesho|स्विगी|जोमैटो|ज़ोमैटो|अमेजन|अमेज़न|फ्लिपकार्ट|मीशो",
    shopping: "food order|online order|online shopping|parcel|delivery|chatbot|bot|customer care|item missing|wrong item|damaged item|fake product|return pickup|ऑर्डर|डिलीवरी|कस्टमर केयर|चैटबॉट",
    atm: "atm|cash not|cash nahi|एटीएम|कैश",
    upi: "upi|gpay|google pay|googlepay|phonepe|phone pe|paytm|bhim|imps|neft|payment|transaction|transfer|यूपीआई|पेमेंट|ट्रांजैक्शन|ट्रांसफर|फोनपे|पेटीएम",
    failed: "failed|fail|debited|deducted|kat gaya|kat gaye|kat gya|kata|kate|cut|फेल|कट गया|कट गए|कटे|कटा",
    merchant: "merchant|shop|dukaan|dukan|dukandar|recharge|petrol|bill|website|दुकान|रिचार्ज",
    pf: "pf|epf|epfo|uan|provident fund|provident|पीएफ|ईपीएफ|भविष्य निधि",
    kyc: "kyc|aadhaar|aadhar|name mismatch|date of birth|dob|naam galat|केवाईसी|आधार",
    exit: "date of exit|exit date|date of leaving",
    ifsc: "ifsc|cheque|passbook|bank details",
    reject: "rejected|reject|denied|deny|refused|refuse|repudiated|declined|khariz|mana kar diya|mana|रिजेक्ट|खारिज|मना",
    delay: "pending|delay|delayed|late|stuck|not received|not credited|waiting for|atka|atki|atak|nahi aaya|nahi mila|nahi aayi|nhi aaya|nhi mila|अटका|अटकी|नहीं आया|नहीं मिला|देरी|लेट",
    late: "late|delay|delayed|running late|लेट|देरी",
    noc: "noc|no dues|closure letter|एनओसी",
    health: "health|health insurance|health claim|mediclaim|hospital|hospital claim|cashless|tpa|medical claim|star health|treatment|surgery|हॉस्पिटल|अस्पताल|मेडिक्लेम|स्वास्थ्य बीमा|हेल्थ",
    cashless: "cashless|pre auth|preauth|कैशलेस",
    ped: "pre existing|preexisting|ped|non disclosure|purani bimari|diabetes|bp ki|पुरानी बीमारी",
    room: "room rent|proportionate|partly paid|partial|kam paisa|less paid|kam diya",
    life: "life insurance|lic|death claim|nominee|term plan|term insurance|jeevan bima|एलआईसी|जीवन बीमा|डेथ क्लेम|नॉमिनी",
    insurance: "insurance|insurer|policy|bima|claim|बीमा|पॉलिसी|क्लेम",
    motor: "car insurance|bike insurance|motor insurance|vehicle insurance|motor claim|car claim|bike claim",
    cibil: "cibil|sibil|credit report|credit score|experian|equifax|crif|सिबिल|क्रेडिट",
    notmine: "not mine|not my loan|mera nahi|loan i never took|never took|unknown loan",
    salary: "salary|sallary|full and final|full final|fnf|f&f|final settlement|last month pay|wages|employer|tankhwah|tankha|vetan|सैलरी|वेतन|तनख्वाह",
    gratuity: "gratuity|graduity|ग्रेच्युटी",
    loan: "loan|emi|home loan|car loan|लोन|ईएमआई|कर्ज",
    papers: "noc|no dues|papers|documents|property papers|title deed|registry|closure letter|hypothecation|एनओसी|कागज|कागजात|दस्तावेज",
    gold: "gold loan|gold|sona|jewellery|jewelry|गोल्ड|सोना|गहने",
    recovery: "recovery agent|recovery agents|recovery call|recovery calls|emi still|वसूली|रिकवरी",
    train: "train|irctc|tdr|railway|rail|pnr|tatkal|ट्रेन|रेल|रेलवे|टीडीआर|आईआरसीटीसी",
    noticket: "ticket not booked|ticket nahi|no ticket|not booked|booking failed|टिकट नहीं",
    ac: "ac not working|ac kharab|ac failure|ac band|एसी",
    flight: "flight|airline|airlines|indigo|air india|spicejet|akasa|plane|फ्लाइट|इंडिगो|एयर इंडिया|हवाई",
    cancel: "cancelled|canceled|cancel|cancellation|radd|कैंसिल|रद्द",
    denied: "denied boarding|not allowed to board|overbooked|offloaded",
    refund: "refund|money back|paisa wapas|paise wapas|return money|रिफंड|पैसा वापस|पैसे वापस",
    forgotten: "purana bank account|purana bank khata|purana khata|unclaimed|forgotten|udgam|iepf|dormant|inoperative|purana account|old account|old bank account|purani fd|old fd|old shares|purane share|papa ka account|death of father|भूला|पुराना खाता|लावारिस",
    owed: "dost|friend|udhaar|udhar|udhari|rishtedar|relative|customer not paying|client not paying|party payment|cheque bounce|check bounce|उधार|दोस्त|चेक बाउंस",
    reply: "got a reply|got reply|reply from|they replied|reply aaya|jawab aaya|जवाब"
  };
  /* [id, link, title, line under it, ideas that must be there (any one of each group), extra ideas] */
  var R = [
    ["fraud", "tel:1930", "Lost money to a fraud? Call 1930 now", "The national cyber fraud helpline. Tell your bank too. Speed matters.", ["fraud"], [], 9],
    ["wrong", "/hi/atka-paisa-kaise-nikale/", "Sent money to the wrong person", "Tell your bank and UPI app straight away, then see what else you can do", ["wrong"], [], 7],
    ["bot", "/reach-a-human/", "Swiggy, Zomato, Amazon, Flipkart or Meesho order", "Get past the chatbot, then reach the complaints officer", ["shopapp|shopping"], ["refund", "delay"], 4],
    ["y_atm", "?y_atm", "ATM: money deducted, no cash", "Check your refund deadline and the ₹100 a day", ["atm"], ["failed", "delay"], 3],
    ["y_merchant", "?y_merchant", "Payment to a shop or app failed", "Money left your account but the order or bill didn't go through", ["upi|merchant", "failed|delay"], ["merchant"], 2],
    ["y_upi", "?y_upi", "UPI or bank transfer didn't reach the person", "Check your refund deadline and the ₹100 a day", ["upi"], ["failed", "delay", "refund"], 2],
    ["p_kyc", "?p_kyc", "PF claim: name, date of birth or KYC mismatch", "See the fix and the letter", ["pf", "kyc"], ["reject"], 4],
    ["p_exit", "?p_exit", "PF claim: date of exit problem", "See the fix and the letter", ["pf", "exit"], ["reject"], 4],
    ["p_bank", "?p_bank", "PF claim: bank account or IFSC problem", "See the fix and the letter", ["pf", "ifsc"], ["reject"], 4],
    ["pf_rejected", "/?type=pf&go=1#check", "PF claim rejected", "Pick the reason and see what to do", ["pf", "reject"], [], 4],
    ["p_delay", "?p_delay", "PF claim pending or not received", "Check it against EPFO's own timeline", ["pf"], ["delay", "refund"], 3],
    ["cashless", "?cashless", "Cashless denied at the hospital", "What to do now, and how to claim later", ["cashless"], ["reject", "health"], 5],
    ["ped", "?ped", "Health claim rejected: old illness", "Pre-existing disease or non-disclosure", ["ped"], ["health", "reject", "insurance"], 4],
    ["roomrent", "?roomrent", "Health claim paid only in part", "Room rent and proportionate deduction", ["room"], ["health", "insurance"], 3],
    ["health_rej", "/?type=health#check", "Health insurance claim rejected", "Answer a few questions to see how strong your case is", ["health"], ["reject", "insurance"], 3],
    ["delay", "?delay", "Health claim: no decision yet", "Check the insurer's deadline", ["health", "delay"], ["insurance"], 3],
    ["life", "/?type=life#check", "Life insurance or death claim", "Rejected, delayed or lapsed", ["life"], ["reject", "delay", "insurance"], 4],
    ["ins", "/?type=health#check", "Health insurance claim", "Rejected, delayed or partly paid", ["anyclaim"], ["reject", "delay"], 1],
    ["ins2", "/?type=life#check", "Life insurance claim", "Rejected or delayed", ["anyclaim"], ["reject", "delay"], .9],
    ["ins3", "/?type=pf&go=1#check", "PF claim", "Rejected or pending", ["anyclaim"], ["reject", "delay"], .8],
    ["c_notmine", "?c_notmine", "A loan on your credit report that isn't yours", "Get it corrected, free", ["cibil", "notmine"], [], 5],
    ["c_closed", "?c_closed", "Closed loan still showing on CIBIL", "Get it corrected, free", ["cibil", "loan"], [], 4],
    ["cibil", "/?type=credit&go=1#check", "Mistake in your credit report", "It should be fixed within 30 days", ["cibil"], [], 4],
    ["j_gratuity", "?j_gratuity", "Gratuity not paid", "See what you're owed and by when", ["gratuity"], ["delay", "salary"], 5],
    ["j_ff", "?j_ff", "Salary or final settlement not paid", "Check the deadline and get the letter", ["salary"], ["delay"], 4],
    ["n_docs_gold", "/?reason=n_docs&loan=gold#check", "Pledged gold not returned", "Compensation may be due after the deadline", ["gold"], ["loan", "delay"], 4],
    ["n_docs", "?n_docs", "Loan closed, papers not returned", "Compensation may be due after 30 days", ["loan", "papers"], ["delay"], 3],
    ["n_noc", "?n_noc", "Loan closed, no NOC", "Get the letter to send", ["noc"], ["loan", "delay"], 4.5],
    ["n_recovery", "?n_recovery", "Still getting calls or EMI debits on a closed loan", "Get the letter to send", ["recovery"], ["loan"], 4],
    ["irctc", "/reasons/irctc-money-deducted-ticket-not-booked/", "IRCTC: money deducted, no ticket", "When it should come back", ["train", "noticket|failed"], ["upi"], 5],
    ["t_ac", "?t_ac", "Train AC didn't work", "Claim the difference in fare", ["train", "ac"], [], 5],
    ["t_cancelled", "?t_cancelled", "Train cancelled, refund not received", "Check your refund", ["train", "cancel"], ["refund"], 5],
    ["t_late", "?t_late", "Train running late", "See if you can get a full refund before it leaves", ["train", "late"], ["refund"], 4],
    ["train", "/?type=train&go=1#check", "Train ticket refund", "Late, cancelled, TDR rejected and more", ["train"], ["refund"], 3],
    ["f_denied", "?f_denied", "Not allowed to board", "Overbooked or offloaded with a confirmed ticket", ["denied"], ["flight"], 6],
    ["f_cancel", "?f_cancel", "Flight cancelled", "See the refund and compensation rules", ["flight", "cancel"], ["refund"], 5],
    ["f_refund", "?f_refund", "Flight refund not received", "Includes forced credit shells", ["flight", "refund"], ["delay"], 5],
    ["f_delay", "?f_delay", "Flight delayed", "See what the airline must offer", ["flight", "late"], [], 4],
    ["flight", "/?type=flight&go=1#check", "Flight problem", "Cancelled, delayed or refund", ["flight"], [], 3],
    ["forgotten", "/forgotten-money/", "Forgotten money in the family", "Old accounts, FDs, LIC, shares and PF", ["forgotten"], [], 5],
    ["owed", "/hi/atka-paisa-kaise-nikale/", "A friend, customer or party owes you", "Hinglish guide with a message to send", ["owed"], ["delay"], 5],
    ["r1", "/reach-a-human/", "Shopping or food app refund", "Swiggy, Zomato, Amazon, Flipkart, Meesho", ["onlyrefund"], [], 1],
    ["r2", "/?type=flight&go=1#check", "Flight refund", "Cancelled, delayed or not paid back", ["onlyrefund"], [], .9],
    ["r3", "/?type=train&go=1#check", "Train ticket refund", "Late, cancelled or TDR rejected", ["onlyrefund"], [], .8],
    ["reply", "/reply-check/", "Check a reply you received", "See if it answers your complaint", ["reply"], [], 3]
  ];

  function norm(s) {
    return String(s == null ? "" : s).slice(0, 400).normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}&]+/gu, " ").replace(/\s+/g, " ").trim();
  }
  /* one slip: a wrong, missing, extra or swapped letter */
  function near(a, b) {
    var la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
    var i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
    if (i === la && i === lb) return true;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  var DICT = {}; Object.keys(W).forEach(function (k) { DICT[k] = W[k].split("|").map(norm); });
  var EXACT = {}; Object.keys(DICT).forEach(function (k) { DICT[k].forEach(function (w) { EXACT[w] = 1; }); });
  /* real words that sit one letter away from ours */
  ["train", "trial", "claim", "clean", "order", "older", "bank", "water", "later", "claims", "policy", "police", "shopping", "country", "return", "phone", "refuse", "salary", "travel", "party", "place", "plane", "plans", "parents"].forEach(function (w) { EXACT[w] = 1; });
  function ideas(text) {
    var t = " " + norm(text) + " ", t2 = t.replace(/([a-z]{3,})s(?= )/g, "$1"), words = t.trim().split(" "), out = {};
    Object.keys(DICT).forEach(function (k) {
      out[k] = DICT[k].some(function (w) {
        if (t.indexOf(" " + w + " ") >= 0 || t2.indexOf(" " + w + " ") >= 0) return true;
        if (w.indexOf(" ") >= 0 || w.length < 5 || !/^[a-z]+$/.test(w)) return false;
        return words.some(function (x) { return x.length >= 5 && !EXACT[x] && x[0] === w[0] && near(x, w); });
      });
    });
    return out;
  }
  function url(r) { return r[1][0] === "?" ? "/?reason=" + r[1].slice(1) + "&go=1#check" : r[1]; }
  function find(text) {
    var has = ideas(text), any = function (g) { return g.split("|").some(function (k) { return has[k]; }); }, seen = {};
    if (has.motor) { has.ped = has.room = false; has.health = has.life = has.insurance = false; }
    if (has.flight || has.train) { has.upi = has.upi && has.train; has.shopping = false; }
    if (has.pf) { has.insurance = has.salary = false; }
    has.anyclaim = has.insurance && !has.health && !has.life;
    has.onlyrefund = has.refund && !Object.keys(has).some(function (k) { return has[k] && ["refund", "delay", "late", "reject", "cancel", "onlyrefund"].indexOf(k) < 0; }) &&
      /^(refund|refunds|money|back|paisa|paise|wapas|nahi|nhi|mila|aaya|not|received|pending|my|mera|get|want|chahiye|ka|ki|ho|delay|delayed|रिफंड|पैसा|पैसे|वापस|नहीं|मिला|आया|\s)+$/.test(norm(text));
    if (has.shopapp && !has.failed) has.upi = false;
    var hits = R.map(function (r, i) {
      if (!r[4].every(any)) return null;
      return { id: r[0], url: url(r), title: r[2], sub: r[3], s: r[6] + r[4].length * 2 + r[5].filter(any).length * 1.5, i: i };
    }).filter(Boolean).sort(function (a, b) { return b.s - a.s || a.i - b.i; });
    hits = hits.filter(function (h) { if (seen[h.url]) return false; seen[h.url] = 1; return true; });
    if (hits.length && hits[0].id === "fraud") return hits.slice(0, 1);
    return hits.filter(function (h) { return h.s >= hits[0].s * .5; }).slice(0, 3);
  }

  function track(p) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: p, title: p, event: true }); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function init() {
    var box = document.getElementById("finder"), q = document.getElementById("findText"), out = document.getElementById("findOut"), said = document.getElementById("findSay");
    if (!box || !q || init.done) return; init.done = true;
    var ex = document.getElementById("findEx"), none = false, timer;
    function draw(final) {
      var v = q.value.trim(), h = v.length > 1 ? find(v) : [];
      ex.hidden = !!v;
      out.innerHTML = h.map(function (r) { return '<a href="' + esc(r.url) + '" data-id="' + r.id + '"' + (r.id === "fraud" ? ' class="fd-sos"' : "") + "><b>" + esc(r.title) + "</b><span>" + esc(r.sub) + "</span></a>" + (r.id === "fraud" ? '<a href="https://cybercrime.gov.in/" target="_blank" rel="noopener" data-id="fraud-portal"><b>Report it online</b><span>cybercrime.gov.in, the government portal</span></a>' : ""); }).join("");
      said.textContent = h.length ? (h.length === 1 ? "Tap to start" : "Tap the one that fits") : v.length > 3 && (final || v.length > 9) ? "We couldn't match that. Try the company or a word like refund, claim or salary, or pick a problem below." : "";
      if (final && !h.length && v.length > 3 && !none) { none = true; track("cs-find-none"); }
    }
    q.addEventListener("input", function () { draw(false); clearTimeout(timer); timer = setTimeout(function () { draw(true); }, 1500); });
    document.getElementById("findForm").addEventListener("submit", function (e) { e.preventDefault(); clearTimeout(timer); draw(true); q.blur(); });
    ex.addEventListener("click", function (e) { var b = e.target.closest ? e.target.closest("button") : null; if (!b) return; q.value = b.textContent; draw(false); track("cs-find-example"); });
    out.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a") : null; if (a) track("cs-find/" + a.getAttribute("data-id"));
    });
    window.addEventListener("pageshow", function () { if (q.value) draw(false); });
  }
  window.FINDER = { find: find, ideas: ideas, near: near, R: R };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
