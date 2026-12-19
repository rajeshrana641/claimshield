/* Train ticket refunds: late running, cancelled, connecting, AC / lower class, diverted, rejected TDR, reminder. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, kase, d, text } = require("./harness");

const w = load(), AP = w.AtkaPaisa;
const at = (s, hh = 0, mm = 0) => { const x = d(s); x.setHours(hh, mm, 0, 0); x.timeKnown = true; return x; };
const NOW = at("2026-12-19", 10, 0);
const tr = (reason, extra = {}) => kase("train", reason, Object.assign({ now: NOW, ticketKind: "eticket", tdrStatus: "no", travelled: "", linked: "", tteCert: "", delayHrs: null, dep: null, arr: null, fare: null, tdrDate: null, trainNo: "12951", pnr: "1234567890" }, extra));
const run = (c) => AP.evaluate(c);

test("late train: more than 3 hours, didn't travel → full refund, file before actual departure", () => {
  const ev = run(tr("t_late", { delayHrs: 3.5, travelled: "no", fare: 2400, dep: at("2026-12-19", 22, 0) }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /₹2,400/);
  assert.match(text(ev), /before the train actually leaves/);
  assert.match(text(ev), /20 Dec 2026, 1:30 am/i);   // expected departure 22:00 + 3.5 h
});
test("late train: exactly 3 hours is not enough (rule says MORE than 3)", () => {
  assert.equal(run(tr("t_late", { delayHrs: 3, travelled: "no" })).level, "wait");
});
test("late train: delay not known yet → not due yet, points to live status", () => {
  const ev = run(tr("t_late"));
  assert.equal(ev.level, "wait");
  assert.match(text(ev), /more than 3 hours late at your boarding station/);
});
test("late train: travelled anyway → no late-running refund", () => {
  assert.equal(run(tr("t_late", { delayHrs: 5, travelled: "yes" })).level, "uphill");
});
test("late train: counter ticket → surrender at the counter", () => {
  assert.match(text(run(tr("t_late", { delayHrs: 4, travelled: "no", ticketKind: "counter" }))), /Surrender the ticket/);
});
test("late train: train already left → warns the window has closed", () => {
  const ev = run(tr("t_late", { delayHrs: 4, travelled: "no", dep: at("2026-12-18", 20, 0) }));
  assert.match(ev.notes.join(" "), /window has closed/);
});
test("cancelled train: e-ticket refund is automatic; unpaid after a week → strong", () => {
  assert.equal(run(tr("t_cancelled", { dep: at("2026-12-17", 9, 0) })).level, "fix");
  assert.equal(run(tr("t_cancelled", { dep: at("2026-12-01", 9, 0) })).level, "strong");
});
test("connecting train: linked PNRs → refund of untravelled part; separate tickets → uphill", () => {
  assert.equal(run(tr("t_connect", { linked: "yes", delayHrs: 4 })).level, "strong");
  assert.equal(run(tr("t_connect", { linked: "no" })).level, "uphill");
  assert.equal(run(tr("t_connect", { linked: "notsure" })).level, "fair");
});
test("AC failure: within 20 hours of arrival with TTE certificate → strong, shows the deadline", () => {
  const ev = run(tr("t_ac", { tteCert: "yes", arr: at("2026-12-19", 6, 0) }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /20 Dec 2026, 2:00 am/i);
});
test("AC failure: more than 20 hours after arrival → uphill", () => {
  assert.equal(run(tr("t_ac", { tteCert: "yes", arr: at("2026-12-18", 8, 0) })).level, "uphill");
});
test("AC failure: no TTE certificate → weaker", () => {
  assert.notEqual(run(tr("t_ac", { tteCert: "no", arr: at("2026-12-19", 6, 0) })).level, "strong");
});
test("lower class given and didn't travel → 3-hour TDR window", () => {
  const ev = run(tr("t_lower", { travelled: "no" }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /within 3 hours/);
});
test("diverted train: within 72 hours → strong; after → uphill", () => {
  assert.equal(run(tr("t_diverted", { travelled: "no", dep: at("2026-12-18", 9, 0) })).level, "strong");
  assert.equal(run(tr("t_diverted", { travelled: "no", dep: at("2026-12-10", 9, 0) })).level, "uphill");
});
test("rejected TDR: train was 4 hrs late and passenger didn't travel → challenge it", () => {
  const ev = run(tr("t_late", { delayHrs: 4, travelled: "no", tdrStatus: "rejected", tdrDate: d("2026-11-01") }));
  assert.equal(ev.level, "strong");
  assert.match(text(ev), /can be challenged/);
});
test("pending TDR: 20 days → not due yet; 75 days → escalate", () => {
  assert.equal(run(tr("t_late", { delayHrs: 4, travelled: "no", tdrStatus: "pending", tdrDate: d("2026-11-29") })).level, "wait");
  assert.equal(run(tr("t_late", { delayHrs: 4, travelled: "no", tdrStatus: "pending", tdrDate: d("2026-10-05") })).level, "strong");
});
test("letters: IRCTC letter quotes PNR, train, fare and rule 13", () => {
  const c = tr("t_late", { delayHrs: 4, travelled: "no", tdrStatus: "rejected", fare: 1850, delayHrs2: 0 });
  const L = AP.letters(c, run(c));
  assert.equal(L[0][0], "To IRCTC");
  assert.match(L[0][1], /PNR: 1234567890/);
  assert.match(L[0][1], /12951/);
  assert.match(L[0][1], /₹1,850/);
  assert.match(L[0][1], /Refund of Fare\) Rules, 2015/);
});
test("input checks: negative or impossible delay, arrival before departure", () => {
  const errs = AP.validate(tr("t_ac", { delayHrs: 100, dep: at("2026-12-18", 9, 0), arr: at("2026-12-17", 9, 0) })).join(" | ");
  assert.match(errs, /between 0 and 72/);
  assert.match(errs, /arrival .* is before the departure/);
});

/* the page itself */
const iso = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
function page() { const w = load(); const r = w.document.querySelector('input[name="ctype"][value="train"]'); r.checked = true; r.dispatchEvent(new w.Event("change")); return w; }
const set = (w, id, v) => { w.document.getElementById(id).value = v; };
const pick = (w, n, v) => { w.document.querySelector(`input[name="${n}"][value="${v}"]`).checked = true; };

test("page: train type lists the train problems and train stages", () => {
  const w = page();
  const opts = [...w.document.querySelectorAll("#reason option")].map((o) => o.value);
  assert.ok(opts.includes("t_late") && opts.includes("t_rejected"));
  assert.match([...w.document.querySelectorAll("#oStage option")].map((o) => o.textContent).join("|"), /Rail Madad/);
});
test("page: a future journey with a time offers the phone reminder (calendar file + Google link)", () => {
  const w = page();
  set(w, "reason", "t_late"); set(w, "trainNo", "12951"); set(w, "depDate", iso(2)); set(w, "depTime", "21:30");
  w.document.getElementById("checkBtn").click();
  const out = w.document.getElementById("result");
  assert.match(out.textContent, /Free reminder before departure/);
  const g = w.document.getElementById("trGcal").href;
  assert.match(g, /^https:\/\/calendar\.google\.com\/calendar\/render\?action=TEMPLATE/);
  assert.match(decodeURIComponent(g), /enquiry\.indianrail\.gov\.in\/mntes/);
  assert.ok(w.document.getElementById("trIcs"));
});
test("page: reminder calendar file has two alarms before departure", () => {
  const w = page();
  set(w, "reason", "t_late"); set(w, "trainNo", "12951"); set(w, "depDate", iso(2)); set(w, "depTime", "21:30");
  let saved = "";
  w.URL.createObjectURL = (b) => { saved = b; return "blob:x"; };
  w.document.getElementById("checkBtn").click();
  w.document.getElementById("trIcs").click();
  return new Promise((ok) => { const r = new w.FileReader(); r.onload = () => ok(r.result); r.readAsText(saved); }).then((t) => {
    assert.equal((t.match(/BEGIN:VEVENT/g) || []).length, 2);
    assert.equal((t.match(/BEGIN:VALARM/g) || []).length, 2);
    assert.match(t, /DTSTART:\d{8}T\d{6}Z/);
  });
});
test("page: no time entered → asks for it instead of a wrong reminder", () => {
  const w = page();
  set(w, "reason", "t_late"); set(w, "depDate", iso(2));
  w.document.getElementById("checkBtn").click();
  assert.match(w.document.getElementById("result").textContent, /departure date and time/);
  assert.equal(w.document.getElementById("trIcs"), null);
});
test("page: link from a search page opens the train checker directly", () => {
  const w = load({ query: "?reason=t_late" });
  assert.equal(w.document.querySelector('input[name="ctype"]:checked').value, "train");
  assert.equal(w.document.getElementById("reason").value, "t_late");
});
