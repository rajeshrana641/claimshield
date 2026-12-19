/* Bugs found in user testing on 19 Dec 2026 – each one has a test so it can't come back. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { load, kase, d, text, ROOT } = require("./harness");

const AP = load().AtkaPaisa;

/* --- policy red-flag scanner --- */
function scanner() {
  const html = fs.readFileSync(path.join(ROOT, "policy-check/index.html"), "utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const w = new JSDOM(html, { runScripts: "outside-only", url: "https://atkapaisa.com/policy-check/" }).window;
  w.eval(fs.readFileSync(path.join(ROOT, "assets/policy.js"), "utf8"));
  return w.CS_PC;
}
const PC = scanner();
const copay = (t) => PC.scan("health", t).filter((c) => c.r.id === "copay");

test("red flags: 'No co-payment applies to any claim' is in your favour, not a red flag", () => {
  const c = copay("No co-payment applies to any claim.");
  assert.equal(c.length, 1);
  assert.equal(c[0].level, "good");
  assert.ok(c[0].off);
});
test("red flags: 'Co-payment: Nil', '0% co-payment', 'co-payment is waived' are switched off", () => {
  for (const t of ["Co-payment: Nil", "Co-payment of 0% on all claims.", "The co-payment is waived for this plan.", "Co-payment – not applicable."]) {
    assert.equal(copay(t)[0].level, "good", t);
  }
});
test("red flags: a real co-payment is still flagged red", () => {
  const c = copay("A co-payment of 20% applies on every admissible claim.");
  assert.equal(c[0].level, "red");
  assert.match(c[0].extra, /20%/);
});
test("red flags: mixed wording ('no co-pay below 60, 20% after 61') is still flagged", () => {
  const c = copay("There is no co-payment for insured persons below 60 years. A co-payment of 20% applies for insured persons aged 61 years and above.");
  assert.equal(c[0].level, "red");
});

/* --- missing information must not produce an invented deadline --- */
test("UPI without a transaction date: asks for it, no deadline invented", () => {
  const errs = AP.validate(kase("pay", "y_upi", { dates: { txn: null, reversed: null } }));
  assert.match(errs.join(" "), /transaction date/);
});
test("every money-and-deadline problem demands its key date", () => {
  assert.match(AP.validate(kase("credit", "c_closed", { dates: {} })).join(" "), /dispute/);
  assert.match(AP.validate(kase("job", "j_ff", { dates: {} })).join(" "), /last working day/);
  assert.match(AP.validate(kase("loan", "n_docs", { dates: {} })).join(" "), /repaid the loan/);
  assert.match(AP.validate(kase("pf", "p_delay", { dates: {} })).join(" "), /filed the claim/);
  assert.equal(AP.validate(kase("pf", "p_kyc", { dates: {} })).length, 0);
  assert.equal(AP.validate(kase("loan", "n_recovery", { dates: {} })).length, 0);
});

/* --- PF: deadlines run from the filing date, not from today --- */
test("PF pending 48 days: 20-day limit shown as already passed, with 'escalate today'", () => {
  const filed = d("2026-11-01");
  const c = kase("pf", "p_delay", { filed, daysSinceDocs: 48 });
  const tl = AP.timeline(c);
  const limit = tl.find((x) => /20-day/.test(x.t));
  assert.equal(limit.d.getTime(), new Date(2026, 10, 21).getTime());
  assert.match(limit.t, /^Passed/);
  assert.ok(tl.some((x) => /^Today:/.test(x.t)));
});

/* --- CIBIL: don't call the resolution time 'filed N days ago' --- */
test("CIBIL fixed late: says 'corrected 35 days after your dispute', not 'filed 35 days ago'", () => {
  const ev = AP.evaluate(kase("credit", "c_closed", { dispute: d("2026-10-01"), fixed: d("2026-11-05") }));
  assert.match(text(ev), /corrected 35 days after your dispute/);
  assert.doesNotMatch(text(ev), /filed 35 days ago/);
  assert.match(text(ev), /₹500/);
});

/* --- health: increased sum insured has its own clock --- */
test("health: SI increased 2 years ago and claim above old SI → warns the increased part has a newer clock", () => {
  const ev = AP.evaluate(kase("health", "ped", { months: 82, pedDisclosed: "no", pedWhen: "within36", siUp: "yes", siOld: 300000, siDate: d("2024-12-01"), claimed: 450000 }));
  const notes = ev.notes.join(" ");
  assert.match(notes, /increased part/);
  assert.match(notes, /at least up to ₹3,00,000/);
});
test("health: claim within the old sum insured → original cover's history applies", () => {
  const ev = AP.evaluate(kase("health", "ped", { months: 82, pedDisclosed: "no", pedWhen: "within36", siUp: "yes", siOld: 500000, siDate: d("2024-12-01"), claimed: 200000 }));
  assert.match(ev.notes.join(" "), /within the old sum insured/);
  assert.equal(ev.level, "strong");
});

/* --- life letter wording --- */
test("life insurance letter never calls the deceased a 'patient'", () => {
  const c = kase("life", "l_nondisc", { months: 81, claimed: 1000000 });
  const all = AP.letters(c, AP.evaluate(c)).map((l) => l[1]).join("\n");
  assert.doesNotMatch(all, /\[Patient name\]/);
  assert.match(all, /\[Name of the life assured\]/);
});

/* --- train: 4-hour delay needs the 'did you travel' answer --- */
test("train 4 hours late: won't promise a refund until we know you didn't travel", () => {
  const errs = AP.validate(kase("train", "t_late", { delayHrs: 4, travelled: "", tdrStatus: "no", dates: {} }));
  assert.match(errs.join(" "), /whether you travelled/);
});
