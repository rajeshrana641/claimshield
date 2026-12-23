/* Anonymous three-tap feedback form. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { read } = require("./harness");
const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
function page({ gc = "ok", net = () => Promise.resolve({}) } = {}) {
  const w = new JSDOM(read("feedback/index.html").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ""), { runScripts: "outside-only", url: "https://atkapaisa.com/feedback/" }).window;
  w.FEEDBACK_WAIT = 150; w.sent = [];
  const g = { filter: () => (gc === "filtered" ? "localhost" : false), url: (v) => "https://passportphotorr.goatcounter.com/count?p=" + encodeURIComponent(v.path) };
  w.goatcounter = gc === "blocked" ? { path() {} } : g; w.setGc = () => { w.goatcounter = g; };
  w.fetch = (u, o) => { w.sent.push([decodeURIComponent(u.split("p=")[1]), o]); return net(); };
  w.eval(read("assets/feedback.js"));
  if (w.document.readyState === "loading") w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  w.tap = (n, v) => { w.document.querySelector(`input[name="${n}"][value="${v}"]`).click(); };
  w.submit = () => w.document.getElementById("fbForm").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  w.$ = (id) => w.document.getElementById(id);
  return w;
}
test("all answers are sent once, even if Send is pressed repeatedly", async () => {
  const w = page(); w.tap("clear", "partly"); w.tap("stuck", "letter"); w.tap("next", "tax-refund");
  w.submit(); w.submit(); await tick(); w.submit(); await tick();
  assert.deepEqual(w.sent.map((x) => x[0]), ["cs-feedback/partly/letter/tax-refund"]);
  assert.equal(w.$("fbDone").hidden, false); assert.equal(w.$("fbForm").hidden, true);
});
test("first question is needed, the others can be skipped", async () => {
  const w = page(); w.submit(); await tick(); assert.equal(w.sent.length, 0); assert.match(w.$("fbNote").textContent, /first question/);
  w.tap("clear", "yes"); w.submit(); await tick(); assert.equal(w.sent[0][0], "cs-feedback/yes/skipped/skipped");
});
test("never claims success when blocked, filtered or offline, and allows a retry", async () => {
  for (const o of [{ gc: "blocked" }, { gc: "filtered" }, { net: () => Promise.reject(new TypeError("offline")) }]) {
    const w = page(o); w.tap("clear", "no"); w.submit(); await tick(400);
    assert.match(w.$("fbNote").textContent, /didn't send/); assert.equal(w.$("fbDone").hidden, true); assert.equal(w.$("fbSend").disabled, false);
    if (o.gc) { w.setGc(); if (o.gc === "blocked") { w.submit(); await tick(); assert.equal(w.$("fbDone").hidden, false); } }
  }
});
test("waits for a slow counter script", async () => {
  const w = page({ gc: "blocked" }); w.tap("clear", "yes"); w.submit(); await tick(30); w.setGc(); await tick(200); assert.equal(w.sent.length, 1);
});
test("only known options can be sent, and every option on the page is known", async () => {
  const w = page(), radios = [...w.document.querySelectorAll("#fbForm input")];
  assert.ok(radios.every((r) => r.type === "radio")); assert.equal(w.document.querySelector("textarea"), null);
  for (const r of radios) { const x = page(); if (r.name !== "clear") x.tap("clear", "yes"); x.tap(r.name, r.value); x.submit(); await tick(5); assert.ok(x.sent[0][0].split("/").includes(r.value), r.value); }
  const y = page(); y.document.querySelector('input[name="stuck"]').value = "Asha 99999"; y.tap("clear", "yes"); y.document.querySelector('input[name="stuck"]').checked = true; y.submit(); await tick();
  assert.equal(y.sent[0][0], "cs-feedback/yes/skipped/skipped");
});
test("page is linked, listed and explained", () => {
  assert.equal((read("index.html").match(/href="\/feedback\/"/g) || []).length, 3);
  assert.match(read("privacy/index.html"), /href="\/feedback\/"/); assert.match(read("sitemap.xml"), /atkapaisa\.com\/feedback\//);
  assert.doesNotMatch(read("feedback/index.html"), /outcomes\.png|open data/i);
});
