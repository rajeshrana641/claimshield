/* Independent audit, 19 Dec 2026 – every confirmed finding has a test. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { JSDOM } = require("jsdom");
const { load, kase, read } = require("./harness");

const fresh = () => { const w = load(); const errs = []; w.addEventListener("error", (e) => errs.push(e.message)); return { w, doc: w.document, errs }; };

test("A1: values typed for another case type don't block or change this one", () => {
  const { w, doc, errs } = fresh();
  doc.querySelector('input[name="ctype"][value="health"]').click();
  doc.getElementById("amtClaimed").value = "-500"; doc.getElementById("amtPaid").value = "900000";
  doc.querySelector('input[name="ctype"][value="pay"]').click();
  doc.getElementById("reason").value = "y_upi"; doc.getElementById("txnDate").value = "2026-12-01";
  doc.getElementById("checkBtn").click();
  const txt = doc.getElementById("result").textContent;
  assert.doesNotMatch(txt, /amount claimed|amount paid/i);
  assert.match(txt, /₹100 a day|₹100 per day|₹100/);
  assert.deepEqual(errs, []);
});
test("A2: an amount that isn't a number is reported, not silently ignored", () => {
  const { doc } = fresh();
  doc.querySelector('input[name="ctype"][value="pay"]').click();
  doc.getElementById("reason").value = "y_upi"; doc.getElementById("txnDate").value = "2026-12-01";
  doc.getElementById("txnAmt").value = "five thousand";
  doc.getElementById("checkBtn").click();
  assert.match(doc.getElementById("result").textContent, /couldn't read “five thousand” as a number/);
});
test("A3: deadlines are calendar days in every time zone (daylight saving)", () => {
  const code = `const { load, kase } = require("./harness"); const w = load(), A = w.AtkaPaisa;
    const d = (y, m, dd) => new w.Date(y, m - 1, dd);
    const c = kase("loan", "n_docs", { loanKind: "home", closed: d(2026, 10, 20), today: d(2026, 12, 19) }); A.evaluate(c);
    const g = kase("credit", "c_wrong", { dispute: d(2026, 10, 20), today: d(2026, 11, 20) }); const e = A.evaluate(g);
    console.log(c.due.getFullYear() + "-" + (c.due.getMonth() + 1) + "-" + c.due.getDate() + "-" + c.due.getHours() + "|" + /1 day\\(s\\) beyond|₹100 so far/.test(e.pts.map(p => p.t + (p.l || "")).join(" ")));`;
  for (const tz of ["Asia/Kolkata", "America/New_York", "Europe/London", "Australia/Sydney"]) {
    const out = cp.execFileSync(process.execPath, ["-e", code], { cwd: __dirname, env: { ...process.env, TZ: tz } }).toString().trim();
    assert.equal(out, "2026-11-19-0|true", tz);
  }
});
test("A4: gratuity – 4 years + 240 days is 'fair' with the court rule explained; 4.5 years stays uphill", () => {
  const A = load().AtkaPaisa;
  const T = new Date(); T.setHours(0, 0, 0, 0); const ago = (n) => new Date(T.getTime() - n * 864e5);
  const a = A.evaluate(kase("job", "j_gratuity", { lastDay: ago(40), years: 4.8, today: T }));
  assert.equal(a.level, "fair"); assert.match(a.pts.map((p) => p.t).join(" "), /240 days/);
  assert.equal(A.evaluate(kase("job", "j_gratuity", { lastDay: ago(40), years: 4.5, today: T })).level, "uphill");
  assert.equal(A.evaluate(kase("job", "j_gratuity", { lastDay: ago(40), years: 4.8, fixedTerm: "yes", today: T })).level, "strong");
});
test("A5: pressing Check before choosing a case type doesn't crash", () => {
  const { doc, errs } = fresh();
  doc.getElementById("checkBtn").click();
  assert.deepEqual(errs, []);
});

const LETTERS = [
  ["pf", "p_exit", "Claim rejected as date of exit is not available. Kindly get it updated by the employer."],
  ["pay", "y_upi", "Dear customer, your UPI transaction of Rs 2,500 on 10/12/2026 failed. Amount will be reversed. Ref 634512987654. For any related query contact us.", "txnDate", "2026-12-10"],
  ["pay", "y_upi", "Date: 15/12/2026. Your IMPS transfer of Rs 10,000 dated 01/12/2026 to beneficiary not credited. Purpose: family support.", "txnDate", "2026-12-01"],
  ["loan", "n_noc", "Dear borrower, your home loan account is fully repaid. We will issue the NOC. Your loan insurance premium was adjusted."],
  ["job", "j_ff", "Your full and final settlement is pending approval unless HR confirms. Last working day 30/11/2026.", "lastDay", "2026-11-30"],
  ["train", "t_cancelled", "IRCTC: Train 12951 of 05/12/2026 is cancelled. Refund not received yet in related account.", "depDate", "2026-12-05"],
  ["health", "ped", "The claim is repudiated as the ailment is pre-existing and was not disclosed in the proposal form. Treatment related to diabetes."],
  ["life", "l_nondisc", "The death claim is repudiated on grounds of non-disclosure of material facts in the proposal. Premium was paid regularly."],
  ["health", "waiting", "Claim rejected: the treatment falls within the 2 year waiting period for specific illness (cataract). Calculated as per policy."],
  ["loan", "n_recovery", "Even after closing my loan, recovery agents call daily and EMI debits continue from my account."],
  ["loan", "n_docs", "Gold loan closed on 02/12/2026 but pledged gold ornaments not returned yet."],
  ["job", "j_short", "F&F paid but notice pay recovery deducted without explanation. Last working day 15/10/2026."],
  ["job", "j_gratuity", "I resigned after 6 years, gratuity not paid. Relieving date 01/10/2026."],
  ["pay", "y_atm", "ATM cash not dispensed but account debited Rs 5000 on 12/12/2026."],
  ["pay", "y_merchant", "Paid to merchant Swiggy via UPI Rs 450, payment failed but debited on 14/12/2026."],
  ["train", "t_ac", "AC not working in coach B2 of train 12302 on journey 10/12/2026. TTE gave certificate."],
  ["credit", "c_closed", "My CIBIL report shows the closed loan as overdue though I have a closure letter."],
  ["health", "roomrent", "Proportionate deduction applied due to room rent exceeding eligibility of 1% of sum insured."]
];
test("A6: the letter reader picks the right type, reason and date (whole words, transaction date over letter date)", () => {
  for (const [ty, rs, text, field, val] of LETTERS) {
    const { w, doc } = fresh();
    const ta = doc.getElementById("letterText"); ta.value = text; ta.dispatchEvent(new w.Event("input"));
    assert.equal(w.AtkaPaisa.collect().type + "/" + doc.getElementById("reason").value, ty + "/" + rs, text);
    if (field) assert.equal(doc.getElementById(field).value, val, text);
  }
});
test("A7: red-flag scanner – negation inside phrases, '11% flat', period before the keyword", () => {
  const { CASES, f } = require("./scan-cases");
  for (const [k, t, id, want] of CASES) assert.equal(f(k, t, id), want, t);
});

function casesPage(storage) {
  const html = read("cases/index.html").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const w = new JSDOM(html, { runScripts: "outside-only", url: "https://atkapaisa.com/cases/" }).window;
  const errs = []; w.addEventListener("error", (e) => errs.push(e.message)); w.confirm = () => true;
  w.localStorage.setItem("atkapaisa-cases", storage);
  w.eval(read("assets/cases.js")); if (w.document.readyState === "loading") w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return { w, errs };
}
test("A8: damaged or old saved cases never crash My cases or show 'Invalid Date'", () => {
  for (const s of ["{{{", '{"a":1}', '[null,5,"x",{}]', JSON.stringify([{ id: "o", type: "pay", title: "Old", tl: [{ d: "2026-13-45", t: "bad" }] }]), JSON.stringify([{ id: "m", type: "health" }])]) {
    const { w, errs } = casesPage(s);
    assert.deepEqual(errs, [], s);
    assert.doesNotMatch(w.document.getElementById("casesList").textContent, /Invalid Date|NaN|undefined/, s);
  }
});
test("A9: hostile text in saved cases or backups is shown as text, never run", () => {
  const X = "<img src=x onerror=alert(1)>";
  const { w } = casesPage(JSON.stringify([{ id: '"><img src=x onerror=alert(1)>', type: "health", title: X, who: X, level: '"><img onerror=alert(2)>', status: X, note: "</textarea>" + X, created: 1, updated: 1, tl: [{ d: "2027-01-01", t: X }] }]));
  assert.equal(w.document.querySelectorAll("[onerror]").length, 0);
});
test("A10: every form field that appears after a result has a label", () => {
  assert.match(read("assets/app.js"), /id="letterOut"[^>]*aria-label=/);
  assert.match(read("assets/app.js"), /id="rIssue" aria-label=/);
  assert.match(read("assets/reply.js"), /id="rcDraft"[^>]*aria-label=/);
});
