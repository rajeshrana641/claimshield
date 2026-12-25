/* Reach a human: messages, email, dates, awkward input, saved draft, and page wiring. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { read } = require("./harness");
const tick = (ms = 10) => new Promise((r) => setTimeout(r, ms));
function page({ query = "", draft, now, clip = "ok" } = {}) {
  const w = new JSDOM(read("reach-a-human/index.html").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ""), { runScripts: "outside-only", url: "https://atkapaisa.com/reach-a-human/" + query }).window;
  w.events = []; w.goatcounter = { count: (e) => w.events.push(e.path) }; w.copied = [];
  if (now) w.HUMAN_NOW = now;
  if (draft !== undefined) w.localStorage.setItem("atkapaisa-human", typeof draft === "string" ? draft : JSON.stringify(draft));
  if (clip !== "none") Object.defineProperty(w.navigator, "clipboard", { value: { writeText: (t) => (clip === "ok" ? (w.copied.push(t), Promise.resolve()) : Promise.reject(new Error("denied"))) } });
  w.eval(read("assets/human.js"));
  if (w.document.readyState === "loading") w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  w.$ = (id) => w.document.getElementById(id);
  w.tap = (n, v) => w.document.querySelector(`input[name="${n}"][value="${v}"]`).click();
  w.type = (k, v) => { const i = w.$("h_" + k); i.value = v; i.dispatchEvent(new w.Event("input")); };
  return w;
}
const S = (w, o) => Object.assign(w.HUMAN.blank(), { app: "swiggy", problem: "missing" }, o);

test("human: every app and problem gives three different messages and an email to that company", () => {
  const w = page(), H = w.HUMAN, dom = { swiggy: "swiggy.in", zomato: "zomato.com", amazon: "amazon.in", flipkart: "flipkart.com", meesho: "meesho.com" };
  for (const a of Object.keys(H.APPS)) for (const p of Object.keys(H.PROBLEMS)) {
    const s = S(w, { app: a, problem: p, order: "OD1" }), m = [1, 2, 3].map((l) => H.message(s, l));
    assert.equal(new Set(m).size, 3); m.forEach((x) => { assert.match(x, /OD1/); assert.doesNotMatch(x, /undefined|null|\[|  |\n/); });
    m.slice(0, 2).forEach((x) => assert.match(x, /human agent/)); assert.match(m[2], /Grievance Officer/);
    const e = H.email(s); assert.ok(e.to.endsWith("@" + dom[a])); assert.ok(new URL(H.APPS[a].src).hostname.endsWith(a + (a === "amazon" ? ".in" : ".com")));
  }
});
test("human: amounts", () => {
  const { money } = page().HUMAN;
  for (const [i, o] of [["450", "₹450"], ["₹1,20,000", "₹1,20,000"], ["Rs. 1200/-", "₹1,200"], ["12345678", "₹1,23,45,678"], ["99.5", "₹99.50"], ["१२३", "₹123"], ["0", ""], ["-5", ""], ["abc", ""], ["1e5", ""], ["", ""], ["007", "₹7"]]) assert.equal(money(i), o, i);
});
test("human: line breaks, hidden characters, broken emoji and header tricks can't break the email", () => {
  const w = page(), s = S(w, { order: "12\r\nBcc: x@y.com", item: "Dosa \ud83d & chutney? 100% \u202Eabc", name: "A\nB" }), e = w.HUMAN.email(s), u = w.HUMAN.mailto(e);
  assert.equal(e.subject.includes("\n"), false); const q = new URL(u); assert.deepEqual([...q.searchParams.keys()], ["subject", "body"]);
  assert.match(q.searchParams.get("body"), /Dosa & chutney\? 100% abc/); assert.equal(u.includes("%0ABcc"), false);
});
test("human: one month from 31 January is the last day of February; year end works", () => {
  const { dates, iso } = page().HUMAN;
  for (const [y, m, d, ack, end] of [[2027, 0, 31, "2027-02-02", "2027-02-28"], [2028, 0, 31, "2028-02-02", "2028-02-29"], [2026, 11, 31, "2027-01-02", "2027-01-31"], [2026, 11, 25, "2026-12-27", "2027-01-25"]]) {
    const x = dates(new Date(y, m, d)); assert.equal(iso(x.ack), ack); assert.equal(iso(x.end), end);
  }
});
test("human: the right to a copy of the complaint is only claimed from 1 January 2027", () => {
  for (const [now, yes] of [["2026-12-31T12:00:00", false], ["2027-01-01T00:30:00", true]]) { const w = page({ now }); assert.equal(/copy of the complaint/.test(w.HUMAN.email(S(w)).body), yes, now); }
});
test("human: warns about a missing order ID, bad amount, future date, card numbers and OTPs", () => {
  const w = page({ now: "2026-12-25T10:00:00" }), t = (o) => w.HUMAN.warnings(S(w, o)).join("|");
  assert.match(t({}), /order ID/); assert.match(t({ amount: "lots" }), /number/); assert.match(t({ date: "2026-12-26" }), /future/); assert.match(t({ date: "2026-02-31" }), /not a real date/);
  assert.match(t({ item: "4111 1111 1111 1111" }), /card/); assert.match(t({ item: "my OTP is 1234" }), /OTP/); assert.equal(t({ order: "408-1234567-1234567", amount: "450", date: "2026-12-25" }), "");
});
test("human: full journey, copying, firmer messages, sent email, reminders", async () => {
  const w = page({ now: "2026-12-25T10:00:00" }); assert.equal(w.$("hMsg"), null);
  w.tap("happ", "swiggy"); assert.equal(w.document.querySelector('input[value="fake"]'), null); w.tap("hproblem", "missing"); w.type("order", "SW123");
  assert.match(w.$("hMsg").textContent, /Order SW123/); assert.equal(w.document.activeElement === w.document.body, false);
  w.$("hCopy").click(); await tick(); assert.match(w.$("hNote").textContent, /Copied/); assert.equal(w.copied[0], w.$("hMsg").textContent);
  w.$("hAgain").click(); w.$("hAgain").click(); assert.match(w.$("hLevel").textContent, /3 of 3/); assert.equal(w.$("hAgain").hidden, true); w.$("hBack").click(); assert.match(w.$("hLevel").textContent, /1 of 3/);
  assert.equal(w.$("hLast").open, false); w.$("hSent").click(); assert.match(w.$("hSentBox").textContent, /27 December 2026.*25 January 2027/); assert.equal(w.$("hLast").open, true); assert.match(w.$("hHelp").textContent, /25 December 2026/);
  const s = S(w, { sent: "2026-12-25" }), c = w.HUMAN.ics(s); assert.match(c, /DTSTART;VALUE=DATE:20261228/); assert.match(c, /DTSTART;VALUE=DATE:20270126/); assert.equal(c.split("\r\n").some((l) => /\n/.test(l)), false);
  assert.ok(w.events.includes("cs-human-copy/swiggy/1")); assert.ok(w.events.every((e) => !/SW123/.test(e)));
});
test("human: a failed copy says so and is not counted", async () => {
  for (const clip of ["denied", "none"]) { const w = page({ query: "?app=meesho", clip }); w.tap("hproblem", "fake"); w.$("hCopy").click(); await tick(); assert.match(w.$("hNote").textContent, /Couldn't copy/); assert.ok(!w.events.some((e) => /copy/.test(e))); }
});
test("human: draft comes back, expires, survives rubbish, can be deleted, and never runs as HTML", () => {
  const s = { app: "zomato", problem: "wrong", want: "refund", level: 2, order: '"><img src=x onerror=alert(1)>', item: "", amount: "", date: "", ticket: "", name: "", sent: "" };
  let w = page({ draft: { t: Date.now(), s } }); assert.match(w.$("hLevel").textContent, /2 of 3/); assert.equal(w.document.querySelector("#humanApp img"), null); assert.equal(w.$("h_order").value, s.order);
  w.$("hWipe").click(); assert.equal(w.localStorage.getItem("atkapaisa-human"), null); assert.equal(w.$("hMsg"), null);
  assert.equal(page({ draft: { t: Date.now() - 8 * 864e5, s } }).$("hMsg"), null);
  for (const d of ["{bad", "null", "[]", { t: Date.now(), s: { app: "__proto__", problem: "toString", level: 99, order: 5 } }]) assert.ok(page({ draft: d }).document.querySelector('input[value="swiggy"]'));
  w = page({ draft: { t: Date.now(), s }, query: "?app=AMAZON" }); assert.equal(w.document.querySelector('input[value="amazon"]').checked, true); assert.equal(w.$("hMsg"), null);
});
test("human: switching app clears the old order", () => {
  const w = page({ query: "?app=swiggy" }); w.tap("hproblem", "missing"); w.type("order", "SW1"); w.tap("happ", "amazon"); assert.equal(w.$("h_order").value, ""); assert.doesNotMatch(w.$("hBody").textContent, /SW1|Swiggy/);
});
test("human: table matches the tool; page is linked, listed, offline-ready and names no owner", () => {
  const h = read("reach-a-human/index.html"), H = page().HUMAN;
  for (const a of Object.values(H.APPS)) { assert.ok(h.includes(a.mail), a.n); assert.ok(h.includes(a.src), a.n); if (a.phone) assert.ok(h.includes(a.phone), a.n); }
  for (const f of ["index.html", "reasons/index.html"]) assert.ok(read(f).includes('href="/reach-a-human/"'));
  assert.ok(read("sitemap.xml").includes("https://atkapaisa.com/reach-a-human/")); assert.ok(read("sw.js").includes('"/reach-a-human/"')); assert.match(read("assets/app.js"), /removeItem\("atkapaisa-human"\)/);
  assert.equal((h.match(/<h1[ >]/g) || []).length, 1); assert.doesNotMatch(h + read("assets/human.js"), /rajesh|rana/i); for (const m of h.matchAll(/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
});
