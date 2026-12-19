/* Fixes from the logic audit of 19 Dec 2026 – one test per finding so none can come back. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { load, kase, d, text, ROOT } = require("./harness");

const W = load(), AP = W.AtkaPaisa;
const run = (c) => AP.evaluate(c);
const letters = (c) => AP.letters(c, run(c));
const tl = (c) => { const ev = run(c); return AP.timeline(c, ev).map((x) => x.t).join(" | "); };

/* 1. gold loans: 7 working days, not 30 days */
const gold = (extra) => kase("loan", "n_docs", Object.assign({ loanKind: "gold", goldTaken: "after" }, extra));
test("1 gold: deadline is 7 working days after repayment (Fri 4 Dec → Tue 15 Dec), not 30 days", () => {
  const c = gold({ closed: d("2026-12-04") }); const ev = run(c);
  assert.equal(c.due.getTime(), d("2026-12-15").getTime());
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /7 working days/);
  assert.match(text(ev), /4 day\(s\) late/);
  assert.match(text(ev), /₹20,000/);
});
test("1 gold: within 7 working days → wait, and no 30-day wording", () => {
  const ev = run(gold({ closed: d("2026-12-15") }));
  assert.equal(ev.level, "wait");
  assert.doesNotMatch(text(ev), /30 days/);
});
test("1 gold: returned in time → nothing owed", () => {
  assert.equal(run(gold({ closed: d("2026-12-01"), docsGot: d("2026-12-07") })).level, "none");
});
test("1 gold: loan taken before 1 Apr 2026 → no ₹5,000/day claim in verdict, letters or timeline", () => {
  const c = gold({ goldTaken: "before", closed: d("2026-11-01") });
  const ev = run(c);
  assert.equal(ev.level, "fair");
  assert.doesNotMatch(letters(c).map((l) => l[1]).join("\n"), /5,000/);
  assert.doesNotMatch(tl(c), /5,000/);
});
test("1 gold: not sure when taken → late case is 'fair' with a note about older loans", () => {
  const ev = run(gold({ goldTaken: "notsure", closed: d("2026-11-02") }));
  assert.equal(ev.level, "fair");
  assert.match(ev.notes.join(" "), /before that, the older instructions apply/);
});
test("1 gold: letter cites the 2025 gold directions, not the property-documents circular", () => {
  const c = gold({ closed: d("2026-12-01") });
  const body = letters(c)[0][1];
  assert.match(body, /Lending Against Gold and Silver Collateral/);
  assert.doesNotMatch(body, /DoR\.MCS\.REC\.38/);
  assert.match(letters(c)[1][1], /return of my pledged gold and compensation/);
});
test("1 home loan still uses the 30-day property-papers rule", () => {
  const c = kase("loan", "n_docs", { loanKind: "home", closed: d("2026-10-01") });
  run(c); assert.equal(c.due.getTime(), d("2026-10-31").getTime());
});
test("1 timeline: personal-loan NOC and pre-Dec-2023 closures don't promise ₹5,000/day", () => {
  assert.doesNotMatch(tl(kase("loan", "n_noc", { loanKind: "personal", closed: d("2026-10-01") })), /5,000/);
  assert.doesNotMatch(tl(kase("loan", "n_docs", { loanKind: "home", closed: d("2023-09-01") })), /5,000/);
});
test("1 form: gold question appears only for a gold loan", () => {
  const doc = W.document, g = doc.querySelector("[data-gold]");
  assert.ok(g, "gold question exists");
  doc.querySelector('input[name="loanKind"][value="home"]').click();
  assert.equal(g.hidden, true);
});

/* 2. blank or 'not sure' clause answer no longer adds points */
test("2 health: blank clause answer adds nothing; 'no' still counts", () => {
  const base = { pedDisclosed: "yes", months: 12 };
  assert.equal(run(kase("health", "ped", base)).level, "fair");
  assert.equal(run(kase("health", "ped", Object.assign({ clause: "notsure" }, base))).level, "fair");
  assert.equal(run(kase("health", "ped", Object.assign({ clause: "no" }, base))).level, "strong");
});
test("2 health: lone exclusion with no answers is uphill, not fair", () => {
  assert.equal(run(kase("health", "other")).level, "uphill");
});
test("2 life: blank clause adds no point", () => {
  const ev = run(kase("life", "l_nondisc", { months: 20 }));
  assert.doesNotMatch(text(ev), /doesn't quote the exact ground/);
});

/* 3. documents */
test("3 documents: papers never sent → at most fair, with advice to send them", () => {
  const ev = run(kase("health", "documents", { docsSent: "no", clause: "no", docsNow: "yes" }));
  assert.equal(ev.level, "fair");
  assert.match(text(ev), /send them now/);
});
test("3 documents: form asks whether papers had been sent", () => {
  assert.ok(W.document.querySelector('input[name="docsSent"]'));
});

/* 4. letters */
test("4 cashless denial letter asks for reimbursement, not delay interest", () => {
  const c = kase("health", "cashless", { situation: "cashless", paidSelf: "yes" });
  const all = letters(c).map((l) => l[1]).join("\n");
  assert.doesNotMatch(all, /interest/);
  assert.match(all, /reimbursement/);
});
test("4 rejected claim letter still asks for interest", () => {
  assert.match(letters(kase("health", "other", { situation: "rejected" }))[0][1], /bank rate \+ 2%/);
});
test("4 partial settlement letter asks for the balance", () => {
  assert.match(letters(kase("health", "roomrent", { situation: "partial", claimed: 200000, paid: 150000 }))[0][1], /pay the balance/);
});

/* 5. missing answers are flagged instead of silently skipped */
test("5 waiting: blank waiting period asks for it", () => {
  assert.match(text(run(kase("health", "waiting", { months: 20 }))), /Enter the waiting period/);
});
test("5 PED: 'not sure' declared → told to check the proposal form", () => {
  assert.match(text(run(kase("health", "ped", { pedDisclosed: "notsure" }))), /proposal form/);
});
test("5 PED: not declared, diagnosis date unknown → asked to find it, not marked a loss", () => {
  const ev = run(kase("health", "ped", { pedDisclosed: "no", pedWhen: "notsure", months: 20 }));
  assert.match(text(ev), /Find out when the condition was first diagnosed/);
  assert.ok(!ev.pts.some((p) => p.ok === false));
});

/* 6. lower class, didn't travel: 3 hours after actual departure */
const lower = (extra) => kase("train", "t_lower", Object.assign({ travelled: "no", tdrStatus: "no" }, extra));
const at = (s, h, m) => { const x = d(s); x.setHours(h, m || 0); x.timeKnown = true; return x; };
test("6 lower class: deadline is 3 hours after actual departure", () => {
  const ev = run(lower({ dep: at("2026-12-19", 22), now: at("2026-12-19", 20), delayHrs: 1 }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /3 hours after the train's actual departure/);
});
test("6 lower class: window passed with known delay → uphill", () => {
  assert.equal(run(lower({ dep: at("2026-12-18", 10), now: at("2026-12-19", 9), delayHrs: 1 })).level, "uphill");
});
test("6 lower class: window may have passed but delay unknown → fair, asks for delay", () => {
  const ev = run(lower({ dep: at("2026-12-18", 10), now: at("2026-12-18", 14), delayHrs: null }));
  assert.equal(ev.level, "fair");
  assert.match(text(ev), /enter the delay/);
});

/* 7. working days */
test("7 final wages: explains Monday–Friday counting", () => {
  assert.match(text(run(kase("job", "j_ff", { lastDay: d("2026-12-10") }))), /Monday to Friday/);
});

/* 8 & 10. official sources */
test("8 health delay (≤30 days) cites an official source, not a news site", () => {
  const ev = run(kase("health", "delay", { situation: "pending", daysSinceDocs: 10 }));
  assert.ok(ev.pts.every((p) => p.s !== "thirtyDays"));
});
test("10 gratuity cap cites the Labour Ministry", () => {
  const ev = run(kase("job", "j_gratuity", { lastDay: d("2026-12-01"), years: 40, basic: 200000 }));
  assert.ok(ev.pts.some((p) => p.s === "gratuityCap" && /₹20 lakh/.test(p.t)));
  assert.match(fs.readFileSync(path.join(ROOT, "assets/data.js"), "utf8"), /gratuityCap:[^\n]*labour\.gov\.in/);
});

/* 9. red-flag scanner false positives */
const html = fs.readFileSync(path.join(ROOT, "policy-check/index.html"), "utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
const PW = new JSDOM(html, { runScripts: "outside-only", url: "https://atkapaisa.com/policy-check/" }).window;
PW.eval(fs.readFileSync(path.join(ROOT, "assets/policy.js"), "utf8"));
const ids = (k, t) => PW.CS_PC.scan(k, t).filter((c) => c.r && !c.r.absent && !c.always).map((c) => c.r.id);
test("9 scanner: ordinary 'five years', 'eight years', 'capped at 3 years', 'after three years' don't trigger cards", () => {
  assert.deepEqual(ids("health", "The policy is renewable for five years at a time.").length, 0);
  assert.equal(ids("health", "Premium can be paid for up to eight years in instalments.").length, 0);
  assert.equal(ids("health", "The policy period is capped at 3 years.").length, 0);
  assert.equal(ids("life", "Premiums are payable for 10 years; bonus vests after three years.").length, 0);
});
test("9 scanner: real moratorium, sub-limit and Section 45 wording still found", () => {
  assert.ok(ids("health", "After sixty continuous months of coverage (moratorium period), no claim shall be contested.").includes("morat"));
  assert.ok(ids("health", "Moratorium period of eight continuous years.").includes("morat96"));
  assert.ok(ids("health", "Knee replacement is capped at ₹1,50,000.").includes("sublimit"));
  assert.ok(ids("life", "No policy shall be called in question on any ground after three years.").includes("s45"));
});
test("9 scanner: gold loan papers show the 7-working-day card", () => {
  assert.ok(ids("loan", "The gold ornaments pledged will be returned on closure of the gold loan.").includes("gold"));
});

/* Conditional clauses (external review, 19 Dec 2026): "No limit for X, but Y is capped at ₹N" must warn, not reassure */
const cards = (k, t) => PW.CS_PC.scan(k, t).filter((c) => c.r && !c.always && !c.r.absent);
const card = (k, t, id) => cards(k, t).find((c) => c.r.id === id);
test("conditional: 'No room rent limit for shared rooms, but private rooms capped at ₹2,000' → red room-rent warning with the amount, no green card", () => {
  const t = "No room rent limit applies to shared rooms, but private rooms are capped at ₹2,000 per day.";
  const rr = card("health", t, "roomrent");
  assert.ok(rr, "room-rent warning shown"); assert.equal(rr.level, "red");
  assert.match(rr.extra, /₹2,000 per day/); assert.match(rr.extra, /but private rooms are capped/);
  assert.ok(!cards("health", t).some((c) => c.level === "good" && /room/i.test(c.r.t)));
});
test("conditional: 'No co-payment, except in a higher zone' → co-pay flagged with the exception", () => {
  const c = card("health", "No co-payment, except for treatment taken in a higher zone.", "copay");
  assert.equal(c.level, "red"); assert.match(c.extra, /except for treatment taken in a higher zone/);
});
test("conditional: 'Co-payment: Nil, provided that … below 60; otherwise 20%' → flagged red", () => {
  assert.equal(card("health", "Co-payment: Nil, provided that the insured is below 60 years; otherwise 20% co-payment.", "copay").level, "red");
});
test("conditional: a good clause with 'but only …' becomes 'check this', not green", () => {
  const c = card("health", "Consumables cover is available as an add-on, but only for in-patient claims above ₹50,000.", "consumok");
  assert.equal(c.level, "watch"); assert.match(c.extra, /only applies in some cases/);
});
test("conditional: boilerplate 'subject to the terms and conditions' doesn't create a warning", () => {
  assert.equal(card("health", "No room rent limit, subject to the terms and conditions of the policy.", "noroom").level, "good");
  assert.equal(card("health", "No co-payment, subject to the terms and conditions of the policy.", "copay").level, "good");
});
test("conditional: moratorium 'except for proven fraud' is the rule itself – stays green", () => {
  assert.equal(card("health", "After sixty continuous months of coverage (moratorium), no claim shall be contested except for proven fraud.", "morat").level, "good");
});
test("room rent: 'No sub-limits on any treatment' does NOT mean 'no room-rent limit'", () => {
  const t = "Room rent up to Rs. 5,000 per day. No sub-limits on any treatment.";
  assert.equal(card("health", t, "roomrent").level, "red");
  assert.ok(!card("health", t, "noroom"));
});
test("room rent: plain 'no room rent capping' / 'Room rent: No limit' still green", () => {
  assert.equal(card("health", "There is no room rent capping. Any room category can be chosen.", "noroom").level, "good");
  assert.equal(card("health", "Room rent: No limit.", "noroom").level, "good");
  assert.ok(!card("health", "Room rent: No limit.", "roomrent"));
});
