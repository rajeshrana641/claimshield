/* Portal filing helper and "I've filed it". */
const test = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { load, kase, d, read } = require("./harness");

const day = (n) => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + n); return x; };
const iso = (x) => x.getFullYear() + "-" + ("0" + (x.getMonth() + 1)).slice(-2) + "-" + ("0" + x.getDate()).slice(-2);
const D = (n) => iso(day(n));
function page(script, p, { query = "", store = {} } = {}) {
  const dom = new JSDOM(read(p).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ""), { runScripts: "outside-only", url: "https://atkapaisa.com/" + p.replace("index.html", "") + query });
  const w = dom.window; w.HTMLElement.prototype.scrollIntoView = () => {}; w.confirm = () => true; w.copied = [];
  Object.defineProperty(w.navigator, "clipboard", { value: { writeText: (t) => { w.copied.push(t); return Promise.resolve(); } } });
  w.goatcounter = { ev: [], count(e) { this.ev.push(e.path); } };
  Object.keys(store).forEach((k) => w.localStorage.setItem(k, JSON.stringify(store[k])));
  w.eval(read("assets/" + script));
  if (w.document.readyState === "loading") w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}
const helper = (o) => page("filing.js", "file-complaint/index.html", o);
const F = helper().AtkaPaisaFiling;
const cases = (w) => JSON.parse(w.localStorage.getItem("atkapaisa-cases") || "[]");
const type = (w, sel, v) => { const e = w.document.querySelector(sel); assert.ok(e, sel); e.value = v; e.dispatchEvent(new w.Event("input", { bubbles: true })); e.dispatchEvent(new w.Event("change", { bubbles: true })); return e; };
const PF = { id: "p1", created: 1, updated: 1, type: "pf", reason: "p_delay", title: "Claim not settled / pending too long", who: "EPFO", status: "notsent", tl: [], g: ["My claim was submitted 48 days ago."], gOn: D(0), v: { uan: "100200300400", claimNo: "DL/123", pfDate: D(-48), yName: "Asha", yContact: "98765 43210 / asha.k@example.com", yAddress: "12 MG Road, Noida 201301" } };
const BANK = { id: "b1", created: 1, updated: 1, type: "pay", reason: "y_upi", title: "UPI / IMPS sent but not received by the person", who: "SBI", status: "notsent", tl: [{ d: D(30), t: "File on RBI" }], g: ["Money debited, not reversed."], gOn: D(0), relief: "reversal of ₹500 and compensation of ₹100 per day.", v: { bankName: "SBI", txnRef: "UTR9", txnAmt: "500", txnDate: D(-40) } };

test("Bima Bharosa text never contains a character the form refuses", () => {
  const nasty = "Insurer's reply: \"can't pay\" & won't; see [clause 4] #12 ~ cost $5 ^2 – ₹1,20,000! mail a@b.com it's wrong ‘quoted’ “text”";
  const out = F.cleanFor("bima", nasty);
  assert.doesNotMatch(out, /[~!@#$^&;"'\[\]]/);
  assert.match(out, /cannot pay and will not, see \(clause 4\) No\. 12/); assert.match(out, /Rs 1,20,000/); assert.match(out, /a at b\.com it is wrong/);
  assert.equal(F.cleanFor("bima", out), out, "cleaning twice changes nothing");
  let seed = 7; const chars = "ab 12~!@#$^&;\"'[]₹–’\n%().,/हि";
  for (let i = 0; i < 500; i++) { let s = ""; for (let j = 0; j < 60; j++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; s += chars[seed % chars.length]; } assert.doesNotMatch(F.cleanFor("bima", s), /[~!@#$^&;"'\[\]]/); }
});
test("every problem the checker knows gives complete text within the portal's limit", () => {
  const w = load(), A = w.AtkaPaisa, CS = w.CS; let n = 0;
  for (const t of ["health", "life", "pf", "pay", "loan", "credit"]) for (const r of CS.REASONS_BY_TYPE[t] || Object.keys(CS.REASONS)) {
    if (!CS.REASONS[r] || (t === "health" && /^[a-z]_/.test(r))) continue;
    const c = kase(t, r, { reasonName: CS.REASONS[r].name, filed: d("2026-11-01"), daysSinceDocs: 48, txn: d("2026-11-01"), amount: 5000, claimed: 90000, closed: d("2026-09-01"), dispute: d("2026-10-01"), months: 80, decided: d("2026-12-01") });
    const ev = A.evaluate(c), L = A.letters(c, ev);
    const rel = L.map((x) => (/^Relief sought: (.+)$/m.exec(x[1]) || [])[1]).filter(Boolean)[0];
    const saved = { id: "x", type: t, reason: r, title: c.reasonName, g: ev.pts.filter((p) => p.l).map((p) => p.l), gOn: "2026-12-19", relief: rel, v: { bankName: "SBI", lender: "HDFC", insurer: "Star Health", claimNo: "C1", policyNo: "P1" }, filings: [{ s: "company", no: "77", d: "2026-11-05" }] };
    const x = F.fromCase(saved);
    for (const s of F.GROUPS[x.group].filter((s) => s !== "company")) {
      const txt = F.describe(s, x, saved); n++;
      assert.ok(txt.length > 40 && txt.length <= F.STAGE[s].limit, t + "/" + r + "/" + s + " " + txt.length);
      assert.doesNotMatch(txt, /\[|\]|undefined|null|NaN|<\w/, t + "/" + r + "/" + s + "\n" + txt);
      if (s === "bima") assert.doesNotMatch(txt, /[~!@#$^&;"']/);
      if (x.group !== "pf") assert.match(txt, /I complained to .* on 5 Nov 2026 \(complaint number 77\)/);
    }
  }
  assert.ok(n > 30, "checked " + n);
});
test("text that is too long drops whole points and says so, never half a sentence", () => {
  const x = { ...F.fromCase(BANK), complained: D(-40) }; x.grounds = Array.from({ length: 30 }, (_, i) => "Point " + i + " " + "x".repeat(150) + ".");
  const t = F.describe("rbi", x, {}); assert.ok(t.length <= 2000); assert.match(t, /More details are in the letter I have attached/); assert.match(t, /I complained to SBI/);
});
test("RBI: too early, open, last date and too late", () => {
  const g = (o) => F.gate("rbi", { group: "rbi", ...o }, null, {}).k;
  assert.equal(g({}), "fix"); assert.equal(g({ complained: D(-29) }), "stop"); assert.equal(g({ complained: D(-30) }), "ok");
  assert.equal(g({ complained: D(-120) }), "ok"); assert.equal(g({ complained: D(-121) }), "late");
  assert.equal(g({ complained: D(-5), replied: "yes", repliedOn: D(-1) }), "ok");
  assert.equal(g({ complained: D(-200), replied: "yes", repliedOn: D(-90) }), "ok"); assert.equal(g({ complained: D(-200), replied: "yes", repliedOn: D(-91) }), "late");
  assert.equal(g({ complained: D(-10), replied: "yes" }), "fix"); assert.equal(g({ complained: D(-10), replied: "yes", repliedOn: D(-11) }), "fix"); assert.equal(g({ complained: D(3) }), "fix");
});
test("insurance and PF timing", () => {
  const g = (s, o, c) => F.gate(s, { group: "ins", ...o }, null, c || {}).k;
  assert.equal(g("bima", { complained: D(-3) }), "early"); assert.equal(g("bima", { complained: D(-14) }), "ok"); assert.equal(g("bima", { complained: D(-3), replied: "yes", repliedOn: D(-1) }), "ok");
  assert.equal(g("ombudsman", { complained: D(-20) }), "stop"); assert.equal(g("ombudsman", { complained: D(-30) }), "ok"); assert.equal(g("ombudsman", { complained: D(-500) }), "late");
  assert.equal(g("epfigms", { reason: "p_delay", claimDate: D(-10) }), "early"); assert.equal(g("epfigms", { reason: "p_delay", claimDate: D(-21) }), "ok"); assert.equal(g("epfigms", { reason: "p_kyc" }), "ok");
  assert.equal(g("cpgrams", {}), "early"); assert.equal(g("cpgrams", {}, { filings: [{ s: "epfigms", d: D(-20) }] }), "ok");
});
test("saved case: name, phone, email, PIN and claim details are split into the right boxes", () => {
  const x = F.fromCase(PF); assert.deepEqual([x.mobile, x.email, x.pin, x.uan, x.claim], ["9876543210", "asha.k@example.com", "201301", "100200300400", "DL/123"]);
  const y = F.fromCase({ type: "health", v: { yContact: "a@b.in", insurer: "Other / not listed", yAddress: "Flat 1234567" } }); assert.deepEqual([y.mobile, y.email, y.pin, y.company], ["", "a@b.in", "", ""]);
  assert.doesNotThrow(() => F.fromCase({ type: "pay", v: null, filings: "x", reply: { s: "company" }, file: 3 }));
});
test("input checks: UAN, mobile, PIN, dates and full card numbers", () => {
  assert.ok(F.bad("uan", "12345")); assert.equal(F.bad("uan", "1002 0030 0400"), ""); assert.ok(F.bad("mobile", "12345")); assert.equal(F.bad("mobile", "+91 98765-43210"), ""); assert.ok(F.bad("pin", "012345")); assert.ok(F.bad("claimDate", D(1)));
  assert.equal(F.risky("card 4111 1111 1111 1111"), true); assert.equal(F.risky("UTR 412345678901, UAN 100200300400"), false);
});
test("PF page: claim-ID and no-claim-ID forms, copy, and the today's-date warning", async () => {
  const w = helper({ query: "?case=p1", store: { "atkapaisa-cases": [PF] } }), doc = w.document;
  const labels = () => [...doc.querySelectorAll(".fc-lab")].map((e) => e.textContent);
  assert.deepEqual(labels().slice(0, 6), ["Status", "Do you have claim-ID?", "UAN Number", "Claim Number", "Claim Date", "Covid Claim"]);
  assert.match(doc.body.textContent, /portal fills in today's date/); assert.match(doc.querySelector("#fcProg").textContent, /Everything is ready/);
  const li = [...doc.querySelectorAll(".fc-box")].find((e) => /^UAN/.test(e.textContent)); li.querySelector(".fc-copy").click(); await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual([...w.copied], ["100200300400"]); assert.ok(li.classList.contains("copied"));
  const no = doc.querySelector('[name=fcClaim][value=no]'); no.checked = true; no.dispatchEvent(new w.Event("change", { bubbles: true }));
  assert.ok(labels().includes("Universal Account Number") && labels().includes("Security Code") && !labels().includes("Claim Date"));
});
test("I've filed it (PF): saves the number, dates and status, then offers the reminder and CPGRAMS", () => {
  const w = helper({ query: "?case=p1", store: { "atkapaisa-cases": [PF] } }), doc = w.document;
  doc.getElementById("fcSave").click(); assert.match(doc.getElementById("fcSaveMsg").textContent, /Tap again/); assert.ok(!cases(w)[0].filings);
  type(w, "#fcNo", "EPFO/2026/<b>1</b>"); type(w, "#fcOn", D(1)); doc.getElementById("fcSave").click(); assert.match(doc.getElementById("fcSaveMsg").textContent, /future/);
  type(w, "#fcOn", D(-60)); doc.getElementById("fcSave").click(); assert.match(doc.getElementById("fcSaveMsg").textContent, /before the date you filed the claim/);
  type(w, "#fcOn", D(0)); doc.getElementById("fcSave").click();
  const c = cases(w)[0]; assert.equal(c.status, "escalated"); assert.deepEqual(c.filings, [{ s: "epfigms", no: "EPFO/2026/<b>1</b>", d: D(0) }]);
  assert.ok(c.tl.some((x) => /Send Reminder/.test(x.t))); assert.ok(c.tl.some((x) => /CPGRAMS/.test(x.t) && x.d === D(15)));
  assert.match(doc.getElementById("fcRemind").value, /Reminder for grievance EPFO\/2026/); assert.equal(doc.querySelectorAll("#fcApp b b").length, 0);
  doc.getElementById("fcGo").click(); assert.match(doc.querySelector("[data-area]").value, /I filed a grievance on EPFiGMS on .* \(registration number EPFO\/2026/);
});
test("bank: company complaint, then RBI, keeps history; correcting step 1 later doesn't undo step 2", () => {
  const w = helper({ query: "?case=b1", store: { "atkapaisa-cases": [BANK] } }), doc = w.document;
  assert.equal(doc.querySelector('.fc-steps [aria-pressed=true]').getAttribute("data-s"), "company");
  type(w, "#fcNo", "SR1"); type(w, "#fcOn", D(-35)); doc.getElementById("fcSave").click();
  assert.equal(cases(w)[0].status, "waiting"); assert.ok(!cases(w)[0].tl.some((x) => x.t === "File on RBI"));
  doc.getElementById("fcGo").click(); assert.match(doc.getElementById("fcGate").textContent, /You can file now/);
  assert.match(doc.querySelector("[data-area]").value, /complaint number SR1/); assert.match([...doc.querySelectorAll("textarea")].map((e) => e.value).join("|"), /reversal of ₹500/);
  type(w, "#fcNo", "N202612"); doc.getElementById("fcSave").click(); let c = cases(w)[0]; assert.equal(c.status, "escalated"); assert.equal(c.filings.length, 2);
  doc.querySelector('[data-s=company]').click(); type(w, "#fcNo", "SR1-A"); doc.getElementById("fcSave").click(); c = cases(w)[0];
  assert.equal(c.status, "escalated"); assert.equal(c.filings.length, 2); assert.equal(c.tl.filter((x) => /Complained to SBI/.test(x.t)).length, 1); assert.ok(c.tl.some((x) => /15 days to answer RBI/.test(x.t)));
});
test("without a saved case: typing survives a reload, and saving creates a case", () => {
  const w = helper({ query: "?for=ins" }), doc = w.document; doc.querySelector("[data-s=bima]").click();
  type(w, "#fcComp", D(-20)); type(w, "#fcProb", "Claim refused"); type(w, "#fcWhy", "Insurer's letter gives no clause & no proof");
  assert.match(doc.querySelector("[data-area]").value, /Insurers letter gives no clause and no proof/);
  const pt = doc.querySelector('[name=fcPtype][value=life]'); pt.checked = true; pt.dispatchEvent(new w.Event("change", { bubbles: true }));
  const draft = JSON.parse(w.localStorage.getItem("atkapaisa-filing")); assert.equal(draft.d.why, "Insurer's letter gives no clause & no proof");
  const w2 = helper({ store: { "atkapaisa-filing": draft } }), d2 = w2.document; assert.equal(d2.getElementById("fcProb").value, "Claim refused"); assert.equal(d2.getElementById("fcComp").value, D(-20));
  type(w2, "#fcNo", "TK-9"); d2.getElementById("fcSave").click(); const c = cases(w2)[0]; assert.equal(c.title, "Claim refused"); assert.equal(c.type, "life"); assert.equal(w2.localStorage.getItem("atkapaisa-filing"), null);
});
test("your own edits to the description stay until you undo them", () => {
  const w = helper({ query: "?case=p1", store: { "atkapaisa-cases": [PF] } }), doc = w.document, ta = doc.querySelector("[data-area]"), was = ta.value;
  ta.value = "My words"; ta.dispatchEvent(new w.Event("input", { bubbles: true })); type(w, '[data-k=claim]', "NEW/9"); assert.equal(ta.value, "My words");
  doc.querySelector(".fc-reset").click(); assert.match(ta.value, /NEW\/9/); assert.notEqual(ta.value, was);
});
test("damaged or strange saved data doesn't break the page", () => {
  for (const s of ["oops", 5, null, [null, { id: "z", type: "pay", v: 4, filings: [null, { s: "x" }], tl: 3, g: "no" }]]) for (const q of ["", "?case=z", "?case=%3Cimg%3E", "?for=constructor", "?case=z&step=__proto__"]) {
    const w = helper({ query: q, store: { "atkapaisa-cases": s, "atkapaisa-filing": s } }); assert.ok(w.document.getElementById("fcApp").textContent.length > 50, q);
  }
});
test("My cases shows complaint numbers safely and links to the form", () => {
  const c = { ...BANK, filings: [{ s: "company", no: "<i>SR1</i>", d: D(-35) }, { s: "bogus", no: "1", d: D(-1) }, { s: "rbi", no: "1", d: "bad" }] };
  const w = page("cases.js", "cases/index.html", { store: { "atkapaisa-cases": [c, { id: "t", type: "train", title: "TDR", tl: [] }] } }), doc = w.document;
  const box = doc.querySelector('[data-id=b1] .cs-filed'); assert.equal(box.children.length, 1); assert.match(box.textContent, /no\. <i>SR1<\/i>/);
  assert.ok(doc.querySelector('[data-id=b1] a[href="/file-complaint/?case=b1#filed"]')); assert.ok(!doc.querySelector('[data-id=t] a[href^="/file-complaint/"]'));
});
test("My cases: a complaint filed today is history, not an urgent deadline", () => {
  const w = page("cases.js", "cases/index.html", { store: { "atkapaisa-cases": [{ ...PF, status: "escalated", tl: [{ d: D(0), t: "Filed on EPFiGMS", from: "filing", st: "epfigms" }, { d: D(9), t: "Send Reminder", from: "filed" }] }] } });
  assert.match(w.document.querySelector(".cs-next").textContent, /Send Reminder/); assert.doesNotMatch(w.AtkaPaisaCases.ics(), /Filed on/);
});
test("reply checker: complaint date and number carry over, and the reply date reaches the RBI step", () => {
  const w = page("reply.js", "reply-check/index.html", { query: "?case=b1", store: { "atkapaisa-cases": [{ ...BANK, filings: [{ s: "company", no: "SR1", d: D(-10) }] }] } }), doc = w.document;
  assert.equal(doc.getElementById("rcComplained").value, D(-10)); assert.equal(doc.getElementById("rcRef").value, "SR1");
  doc.getElementById("rcReplied").value = D(-2); doc.getElementById("rcText").value = "Your request is rejected."; doc.getElementById("rcGo").click(); doc.getElementById("rcSave").click();
  assert.match(doc.getElementById("rcSaveNote").innerHTML, /file-complaint\/\?case=b1/);
  const x = F.fromCase(cases(w)[0]); assert.deepEqual([x.replied, x.repliedOn], ["yes", D(-2)]); assert.equal(F.gate("rbi", x).k, "ok");
});
test("saving from the checker again keeps complaint numbers and dates; a different claim number is a new case", () => {
  const w = load({ query: "?type=pf" }), doc = w.document, set = (id, v) => { doc.getElementById(id).value = v; };
  const go = () => doc.getElementById("checkBtn").click();
  doc.querySelector('[name=ctype][value=pf]').checked = true; doc.querySelector('[name=ctype][value=pf]').dispatchEvent(new w.Event("change", { bubbles: true }));
  set("reason", "p_delay"); set("pfDate", D(-48)); set("claimNo", "C-1"); go(); assert.ok(doc.getElementById("fileBtn")); doc.getElementById("saveCaseBtn").click();
  let l = cases(w); assert.equal(l.length, 1); assert.ok(l[0].g.length && l[0].gOn === D(0));
  l[0].filings = [{ s: "epfigms", no: "9", d: D(-1) }]; l[0].tl = [{ d: D(5), t: "mine" }]; l[0].followUp = D(3); w.localStorage.setItem("atkapaisa-cases", JSON.stringify(l));
  go(); doc.getElementById("saveCaseBtn").click(); l = cases(w); assert.equal(l.length, 1); assert.equal(l[0].filings[0].no, "9"); assert.equal(l[0].tl[0].t, "mine"); assert.equal(l[0].followUp, D(3));
  set("claimNo", "C-2"); go(); doc.getElementById("saveCaseBtn").click(); l = cases(w); assert.equal(l.length, 2); assert.ok(!l[0].filings);
});
test("analytics never carries anything the person typed", () => {
  const w = helper({ query: "?case=p1", store: { "atkapaisa-cases": [PF] } }); type(w, "#fcNo", "SECRET77"); w.document.getElementById("fcSave").click();
  assert.ok(w.goatcounter.ev.length); assert.doesNotMatch(w.goatcounter.ev.join(), /SECRET77|1002003|DL\/123|Asha/);
});
