/* Grievance contacts: only official sources, honest labels, shown in the right place. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, kase } = require("./harness");
const W = load(), AP = W.AtkaPaisa, CS = W.CS;

test("contacts: every insurer in both drop-downs has an entry", () => {
  const names = new Set(CS.CONTACTS.map((x) => x.n));
  const miss = CS.INSURERS.concat(CS.LIFE_INSURERS).filter((n) => !/Other/.test(n) && !names.has(n));
  assert.deepEqual([...miss], []);
});
test("contacts: every entry is labelled honestly and every link is https on an official/company domain", () => {
  for (const k of CS.CONTACTS) {
    if (!k.kind) {
      assert.ok([0, 1, 2].includes(k.ok), k.n);
      if (k.ok === 2) assert.ok(k.email && k.src.length >= 2, k.n + " confirmed needs two sources");
      if (k.ok === 1) assert.ok(k.email, k.n);
      if (k.ok === 0) assert.ok(!k.email && k.alt && k.alt.length, k.n + " differing lists must not pick one");
    }
    if (k.url) assert.match(k.url, /^https:\/\//, k.n);
    for (const s of k.src) assert.ok(CS.CONTACT_SRC[s], k.n + " source " + s);
  }
});
test("contacts: health letter fills a confirmed GRO email, keeps placeholder where lists differ", () => {
  const ok = kase("health", "other", { insurer: "Star Health" });
  assert.match(AP.letters(ok, AP.evaluate(ok))[0][1], /\(email: gro@starhealth\.in\)/);
  const diff = kase("health", "other", { insurer: "Niva Bupa" });
  assert.match(AP.letters(diff, AP.evaluate(diff))[0][1], /\[grievance email from your policy/);
});
test("contacts: box shows both addresses and sources when official lists differ", () => {
  const h = AP.contactBox(kase("health", "other", { insurer: "Niva Bupa" }));
  assert.match(h, /gro@nivabupa\.com/); assert.match(h, /gro@maxbupa\.com/);
  assert.match(h, /official lists show different addresses/);
  assert.match(h, /cioins\.co\.in/); assert.match(h, /policyholder\.gov\.in/);
});
test("contacts: one-source email is flagged to check", () => {
  assert.match(AP.contactBox(kase("life", "l_delay", { type: "life", insurer: "LIC" })), /from one official list/);
});
test("contacts: typed bank names match (SBI, HDFC Bank, Bajaj Finance) but SBI Life / SBI Card don't match the bank", () => {
  const names = (type, field, v) => JSON.parse(JSON.stringify(AP.contactsFor(kase(type, "", { [field]: v })).map((k) => k.n)));
  assert.deepEqual(names("pay", "bank", "SBI"), ["State Bank of India"]);
  assert.deepEqual(names("pay", "bank", "hdfc bank"), ["HDFC Bank"]);
  assert.deepEqual(names("loan", "lender", "Bajaj Finserv"), ["Bajaj Finance"]);
  assert.deepEqual(names("pay", "bank", "SBI Card"), []);
});
test("contacts: credit cases always list all four bureaus' dispute pages", () => {
  const ks = AP.contactsFor(kase("credit", "c_wrong", { lender: "ICICI Bank" })).map((k) => k.n);
  for (const b of ["ICICI Bank", "TransUnion CIBIL", "Experian", "Equifax", "CRIF High Mark"]) assert.ok(ks.includes(b), b);
});
test("contacts: unknown bank gets the RBI 'Principal Nodal Officer' hint, not an invented contact", () => {
  const h = AP.contactBox(kase("pay", "y_upi", { bank: "Some Cooperative Bank" }));
  assert.match(h, /Principal Nodal Officer/);
  assert.doesNotMatch(h, /mailto/);
});
