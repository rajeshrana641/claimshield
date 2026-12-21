const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(root,"assets/referral.js"),"utf8");
const pages = {"home":"/","forgotten":"/forgotten-money/","upi":"/reasons/failed-upi-transaction-refund/","finalsettlement":"/reasons/full-and-final-settlement-not-paid/","pf":"/reasons/pf-claim-rejected/","udgam":"/reasons/unclaimed-bank-deposit-udgam/"};
function run(key, opts={}) {
  const callbacks={},counts=[],clipboard=[],shares=[];
  const nodes={
    "[data-share-status]":{textContent:""},
    "[data-share-manual]":{hidden:true,value:"",focus(){},select(){}},
    "[data-share-native]":{hidden:false,addEventListener:(type,fn)=>callbacks.share=fn},
    "[data-share-copy]":{addEventListener:(type,fn)=>callbacks.copy=fn}
  };
  const element={getAttribute:()=>key,querySelector:q=>nodes[q]};
  const storage=opts.storage||new Map();
  const context={
    document:{querySelector:q=>q==="[data-share-key]"?element:null},
    location:{hostname:opts.host||"atkapaisa.com",search:opts.search||"?case=private-case-value#private",href:"https://atkapaisa.com/?case=private-case-value"},
    navigator:{
      share:opts.noShare?undefined:async payload=>{shares.push(payload);if(opts.abort)throw {name:"AbortError"};},
      clipboard:{writeText:async v=>{if(opts.copyFail)throw Error("blocked");clipboard.push(v)}}
    },
    URLSearchParams,
    sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    window:{goatcounter:{count:v=>counts.push(v)}}
  };
  vm.runInNewContext(script,context);
  return {callbacks,counts,clipboard,shares,nodes,storage};
}
test("all six referral pages use fixed public URLs and no personal values",async()=>{
  for(const [key,p] of Object.entries(pages)){
    const r=run(key);
    await r.callbacks.copy();
    assert.equal(r.clipboard[0],"https://atkapaisa.com"+p+"?utm_source=atkapaisa&utm_medium=share&utm_campaign="+key);
    assert.doesNotMatch(r.clipboard[0],/private-case-value/);
    await r.callbacks.share();
    assert.equal(r.shares[0].url,r.clipboard[0]);
    assert.equal(r.counts.filter(x=>x.path.includes("share-complete")).length,1);
    const html=fs.readFileSync(path.join(root,p.slice(1),"index.html"),"utf8");
    assert.ok(html.includes('data-share-key="'+key+'"'));
  }
});
test("aborted share is not counted as a completed share",async()=>{
  const r=run("home",{abort:true});
  await r.callbacks.share();
  assert.equal(r.counts.filter(x=>x.path.includes("share-complete")).length,0);
});
test("clipboard rejection reveals the public link but does not count a successful copy",async()=>{
  const r=run("upi",{copyFail:true,noShare:true});
  assert.equal(r.nodes["[data-share-native]"].hidden,true);
  await r.callbacks.copy();
  assert.equal(r.nodes["[data-share-manual]"].hidden,false);
  assert.equal(r.counts.filter(x=>x.path.includes("copy-complete")).length,0);
  assert.equal(r.counts.filter(x=>x.path.includes("manual-copy-shown")).length,1);
});
test("arrival is session-deduplicated and preview hosts are excluded",()=>{
  const search="?utm_source=atkapaisa&utm_medium=share&utm_campaign=forgotten";
  const first=run("forgotten",{search});
  assert.equal(first.counts[0].path,"cs-referral-arrival/forgotten");
  assert.equal(run("forgotten",{search,storage:first.storage}).counts.length,0);
  assert.equal(run("forgotten",{search,host:"localhost"}).counts.length,0);
  assert.equal(run("home",{search}).counts.length,0);
});
