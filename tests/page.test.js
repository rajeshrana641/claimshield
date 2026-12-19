/* The checker page as a visitor uses it: wrong inputs, outcome form, saved answers, file versions. */
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { load, kase, d, ROOT, read } = require("./harness");

const iso = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
function pick(w, name, value) { const r = w.document.querySelector(`input[name="${name}"][value="${value}"]`); r.checked = true; r.dispatchEvent(new w.Event("change")); }
function set(w, id, v) { w.document.getElementById(id).value = v; }
function check(w) { w.document.getElementById("checkBtn").click(); return w.document.getElementById("result").textContent; }

test("input check: refund date before the payment is refused", () => {
  const AP = load().AtkaPaisa;
  const errs = AP.validate(kase("pay", "y_upi", { dates: { txn: d("2026-12-10"), reversed: d("2026-12-05") } }));
  assert.equal(errs.length, 1);
  assert.match(errs[0], /before the transaction/);
});
test("input check: future dates, impossible years, paid more than claimed, admission before policy", () => {
  const AP = load().AtkaPaisa;
  const errs = AP.validate(kase("health", "ped", { claimed: 10000, paid: 20000,
    dates: { first: d("2025-01-01"), admission: d("2024-06-01"), decided: d("2030-01-01"), lastDoc: d("1900-01-01") } }));
  const all = errs.join(" | ");
  assert.match(all, /in the future/);
  assert.match(all, /check the year/);
  assert.match(all, /more than the amount claimed/);
  assert.match(all, /before the policy started/);
});
test("input check: sensible answers pass", () => {
  const AP = load().AtkaPaisa;
  assert.equal(AP.validate(kase("job", "j_gratuity", { years: 6, basic: 30000, dates: { lastDay: d("2026-10-01"), paidOn: d("2026-11-15") } })).length, 0);
});

test("page: impossible dates stop the check and show what to fix", () => {
  const w = load();
  pick(w, "ctype", "pay");
  set(w, "reason", "y_upi"); set(w, "txnDate", iso(-5)); set(w, "revDate", iso(-9));
  const out = check(w);
  assert.match(out, /Please check your answers/);
  assert.doesNotMatch(out, /Your letters/);
});
test("page: a refund that came back on time says nothing is owed, with no complaint letter", () => {
  const w = load();
  pick(w, "ctype", "pay");
  set(w, "reason", "y_upi"); set(w, "txnDate", iso(-10)); set(w, "revDate", iso(-9));
  const out = check(w);
  assert.match(out, /Nothing owed/);
  assert.doesNotMatch(out, /Your letters/);
  assert.ok(w.document.getElementById("outcome").hidden);
});
test("page: a late refund shows Strong case and the letters", () => {
  const w = load();
  pick(w, "ctype", "pay");
  set(w, "reason", "y_upi"); set(w, "txnDate", iso(-10));
  const out = check(w);
  assert.match(out, /Strong case/);
  assert.match(out, /Your letters/);
});

const stages = (w) => [...w.document.querySelectorAll("#oStage option")].map((o) => o.textContent).join(" | ");
test("outcome form: UPI and loan cases show bank / RBI stages, not insurance ones", () => {
  for (const t of ["pay", "loan"]) {
    const w = load(); pick(w, "ctype", t);
    assert.match(stages(w), /RBI Ombudsman/);
    assert.doesNotMatch(stages(w), /Bima Bharosa|Insurance Ombudsman/);
  }
});
test("outcome form: PF, salary and credit cases get their own stages", () => {
  let w = load(); pick(w, "ctype", "pf"); assert.match(stages(w), /EPFiGMS/); assert.doesNotMatch(stages(w), /Bima/);
  w = load(); pick(w, "ctype", "job"); assert.match(stages(w), /Labour authority/);
  w = load(); pick(w, "ctype", "credit"); assert.match(stages(w), /Credit bureau/);
  w = load(); pick(w, "ctype", "health"); assert.match(stages(w), /Bima Bharosa/);
});
test("outcome report counts the right organisation and stage", () => {
  const w = load(); pick(w, "ctype", "pay");
  set(w, "reason", "y_upi"); set(w, "txnDate", iso(-10)); set(w, "bankName", "HDFC Bank");
  check(w);
  set(w, "oStage", "rbi-ombudsman"); set(w, "oResult", "paid-full");
  w.document.getElementById("outcomeBtn").click();
  assert.ok(w.goatcounter.events.includes("cs-outcome/pay/hdfc-bank/y_upi/rbi-ombudsman/paid-full"));
});
test("report wrong info sends only problem type and issue", () => {
  const w = load(); pick(w, "ctype", "pay");
  set(w, "reason", "y_upi"); set(w, "txnDate", iso(-10));
  check(w);
  set(w, "rIssue", "wrong-amount"); w.document.getElementById("rSend").click();
  assert.ok(w.goatcounter.events.includes("cs-report/pay/y_upi/wrong-amount"));
});

test("saved answers: choices (radio buttons) are saved and restored, not just text boxes", () => {
  let w = load(); pick(w, "ctype", "loan");
  set(w, "reason", "n_docs"); pick(w, "loanKind", "vehicle"); pick(w, "docsLost", "yes"); set(w, "closeDate", iso(-80));
  check(w);
  const saved = w.localStorage.getItem("atkapaisa-case");
  assert.match(saved, /"r:loanKind":"vehicle"/);
  w = load({ storage: { "atkapaisa-case": saved } });
  assert.equal(w.document.querySelector('input[name="loanKind"]:checked').value, "vehicle");
  assert.equal(w.document.querySelector('input[name="docsLost"]:checked').value, "yes");
  assert.equal(w.document.querySelector('input[name="ctype"]:checked').value, "loan");
  assert.equal(w.document.getElementById("reason").value, "n_docs");
});

test("sources: official links are labelled as official", () => {
  const w = load(); pick(w, "ctype", "pay");
  set(w, "reason", "y_upi"); set(w, "txnDate", iso(-10));
  check(w);
  const links = [...w.document.querySelectorAll("#result a.src")];
  assert.ok(links.length > 0);
  links.forEach((a) => {
    const official = /(\.gov\.in|\.nic\.in|rbi\.org\.in|cioins\.co\.in|sansad\.in)$/.test(new URL(a.href).hostname);
    assert.equal(a.textContent, official ? "official source" : "source (news)");
  });
});

test("every page loads the current version of each script and stylesheet", () => {
  const files = [];
  (function walk(dir) {
    for (const f of fs.readdirSync(dir)) {
      if (/^(\.git|node_modules|tests|vendor)$/.test(f)) continue;
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith(".html")) files.push(p);
    }
  })(ROOT);
  for (const f of files) {
    const html = fs.readFileSync(f, "utf8");
    for (const m of html.matchAll(/\/assets\/([\w-]+\.(?:js|css))\?v=([0-9a-f]+)/g)) {
      const want = crypto.createHash("md5").update(read("assets/" + m[1])).digest("hex").slice(0, 8);
      assert.equal(m[2], want, `${path.relative(ROOT, f)} loads an old ${m[1]} – run: python3 tests/stamp.py`);
    }
  }
});
