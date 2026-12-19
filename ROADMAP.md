# AtkaPaisa roadmap

## Monetisation track – TRAFFIC FIRST (owner, 19 Dec 2026, latest)
**Latest owner word (19 Dec 2026):** build traffic first; Claude nudges him to set up money only once traffic is
enough. Threshold for ads: **≥200 real visits/day averaged over 2 weeks in a row** (checked monthly). The ads
notice posted on 19 Dec was withdrawn the same day; post a fresh 2–4 week notice only after the threshold is met.
The plan below is kept for when that happens.

### Earlier plan (19 Dec 2026, superseded on timing)
**Owner directive (19 Dec 2026):** monetise atkapaisa.com and visaphotobooth.com within 2 months – deadline
**19 Feb 2027**. Claude runs both sites as CEO; the owner only does steps that need his identity (sign-ups, bank/KYC).

**Rules (keep the site's promises on /about/):**
1. The checker, letters, readers and all guides stay free. No paid legal advice, no claim-consultant fees, no
   "pay us a share of your refund" (IRDAI warns against unregistered claim consultants).
2. Independence: no money from insurers, banks, lenders, brokers or law firms. Block AdSense categories
   *Insurance*, *Loans/Credit*, *Banking/Finance services* and *Legal services* in the AdSense
   "Blocking controls" before ads go live. No insurance or loan affiliate links.
3. Ads only on /guides/* and /reasons/* pages; never on the checker (/), /policy-check/, /reply-check/,
   letters or readers. Never anywhere case data could reach an ad script.
4. Announce changes 2–4 weeks ahead on /about/ and /privacy/ (done 19 Dec 2026 for ads).

**Plan**
- [ ] (at threshold) ads notice on /about/ ("How it is paid for") and /privacy/ (Google cookies, EU/UK consent, no case data).
- [ ] Owner (now): add atkapaisa.com as a site in the same Google AdSense account as visaphotobooth.com; send
      the ca-pub ID. AdSense review takes days to weeks – apply first, it is the slowest step.
- [ ] Claude, on approval: AdSense script + ads.txt on guide/reason pages only; widen the CSP **only on those
      pages** for Google ad hosts; keep the strict CSP on the checker pages; Google-certified consent
      message for EU/UK (Privacy & messaging); set blocking controls (rule 2); `python3 tests/stamp.py`, `npm test`.
- [ ] Jan–Feb: traffic – more /reasons/ pages for high-search rejections (health claim, PF, UPI refund),
      each ending in the free checker.
- [ ] Optional, if ads earn too little by 1 Feb: voluntary "Support AtkaPaisa" (UPI/Dodo payment link, any
      amount, nothing unlocked) on the result screen after a letter is made.
- [ ] 19 Feb 2027 review: AdSense earnings vs pageviews; drop anything that hurts trust or the checker.
