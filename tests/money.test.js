/* Forgotten money finder + claim pack: plans, letters, saving, packs. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { read, load, kase, d } = require("./harness");

function page(query = "") {
  const html = read("forgotten-money/index.html").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://atkapaisa.com/forgotten-money/" + query });
  const w = dom.window;
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.goatcounter = { events: [], count(e) { this.events.push(e.path); } };
  w.opened = [];
  w.open = () => { const doc = { html: "", write(h) { this.html += h; }, close() {} }; w.opened.push(doc); return { document: doc }; };
  w.eval(read("assets/data.js"));
  w.eval(read("assets/money.js"));
  if (w.document.readyState === "loading") w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}
const pick = (w, name, v) => { const e = w.document.querySelector(`input[name="${name}"][value="${v}"]`); e.checked = true; e.dispatchEvent(new w.Event("change")); };
const next = (w) => w.document.getElementById("mfNext").click();
const shown = (w) => Array.from(w.document.querySelectorAll(".mf-step")).findIndex((s) => s.classList.contains("on"));

test("finder: asks who, then what, then (for a late relative) the nominee, then optional details", () => {
  const w = page();
  assert.equal(shown(w), 0);
  next(w); assert.match(w.document.getElementById("mfMsg").textContent, /Pick one/);
  w.document.querySelector('input[name="mfWho"][value="late"]').checked = true; next(w);
  assert.equal(shown(w), 1);
  next(w); assert.match(w.document.getElementById("mfMsg").textContent, /Tick at least one/);
  pick(w, "mfAsset", "bank"); next(w);
  assert.equal(shown(w), 2, "nominee step for a late relative");
  w.document.querySelector('input[name="mfNom"][value="no"]').checked = true; next(w);
  assert.equal(shown(w), 3);
  assert.equal(w.document.getElementById("mfNext").textContent, "Show my plan ›");
});
test("finder: nominee step is skipped for your own money; locker is only offered for a late relative", () => {
  const w = page();
  pick(w, "mfWho", "me");
  const lk = w.document.querySelector('input[name="mfAsset"][value="locker"]').closest("label");
  assert.equal(lk.hidden, true);
  w.document.querySelector('input[name="mfWho"][value="me"]').checked = true; next(w); next(w);
  pick(w, "mfAsset", "bank"); next(w);
  assert.equal(shown(w), 3, "straight to details");
  pick(w, "mfWho", "late"); assert.equal(lk.hidden, false);
});
test("plan: deceased bank claim cites the 15-day rule and Bank Rate + 4%, with the simplified no-nominee route", () => {
  const w = page(), M = w.AtkaPaisaMoney;
  const p = M.plan("bank", { who: "late", nominee: "no", holder: "R. Rana", me: "Rajesh", rel: "son", today: new Date(2026, 11, 20) });
  assert.match(p.rule, /15 calendar days/);
  assert.match(p.rule, /Bank Rate \+ 4%/);
  assert.match(p.rule, /at least ₹15 lakh/);
  assert.match(p.letter[1], /Name of the deceased: R\. Rana/);
  assert.match(p.letter[1], /Rajesh/);
  assert.ok(p.need.some((n) => /Legal heir certificate/.test(n)));
});
test("plan: own bank money → UDGAM search inputs and claim at the branch; no deceased wording", () => {
  const w = page(), p = w.AtkaPaisaMoney.plan("bank", { who: "me", today: new Date(2026, 11, 20) });
  const all = p.steps.join(" ");
  assert.match(all, /PAN, driving licence, voter ID, passport number or date of birth/);
  assert.match(all, /UDRN/);
  assert.doesNotMatch(p.letter[1], /deceased/i);
});
test("plan: every source cited exists, and every plan has steps and documents", () => {
  const w = page(), M = w.AtkaPaisaMoney;
  ["me", "late", "living"].forEach((who) => M.ASSETS.forEach((k) => {
    const p = M.plan(k, { who, nominee: "yes", today: new Date(2026, 11, 20) });
    assert.ok(p.steps.length && p.need.length, k);
    const html = p.why + p.steps.join("") + (p.rule || "");
    for (const m of html.matchAll(/href="(https:[^"]+)"/g)) assert.ok(Object.values(w.CS.SOURCES).some((s) => s.u === m[1]) || /udgam|bimabharosa|mfcentral|iepf\.gov|epfindia/.test(m[1]), k + " unknown link " + m[1]);
  }));
});
test("plan: insurance keeps the 25-year rule; shares give the IEPF-5 order of steps", () => {
  const w = page(), M = w.AtkaPaisaMoney;
  assert.match(M.plan("insurance", { who: "me", today: new Date() }).steps.join(" "), /25 years/);
  const sh = M.plan("shares", { who: "me", today: new Date() }).steps.join(" ");
  assert.ok(sh.indexOf("Entitlement Letter") < sh.indexOf("IEPF-5"));
});
test("result: 'not sure' shows every place except the locker for your own money; pack and save work", () => {
  const w = page();
  w.document.querySelector('input[name="mfWho"][value="me"]').checked = true;
  pick(w, "mfAsset", "all");
  w.AtkaPaisaMoney.render();
  const r = w.document.getElementById("mfResult");
  assert.equal(r.hidden, false);
  assert.equal(r.querySelectorAll(".mf-plan").length, 5);
  assert.ok(!r.querySelector("#mf-locker"));
  assert.ok(r.querySelector("#mfLetter").value.length > 50);
  w.document.getElementById("mfPack").click();
  assert.match(w.opened[0].html, /search and claim pack/);
  assert.match(w.opened[0].html, /UDGAM/);
  assert.doesNotMatch(w.opened[0].html, /official source/);
  w.document.getElementById("mfSave").click();
  const saved = JSON.parse(w.localStorage.getItem("atkapaisa-cases"));
  assert.equal(saved[0].type, "money");
  assert.ok(saved[0].tl.length >= 2);
  w.document.getElementById("mfSave").click();
  assert.equal(JSON.parse(w.localStorage.getItem("atkapaisa-cases")).length, 1, "saving again updates, not duplicates");
});
test("result: names typed by the user are escaped, never run", () => {
  const w = page();
  w.document.querySelector('input[name="mfWho"][value="late"]').checked = true;
  pick(w, "mfAsset", "bank");
  w.document.getElementById("mfHolder").value = '<img src=x onerror="alert(1)">';
  w.AtkaPaisaMoney.render();
  assert.ok(!w.document.querySelector("#mfResult img"));
});
test("My cases: a saved money plan opens the finder, not the checker", () => {
  const html = read("cases/index.html").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://atkapaisa.com/cases/" });
  const w = dom.window;
  w.localStorage.setItem("atkapaisa-cases", JSON.stringify([{ id: "m1", created: 1, updated: 1, type: "money", title: "Forgotten money: Old", who: "Mum", level: "fair", status: "notsent", tl: [{ d: "2027-01-05", t: "Follow up" }] }]));
  w.eval(read("assets/cases.js"));
  if (w.document.readyState === "loading") w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  const b = w.document.querySelector(".cs-open");
  assert.match(b.textContent, /money plan/);
});

/* ---------- claim pack in the main checker ---------- */
test("claim pack: one printable page with verdict, rules, letter, attachments, deadlines and a log", () => {
  const w = load(), AP = w.AtkaPaisa;
  const docs = []; w.open = () => { const doc = { html: "", write(h) { this.html += h; }, close() {} }; docs.push(doc); return { document: doc }; };
  const c = kase("pay", "y_merchant", { txn: d("2026-11-20"), amount: 2500, bank: "SBI", dates: { txn: d("2026-11-20") } });
  const ev = AP.evaluate(c), L = AP.letters(c, ev), tl = AP.timeline(c);
  assert.equal(AP.claimPack(c, ev, tl, L[0][0], L[0][1] + "\n<script>x</script>", "gm.customer@sbi.co.in"), true);
  const h = docs[0].html;
  ["What the rules say", "Send this", "Attach these", "Your deadlines", "Log of what you sent", "gm.customer@sbi.co.in", "RBI circular"].forEach((t) => assert.ok(h.includes(t), t));
  assert.ok(!h.includes("<script>x"), "letter text is escaped");
});
test("direct email: known grievance address is used; subject comes from the letter", () => {
  const w = load(), AP = w.AtkaPaisa;
  const c = kase("pay", "y_upi", { bank: "State Bank of India" });
  assert.equal(AP.sendTo(c), "gm.customer@sbi.co.in");
  const href = AP.mailHref("gm.customer@sbi.co.in", "Date: x\nSubject: Failed transaction – Ref 1\n\nBody");
  assert.match(href, /^mailto:gm\.customer@sbi\.co\.in\?subject=Failed%20transaction/);
  assert.equal(AP.sendTo(kase("flight", "f_cancel", {})), null);
});

test("VisaPhotoBooth nudges: claim papers row and per-document tools, opening in a new tab", () => {
  const w = page();
  w.document.querySelector('input[name="mfWho"][value="late"]').checked = true;
  pick(w, "mfAsset", "bank"); pick(w, "mfAsset", "locker");
  w.AtkaPaisaMoney.render();
  const links = Array.from(w.document.querySelectorAll('#mfResult a[href^="https://visaphotobooth.com/"]'));
  const hrefs = links.map((a) => a.getAttribute("href"));
  ["passport-size-photo/", "watermark-id-copy/", "photos-to-pdf/", "sign-pdf/"].forEach((t) => assert.ok(hrefs.some((h) => h.endsWith(t)), t));
  assert.ok(links.every((a) => a.target === "_blank" && /noopener/.test(a.rel)));
  links[0].click();
  assert.ok(w.goatcounter.events.some((e) => /^mf-to-vpb\//.test(e)));
});

function casesPage(list) {
  const html = read("cases/index.html").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://atkapaisa.com/cases/" });
  const w = dom.window;
  w.goatcounter = { events: [], count(e) { this.events.push(e.path); } };
  w.localStorage.setItem("atkapaisa-cases", JSON.stringify(list));
  w.eval(read("assets/cases.js"));
  if (w.document.readyState === "loading") w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}
const kcase = (o) => Object.assign({ id: "f1", created: 1, updated: 1, type: "flight", reason: "f_cancel", title: "Flight cancelled", who: "IndiGo · 6E 2131 · PNR ABC123", level: "strong", status: "waiting", tl: [{ d: "2027-03-01", t: "Later" }] }, o);

test("My cases: no outcome question while waiting with dates still ahead", () => {
  const w = casesPage([kcase({})]);
  assert.equal(w.document.querySelector(".cs-out"), null);
});
test("My cases: outcome question appears once resolved; sends only type, organisation, reason, stage, result – never the PNR", () => {
  const w = casesPage([kcase({ status: "won" })]);
  const box = w.document.querySelector(".cs-out");
  assert.ok(box);
  box.querySelector(".cs-osend").click();
  assert.match(box.querySelector(".cs-onote").textContent, /Pick both/);
  box.querySelector(".cs-ostage").value = "airline"; box.querySelector(".cs-oresult").value = "paid-full";
  box.querySelector(".cs-osend").click();
  const ev = w.goatcounter.events.filter((e) => /^cs-outcome\//.test(e));
  assert.deepEqual(ev, ["cs-outcome/flight/indigo/f-cancel/airline/paid-full"]);
  assert.ok(!ev[0].includes("abc123"));
  assert.ok(JSON.parse(w.localStorage.getItem("atkapaisa-cases"))[0].reported);
});
test("My cases: overdue case is asked; already reported case is not asked again; salary cases never send the employer", () => {
  const w = casesPage([kcase({ id: "a", tl: [{ d: "2026-01-01", t: "Past" }] }), kcase({ id: "b", status: "won", reported: "airline/paid-full" })]);
  assert.equal(w.document.querySelectorAll(".cs-out").length, 1);
  assert.equal(w.AtkaPaisaCases.org({ type: "job", who: "Acme Pvt Ltd" }), "na");
  assert.equal(w.AtkaPaisaCases.org({ type: "train", who: "Train 12951 · PNR 1234567890" }), "na");
});
test("money plan outcome: one question only (what happened)", () => {
  const w = casesPage([{ id: "m", created: 1, updated: 1, type: "money", reason: "money", title: "Forgotten money", who: "Mum", status: "closed", tl: [] }]);
  const box = w.document.querySelector(".cs-out");
  assert.equal(box.querySelector(".cs-oresult"), null);
  box.querySelector(".cs-ostage").value = "found-paid"; box.querySelector(".cs-osend").click();
  assert.ok(w.goatcounter.events.includes("cs-outcome/money/na/money/found-paid/na"));
});
test("finder: ?asset= link from a problem page pre-ticks that kind of money", () => {
  const w = page("?asset=bank");
  assert.equal(w.document.querySelector('input[name="mfAsset"][value="bank"]').checked, true);
  assert.equal(w.document.querySelector('input[name="mfAsset"][value="mf"]').checked, false);
});
test("search pages: every new problem page exists, is in the sitemap and offline cache, and links to a tool", () => {
  const sm = read("sitemap.xml"), sw = read("sw.js");
  ["flight-refund-credit-shell", "denied-boarding-overbooked-compensation", "indigo-flight-cancelled-refund-compensation", "irctc-money-deducted-ticket-not-booked",
   "unclaimed-bank-deposit-udgam", "deceased-bank-account-claim-nominee", "unclaimed-insurance-lic-policy-money", "iepf-shares-dividend-claim"].forEach((s) => {
    const h = read("reasons/" + s + "/index.html"), u = "/reasons/" + s + "/";
    assert.ok(sm.includes("https://atkapaisa.com" + u) && sw.includes('"' + u + '"'), s);
    assert.match(h, /href="\/(\?reason=|forgotten-money\/)/, s);
    assert.match(h, /<h2>Sources<\/h2><ul class="sources"><li>/, s);
  });
});
