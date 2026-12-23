/* AtkaPaisa – My cases. Everything stays in this browser (localStorage); nothing is sent anywhere. */
(function () {
  "use strict";
  var CASES = "atkapaisa-cases", KEY = "atkapaisa-case";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); };
  var DAY = 864e5;
  var STATUS = [
    ["notsent", "Not sent yet"],
    ["waiting", "Sent – waiting for a reply"],
    ["replied", "Got a reply – need to check it"],
    ["escalated", "Escalated (Ombudsman / RBI / authority)"],
    ["won", "Resolved – paid or fixed"],
    ["closed", "Closed / stopped"]
  ];
  /* Outcome records stay on this device. */
  var STAGES = {
    insurance: [["insurer", "Insurer replied"], ["bima-bharosa", "After Bima Bharosa"], ["ombudsman", "Insurance Ombudsman decided"], ["court", "Consumer commission"]],
    pf: [["epfo", "EPFO settled / replied"], ["refiled", "Filed the claim again"], ["epfigms", "After EPFiGMS grievance"]],
    bank: [["bank", "Bank / lender replied"], ["rbi-ombudsman", "RBI Ombudsman decided"], ["court", "Consumer commission"]],
    credit: [["bureau", "Credit bureau corrected / replied"], ["lender", "Lender replied"], ["rbi-ombudsman", "RBI Ombudsman decided"]],
    job: [["employer", "Employer replied / paid"], ["labour", "Labour authority"], ["court", "Court / tribunal"]],
    train: [["irctc", "IRCTC refunded / replied"], ["railmadad", "After Rail Madad"], ["court", "Consumer commission"]],
    flight: [["airline", "Airline paid / replied"], ["airsewa", "After AirSewa"], ["court", "Consumer commission"]],
    money: [["found-paid", "Found it – claim paid"], ["found-pending", "Found it – claim pending"], ["not-found", "Nothing found"]]
  };
  var RESULTS = [["paid-full", "Paid / fixed in full"], ["paid-part", "Partly paid / fixed"], ["still-rejected", "Still refused"], ["no-reply", "No reply"]];
  function stageKey(t) { return t === "health" || t === "life" ? "insurance" : t === "pay" || t === "loan" ? "bank" : STAGES[t] ? t : "insurance"; }
  function slug(x) { return String(x || "na").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "na"; }
  /* organisation only – the first part of "who", and only where that part is an organisation's name */
  function org(c) { return ["health", "life", "pay", "loan", "credit", "flight", "pf"].indexOf(c.type) >= 0 && c.who ? slug(c.who.split(" · ")[0]) : "na"; }
  function askOutcome(c) {
    if (c.reported) return false;
    var n = next(c);
    return c.status === "won" || c.status === "closed" || c.status === "replied" || c.status === "escalated" || !!(n && n.over);
  }
  function outcomeBox(c) {
    if (c.reported) return '<p class="small">Saved outcome: ' + esc(c.reported) + "</p>";
    if (!askOutcome(c)) return "";
    var k = stageKey(c.type), money = c.type === "money";
    return '<div class="cs-out"><b>How did it end?</b> <span class="small muted">Save the outcome only in this browser.</span>' +
      '<div class="row"><select class="cs-ostage" aria-label="Where are you now"><option value="">' + (money ? "What happened?" : "Where are you now?") + "</option>" + STAGES[k].concat(money ? [] : [["gave-up", "I stopped pursuing it"]]).map(function (x) { return '<option value="' + x[0] + '">' + x[1] + "</option>"; }).join("") + "</select>" +
      (money ? "" : '<select class="cs-oresult" aria-label="Result"><option value="">Result?</option>' + RESULTS.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + "</option>"; }).join("") + "</select>") +
      '<button type="button" class="btn ghost cs-osend">Save outcome</button></div><p class="small cs-onote" aria-live="polite"></p></div>';
  }
  var LEVEL = { strong: "Strong case", fair: "Fair chance", fix: "Fixable", uphill: "Uphill", wait: "Not due yet", none: "Nothing owed" };
  function track(p) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: p, title: p, event: true }); } catch (e) {} }
  /* saved data can be old, partial or damaged (other tabs, backups, browser tools): keep what's usable, never crash */
  function clean(c) {
    if (!c || typeof c !== "object" || !c.id || !c.type) return null;
    var now = Date.now();
    c.id = String(c.id); c.title = String(c.title || "Saved case"); c.who = c.who ? String(c.who) : "";
    c.created = isFinite(+c.created) && +c.created > 0 ? +c.created : now; c.updated = isFinite(+c.updated) && +c.updated > 0 ? +c.updated : c.created;
    c.status = STATUS.some(function (x) { return x[0] === c.status; }) ? c.status : "notsent";
    c.note = typeof c.note === "string" ? c.note : "";
    c.reported = typeof c.reported === "string" ? c.reported : "";
    c.tl = (Array.isArray(c.tl) ? c.tl : []).filter(function (x) { return x && typeof x.d === "string" && parse(x.d); }).map(function (x) { return { d: x.d, t: String(x.t || ""), from: x.from, st: x.st }; });
    c.filings = (Array.isArray(c.filings) ? c.filings : []).filter(function (f) { return f && FILED[f.s] && typeof f.d === "string" && parse(f.d); }).map(function (f) { return { s: f.s, no: String(f.no || ""), d: f.d }; });
    if(typeof c.followUp!=='string'||!parse(c.followUp))delete c.followUp;
    return c;
  }
  var FILED = { company: "Complained to the company", epfigms: "EPFiGMS", cpgrams: "CPGRAMS", rbi: "RBI Ombudsman", bima: "Bima Bharosa", ombudsman: "Insurance Ombudsman" };
  var CAN_FILE = ["pf", "pay", "loan", "credit", "health", "life"];
  function filedLines(c) { return (c.filings || []).map(function (f) { return FILED[f.s] + (f.s === "company" ? "" : " – filed") + " " + fmt(parse(f.d)) + (f.no ? ", no. " + f.no : ""); }); }
  function filedBox(c) {
    var l = filedLines(c), go = CAN_FILE.indexOf(c.type) >= 0 && !done(c), u = "/file-complaint/?case=" + encodeURIComponent(c.id);
    return (l.length ? '<ul class="cs-filed">' + l.map(function (x) { return "<li>✓ " + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
      (go ? '<div class="row"><a class="btn" href="' + esc(u) + '">' + (l.length ? "Next form or reminder" : "Fill the official form") + '</a><a class="btn ghost" href="' + esc(u) + '#filed">I\'ve filed it</a></div>' : "");
  }
  function load() { try { var l = JSON.parse(localStorage.getItem(CASES) || "[]"); return Array.isArray(l) ? l.map(clean).filter(Boolean) : []; } catch (e) { return []; } }
  function store(l) { try { localStorage.setItem(CASES, JSON.stringify(l)); return true; } catch (e) { return false; } }
  function parse(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getMonth() === +m[2] - 1 ? d : null; }
  function fmt(d) { return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
  function today() { var t = new Date(); t.setHours(0, 0, 0, 0); return t; }
  function done(c) { return c.status === "won" || c.status === "closed"; }

  /* the next deadline still ahead; if all have passed, the last one (shown as overdue) */
  function next(c) {
    var t = today(), tl = (c.tl || []).filter(function (x) { return x.from !== "filing"; }).map(function (x) { return { d: parse(x.d), t: x.t }; }).filter(function (x) { return x.d; });
    tl.sort(function (a, b) { return a.d - b.d; });
    var up = tl.filter(function (x) { return x.d >= t; })[0];
    if (up) return { d: up.d, t: up.t, days: Math.round((up.d - t) / DAY), over: false };
    var last = tl[tl.length - 1];
    return last ? { d: last.d, t: last.t, days: Math.round((last.d - t) / DAY), over: true } : null;
  }
  function sortKey(c) {
    var n = next(c), reminder = !done(c) && parse(c.followUp);
    var date = n ? (n.over ? -1e12 : 0) + n.d.getTime() : 1e13;
    if(reminder) date=Math.min(date,reminder.getTime()+(reminder<today()?-1e12:0));
    return (done(c) ? 2e13 : 0)+date;
  }

  var view = "all";
  function group(c) {
    if (done(c)) return "finished";
    if (parse(c.followUp) && parse(c.followUp) - today() <= 3 * DAY) return "urgent";
    var n = next(c);
    return n && (n.over || n.days <= 3) ? "urgent" : "active";
  }
  function caseSummary(c, note) {
    var status = STATUS.find(function (s) { return s[0] === c.status; });
    var dates = c.tl.slice().sort(function (a,b) { return a.d.localeCompare(b.d); });
    return [c.title, c.who, status ? status[1] : "", "", "Saved timeline (check dates against original records)",
      dates.map(function (x) { return x.d + " — " + x.t; }).join("\n") || "No dates saved",
      "", "Complaint numbers", filedLines(c).join("\n") || "None saved", "", "My notes", note || "No notes", "", "Personal copy. Review and redact private details before sharing."
    ].join("\n");
  }
  function followUp(el,c) {
    if(done(c))return;
    var due=parse(c.followUp), now=today();
    var tip={notsent:'Prepare your complaint and keep a copy of the receipt.',
      waiting:'Check for a reply before following up. Keep your reference number handy.',
      replied:'Use “They replied” to review the response before closing this case.',
      escalated:'Check the latest status with the authority using your reference number.'};
    var panel=document.createElement('div');
    panel.className='note';
    panel.style.cssText='margin:12px 0;overflow-wrap:anywhere';
    var advice=document.createElement('div');
    advice.textContent=tip[c.status];
    var details=document.createElement('details'),summary=document.createElement('summary');
    summary.style.cssText='cursor:pointer;min-height:44px;padding:10px 0;font-weight:700';
    var label=document.createElement('label'),date=document.createElement('input');
    label.textContent='My follow-up date';date.type='date';date.style.cssText='width:100%;min-width:0;min-height:44px;box-sizing:border-box';
    function iso(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
    date.min=iso(now);label.append(date);
    var row=document.createElement('div');row.className='row';
    var note=document.createElement('p');note.setAttribute('role','status');note.className='small';
    function action(title,fn){
      var b=document.createElement('button');b.type='button';b.className='btn ghost';b.textContent=title;
      b.style.cssText='min-height:44px;white-space:normal;flex:1 1 130px';b.onclick=fn;row.append(b);return b;
    }
    function refresh(){
      summary.textContent=due?(due<today()?'Follow-up overdue · ':due.getTime()===today().getTime()?'Follow up today · ':'Follow up on ')+fmt(due):'Set a follow-up reminder';
      date.value=due?iso(due):'';
      remove.hidden=!due;calendar.hidden=!due||due<today();
    }
    function save(d){
      var l=load(),saved=l.find(function(x){return x.id===c.id;});
      if(!saved||done(saved)){note.textContent='Reopen My cases to check the latest status.';return;}
      if(d)saved.followUp=iso(d);else delete saved.followUp;
      if(!store(l)){note.textContent='Could not save. Check your browser storage.';return;}
      due=d;refresh();
      // Refresh the counts without moving focus or discarding unsaved notes.
      var counts=Array.from(document.querySelectorAll('#caseFilters button'));
      ['all','urgent','active','finished'].forEach(function(g,i){
        if(!counts[i])return;
        var count=l.filter(function(x){return g==='all'||group(x)===g;}).length;
        counts[i].textContent=counts[i].textContent.replace(/\(\d+\)$/,'('+count+')');counts[i].disabled=!count;
      });
      note.textContent=d?'Saved on this device. Import the calendar file for an alert.':'Removed here. Delete any imported calendar event separately.';
      track(d?'cs-followup-set':'cs-followup-clear');
    }
    action('Save date',function(){
      var d=parse(date.value);if(!d||d<today()||!date.validity.valid){note.textContent='Choose today or a future date.';return;}save(d);
    });
    var calendar=action('Download calendar file',function(){
      if(!due||date.value!==iso(due)){note.textContent='Save your date first.';return;}
      var ds=iso(due).replace(/-/g,''),stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
      var event=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AtkaPaisa//Follow up//EN','BEGIN:VEVENT',
        'UID:'+crypto.randomUUID()+'@atkapaisa.com','DTSTAMP:'+stamp,'DTSTART:'+ds+'T100000','DTEND:'+ds+'T101500',
        'SUMMARY:Review saved case','URL:https://atkapaisa.com/cases/','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S',
        'DESCRIPTION:Review saved case','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
      download('follow-up.ics',event,'text/calendar');track('cs-followup-calendar');
    });
    var remove=action('Remove date',function(){save(null);});
    var hint=document.createElement('p');hint.className='small';hint.textContent='Your own reminder, separate from case deadlines. Calendar alerts are set for 10 am local time. Changes here do not update imported events.';
    details.append(summary,label,row,hint,note);panel.append(advice,details);
    el.querySelector('.cs-status').closest('label').after(panel);
    refresh();
  }

  function render() {
    var list = load(), box = $("casesList");
    $("casesCount").textContent = list.length ? list.length + (list.length === 1 ? " case" : " cases") + " saved on this phone" : "";
    $("casesTools").hidden = !list.length;
    var panel = $("caseFilters");
    if (!panel) {
      panel = document.createElement("div"); panel.id = "caseFilters"; panel.className = "row";
      panel.setAttribute("role","group"); panel.setAttribute("aria-label","Filter saved cases");
      box.before(panel);
    }
    panel.hidden = !list.length;
    panel.replaceChildren();
    if (!list.length) {
      view = "all";
      box.innerHTML = '<div class="note">No saved cases yet. Check a case, then tap <b>📌 Save to My cases</b> under the deadlines.</div><p><a class="btn" href="/#check">Check a case</a></p>';
      return;
    }
    var groups = [["all","All"],["urgent","Overdue or due within 3 days"],["active","Other open"],["finished","Resolved or closed"]];
    if (!list.some(function (c) { return group(c) === view; })) view = "all";
    groups.forEach(function (g) {
      var count = list.filter(function (c) { return g[0] === "all" || group(c) === g[0]; }).length;
      var b = document.createElement("button"); b.type = "button";
      b.className = view === g[0] ? "btn" : "btn ghost";
      b.setAttribute("aria-pressed",String(view === g[0]));
      b.textContent = g[1] + " (" + count + ")"; b.disabled = !count;
      b.onclick = function () { view = g[0]; render(); panel.querySelector('[aria-pressed="true"]').focus(); };
      panel.appendChild(b);
    });
    if (view !== "all") list = list.filter(function (c) { return group(c) === view; });
    list.sort(function (a, b) { return sortKey(a) - sortKey(b); });
    box.innerHTML = list.map(function (c) {
      var n = next(c), when = "";
      if (done(c)) when = '<p class="muted small">' + (c.status === "won" ? "🎉 Resolved." : "Closed.") + "</p>";
      else if (n) when = '<p class="cs-next ' + (n.over ? "over" : n.days <= 3 ? "soon" : "") + '"><b>' + (n.over ? "Overdue since " + fmt(n.d) : n.days === 0 ? "Today" : n.days === 1 ? "Tomorrow" : "In " + n.days + " days – " + fmt(n.d)) + ":</b> " + esc(n.t) + "</p>" +
        (n.over ? '<p class="small">All the dates for this case have passed. If you still have no answer, escalate now – <a href="/reply-check/?case=' + esc(c.id) + '">check what to do next</a>.</p>' : "");
      return '<article class="cs-card" data-id="' + esc(c.id) + '">' +
        '<div class="cs-head"><h2>' + esc(c.title) + "</h2>" + (c.level && LEVEL[c.level] ? '<span class="cs-lvl v-' + esc(c.level) + '">' + LEVEL[c.level] + "</span>" : "") + "</div>" +
        (c.who ? '<p class="muted">' + esc(c.who) + "</p>" : "") + when + filedBox(c) + outcomeBox(c) +
        '<label class="small">Where things stand<select class="cs-status">' + STATUS.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === c.status ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + "</select></label>" +
        '<label class="small">My notes (complaint numbers, who I spoke to)<textarea class="cs-note" rows="2" maxlength="2000">' + esc(c.note || "") + "</textarea></label>" +
        '<div class="row"><button type="button" class="btn ghost cs-open">' + (c.type === "money" ? "Open my money plan" : "Open in checker") + '</button><a class="btn ghost" href="/reply-check/?case=' + esc(c.id) + '">They replied – check it</a><button type="button" class="btn ghost cs-summary">Download private summary (.txt)</button><button type="button" class="linkbtn cs-del">Delete</button></div>' +
        '<details class="small"><summary>All dates</summary><ol class="tl">' + (c.tl || []).map(function (x) { var d = parse(x.d); return "<li><b>" + (d ? fmt(d) : esc(x.d)) + "</b> – " + esc(x.t) + "</li>"; }).join("") + '</ol><p class="muted">Saved ' + fmt(new Date(c.created)) + (c.updated !== c.created ? ", updated " + fmt(new Date(c.updated)) : "") + "</p></details>" +
        "</article>";
    }).join("");
    bind(list);
  }

  function update(id, f) { var l = load(); l.forEach(function (c) { if (c.id === id) { f(c); c.updated = Date.now(); } }); store(l); }
  function bind(list) {
    document.querySelectorAll(".cs-card").forEach(function (el,index) {
      var id = el.getAttribute("data-id");
      followUp(el,list[index]);
      providerAction(el,list[index]);
      evidencePanel(el,id);
      el.querySelector(".cs-status").addEventListener("change", function (e) { update(id, function (c) { c.status = e.target.value; }); render(); });
      var t; el.querySelector(".cs-note").addEventListener("input", function (e) { clearTimeout(t); var v = e.target.value; t = setTimeout(function () { update(id, function (c) { c.note = v; }); }, 400); });
      el.querySelector(".cs-summary").addEventListener("click", function () {
        var c = load().find(function (x) { return x.id === id; });
        if (c) download("case-summary.txt", caseSummary(c, el.querySelector(".cs-note").value), "text/plain;charset=utf-8");
      });
      el.querySelector(".cs-open").addEventListener("click", function () {
        var c = load().filter(function (x) { return x.id === id; })[0]; if (!c) return;
        if (c.type === "money") { location.href = "/forgotten-money/"; return; }
        try { localStorage.setItem(KEY, JSON.stringify({ v: c.v || {}, type: c.type, level: c.level, reason: c.reason, saved: Date.now() })); } catch (e) {}
        location.href = "/#check";
      });
      var os = el.querySelector(".cs-osend");
      if (os) os.addEventListener("click", function () {
        var c = load().filter(function (x) { return x.id === id; })[0]; if (!c) return;
        var st = el.querySelector(".cs-ostage").value, rsEl = el.querySelector(".cs-oresult"), rs = rsEl ? rsEl.value : "na";
        if (!st || !rs) { el.querySelector(".cs-onote").textContent = "Pick " + (rsEl ? "both options" : "one option") + " first."; return; }

        update(id, function (x) { x.reported = st + "/" + rs; });
        el.querySelector(".cs-out").innerHTML = '<p class="small">Outcome saved on this device.</p>';
      });
      el.querySelector(".cs-del").addEventListener("click", function () {
        if (!confirm("Delete this case from this phone? This can't be undone.")) return;
        store(load().filter(function (c) { return c.id !== id; })); track("cs-case-delete"); render();
      });
    });
  }

  /* calendar file with every upcoming date of every open case */
  function ics() {
    var t = today(), stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    var ev = [];
    load().filter(function (c) { return !done(c); }).forEach(function (c) {
      (c.tl || []).forEach(function (x, i) {
        var d = parse(x.d); if (!d || d < t || x.from === "filing") return;
        var ds = x.d.replace(/-/g, ""), de = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), dn = de.getFullYear() + ("0" + (de.getMonth() + 1)).slice(-2) + ("0" + de.getDate()).slice(-2);
        var txt = function (s) { return String(s).replace(/[\\;,]/g, function (m) { return "\\" + m; }).replace(/\n/g, "\\n"); };
        ev.push(["BEGIN:VEVENT", "UID:" + c.id + "-" + i + "@atkapaisa.com", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + ds, "DTEND;VALUE=DATE:" + dn,
          "SUMMARY:" + txt("AtkaPaisa: " + c.title + (c.who ? " (" + c.who + ")" : "")), "DESCRIPTION:" + txt(x.t + "\nOpen My cases: https://atkapaisa.com/cases/"),
          "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + txt(x.t), "TRIGGER:-PT15H", "END:VALARM", "END:VEVENT"].join("\r\n"));
      });
    });
    return ev.length ? ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AtkaPaisa//My cases//EN", "CALSCALE:GREGORIAN"].concat(ev, ["END:VCALENDAR"]).join("\r\n") : null;
  }
  function download(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }


  // Stored ZIP writer shared with the owner's photo tools. Never upload or persist attachments.
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
const evidenceZip=async function(files){
  const parts=[],central=[],enc=new TextEncoder();let off=0;
  const d=new Date(),dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF,dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
  const used=new Set();
  for(const f of files){
    let name=f.name,i=1;while(used.has(name)){name=f.name.replace(/(\.[^.]*)?$/,m=>'-'+(++i)+m);}used.add(name);
    const data=new Uint8Array(await f.blob.arrayBuffer()),nm=enc.encode(name),crc=crc32(data);
    const h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);
    h.setUint16(10,dt,true);h.setUint16(12,dd,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);
    h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(h,nm,data);
    const c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);
    c.setUint16(12,dt,true);c.setUint16(14,dd,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);
    c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    central.push(c,nm);
    off+=30+nm.length+data.length;
  }
  const csize=central.reduce((s,p)=>s+p.byteLength,0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,csize,true);e.setUint32(16,off,true);
  return new Blob([...parts,...central,e],{type:'application/zip'});
};


  // Fixed labels only. Never send the selected provider, file data or case fields.
  const toolEvents=new Set();
  function toolEvent(label){
    if(toolEvents.has(label)||!window.goatcounter?.count)return;
    toolEvents.add(label);track(label);
  }
  function evidencePanel(el,id) {
    const panel=document.createElement('details');
    panel.className='small';
    panel.innerHTML='<summary style="cursor:pointer"><b>Build an evidence ZIP</b></summary>'+
      '<p>Add up to 12 PDFs, JPGs or PNGs (25 MB total). Optional dates sort the copies chronologically. Undated files go last. Changing case status or filters clears these attachments.</p>'+
      '<label>Add evidence files<input style="max-width:100%" type="file" multiple accept="application/pdf,image/jpeg,image/png"></label>'+
      '<ol style="padding-left:22px"></ol>'+
      '<label><input type="checkbox"> Include case timeline and private notes</label>'+
      '<p>The index includes original filenames. Files may contain private details and metadata. This ZIP is unencrypted. Review it before sharing. Some portals require individual files.</p>'+
      '<button class="btn" type="button" disabled>Download evidence ZIP</button> <button type="button" class="btn ghost">Clear files</button><p role="status"></p>';
    el.appendChild(panel);
    const [picker,include]=panel.querySelectorAll('input'), [save,clear]=panel.querySelectorAll('button');
    const status=panel.querySelector('[role=status]'),list=panel.querySelector('ol');
    if(id===null){
      panel.id='evidence';
      panel.querySelector('summary b').textContent='Create an evidence ZIP without saving a case';
      include.parentElement.remove();
      panel.querySelector('p').textContent='Add up to 12 PDF, JPG or PNG files (25 MB total). Dates are optional. Undated files go last. Files stay on this device and clear when you leave.';
    }
    let letter=null;
    if(id!==null){
      const current=load().find(x=>x.id===id);
      if(current&&!done(current)){
        panel.querySelector('summary b').textContent='Prepare complaint, evidence & next steps';
        const fields=document.createElement('div');
        fields.style.cssText='padding:14px;border:1px solid #96c7bc;border-radius:12px;margin:12px 0;overflow-wrap:anywhere';
        fields.innerHTML='<b>1. Draft your message</b><p>Use a masked reference. Never enter PINs, passwords or OTPs. Download your draft before changing status or leaving this page. Review the message before sending. A refund is not guaranteed.</p><label>What happened? Include dates, amount and any prior reply.<textarea rows="3"></textarea></label><label>What outcome do you want?<textarea rows="2"></textarea></label><details><summary>Preview your message</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere"></pre></details><b>2. Attach evidence if needed</b>';
        panel.querySelector('summary').after(fields);
        const [facts,request]=fields.querySelectorAll('textarea');
        for(const field of [facts,request]){
          field.style.cssText='display:block;width:100%;box-sizing:border-box;margin:6px 0 12px;font:inherit;padding:8px';
          field.maxLength=4000;field.autocomplete='off';field.spellcheck=false;
        }
        letter=()=>{
          const detail=facts.value.trim(),goal=request.value.trim();
          if(!detail&&!goal)return '';
          if(!detail||!goal)return null;
          return [(current.status==='notsent'?'Complaint: ':'Follow-up: ')+current.title,'','Dear '+(current.who||'Customer Support')+' team,','',detail,'','Requested resolution:',goal,'','Please acknowledge receipt, confirm the reference number and provide a written response.','','Thank you.'].join('\n');
        };
        facts.oninput=request.oninput=()=>{show(false);};
        const guide=document.createElement('p');
        guide.textContent='3. Download and review your ZIP. Send only the message and relevant evidence through the official channel, then save the receipt and update this case. No complaint is sent automatically.';
        save.before(guide);
      }
    }
    let entries=[];
    function show(redraw=true){
      if(redraw){
      list.replaceChildren();
      entries.forEach((entry,i)=>{
        const li=document.createElement('li'),label=document.createElement('label'),date=document.createElement('input'),remove=document.createElement('button');
        label.style.overflowWrap='anywhere';label.textContent=entry.file.name+' — event date ';
        date.type='date';date.value=entry.date;date.oninput=()=>{entry.date=date.value;};
        label.append(date);remove.type='button';remove.className='linkbtn';remove.textContent='Remove';
        remove.onclick=()=>{entries.splice(i,1);show();};li.append(label,remove);list.append(li);
      });
      }
      const draft=letter?letter():'';
      if(letter){
        panel.querySelector('pre').textContent=draft||'Fill in both fields to preview your complaint.';
        save.textContent=draft?'Download complaint package':'Download evidence ZIP';
      }
      save.disabled=draft===null||(!entries.length&&!draft);
      if(draft===null){status.textContent='Complete both fields or clear both for evidence only.';return;}
      status.textContent=entries.length?entries.length+' files selected.':'';
    }
    show();
    clear.onclick=()=>{entries=[];include.checked=false;show();};
    picker.onchange=()=>{
      const files=Array.from(picker.files);picker.value='';
      const next=entries.concat(files.map(file=>({file,date:''})));
      if(next.length>12||next.reduce((n,x)=>n+x.file.size,0)>25*1024*1024){status.textContent='No files added. Limit: 12 files and 25 MB total.';return;}
      if(files.some(f=>!f.size||!/\.(pdf|jpe?g|png)$/i.test(f.name))){status.textContent='No files added. Choose nonempty PDF, JPG or PNG files.';return;}
      entries=next;show();
      if(entries.length)toolEvent('cs-evidence-start');
    };
    save.onclick=async()=>{
      const controls=panel.querySelectorAll('input,button,textarea');
      controls.forEach(c=>c.disabled=true);status.textContent='Preparing copies on this device…';
      try{
        const c=id===null?null:load().find(x=>x.id===id);
        if(id!==null&&!c)throw Error('Case no longer available.');
        const docs=[],index=['Evidence index — dates provided by you',''];
        const ordered=entries.slice().sort((a,b)=>(a.date||'99999').localeCompare(b.date||'99999'));
        for(const [i,entry] of ordered.entries()){
          const f=entry.file,ext=f.name.split('.').pop().toLowerCase().replace('jpeg','jpg');
          const header=new Uint8Array(await f.slice(0,8).arrayBuffer());
          const sig={pdf:[37,80,68,70,45],jpg:[255,216,255],png:[137,80,78,71,13,10,26,10]};
          if(!sig[ext].every((b,j)=>header[j]===b))throw Error('File header does not match: '+f.name+'. Replace this file.');
          const name=String(i+1).padStart(2,'0')+'-'+(entry.date||'undated')+'.'+ext;
          docs.push({name,blob:f});
          index.push(name+' — '+f.name.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' '));
        }
        docs.push({name:'index.txt',blob:new Blob([index.join('\n')])});
        if(c&&include.checked)docs.push({name:'case-summary.txt',blob:new Blob([caseSummary(c,el.querySelector('.cs-note').value)])});
        const draft=letter&&letter();
        if(draft===null)throw Error('Complete both message fields.');
        if(draft){
          const event=next(c);
          const link=el.querySelector('a.cs-provider-link');
          const steps=['Personal checklist - do not send this entire ZIP.',
            'Review complaint.txt, add your name and check all facts. Keep index.txt and any case-summary.txt private.',
            'Send the message and relevant redacted files only via the verified provider channel.',
            link?link.href:location.origin+'/cases/#complaintDirectory',
            'Keep the acknowledgement and update your case status at '+location.origin+'/cases/',
            event?'Saved timeline (verify date): '+fmt(event.d)+' - '+event.t:'Check the provider response deadline.',
            'If unresolved, review your reply and escalation options at '+location.origin+'/reply-check/'];
          docs.push({name:'complaint.txt',blob:new Blob([draft])},{name:'next-steps.txt',blob:new Blob([steps.join('\n')])});
        }
        const archive=await evidenceZip(docs);
        if(!panel.isConnected)return;
        download(draft?'complaint-package.zip':'evidence.zip',archive,'application/zip');
        toolEvent('cs-evidence-download-request');
        status.textContent=draft?'Open next-steps.txt and review complaint.txt before sending.':'ZIP prepared. Open the index to review the file order.';
      }catch(e){status.textContent=e.message||'Could not create ZIP. Try fewer files.';}
      finally{controls.forEach(c=>c.disabled=false);}
    };
  }
  // Link only to the reviewed directory. Never derive an external URL from case data.
  function providerAction(el,c){
    const directory=$('complaintDirectory'),box=$('providerList');
    if(!directory||!box||!c||done(c)||!['health','life','pay','credit','loan'].includes(c.type))return;
    const row=document.createElement('p');
    row.className='small';
    const norm=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
    const key=norm(c.who||'');
    const alias={pnb:'punjab national bank',cibil:'transunion cibil'};
    const name=Object.prototype.hasOwnProperty.call(alias,key)?alias[key]:key;
    const match=Array.from(box.querySelectorAll('a')).find(a=>norm(a.textContent)===name);
    if(match){
      const link=match.cloneNode(true);
      link.className="cs-provider-link";
      link.textContent='Open '+match.textContent+' complaint page ↗';
      row.append(link,' (new tab). Keep the receipt and reference number.');
    }else{
      const find=document.createElement('button');
      find.type='button';find.className='linkbtn';find.textContent='Find the official complaint page';
      find.onclick=()=>{
        directory.open=true;
        const input=$('findProvider');
        input.value='';input.dispatchEvent(new Event('input'));input.focus();
        directory.scrollIntoView({block:'start'});
      };
      row.append(find);
    }
    el.querySelector('.cs-head').after(row);
  }
  function setupDirectory(){
    const input=$('findProvider'), box=$('providerList');
    if(!box||!input)return;
    input.oninput=()=>{
      const q=input.value.trim().toLowerCase();
      let shown=0;
      for(const li of box.children){
        li.hidden=!li.textContent.toLowerCase().includes(q);
        if(!li.hidden)shown++;
      }
      $('providerCount').textContent=shown?shown+(shown===1?' matching provider':' matching providers'):'No match. Use the complaint section on the provider’s official site.';
    };
  }

  function init() {
    setupDirectory();
    if (!$("casesList")) return;
    const tools=$('quickEvidence');
    if(tools&&!$('evidence'))evidencePanel(tools,null);
    function openFromLink(){
      const target=location.hash==='#complaintDirectory'?$('complaintDirectory'):location.hash==='#evidence'?$('evidence'):null;
      if(!target)return;
      target.open=true;
      requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
    }
    window.addEventListener('hashchange',openFromLink);
    openFromLink();
    document.addEventListener('click',function(e){
      if(e.target.closest && e.target.closest('#providerList a, .cs-provider-link'))toolEvent('cs-directory-outbound');
    });
    render();
    $("casesIcs").addEventListener("click", function () {
      var f = ics(); if (!f) { $("casesMsg").textContent = "No upcoming dates in your open cases."; return; }
      download("atkapaisa-deadlines.ics", f, "text/calendar"); track("cs-cases-ics");
    });
    $("casesExport").addEventListener("click", function () { download("atkapaisa-my-cases.json", JSON.stringify(load(), null, 2), "application/json"); track("cs-cases-export"); });
    $("casesImport").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var inc = JSON.parse(r.result); if (!Array.isArray(inc)) throw 0;
          var l = load(), ids = {}; l.forEach(function (c) { ids[c.id] = 1; });
          var add = inc.map(clean).filter(function (c) { return c && !ids[c.id]; });
          store(add.concat(l)); $("casesMsg").textContent = add.length + " case(s) added."; render();
        } catch (x) { $("casesMsg").textContent = "That file isn't an AtkaPaisa cases file."; }
        e.target.value = "";
      };
      r.readAsText(f);
    });
    $("casesWipe").addEventListener("click", function () {
      if (!confirm("Delete all saved cases from this phone?")) return;
      try { localStorage.removeItem(CASES); localStorage.removeItem(KEY); localStorage.removeItem("atkapaisa-filing"); } catch (x) {}
      track("cs-cases-wipe"); render();
    });
  }
  /* coming Back from another page shows a cached copy – redraw from storage so dates and status are current */
  window.addEventListener("pageshow", function (e) { if (e.persisted && $("casesList")) render(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && $("casesList") && !document.querySelector(".cs-card details[open]")) render(); });
  window.addEventListener("storage", function (e) { if (e.key === CASES && $("casesList")) render(); });
  window.AtkaPaisaCases = { org: org, askOutcome: askOutcome, next: next, ics: ics, load: load, STATUS: STATUS };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
