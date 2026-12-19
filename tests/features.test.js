/* My cases (dashboard) and the reply checker. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { load, ROOT, read } = require("./harness");

function page(p, script, opts = {}) {
  const html = read(p).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://atkapaisa.com/" + p.replace("index.html", "") + (opts.query || "") });
  const w = dom.window;
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.confirm = () => true;
  if (opts.storage) Object.keys(opts.storage).forEach((k) => w.localStorage.setItem(k, opts.storage[k]));
  w.eval(read("assets/" + script));
  if (w.document.readyState === "loading") w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}
const iso = (d) => d.toISOString().slice(0, 10);
const plus = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d); };
const sample = () => [
  { id: "a", created: 1, updated: 1, type: "health", reason: "ped", title: "Pre-existing disease", who: "Star Health", level: "strong", status: "waiting", tl: [{ d: plus(-40), t: "Sent" }, { d: plus(20), t: "Ombudsman opens" }], v: { claimNo: "X1" } },
  { id: "b", created: 2, updated: 2, type: "pay", reason: "y_upi", title: "UPI <script>alert(1)</script>", who: "SBI", level: "strong", status: "notsent", tl: [{ d: plus(2), t: "Bank deadline" }] },
  { id: "c", created: 3, updated: 3, type: "job", reason: "j_ff", title: "Old salary case", who: "", level: "fair", status: "waiting", tl: [{ d: plus(-5), t: "Was due" }] },
  { id: "d", created: 4, updated: 4, type: "pf", reason: "p_delay", title: "Done PF", who: "EPFO", level: "strong", status: "won", tl: [{ d: plus(1), t: "x" }] }
];

/* ---------- My cases ---------- */
test("cases: empty state points to the checker", () => {
  const w = page("cases/index.html", "cases.js");
  assert.match(w.document.getElementById("casesList").textContent, /No saved cases yet/);
});
test("cases: overdue first, then nearest deadline; resolved last; titles escaped", () => {
  const w = page("cases/index.html", "cases.js", { storage: { "atkapaisa-cases": JSON.stringify(sample()) } });
  const ids = [...w.document.querySelectorAll(".cs-card")].map((e) => e.getAttribute("data-id"));
  assert.deepEqual(ids, ["c", "b", "a", "d"]);
  assert.match(w.document.querySelector('[data-id="c"] .cs-next').className, /over/);
  assert.match(w.document.querySelector('[data-id="b"] .cs-next').className, /soon/);
  assert.equal(w.document.querySelectorAll("#casesList script").length, 0);
  assert.match(w.document.querySelector('[data-id="b"] h2').textContent, /<script>/);
});
test("cases: status change and notes are saved on the device", async () => {
  const w = page("cases/index.html", "cases.js", { storage: { "atkapaisa-cases": JSON.stringify(sample()) } });
  const sel = w.document.querySelector('[data-id="b"] .cs-status');
  sel.value = "replied"; sel.dispatchEvent(new w.Event("change"));
  const note = w.document.querySelector('[data-id="b"] .cs-note');
  note.value = "Complaint no 123"; note.dispatchEvent(new w.Event("input"));
  await new Promise((r) => setTimeout(r, 500));
  const b = JSON.parse(w.localStorage.getItem("atkapaisa-cases")).find((c) => c.id === "b");
  assert.equal(b.status, "replied"); assert.equal(b.note, "Complaint no 123");
});
test("cases: 'Open in checker' restores the case into the checker's saved slot", () => {
  const w = page("cases/index.html", "cases.js", { storage: { "atkapaisa-cases": JSON.stringify(sample()) } });
  try { w.document.querySelector('[data-id="a"] .cs-open').click(); } catch (e) { /* jsdom can't navigate */ }
  const k = JSON.parse(w.localStorage.getItem("atkapaisa-case"));
  assert.equal(k.type, "health"); assert.equal(k.v.claimNo, "X1");
});
test("cases: calendar file has only upcoming dates of open cases", () => {
  const w = page("cases/index.html", "cases.js", { storage: { "atkapaisa-cases": JSON.stringify(sample()) } });
  const f = w.AtkaPaisaCases.ics();
  assert.equal((f.match(/BEGIN:VEVENT/g) || []).length, 2); // a (future) + b; c is past, d is resolved
  assert.match(f, /BEGIN:VALARM/);
});
test("cases: delete removes only that case", () => {
  const w = page("cases/index.html", "cases.js", { storage: { "atkapaisa-cases": JSON.stringify(sample()) } });
  w.document.querySelector('[data-id="c"] .cs-del').click();
  assert.deepEqual(JSON.parse(w.localStorage.getItem("atkapaisa-cases")).map((c) => c.id).sort(), ["a", "b", "d"]);
});
test("cases: page is not indexed by search engines and not in the sitemap", () => {
  assert.match(read("cases/index.html"), /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(read("sitemap.xml"), /\/cases\//);
});

test("checker: 'Save to My cases' stores the case with its deadlines; saving again updates it", () => {
  const w = load();
  const doc = w.document;
  doc.querySelector('input[name="ctype"][value="pay"]').click();
  doc.getElementById("reason").value = "y_upi";
  doc.getElementById("txnDate").value = "2026-12-10";
  doc.getElementById("bankName").value = "SBI";
  doc.getElementById("checkBtn").click();
  doc.getElementById("saveCaseBtn").click();
  let l = JSON.parse(w.localStorage.getItem("atkapaisa-cases"));
  assert.equal(l.length, 1); assert.equal(l[0].who, "SBI"); assert.ok(l[0].tl.length >= 2);
  assert.match(doc.getElementById("saveCaseNote").textContent, /Saved to/);
  doc.getElementById("checkBtn").click(); doc.getElementById("saveCaseBtn").click();
  l = JSON.parse(w.localStorage.getItem("atkapaisa-cases"));
  assert.equal(l.length, 1);
  assert.match(doc.getElementById("result").innerHTML, /Where to send it/);
  assert.match(doc.getElementById("result").innerHTML, /gm\.customer@sbi\.co\.in/);
});
test("checker: 'Delete everything saved here' also deletes My cases", () => {
  const w = load({ storage: { "atkapaisa-cases": JSON.stringify(sample()) } });
  w.document.querySelector(".wipe").click();
  assert.equal(w.localStorage.getItem("atkapaisa-cases"), null);
});

/* ---------- reply checker ---------- */
const R = page("reply-check/index.html", "reply.js").AtkaPaisaReply;
const d = (s) => new Date(s + "T00:00:00");
test("reply: recognises the common kinds of reply", () => {
  const cases = {
    rejected: "We regret to inform you that after careful consideration your claim is not payable and our decision stands.",
    paid: "The amount of Rs 12,500 has been credited to your account on 12 Dec.",
    partial: "Your claim has been settled for Rs 80,000 after deduction of non-payable items. The balance amount is disallowed.",
    docs: "Kindly submit the discharge summary and original bills to process your request.",
    holding: "Your complaint is under review and we will revert within 7 working days.",
    closed: "Your complaint has been closed."
  };
  for (const k of Object.keys(cases)) assert.equal(R.classify(cases[k]), k, k);
});
test("reply: insurance rejection – Ombudsman deadline one year from the reply; template reply flagged", () => {
  const a = R.analyse({ type: "insurance", complained: d("2026-11-01"), replied: d("2026-11-20"), text: "We regret to inform you that on careful consideration the decision stands.", today: d("2026-12-19") });
  assert.equal(a.kind, "rejected"); assert.ok(a.canEscalate);
  assert.equal(iso(new Date(a.deadline.d.getTime() + 12 * 36e5)), "2027-11-20");
  assert.ok(a.pts.some((p) => /doesn't name the exact rule/.test(p[1])));
  assert.ok(a.pts.some((p) => /standard template/.test(p[1])));
});
test("reply: insurance, no reply – wait a month, then one year from the end of that month", () => {
  const early = R.analyse({ type: "insurance", noReply: true, complained: d("2026-12-01"), today: d("2026-12-19") });
  assert.equal(early.canEscalate, false); assert.match(early.next, /Wait until/);
  const late = R.analyse({ type: "insurance", noReply: true, complained: d("2026-10-01"), today: d("2026-12-19") });
  assert.ok(late.canEscalate);
  assert.equal(iso(new Date(late.deadline.d.getTime() + 12 * 36e5)), "2027-10-31");
});
test("reply: bank – RBI Ombudsman 90 days from the 30-day mark or the last reply, whichever is later", () => {
  const early = R.analyse({ type: "bank", complained: d("2026-11-01"), replied: d("2026-11-10"), text: "Your request has been declined.", today: d("2026-12-19") });
  assert.equal(iso(new Date(early.deadline.d.getTime() + 12 * 36e5)), "2027-03-01"); // 1 Dec + 90 days
  const late = R.analyse({ type: "bank", complained: d("2026-11-01"), replied: d("2026-12-15"), text: "Your request has been declined.", today: d("2026-12-19") });
  assert.equal(iso(new Date(late.deadline.d.getTime() + 12 * 36e5)), "2027-03-15"); // 15 Dec + 90
});
test("reply: paid – no escalation draft, reminder to check interest/compensation", () => {
  const a = R.analyse({ type: "insurance", complained: d("2026-11-01"), replied: d("2026-12-01"), text: "Your claim has been settled and the amount credited.", today: d("2026-12-19") });
  assert.equal(a.kind, "paid"); assert.equal(a.canEscalate, false);
  assert.ok(a.pts.some((p) => /interest at bank rate/.test(p[1])));
});
test("reply: 'full and final settlement' wording gets a warning", () => {
  const a = R.analyse({ type: "insurance", replied: d("2026-12-01"), complained: d("2026-11-01"), text: "Rs 50,000 is paid after deductions as full and final settlement.", today: d("2026-12-19") });
  assert.ok(a.pts.some((p) => p[0] === false && /under protest/.test(p[1])));
});
test("reply: escalation draft has the dates and complaint number, not the user's pasted text", () => {
  const o = { type: "bank", who: "SBI", ref: "CMP123", complained: d("2026-11-01"), replied: d("2026-11-10"), text: "secret account 1234567890 declined", today: d("2026-12-19") };
  const t = R.escalationText(o, R.analyse(o));
  assert.match(t, /RBI Ombudsman/); assert.match(t, /CMP123/); assert.match(t, /1 Nov 2026/);
  assert.doesNotMatch(t, /1234567890/);
});
test("reply: page prefills from a saved case and saving updates that case", () => {
  const w = page("reply-check/index.html", "reply.js", { query: "?case=a", storage: { "atkapaisa-cases": JSON.stringify(sample()) } });
  const doc = w.document;
  assert.equal(doc.getElementById("rcType").value, "insurance");
  assert.equal(doc.getElementById("rcWho").value, "Star Health");
  doc.getElementById("rcComplained").value = "2026-11-01";
  doc.getElementById("rcReplied").value = "2026-11-20";
  doc.getElementById("rcText").value = "We regret to inform you that your claim is not payable.";
  doc.getElementById("rcGo").click();
  assert.match(doc.getElementById("rcOut").textContent, /Refused again/);
  doc.getElementById("rcSave").click();
  const a = JSON.parse(w.localStorage.getItem("atkapaisa-cases")).find((c) => c.id === "a");
  assert.equal(a.status, "replied"); assert.match(a.note, /Refused again/);
  assert.ok(a.tl.some((x) => /Insurance Ombudsman/.test(x.t)));
});
test("reply: wrong date order is caught", () => {
  const w = page("reply-check/index.html", "reply.js");
  const doc = w.document;
  doc.getElementById("rcType").value = "bank";
  doc.getElementById("rcComplained").value = "2026-12-10";
  doc.getElementById("rcReplied").value = "2026-12-01";
  doc.getElementById("rcText").value = "declined";
  doc.getElementById("rcGo").click();
  assert.match(doc.getElementById("rcOut").textContent, /before the date you complained/);
});

/* ---------- site-wide integrity ---------- */
const pages = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", "vendor", "tests", ".git"].includes(f.name)) continue;
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p); else if (f.name.endsWith(".html")) pages.push(p);
  }
})(ROOT);
test("site: every internal link points to a page or file that exists", () => {
  const bad = [];
  for (const p of pages) {
    const s = fs.readFileSync(p, "utf8");
    for (const m of s.matchAll(/href="(\/[^"#?]*)/g)) {
      const u = m[1];
      const f = path.join(ROOT, u.endsWith("/") ? u + "index.html" : u);
      if (!fs.existsSync(f)) bad.push(path.relative(ROOT, p) + " → " + u);
    }
  }
  assert.deepEqual(bad, []);
});
test("site: every page's structured data parses and every share image exists", () => {
  for (const p of pages) {
    const s = fs.readFileSync(p, "utf8");
    for (const m of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
    const og = s.match(/<meta property="og:image" content="https:\/\/atkapaisa\.com\/([^"]+)"/);
    if (og) assert.ok(fs.existsSync(path.join(ROOT, og[1])), path.relative(ROOT, p) + " missing " + og[1]);
  }
});
test("site: new pages are in the sitemap and the offline cache", () => {
  const sm = read("sitemap.xml"), sw = read("sw.js");
  for (const u of ["/reply-check/", "/reasons/gold-loan-gold-not-returned/", "/reasons/train-cancelled-ac-failure-refund/"]) {
    assert.ok(sm.includes("https://atkapaisa.com" + u), u); assert.ok(sw.includes('"' + u + '"'), u);
  }
});

/* ---------- bugs from the external review, 19 Dec 2026 ---------- */
test("bug: a reply's new deadline replaces the case's old upcoming dates, and the dashboard shows the new one", () => {
  const cs = [{ id: "z", created: 1, updated: 1, type: "pay", reason: "y_upi", title: "UPI", who: "SBI", level: "strong", status: "waiting",
    tl: [{ d: plus(-45), t: "Complaint sent" }, { d: plus(5), t: "Old: no reply? Escalate" }, { d: plus(120), t: "Old: last safe week for the RBI Ombudsman" }] }];
  const w = page("reply-check/index.html", "reply.js", { query: "?case=z", storage: { "atkapaisa-cases": JSON.stringify(cs) } });
  const doc = w.document;
  doc.getElementById("rcComplained").value = plus(-40);
  doc.getElementById("rcReplied").value = plus(-10);
  doc.getElementById("rcText").value = "Your request has been declined.";
  doc.getElementById("rcGo").click();
  doc.getElementById("rcSave").click();
  const z = JSON.parse(w.localStorage.getItem("atkapaisa-cases"))[0];
  const future = z.tl.filter((x) => x.d >= plus(0));
  assert.equal(future.length, 1, JSON.stringify(z.tl));
  assert.equal(future[0].d, plus(80)); // 90 days from the later of (complaint + 30) and the reply
  assert.ok(z.tl.some((x) => x.t === "Complaint sent"), "history kept");
  const dash = page("cases/index.html", "cases.js", { storage: { "atkapaisa-cases": JSON.stringify([z]) } });
  assert.match(dash.document.querySelector(".cs-next").textContent, /In 80 days/);
});
test("bug: no reply yet – adds the date escalation opens and the last date, replacing old ones", () => {
  const cs = [{ id: "y", created: 1, updated: 1, type: "health", reason: "other", title: "Claim", who: "Star Health", level: "fair", status: "waiting", tl: [{ d: plus(60), t: "Old date" }] }];
  const w = page("reply-check/index.html", "reply.js", { query: "?case=y", storage: { "atkapaisa-cases": JSON.stringify(cs) } });
  const doc = w.document;
  doc.getElementById("rcComplained").value = plus(-10);
  doc.getElementById("rcNoReply").checked = true; doc.getElementById("rcNoReply").dispatchEvent(new w.Event("change"));
  doc.getElementById("rcGo").click(); doc.getElementById("rcSave").click();
  const y = JSON.parse(w.localStorage.getItem("atkapaisa-cases"))[0];
  assert.ok(!y.tl.some((x) => x.t === "Old date"));
  assert.ok(y.tl.some((x) => x.d === plus(20) && /escalate/i.test(x.t)));
});
test("bug: the dashboard redraws when you come Back to it (cached page)", () => {
  const w = page("cases/index.html", "cases.js", { storage: { "atkapaisa-cases": JSON.stringify(sample()) } });
  const l = JSON.parse(w.localStorage.getItem("atkapaisa-cases")); l.find((c) => c.id === "b").tl = [{ d: plus(30), t: "New date" }];
  w.localStorage.setItem("atkapaisa-cases", JSON.stringify(l));
  const ev = new w.Event("pageshow"); ev.persisted = true; w.dispatchEvent(ev);
  assert.match(w.document.querySelector('[data-id="b"] .cs-next').textContent, /New date/);
});
test("bug: ticking 'No reply yet' ignores the hidden reply date and text", () => {
  const w = page("reply-check/index.html", "reply.js");
  const doc = w.document;
  doc.getElementById("rcType").value = "bank";
  doc.getElementById("rcComplained").value = "2026-12-10";
  doc.getElementById("rcReplied").value = "2026-12-01";          // earlier than the complaint – would fail validation
  doc.getElementById("rcText").value = "Your request has been declined.";
  doc.getElementById("rcNoReply").checked = true; doc.getElementById("rcNoReply").dispatchEvent(new w.Event("change"));
  doc.getElementById("rcGo").click();
  const out = doc.getElementById("rcOut").textContent;
  assert.doesNotMatch(out, /before the date you complained/);
  assert.match(out, /No reply yet/);
  assert.doesNotMatch(out, /Refused again/);
});

/* ---------- reply wording that looks like a payment but isn't (review 19 Dec 2026) ---------- */
test("reply: negation, promises and part-payments are not read as 'paid'", () => {
  const W2 = page("reply-check/index.html", "reply.js").AtkaPaisaReply;
  const want = {
    "Your complaint has been rejected.": "rejected",
    "Your refund has been credited.": "paid",
    "Your refund is under process.": "holding",
    "Your refund has not been credited.": "notpaid",
    "Your refund is yet to be credited.": "notpaid",
    "The amount hasn't been refunded.": "notpaid",
    "Your refund has not been credited yet as it is under process.": "notpaid",
    "Your refund will be credited.": "promised",
    "Refund will be credited within 7 working days.": "promised",
    "The amount shall be refunded once the bank confirms.": "promised",
    "Principal credited, but compensation denied.": "partial",
    "The amount was credited on 5 Dec but interest is not payable.": "partial",
    "We regret the delay, but the amount has been credited to your account.": "paid",
    "We have reversed the transaction.": "paid"
  };
  for (const t of Object.keys(want)) assert.equal(W2.classify(t), want[t], t);
});
test("reply: saving never marks a case resolved unless the person confirms the money arrived", () => {
  const cs = [{ id: "p", created: 1, updated: 1, type: "pay", reason: "y_upi", title: "UPI", who: "SBI", level: "strong", status: "waiting", tl: [] }];
  const run = (text, tick) => {
    const w = page("reply-check/index.html", "reply.js", { query: "?case=p", storage: { "atkapaisa-cases": JSON.stringify(cs) } });
    const doc = w.document;
    doc.getElementById("rcComplained").value = plus(-40); doc.getElementById("rcReplied").value = plus(-2);
    doc.getElementById("rcText").value = text; doc.getElementById("rcGo").click();
    if (tick) doc.getElementById("rcGot").checked = true;
    doc.getElementById("rcSave").click();
    return JSON.parse(w.localStorage.getItem("atkapaisa-cases"))[0].status;
  };
  assert.notEqual(run("Your refund has not been credited."), "won");
  assert.notEqual(run("Your refund will be credited."), "won");
  assert.notEqual(run("Principal credited, but compensation denied."), "won");
  assert.notEqual(run("Your refund has been credited."), "won");          // reader thinks paid, but not confirmed
  assert.equal(run("Your refund has been credited.", true), "won");       // confirmed by the person
});
test("reply: wider set of tricky replies (self-review before release)", () => {
  const W3 = page("reply-check/index.html", "reply.js").AtkaPaisaReply;
  const want = {
    "No deduction has been made and the full amount has been credited.": "paid",
    "Your claim is not payable under the policy.": "rejected",
    "We are unable to process the refund at this time.": "rejected",
    "The refund was not processed due to a technical error and will be credited in 5 days.": "promised",
    "Amount of Rs 5,000 has been credited. Compensation of Rs 1,000 will be credited separately.": "partial",
    "Rs 5,000 credited. Your request for compensation has been declined.": "partial",
    "Your refund has been initiated and will reflect in 5-7 working days.": "promised",
    "Refund initiated.": "promised",
    "The transaction was successful and amount credited to the beneficiary, hence no refund is due.": "rejected",
    "Kindly note your complaint has been resolved.": "closed",
    "Your account has been credited with Rs 100 compensation; the principal of Rs 10,000 is under investigation.": "partial",
    "Please share the bank statement to process your refund.": "docs",
    "Your gold ornaments have been returned.": "paid",
    "Your gold ornaments have not been returned yet.": "notpaid",
    "We have updated your CIBIL record.": "paid",
    "Your refund has been credited. It may take 2 days to reflect.": "paid",
    "Claim settled for Rs 80,000 after deduction of non-payable items.": "partial",
    "There is no co-payment; the claim has been settled in full.": "paid"
  };
  for (const t of Object.keys(want)) assert.equal(W3.classify(t), want[t], t);
});
