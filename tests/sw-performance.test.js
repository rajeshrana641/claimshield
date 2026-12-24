const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const sw = fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
const home = fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const origin = new URL(home.match(/<link rel="canonical" href="([^"]+)"/)[1]).origin;
const core = JSON.parse(sw.match(/const CORE\s*=\s*(\[[\s\S]*?\]);/)[1]);

function setup({oldCache=false, noPreload=false, failFetch=false}={}) {
  const handlers={}, stores=new Map(), downloads=[], network=[], priority=[];
  let active=0,maxActive=0,enabled=0,claimed=0,skipped=0;
  const key = (req)=>new URL(typeof req==='string'?req:req.url, origin).href;
  class Req { constructor(url,options={}) {this.url=key(url);Object.assign(this,options);this.method='GET';this.headers={get:()=>''};} }
  function res(body) {return {body,ok:true,clone(){return res(body)}};}
  function makeCache(name) {
    const entries = new Map();
    const cache = {
      async match(req, options={}) {
        let k=key(req);
        if(options.ignoreSearch) k=k.split('?')[0];
        return entries.get(k);
      },
      async put(req,response) {entries.set(key(req),response);},
      async add(req) {
        downloads.push(key(req));priority.push([req.priority,req.cache]);
        active++;maxActive=Math.max(active,maxActive);
        await new Promise(resolve=>setImmediate(resolve));
        entries.set(key(req),res(key(req)));active--;
      }
    };
    stores.set(name,cache);return cache;
  }
  const caches={
    async open(name) {return stores.get(name)||makeCache(name)},
    async match(req,opts) {for(const c of stores.values()){const r=await c.match(req,opts);if(r)return r}},
    async keys(){return [...stores.keys()]},
    async delete(key){return stores.delete(key)}
  };
  const old=oldCache?makeCache(origin.includes('atkapaisa')?'cs-pages-old':'vpb-pages-old'):null;
  if(old) for(const u of core.filter(u=>u.includes('?v='))) old.put(u,res('old-versioned'));
  const self={location:{href:origin+'/sw.js'},registration:noPreload?{}:{navigationPreload:{async enable(){enabled++}}},clients:{async claim(){claimed++}},async skipWaiting(){skipped++},addEventListener(name,fn){handlers[name]=fn}};
  const context={self,location:{origin},caches,URL,Request:Req,Response:{error:()=>({error:true})},setTimeout:()=>0,fetch:async req=>{network.push(key(req));if(failFetch)throw Error('offline');return res('network')}};
  vm.runInNewContext(sw,context);
  function event(name,data={}) {
    let response,done;
    handlers[name]({...data,waitUntil(p){done=p},respondWith(p){response=p}});
    return response||done;
  }
  return {caches,downloads,network,priority,stats:()=>({maxActive,enabled,claimed,skipped}),event,res,req:(p,mode)=>Object.assign(new Req(p),{mode})};
}
test('cold install keeps every existing core resource, capped at six low-priority requests',async()=>{
  const s=setup();
  await s.event('install');
  assert.equal(s.downloads.length,core.length);
  assert.ok(s.stats().maxActive<=6 && s.stats().maxActive>0);
  assert.equal(s.stats().skipped,1);
  assert.ok(s.priority.every(([p])=>p==='low'));
  for(const u of core) assert.ok(await s.caches.match(u),u);
});
test('upgrade reuses all unchanged content-hashed assets and refreshes HTML',async()=>{
  const s=setup({oldCache:true});
  await s.event('install');
  const versioned=core.filter(x=>x.includes('?v='));
  assert.equal(s.downloads.length,core.length-versioned.length);
  assert.ok(s.downloads.includes(origin+'/'));
  for(const u of versioned) assert.equal((await s.caches.match(u)).body,'old-versioned');
  await s.event('activate');
  assert.equal(s.stats().enabled,1);
  assert.equal(s.stats().claimed,1);
  assert.ok(!(await s.caches.keys()).some(k=>k.endsWith('-old')));
  for(const u of core) assert.ok(await s.caches.match(u),u);
});
test('navigation uses preload without a duplicate network request and falls back if unavailable',async()=>{
  const s=setup({noPreload:true});
  await s.event('activate');
  assert.equal(s.stats().claimed,1);
  const req=s.req('/some-page/','navigate');
  let r=await s.event('fetch',{request:req,preloadResponse:Promise.resolve(s.res('preload'))});
  assert.equal(r.body,'preload');assert.equal(s.network.length,0);
  r=await s.event('fetch',{request:req,preloadResponse:Promise.resolve(undefined)});
  assert.equal(r.body,'network');assert.equal(s.network.length,1);
  r=await s.event('fetch',{request:req,preloadResponse:Promise.reject(Error('no preload'))});
  assert.equal(r.body,'network');assert.equal(s.network.length,2);
});
test('offline navigation serves a cached path or existing fallback',async()=>{
  const s=setup({failFetch:true});
  await s.event('install');
  const req=s.req('/','navigate');
  let r=await s.event('fetch',{request:req,preloadResponse:Promise.resolve(undefined)});
  assert.equal(r.body,origin+'/');
  r=await s.event('fetch',{request:s.req('/missing/','navigate'),preloadResponse:Promise.resolve(undefined)});
  assert.equal(r.body,origin+'/');
});
test('home search discovery links resolve to canonical sitemap URLs',()=>{
  const sitemap=fs.readFileSync(path.join(__dirname,'..','sitemap.xml'),'utf8');
  const links=origin.includes('atkapaisa')?['/reasons/irctc-money-deducted-ticket-not-booked/','/reasons/train-cancelled-ac-failure-refund/','/reasons/flight-refund-credit-shell/','/reasons/denied-boarding-overbooked-compensation/']:['/id/kompres-pdf/'];
  for(const p of links) {
    assert.ok(home.includes('href="'+(origin.includes('atkapaisa')?p:p.slice(1))+'"'),p);
    assert.ok(sitemap.includes('<loc>'+origin+p+'</loc>'),p);
  }
});
