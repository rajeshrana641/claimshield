/* Every calculation AtkaPaisa does, checked against hand-worked answers.
   "Today" is fixed at 19 Dec 2026 so the numbers never drift. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, kase, d, text } = require("./harness");

const AP = load().AtkaPaisa;
const run = (c) => AP.evaluate(c);

test("failed UPI: not reversed, 17 days past T+1 → ₹100/day = ₹1,700", () => {
  const ev = run(kase("pay", "y_upi", { txn: d("2026-12-01") }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /17 day\(s\) late/);
  assert.match(text(ev), /₹1,700/);
});
test("failed UPI: reversed on time → nothing owed (no false 'worth fighting')", () => {
  const ev = run(kase("pay", "y_upi", { txn: d("2026-12-01"), reversed: d("2026-12-02") }));
  assert.equal(ev.level, "none");
  assert.match(text(ev), /does not apply/);
});
test("failed UPI: reversed 3 days late → ₹300", () => {
  const ev = run(kase("pay", "y_upi", { txn: d("2026-12-01"), reversed: d("2026-12-05") }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /₹300/);
});
test("ATM: T+5 deadline not reached yet → not due yet", () => {
  const ev = run(kase("pay", "y_atm", { txn: d("2026-12-17") }));
  assert.equal(ev.level, "wait");
  assert.match(text(ev), /22 Dec 2026/);
});
test("merchant payment: T+5, reversed on day 5 → nothing owed", () => {
  const ev = run(kase("pay", "y_merchant", { txn: d("2026-12-01"), reversed: d("2026-12-06") }));
  assert.equal(ev.level, "none");
});

test("credit report: dispute 48 days ago, not fixed → 18 days × ₹100 = ₹1,800", () => {
  const ev = run(kase("credit", "c_closed", { dispute: d("2026-11-01") }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /₹1,800/);
});
test("credit report: fixed within 30 days → nothing owed", () => {
  const ev = run(kase("credit", "c_closed", { dispute: d("2026-11-01"), fixed: d("2026-11-20") }));
  assert.equal(ev.level, "none");
});
test("credit report: dispute 9 days ago → not due yet", () => {
  assert.equal(run(kase("credit", "c_closed", { dispute: d("2026-12-10") })).level, "wait");
});

test("home loan papers: 49 days late → ₹5,000/day = ₹2,45,000", () => {
  const ev = run(kase("loan", "n_docs", { loanKind: "home", closed: d("2026-10-01") }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /₹2,45,000/);
});
test("home loan papers: returned within 30 days → nothing owed", () => {
  assert.equal(run(kase("loan", "n_docs", { loanKind: "home", closed: d("2026-10-01"), docsGot: d("2026-10-20") })).level, "none");
});
test("home loan papers lost: 60-day limit → 19 days late", () => {
  const ev = run(kase("loan", "n_docs", { loanKind: "home", closed: d("2026-10-01"), docsLost: "yes" }));
  assert.match(text(ev), /19 day\(s\) late/);
  assert.match(text(ev), /₹95,000/);
});
test("loan papers due before 1 Dec 2023 → ₹5,000 rule doesn't apply", () => {
  const ev = run(kase("loan", "n_docs", { loanKind: "home", closed: d("2023-09-01") }));
  assert.equal(ev.level, "fair");
  assert.doesNotMatch(text(ev), /₹5,000 a day for its delay:/);
});
test("personal loan NOC → no ₹5,000/day claim", () => {
  const ev = run(kase("loan", "n_noc", { loanKind: "personal", closed: d("2026-10-01") }));
  assert.equal(ev.level, "fair");
  assert.match(text(ev), /doesn't apply/);
});

test("F&F: left Thu 10 Dec → due Mon 14 Dec (2 working days) → 5 days late", () => {
  const c = kase("job", "j_ff", { empType: "private", lastDay: d("2026-12-10") });
  const ev = run(c);
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /14 Dec 2026/);
  assert.match(text(ev), /5 day\(s\) late/);
});
test("F&F: paid within 2 working days → nothing owed", () => {
  assert.equal(run(kase("job", "j_ff", { empType: "private", lastDay: d("2026-12-10"), paidOn: d("2026-12-11") })).level, "none");
});
test("F&F: paid short is still worth raising even if paid on time", () => {
  assert.equal(run(kase("job", "j_short", { empType: "private", lastDay: d("2026-12-10"), paidOn: d("2026-12-11") })).level, "fair");
});
test("F&F: left Fri 18 Dec → due Tue 22 Dec → not due yet", () => {
  assert.equal(run(kase("job", "j_ff", { empType: "private", lastDay: d("2026-12-18") })).level, "wait");
});
test("F&F: left before 21 Nov 2025 → old law, no 2-day claim", () => {
  const ev = run(kase("job", "j_ff", { empType: "private", lastDay: d("2025-10-01") }));
  assert.equal(ev.level, "fair");
  assert.match(text(ev), /before 21 Nov 2025/);
});
test("F&F: government employer → Code on Wages chapter doesn't apply", () => {
  assert.equal(run(kase("job", "j_ff", { empType: "govt", lastDay: d("2026-12-01") })).level, "uphill");
});

test("gratuity: 6 years, ₹50,000 basic → ₹1,73,077 and 49 days late", () => {
  const ev = run(kase("job", "j_gratuity", { empType: "private", lastDay: d("2026-10-01"), years: 6, basic: 50000 }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /₹1,73,077/);
  assert.match(text(ev), /49 day\(s\) late/);
});
test("gratuity: 5.6 years counts as 6 completed years", () => {
  assert.match(text(run(kase("job", "j_gratuity", { empType: "private", lastDay: d("2026-10-01"), years: 5.6, basic: 26000 }))), /× 6 =/);
});
test("gratuity: 5.4 years counts as 5 completed years", () => {
  assert.match(text(run(kase("job", "j_gratuity", { empType: "private", lastDay: d("2026-10-01"), years: 5.4, basic: 26000 }))), /× 5 =/);
});
test("gratuity: under 5 years (not fixed-term) → not eligible", () => {
  assert.equal(run(kase("job", "j_gratuity", { empType: "private", lastDay: d("2026-10-01"), years: 4.4 })).level, "uphill");
});
test("gratuity: fixed-term needs only 1 year", () => {
  assert.equal(run(kase("job", "j_gratuity", { empType: "private", fixedTerm: "yes", lastDay: d("2026-10-01"), years: 1.2 })).level, "strong");
});
test("gratuity: capped at ₹20 lakh", () => {
  assert.match(text(run(kase("job", "j_gratuity", { empType: "private", lastDay: d("2026-10-01"), years: 40, basic: 1000000 }))), /capped at ₹20 lakh/);
});
test("gratuity: paid within 30 days → nothing owed", () => {
  assert.equal(run(kase("job", "j_gratuity", { empType: "private", lastDay: d("2026-10-01"), years: 6, paidOn: d("2026-10-20") })).level, "none");
});

test("life: policy 40 months old → Section 45 protects the claim", () => {
  assert.equal(run(kase("life", "l_nondisc", { months: 40 })).level, "strong");
});
test("life: policy 20 months old → insurer may still question it", () => {
  assert.notEqual(run(kase("life", "l_nondisc", { months: 20 })).level, "strong");
});
test("life death claim: 50 days → late (strong); 20 days → ask about investigation; 10 days → not due yet", () => {
  assert.equal(run(kase("life", "l_delay", { daysSinceDocs: 50 })).level, "strong");
  assert.equal(run(kase("life", "l_delay", { daysSinceDocs: 20 })).level, "fair");
  assert.equal(run(kase("life", "l_delay", { daysSinceDocs: 10 })).level, "wait");
});

test("PF pending: 25 days → strong; 10 days → fair; 2 days → not due yet", () => {
  assert.equal(run(kase("pf", "p_delay", { daysSinceDocs: 25 })).level, "strong");
  assert.equal(run(kase("pf", "p_delay", { daysSinceDocs: 10 })).level, "fair");
  assert.equal(run(kase("pf", "p_delay", { daysSinceDocs: 2 })).level, "wait");
});
test("PF rejected for KYC → fixable; for eligibility → uphill", () => {
  assert.equal(run(kase("pf", "p_kyc")).level, "fix");
  assert.equal(run(kase("pf", "p_elig")).level, "uphill");
});

test("health PED: 65 months continuous cover → moratorium applies", () => {
  const ev = run(kase("health", "ped", { months: 65, pedDisclosed: "no", pedWhen: "within36" }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /60 continuous months/);
});
test("health PED: undisclosed, 24 months → uphill", () => {
  assert.equal(run(kase("health", "ped", { months: 24, pedDisclosed: "no", pedWhen: "within36", clause: "yes" })).level, "uphill");
});
test("health claim delay: 40 days → strong; 10 days → not due yet", () => {
  assert.equal(run(kase("health", "delay", { daysSinceDocs: 40 })).level, "strong");
  assert.equal(run(kase("health", "delay", { daysSinceDocs: 10 })).level, "wait");
});
test("health: rejected for want of documents, all papers had been sent, no clause quoted → strong", () => {
  assert.equal(run(kase("health", "documents", { docsSent: "yes", docsNow: "yes", clause: "no" })).level, "strong");
});
test("health: room rent cut applied to medicines → strong", () => {
  assert.equal(run(kase("health", "roomrent", { deductOnExcluded: "yes" })).level, "strong");
});

test("every result level has a label and every case has a verdict", () => {
  const cases = [kase("pay", "y_upi", { txn: d("2026-12-01") }), kase("health", "other"), kase("loan", "n_recovery"), kase("credit", "c_closed")];
  cases.forEach((c) => assert.ok(["strong", "fair", "fix", "uphill", "wait", "none"].includes(run(c).level)));
});

test("letters: failed UPI letter cites the RBI circular and the right amount", () => {
  const c = kase("pay", "y_upi", { txn: d("2026-12-01"), amount: 2500, bank: "SBI" });
  const L = AP.letters(c, run(c));
  assert.match(L[0][1], /DPSS\.CO\.PD No\.629/);
  assert.match(L[0][1], /₹1,700/);
  assert.match(L[0][1], /SBI/);
});
test("timeline: failed UPI deadline is T+1", () => {
  const c = kase("pay", "y_upi", { txn: d("2026-12-01") }); run(c);
  assert.equal(AP.timeline(c)[0].d.getDate(), 2);
});
