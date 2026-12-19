/* Loads the real homepage, data.js and app.js into a simulated browser. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

function load(opts = {}) {
  const html = read("index.html").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://atkapaisa.com/" + (opts.query || "") });
  const w = dom.window;
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.matchMedia = () => ({ matches: false });
  w.goatcounter = { events: [], count(e) { this.events.push(e.path); } };
  if (opts.storage) Object.keys(opts.storage).forEach((k) => w.localStorage.setItem(k, opts.storage[k]));
  w.eval(read("assets/data.js"));
  w.eval(read("assets/app.js"));
  if (w.document.readyState === "loading") w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}

/* A case object like the one collect() builds, with every field empty. */
const TODAY = new Date(2026, 11, 19);
const d = (s) => { const [y, m, day] = s.split("-").map(Number); return new Date(y, m - 1, day); };
function kase(type, reason, extra = {}) {
  const base = {
    type, reason, reasonName: "", today: TODAY, situation: "rejected", insurer: "", clause: "",
    months: null, daysSinceDocs: null, admission: null, decided: null, event: null, filed: null,
    txn: null, reversed: null, amount: null, lastDay: null, paidOn: null, dues: null, employer: "", years: null, basic: null,
    empType: "", fixedTerm: "", closed: null, docsGot: null, loanKind: "", docsLost: "", dispute: null, fixed: null,
    claimed: null, paid: null, pedDisclosed: "", pedWhen: "", pedMonths: null, waitMonths: null, ported: "",
    doctorAdvised: "", dayCare: "", docsNow: "", lateReason: "", deductOnExcluded: "", eligibleRent: null, actualRent: null,
    consumablesCover: "", paidSelf: "", name: "", address: "", contact: "", policy: "", claim: "", patient: "", hospital: "",
    uan: "", bank: "", txnRef: "", lender: "", dates: {}
  };
  return Object.assign(base, extra);
}
const text = (ev) => ev.pts.map((p) => p.t).join(" \n ");

module.exports = { load, kase, d, TODAY, text, ROOT, read };
