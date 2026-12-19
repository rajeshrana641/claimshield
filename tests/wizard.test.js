/* The one-question-per-screen layer (assets/wizard.js) on top of the checker. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, read } = require("./harness");

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function boot(query) {
  const w = load({ query });
  const hiddenBefore = [...w.document.querySelectorAll("#checker [hidden]")];
  w.eval(read("assets/wizard.js"));
  await wait(20);
  return { w, W: w.AtkaPaisaWizard, hiddenBefore };
}
const go = (w) => w.document.getElementById("wzGo").click();
function pick(w, name, value) { const r = w.document.querySelector(`input[name="${name}"][value="${value}"]`); r.checked = true; r.dispatchEvent(new w.Event("change", { bubbles: true })); }

test("wizard: starts on the type picker with no Next until a type is picked", async () => {
  const { w, W } = await boot();
  assert.ok(W.current().type);
  assert.equal(w.document.getElementById("wzGo").hidden, true);
  assert.equal(W.live().length, 2); // type picker + letter
});
test("wizard: never sets or clears the hidden attribute app.js uses to read answers", async () => {
  const { w, hiddenBefore } = await boot();
  const now = [...w.document.querySelectorAll("#checker [hidden]")].filter((e) => !/^wz/.test(e.id) && !e.closest(".wz-head,.wz-nav,.wz-alt,.wz-edit"));
  assert.equal(now.length, hiddenBefore.length);
  hiddenBefore.forEach((e) => assert.ok(now.includes(e)));
});
test("wizard: a link from a guide opens one step in, with the reason chosen", async () => {
  const { w, W } = await boot("?reason=waiting#check");
  assert.equal(W.live().indexOf(W.current()), 1);
  assert.equal(w.document.getElementById("reason").value, "waiting");
});
test("wizard: cannot pass the reason screen without a reason", async () => {
  const { w, W } = await boot("?type=job");
  while (!W.current().el.querySelector("#reason")) go(w);
  const at = W.current();
  go(w);
  assert.equal(W.current(), at);
  assert.match(w.document.getElementById("wzMsg").textContent, /what went wrong/);
});
test("wizard: walking every screen of a failed UPI case ends in the verdict, then Change goes back", async () => {
  const { w, W } = await boot("?type=pay");
  const x = new Date(); x.setDate(x.getDate() - 10);
  w.document.getElementById("reason").value = "y_upi";
  w.document.getElementById("txnDate").value = x.toISOString().slice(0, 10);
  for (let i = 0; i < 12 && w.document.getElementById("result").hidden; i++) go(w);
  await wait(10);
  assert.equal(w.document.getElementById("result").hidden, false);
  assert.match(w.document.getElementById("result").textContent, /Strong case/);
  assert.ok(w.document.getElementById("checker").classList.contains("wz-done"));
  assert.ok(w.document.querySelectorAll("#wzNext .wz-card").length >= 2);
  w.document.getElementById("wzChange").click();
  await wait(10);
  assert.equal(w.document.getElementById("result").hidden, true);
  assert.ok(!w.document.getElementById("checker").classList.contains("wz-done"));
});
test("wizard: impossible dates show 'Fix my answers', which opens the dates screen", async () => {
  const { w, W } = await boot("?type=pay");
  w.document.getElementById("reason").value = "y_upi";
  w.document.getElementById("txnDate").value = "2026-12-10";
  w.document.getElementById("revDate").value = "2026-12-01";
  for (let i = 0; i < 12 && w.document.getElementById("result").hidden; i++) go(w);
  await wait(10);
  assert.match(w.document.getElementById("wzChange").textContent, /Fix/);
  w.document.getElementById("wzChange").click();
  assert.ok(W.current().el.querySelector("#txnDate"));
});
test("wizard: every problem type splits into screens that each hold at least one question", async () => {
  for (const t of ["health", "life", "pf", "pay", "credit", "job", "loan", "train"]) {
    const { W } = await boot("?type=" + t);
    const L = W.live();
    assert.ok(L.length >= 4, t + " has " + L.length + " screens");
    L.forEach((u) => assert.ok(u.el.querySelector("input,select,textarea"), t + ": empty screen"));
    assert.equal(L[L.length - 1].el.tagName, "DETAILS", t + ": letter details come last");
  }
});
