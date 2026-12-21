const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const sitemap = read("sitemap.xml");
const slugs = ["unclaimed-bank-deposit-udgam","deceased-bank-account-claim-nominee","unclaimed-insurance-lic-policy-money","iepf-shares-dividend-claim"];
const origin = "https://atkapaisa.com";
test("unclaimed money pages have indexable canonical URLs and valid structured data", () => {
  for (const p of ["/", "/forgotten-money/", ...slugs.map(x => "/reasons/" + x + "/")]) {
    const html = read(p.slice(1) + "index.html");
    assert.ok(sitemap.includes("<loc>" + origin + p + "</loc>"), p);
    assert.equal((html.match(/<h1(?:\s|>)/gi) || []).length, 1, p);
    assert.ok(html.includes('<link rel="canonical" href="' + origin + p + '">'), p);
    assert.doesNotMatch(html, /<meta[^>]+name="robots"[^>]+noindex/i, p);
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
  }
});
test("finder links every detailed guide, and guides link back", () => {
  const hub = read("forgotten-money/index.html");
  for (const slug of slugs) {
    const href = "/reasons/" + slug + "/";
    assert.ok(hub.includes('href="' + href + '"'), href);
    assert.ok(read(href.slice(1) + "index.html").includes('href="/forgotten-money/"'), href);
  }
  assert.ok(read("index.html").includes('href="/forgotten-money/"'));
});
