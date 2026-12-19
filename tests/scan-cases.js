const fs=require("fs"),{JSDOM}=require("jsdom");
const R=require("path").join(__dirname,"..")+"/";
const html=fs.readFileSync(R+"policy-check/index.html","utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
const w=new JSDOM(html,{runScripts:"outside-only",url:"https://atkapaisa.com/policy-check/"}).window; w.eval(fs.readFileSync(R+"assets/policy.js","utf8"));
const f=(k,t,id)=>{const c=w.CS_PC.scan(k,t).filter(x=>x.r&&x.r.id===id&&!x.always)[0];return c?(c.off?"off":c.level):"none"};
const CASES = [
["loan","No prepayment or foreclosure charges are levied on floating rate home loans.","prepay","off"],
["loan","Foreclosure charges: Nil.","prepay","off"],
["loan","Foreclosure charges of 4% plus GST apply on the principal outstanding.","prepay","red"],
["loan","Part-prepayment is allowed without any penalty.","prepay","off"],
["loan","Penal interest of 2% per month will be charged on overdue amounts.","penalint","red"],
["loan","No penal interest shall be charged; a flat penal charge of Rs 500 applies.","penalint","off"],
["loan","The interest rate is fixed at 11% flat for the tenure.","flat","red"],
["loan","Interest is calculated on reducing balance, not on a flat basis.","flat","off"],
["health","Co-payment of 10% applies only for insured persons aged 61 and above.","copay","red"],
["health","The policy has no sub-limits on any treatment including cataract.","sublimit","off"],
["health","Room rent: up to single private AC room.","roomrent","red"],
["health","There is a waiting period of 48 months for pre-existing diseases.","ped","red"],
["health","Pre-existing diseases are covered after 24 months.","ped","watch"],
["health","Pre-existing diseases: waiting period 36 months. Maternity: 9 months.","ped","watch"],
["life","This is not a unit linked insurance plan.","ulip","off"],
["life","Surrender value is not payable in the first two policy years.","surr","watch"]];
module.exports = { CASES, f };
if (require.main === module) { let bad=0; for(const [k,t,id,want] of CASES){const got=f(k,t,id); if(got!==want){bad++;console.log("WRONG",id.padEnd(9),"got",got.padEnd(6),"want",want.padEnd(6),t)}} console.log(bad,"wrong of",module.exports.length); }
