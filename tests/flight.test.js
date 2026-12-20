/* Flights: DGCA CAR Section 3, Series M, Part IV (cancellation, denied boarding, delay, downgrade) and Part II (refunds). */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, kase, d, text } = require("./harness");

const w = load(), AP = w.AtkaPaisa;
const fl = (reason, extra = {}) => kase("flight", reason, Object.assign({
  airline: "IndiGo", flightNo: "6E 2131", fPnr: "ABC123", fDate: d("2026-12-15"), fBasic: null, fTotal: null,
  fBlock: "", fNotice: "", fChose: "", fCause: "", fCheckin: "", fVolunteer: "", fDbAlt: "", fDelayHrs: null, fDelayBlock: "", fFlew: "", fCare: "",
  fIntl: "", fDist: "", fWho: "", fPaidVia: "", fShell: "", fCancelDate: null, fRefund: null
}, extra));
const run = (c) => AP.evaluate(c);
const letter = (c) => { const ev = run(c); return AP.letters(c, ev)[0][1]; };

test("cancelled < 24h, airline's fault, 2h+ flight: ₹10,000 cap applies when the fare is higher", () => {
  const c = fl("f_cancel", { fNotice: "lt24", fChose: "refund", fCause: "airline", fBlock: "3", fBasic: 12500 });
  const ev = run(c);
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /₹10,000/);
  assert.match(letter(c), /para 3\.3\.2/);
});
test("cancelled < 24h: compensation is the fare when it's below the cap", () => {
  const ev = run(fl("f_cancel", { fNotice: "lt24", fChose: "refund", fCause: "airline", fBlock: "2", fBasic: 3200 }));
  assert.match(text(ev), /₹3,200/);
  assert.match(text(ev), /lower than the ₹7,500 cap/);
});
test("cancelled < 24h, up to 1 hour flight → ₹5,000 cap", () => {
  assert.match(text(run(fl("f_cancel", { fNotice: "none", fChose: "refund", fCause: "airline", fBlock: "1", fBasic: 9000 }))), /₹5,000/);
});
test("cancelled < 24h because of weather → no compensation, refund only", () => {
  const ev = run(fl("f_cancel", { fNotice: "lt24", fChose: "refund", fCause: "outside", fBlock: "3", fBasic: 9000 }));
  assert.equal(ev.level, "fair");
  assert.doesNotMatch(text(ev), /₹10,000/);
  assert.match(text(ev), /full refund/);
});
test("cancelled with 2+ weeks' notice and took the other flight → nothing owed", () => {
  assert.equal(run(fl("f_cancel", { fNotice: "2w", fChose: "alt" })).level, "none");
});
test("cancelled 24h–2 weeks: refund but no cash compensation", () => {
  const ev = run(fl("f_cancel", { fNotice: "24h", fChose: "refund" }));
  assert.equal(ev.level, "fair");
  assert.match(text(ev), /within 2 hours/);
  assert.match(text(ev), /no cash compensation/);
});
test("cancelled < 24h but took the replacement flight → no compensation", () => {
  assert.equal(run(fl("f_cancel", { fNotice: "lt24", fChose: "alt", fCause: "airline", fBlock: "3" })).level, "none");
});
test("denied boarding, other flight within 24h → 200% capped at ₹10,000", () => {
  const ev = run(fl("f_denied", { fCheckin: "yes", fVolunteer: "no", fDbAlt: "24h", fBasic: 3000 }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /₹6,000/);
  const ev2 = run(fl("f_denied", { fCheckin: "yes", fVolunteer: "no", fDbAlt: "24h", fBasic: 8000 }));
  assert.match(text(ev2), /₹10,000/);
});
test("denied boarding, no flight arranged → refund + 400% capped at ₹20,000", () => {
  const ev = run(fl("f_denied", { fCheckin: "yes", fVolunteer: "no", fDbAlt: "none", fBasic: 4000 }));
  assert.match(text(ev), /full refund plus/);
  assert.match(text(ev), /₹16,000/);
  assert.match(text(run(fl("f_denied", { fCheckin: "yes", fVolunteer: "no", fDbAlt: "more", fBasic: 9000 }))), /₹20,000/);
});
test("denied boarding: within 1 hour, volunteered or late check-in → no fixed compensation", () => {
  assert.equal(run(fl("f_denied", { fCheckin: "yes", fVolunteer: "no", fDbAlt: "1h" })).level, "none");
  assert.equal(run(fl("f_denied", { fCheckin: "yes", fVolunteer: "yes", fDbAlt: "none" })).level, "none");
  assert.equal(run(fl("f_denied", { fCheckin: "no", fVolunteer: "no", fDbAlt: "none" })).level, "uphill");
});
test("delay: no cash compensation; domestic 6h+ and didn't fly → full refund", () => {
  const ev = run(fl("f_delay", { fDelayHrs: 7, fIntl: "dom", fFlew: "no", fDelayBlock: "s" }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /no fixed cash compensation for a delay alone/);
  assert.match(text(ev), /full refund/);
});
test("delay: flew after 4 hours, meals not given → claim expenses", () => {
  const ev = run(fl("f_delay", { fDelayHrs: 4, fIntl: "dom", fFlew: "yes", fCare: "no", fDelayBlock: "s" }));
  assert.equal(ev.level, "fair");
  assert.match(text(ev), /reimburse/);
});
test("delay: 1.5 hours and flew → nothing owed", () => {
  assert.equal(run(fl("f_delay", { fDelayHrs: 1.5, fIntl: "dom", fFlew: "yes", fCare: "no", fDelayBlock: "s" })).level, "none");
});
test("downgrade: domestic 75%, international by distance", () => {
  assert.match(text(run(fl("f_downgrade", { fIntl: "dom", fTotal: 10000 }))), /₹7,500/);
  assert.match(text(run(fl("f_downgrade", { fIntl: "intl", fDist: "s", fTotal: 20000 }))), /₹6,000/);
  assert.match(text(run(fl("f_downgrade", { fIntl: "intl", fDist: "m", fTotal: 20000 }))), /₹10,000/);
});
test("refund: credit card refund due in 7 days; late → strong", () => {
  const ev = run(fl("f_refund", { fWho: "airline", fPaidVia: "card", fCancelDate: d("2026-12-01") }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /8 Dec 2026/);
});
test("refund: travel app booking → 14 working days; not late yet → wait", () => {
  const ev = run(fl("f_refund", { fWho: "airline", fPaidVia: "agent", fCancelDate: d("2026-12-15") }));
  assert.equal(ev.level, "wait");
  assert.match(text(ev), /airline, not the agent/);
});
test("refund: credit shell without consent → strong, letter refuses it", () => {
  const c = fl("f_refund", { fWho: "airline", fPaidVia: "card", fShell: "yes", fCancelDate: d("2026-12-18") });
  assert.equal(run(c).level, "strong");
  assert.match(letter(c), /do not consent/);
});
test("refund: passenger cancelled → taxes always refundable", () => {
  assert.match(text(run(fl("f_refund", { fWho: "me", fPaidVia: "card", fCancelDate: d("2026-12-01") }))), /all taxes and airport fees must be refunded/);
});
test("refund paid on time → nothing owed", () => {
  assert.equal(run(fl("f_refund", { fWho: "airline", fPaidVia: "card", fCancelDate: d("2026-12-01"), fRefund: d("2026-12-05") })).level, "none");
});
test("refund date is required and must not be before cancellation", () => {
  assert.ok(AP.validate(fl("f_refund", { dates: {} })).some((e) => /cancelled/.test(e)));
  assert.ok(AP.validate(fl("f_refund", { dates: { fCancel: d("2026-12-10"), fRefund: d("2026-12-01") } })).some((e) => /can't come before/.test(e)));
});
test("timeline has airline, AirSewa and consumer commission steps; refund deadline first", () => {
  const c = fl("f_refund", { fWho: "airline", fPaidVia: "card", fCancelDate: d("2026-12-01") });
  run(c);
  const tl = AP.timeline(c).map((x) => x.t).join(" ");
  assert.match(tl, /deadline to complete your refund/);
  assert.match(tl, /AirSewa/);
  assert.match(tl, /e-Jagriti/);
});
test("airline letters: three letters, AirSewa category matches the problem", () => {
  const c = fl("f_denied", { fCheckin: "yes", fVolunteer: "no", fDbAlt: "24h", fBasic: 3000 });
  const L = AP.letters(c, run(c));
  assert.equal(L.length, 3);
  assert.match(L[1][1], /Denied boarding/);
  assert.match(L[0][1], /PNR ABC123/);
});
test("every flight rule cites a known source", () => {
  ["f_cancel", "f_denied", "f_delay", "f_refund", "f_downgrade"].forEach((r) => {
    run(fl(r, { fNotice: "lt24", fChose: "refund", fCause: "airline", fBlock: "3", fCheckin: "yes", fVolunteer: "no", fDbAlt: "none", fDelayHrs: 8, fFlew: "no", fIntl: "dom", fWho: "airline", fPaidVia: "card", fCancelDate: d("2026-12-01") }))
      .pts.forEach((p) => { if (p.s) assert.ok(w.CS.SOURCES[p.s], r + " cites unknown source " + p.s); });
  });
});
