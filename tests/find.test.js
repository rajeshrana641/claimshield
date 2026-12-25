/* "Tell us in your own words": routes, typos, Hindi, safety, privacy, and landing on the right screen. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { load, read, ROOT } = require("./harness");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function home(query, wiz) { const w = load({ query }); w.eval(read("assets/find.js")); if (wiz) { w.eval(read("assets/wizard.js")); await wait(20); } return w; }
const top = (w, t) => (w.FINDER.find(t)[0] || {}).id;
test("find: everyday phrases reach the right place, in three languages and with typos", async () => {
  const w = await home(), T = { "swiggy refund nahi mila": "bot", "swigy refund": "bot", "Flipkart fake product": "bot", "PF claim rejected": "pf_rejected", "pf ka paisa atka hai": "p_delay", "पीएफ क्लेम रिजेक्ट हो गया": "pf_rejected", "pf name mismatch": "p_kyc",
    "UPI failed, paisa kat gaya": "y_merchant", "यूपीआई फेल पैसे कट गए": "y_merchant", "recharge failed": "y_merchant", "atm se cash nahi nikla": "y_atm", "galat number pe upi bhej diya": "wrong", "helth insurance rejcted": "health_rej", "cashless denied": "cashless", "lic death claim nahi mila": "life",
    "cibil me closed loan": "c_closed", "sibil galat hai": "cibil", "salary nahi mili": "j_ff", "gratuity not paid": "j_gratuity", "loan closed noc nahi mila": "n_noc", "home loan property papers not returned": "n_docs", "gold loan sona wapas nahi": "n_docs_gold", "irctc paisa kata ticket nahi hua": "irctc",
    "train late": "t_late", "indigo flight cancelled": "f_cancel", "flight refund not received": "f_refund", "papa ka purana bank account": "forgotten", "dost paisa wapas nahi kar raha": "owed", "refund": "r1", "claim rejected": "ins" };
  for (const [q, id] of Object.entries(T)) assert.equal(top(w, q), id, q);
});
test("find: fraud always wins and offers only the 1930 helpline", async () => {
  const w = await home(); for (const q of ["upi fraud", "scam me paisa kat gaya", "swiggy fake call fraud", "ठगी हो गई", "phishing refund"]) { const r = w.FINDER.find(q); assert.equal(r.length, 1, q); assert.equal(r[0].url, "tel:1930"); }
});
test("find: no guess when nothing fits", async () => {
  const w = await home(); for (const q of ["", " ", "a", "hello", "police complaint", "income tax refund", "rent deposit refund", "car insurance claim rejected", "<b>", "((((", "💸💸", "x".repeat(5000)]) assert.equal(w.FINDER.find(q).length, 0, q.slice(0, 20));
});
test("find: every route opens a real page or a real problem", async () => {
  const w = await home(), R = w.FINDER.R;
  assert.equal(new Set(R.map((r) => r[0])).size, R.length);
  for (const r of R) { const u = r[1];
    if (u[0] === "?") assert.ok(w.CS.REASONS[u.slice(1)], u);
    else if (/[?]type=/.test(u)) assert.ok(w.CS.REASONS_BY_TYPE[u.match(/type=(\w+)/)[1]], u); else if (/[?]reason=/.test(u)) assert.ok(w.CS.REASONS[u.match(/reason=(\w+)/)[1]], u);
    else if (u[0] === "/") assert.ok(fs.existsSync(path.join(ROOT, u, "index.html")), u); else assert.equal(u, "tel:1930"); }
});
test("find: typed words are shown safely and never counted", async () => {
  const w = await home(), q = w.document.getElementById("findText"), type = (v) => { q.value = v; q.dispatchEvent(new w.Event("input", { bubbles: true })); };
  type("pf rejected 100900123456 Asha"); assert.match(w.document.getElementById("findOut").textContent, /PF claim rejected/); assert.equal(w.document.getElementById("findEx").hidden, true);
  const a = w.document.querySelector("#findOut a"); a.addEventListener("click", (e) => e.preventDefault()); a.click();
  type("zzzz something odd"); w.document.getElementById("findForm").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true })); assert.match(w.document.getElementById("findSay").textContent, /couldn't match/);
  assert.deepEqual([...w.goatcounter.events], ["cs-find/pf_rejected", "cs-find-none"]);
  type(""); assert.equal(w.document.getElementById("findEx").hidden, false); assert.equal(w.document.getElementById("findSay").textContent, "");
});
test("find: a known problem skips the letter and the problem list, and Back still works", async () => {
  let w = await home("?reason=y_upi&go=1", 1), W = w.AtkaPaisaWizard; assert.ok(W.current().el.querySelector("#txnDate")); assert.ok(w.document.body.classList.contains("wz-flow"));
  W.move(-1); assert.ok(W.current().el.querySelector("#reason")); assert.equal(w.document.getElementById("reason").value, "y_upi");
  w = await home("?type=pf&go=1", 1); assert.ok(w.AtkaPaisaWizard.current().el.querySelector("#reason"), "problem list still asked when not known");
  w = await home("?reason=cashless&go=1", 1); assert.ok(w.AtkaPaisaWizard.current(), "health opens"); assert.equal(w.AtkaPaisaWizard.current().el.hasAttribute("data-next"), false);
  w = await home("", 1); assert.equal(w.document.body.classList.contains("wz-flow"), false);
});
test("find: works offline with the rest of the homepage", () => { assert.match(read("sw.js"), /assets\/find\.js\?v=[0-9a-f]{8}/); assert.match(read("index.html"), /assets\/find\.js\?v=[0-9a-f]{8}/); });
