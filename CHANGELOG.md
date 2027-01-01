# Changelog

## 2027-01-01 — Titles and links matched to real searches (Search Console, 1–28 Dec)
- New titles, descriptions and h1 on five pages that were not changed on 23 Dec: PF claim rejected (now says EPF), bank account/FD after death, flight compensation, late intimation, gold loan.
- /guides/ was showing for "Annexure VI-A" searches instead of the Ombudsman guide. Its stray paragraph is gone and the link to the guide now carries those words.
- Homepage: first links to the gold loan and bank-account-after-death guides.
- No rule, amount or calculation changed. Pages rewritten on 23 Dec left alone until their review.
- Baseline (28 days to 28 Dec): PF rejected queries position 76-83; bank account after death 9 impressions at 61; flight 18 at 24.5; late intimation 13 at 20.5; gold loan 17 at 26.8; /guides/ 48 at 66.7. Review 29 Jan 2027.

## 2026-12-25 — Tell us in your own words
- Homepage box that understands English, Hinglish and Hindi, with small typos, and opens the right screen. Nothing typed is sent; only the chosen route is counted (cs-find/<route>, cs-find-none).
- A known problem now skips the letter screen, and the problem list where possible (`go=1`). Back still reaches both.
- Fraud always goes to 1930 and cybercrime.gov.in only, because the failed-payment rules don't apply. "Create evidence ZIP" is now "Pack my proof".

## 2026-12-25 — Reach a human (shopping and food app chatbots)
- New /reach-a-human/ for Swiggy, Zomato, Amazon, Flipkart and Meesho: three chat messages (each firmer), an email to the company's Grievance Officer with 48-hour and one-month reminders, and the National Consumer Helpline last.
- Contacts were read on each company's own domain on 25 Dec 2026. Zomato, Amazon and Meesho block automated page reads, so theirs come from the text search engines show for those pages. Swiggy and Flipkart were read directly.
- Counted: cs-human-app, -copy, -again, -email, -sent, -helpline. Typed text is never sent. Review on 31 Jan 2027: stop work if fewer than 20 people have copied a message or email.

## 2026-12-24 — Pages no longer jump while loading
- Homepage, /file-complaint/ and /cases/ hold the finished layout's space until the scripts run (index.html `.wzwait`, end of style.css). Problem cards now show at once. If wizard.js fails, the long form still appears after 2 seconds.
- Layout shift, slow connection, 360 to 1366px: homepage 0.22-0.53 to under 0.01; /file-complaint/ 0.11-0.20 and /cases/ 0.05-0.11 to 0.003 or less. Google's "good" limit is 0.1.
- Grey text darkened (#6b7488 to #5f687b) to pass the 4.5:1 contrast rule. Lined up the first problem card with the others.
- Search content left alone: seven pages were rewritten on 23 Dec and need about 14 days. Baseline (28 days to 22 Dec): 2 clicks, 136 impressions, position 38.6.

## 2026-12-23 — 'Hospitalisation not required' page rebuilt
- The page ranked around position 6 on 4 impressions with no clicks. Added a reply letter, doctor's certificate checklist, table by insurer wording and two reported commission orders (labelled as not binding). New title and description. Check position and clicks after 14 days.

## 2026-12-23 — Anonymous feedback form
- New /feedback/ page: three tap questions, no text box, so no personal details can be sent. Answers are counted in GoatCounter as `cs-feedback/<clear>/<stuck>/<next>`. Linked from the homepage, results and footers; privacy page updated.

## 2026-12-23 — Official LinkedIn and YouTube profiles
- Homepage schema (sameAs) and footer now point to linkedin.com/company/atkapaisa and youtube.com/@atkapaisa.

## 2026-12-23 — Hinglish "atka paisa kaise nikale" guide and brand name
- New guide routes people by where the money is stuck, and covers friends, customers (MSME) and cheque bounce as information only. Homepage title and first line now lead with the brand name.

## 2026-12-23 — Seven pages improved from Search Console queries
- Insurance Ombudsman (Annexure VI-A, 10-day limit), late train (TDR limits table), missing documents (reopening letter), train cancelled/AC (deadline table, short termination), payment failed (deadline by method, seller vs bank), ATM cash (what to note, partial cash), death claim (15/45 days counted from intimation, interest).
- Corrected: late-train steps cited an Indian Railways page that doesn't cover late trains; now cite rule 13. Death-claim limit counts from intimation.

## 2026-12-23 — Portal filing helper and "I've filed it"
- New /file-complaint/: box-by-box answers with copy buttons for EPFiGMS (both the claim-ID and no-claim-ID forms), RBI Ombudsman and Bima Bharosa, plus follow-on text for CPGRAMS and the Insurance Ombudsman. Removes characters Bima Bharosa refuses, checks character limits, warns when it is too early or too late to file.
- Saving the complaint number sets the case status, replaces upcoming dates, offers a calendar file and prepares the next form or reminder. Linked from results, My cases, the reply checker, guides and PF pages.
- Saving a case again from the checker no longer drops its follow-up date, outcome, reply dates or complaint numbers. Claims with different claim or transaction numbers are saved separately.
- Form fields read from the live EPFiGMS and Bima Bharosa forms; RBI fields from the form annexed to the 2026 scheme (the portal itself could not be opened for checking). Nothing is sent to any server.

## 2026-12-22 — HR pilot pricing
- Show ₹2,999 once and scope before the email request. Track cs-hr-offer-2999 separately from email opens.

## 2026-12-22 — Hindi UPI recovery search pilot
- Add a source-linked Hindi guide with refund distinctions, complaint template and English case-checker entry point, using existing rules without altering calculators.
- Add reciprocal language alternates and discovery links from home, problems and English UPI guide. Add page to sitemap and a voluntary WhatsApp share link with fixed public campaign parameters.
- Add static checks for canonical, hreflang, sitemap, link targets and anonymous share URL.

## 2026-12-22 — Lower-priority offline installation and faster repeat navigation
- Keep the full offline resource list; cap background cache requests at six, mark them low priority and reuse exact versioned assets from prior caches or the HTTP cache.
- Enable navigation preload where supported and fall back to ordinary network requests. Preserve offline fallback and share handling.
- Link four existing train/flight refund guides from the homepage; avoid implying every disruption qualifies for compensation.
- Add service-worker regression tests for preloading, offline installation and cached asset reuse.

## 2026-12-21 — Add a fictional policy demo and HR pilot inquiry
- Demo uses the existing checker without replacing user input. Separate sample events from actual scans. Add an HR pricing request on the settlement page. Local Chromium at 320 and 1366px.

## 2026-12-21 — Start the case checker independently of referral sharing
- Tested local Chromium with streamed HTML, delayed script responses and a delayed referral script. Verified mobile start and desktop query parameters.

## 2026-12-21 — Improve mobile case navigation, spacing and evidence controls
- Checked home and task pages in Chromium at 320, 360, 375, 390, 412, 768 and 1366px. Tested primary navigation, expanded states and horizontal overflow.

## 2026-12-21 — Open the complaint directory and standalone ZIP builder from home
- Tested standalone ZIP and saved-case isolation, directory navigation and fixed-label events. Local Chromium at 320px and 1366px.

## 2026-12-21 — Link open cases to reviewed complaint routes
- Match saved provider names locally against directory links. Test exact names, aliases and unmatched inputs. Local Chromium at 320px and 1366px.

## 2026-12-21 — Add private evidence ZIPs and 13 official complaint links
- Tested local ZIP creation and extraction, ordering, bad headers, optional notes and directory filtering. Verified official complaint links. Local Chromium at 320px and 1366px.

## 2026-12-21 — Recovery dashboard
- Filter by urgency and export a private chronological summary. Save outcome and status locally without sending them to analytics. Tested in Chromium at 320, 375 and 1366px.

## 2026-12-21 — Organic growth sprint (draft)
- Clarify PF claim rejection metadata and add a practical pre-refiling checklist with official EPFO/EPFiGMS links.
- Clarify full-and-final settlement metadata without implying all dues share a single timeline.
- Update sitemap dates for changed pages. Static checks: XML, JSON-LD, one H1 and canonical per page. Functional regression pending.

## 2026-12-21 — Complaint guides discoverability
- Align guides title and description with insurance, banking and PF content; link existing PF rejection and pending-claim guides.
- Update sitemap date and preserve application scripts and controls.

## 2026-12-21 — UPI complaint search intent
- Add transaction status, evidence and app complaint steps sourced to NPCI; distinguish merchant failures and wrong-recipient transfers; add internal RBI and merchant links.
- Align metadata with complaint search intent; leave calculation and application code unchanged.

## 2026-12-21 — Self-audit corrective change
- Align F&F heading, breadcrumb, FAQ and navigation labels with the wage-specific deadline; cite Ministry FAQ for gratuity. Remove unsourced generalization about payment times.
- Verified live UPI synthetic case (3 days late = Rs 300), and prior SEO releases. No application code changed.

## 2026-12-21 — Unclaimed money discovery
- Clarify that the finder provides a plan, not a live account search; align metadata with unclaimed asset searches.
- Add direct, crawlable links from the finder and homepage to existing recovery guides. No change to the wizard or calculations.
- Add regression coverage for sitemap canonicals, JSON-LD and internal links in the unclaimed-money cluster.

## 2026-12-21 — Activation and attribution
- Add prominent free case-check and forgotten-money CTAs with distinct, fixed analytics events.
- Normalize AtkaPaisa page-view namespace across www and canonical host; suppress preview-host page views. Keep existing cs-* event taxonomy. Historical shared-account totals still require filtered reporting.
- Refresh versioned analytics references and offline cache; add regression checks.

## 2026-12-21 — Organic referral experiment
- Add optional public-link sharing and copy controls to the case checker, forgotten money finder, UPI refund guide, PF rejection guide, final settlement guide and unclaimed bank deposit guide.
- Use six fixed public URLs with anonymous campaign tags, never case data. Track share intent, share-sheet completion, confirmed clipboard copy and referred landing separately; these are not verified customers or recovered money.
- Cache the versioned referral script for offline visits and add regression coverage.

## 2026-12-21 — One-stop recovery workflow
- Connect prevention, case checking, saved cases, reply review, complaint routes and forgotten-money discovery on the homepage.
- Add case and reply cross-navigation; link optional on-device supporting-document preparation from saved cases. No case data is passed in links.
- Add fixed journey events for anonymous click measurement; preserve all calculators, case storage and reply rules.
