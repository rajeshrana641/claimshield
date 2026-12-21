/* Optional referral sharing. Only fixed public URLs; never use case data or the current URL. */
(function () {
  "use strict";
  const pages = {"home":"/","forgotten":"/forgotten-money/","upi":"/reasons/failed-upi-transaction-refund/","finalsettlement":"/reasons/full-and-final-settlement-not-paid/","pf":"/reasons/pf-claim-rejected/","udgam":"/reasons/unclaimed-bank-deposit-udgam/"};
  const labels = {home:"Free stuck-money checker",forgotten:"Forgotten money finder",upi:"Failed UPI refund guide",finalsettlement:"Final salary settlement guide",pf:"PF claim rejection guide",udgam:"Unclaimed bank deposit guide"};
  const el = document.querySelector("[data-share-key]");
  if (!el) return;
  const key = el.getAttribute("data-share-key");
  if (!Object.prototype.hasOwnProperty.call(pages,key)) return;
  const url = "https://atkapaisa.com" + pages[key] + "?utm_source=atkapaisa&utm_medium=share&utm_campaign=" + key;
  const status = el.querySelector("[data-share-status]");
  const manual = el.querySelector("[data-share-manual]");
  const share = el.querySelector("[data-share-native]");
  const copy = el.querySelector("[data-share-copy]");
  manual.value = url;
  function track(action) {
    if (!/^(www\.)?atkapaisa\.com$/i.test(location.hostname)) return;
    const send = function () {
      try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({path:"cs-referral-"+action+"/"+key,title:"Referral "+action+" "+key,event:true}); } catch(e) {}
    };
    if (window.goatcounter && window.goatcounter.count) send();
    else {
      const script = document.querySelector("script[data-goatcounter]");
      if (script) script.addEventListener("load",send,{once:true});
    }
  }
  async function copyLink() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        status.textContent="Link copied. Paste it wherever you want to share.";
        track("copy-complete");
        return;
      } catch(e) {}
    }
    manual.hidden=false;
    manual.focus();
    manual.select();
    status.textContent="Copy the selected public link manually.";
    track("manual-copy-shown");
  }
  if (typeof navigator.share !== "function") share.hidden=true;
  share.addEventListener("click",async function () {
    track("share-start");
    try {
      await navigator.share({title:labels[key]+" | AtkaPaisa",text:"Free self-help guide. No sign-up or personal case details shared.",url:url});
      status.textContent="Share sheet completed.";
      track("share-complete");
    } catch(e) {
      if (!e || e.name!=="AbortError") await copyLink();
    }
  });
  copy.addEventListener("click",copyLink);
  const q = new URLSearchParams(location.search);
  if (q.get("utm_source")==="atkapaisa" && q.get("utm_medium")==="share" && q.get("utm_campaign")===key) {
    let fresh=true;
    try {
      const id="atkapaisa-referral-seen-"+key;
      fresh=!sessionStorage.getItem(id);
      if(fresh) sessionStorage.setItem(id,"1");
    } catch(e) {}
    if(fresh) track("arrival");
  }
})();
