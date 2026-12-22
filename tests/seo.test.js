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

test("shared analytics separates production page views and does not include preview hosts", () => {
  const vm = require("node:vm");
  for (const [host, expected] of [["atkapaisa.com", "atkapaisa.com/guides/"], ["www.atkapaisa.com", "atkapaisa.com/guides/"], ["localhost", null], ["rajeshrana641.github.io", null]]) {
    const context = { window: {}, location: { hostname: host } };
    vm.runInNewContext(read("assets/gc.js"), context);
    assert.equal(context.window.goatcounter.path("/guides/"), expected);
  }
  const html = read("index.html");
  assert.match(html, /href="#check" data-goatcounter-click="cs-hero-check"/);
  assert.match(html, /href="\/forgotten-money\/" data-goatcounter-click="cs-hero-forgotten"/);
});

test("recovery journey connects existing tools using fixed entry points", () => {
  const home=read("index.html"), cases=read("cases/index.html"), reply=read("reply-check/index.html");
  for (const [dest,event] of [["/policy-check/","prevent"],["#check","check"],["/cases/","track"],["/reply-check/","escalate"],["/guides/","guides"],["/forgotten-money/","discover"]]) {
    assert.ok(home.includes('href="'+dest+'" data-goatcounter-click="cs-journey-'+event+'"'),dest);
    if(dest.startsWith("/")) assert.ok(fs.existsSync(path.join(root,dest.slice(1),"index.html")),dest);
  }
  assert.ok(cases.includes('href="/reply-check/" data-goatcounter-click="cs-case-reply"'));
  assert.ok(reply.includes('href="/cases/" data-goatcounter-click="cs-reply-cases"'));
  const links=[...cases.matchAll(/href="(https:\/\/visaphotobooth\.com\/[^"]+)"[^>]+data-goatcounter-click="cs-case-(?:evidence|compress)"/g)];
  assert.equal(links.length,2);
  for(const m of links){
    const u=new URL(m[1].replaceAll("&amp;","&"));
    assert.deepEqual([...u.searchParams.keys()],["utm_source","utm_medium","utm_campaign"]);
    assert.equal(u.searchParams.get("utm_source"),"atkapaisa");
  }
});

test("Hindi UPI guide has valid reciprocal language alternates and private public-only sharing", () => {
  const enPath="/reasons/failed-upi-transaction-refund/", hiPath="/hi/upi-payment-failed-refund/";
  for(const p of [enPath, hiPath]){
    const html=read(p.slice(1)+"index.html");
    assert.equal((html.match(/<h1(?:\s|>)/gi)||[]).length,1);
    assert.ok(html.includes('<link rel="canonical" href="'+origin+p+'">'));
    assert.ok(html.includes('hreflang="en-IN" href="'+origin+enPath+'"'));
    assert.ok(html.includes('hreflang="hi-IN" href="'+origin+hiPath+'"'));
    assert.ok(sitemap.includes("<loc>"+origin+p+"</loc>"));
    assert.doesNotMatch(html,/<meta[^>]+name="robots"[^>]+noindex/i);
  }
  for(const p of ["index.html","reasons/index.html"])assert.ok(read(p).includes('href="'+hiPath+'"'));
  const hi=read(hiPath.slice(1)+"index.html");
  assert.match(hi,/<html lang="hi-IN">/);
  assert.match(hi,/href="\/\?reason=y_upi#check"/);
  assert.match(hi,/https:\/\/www\.rbi\.org\.in\//);
  assert.match(hi,/https:\/\/www\.npci\.org\.in\//);
  const share=new URL(hi.match(/href="(https:\/\/wa\.me\/\?text=[^"]+)"/)[1]);
  assert.ok(share.searchParams.get("text").includes(origin+hiPath+"?utm_source=atkapaisa&utm_medium=share&utm_campaign=upi-hi"));
  for(const m of hi.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))JSON.parse(m[1]);
});
