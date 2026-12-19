/* AtkaPaisa rule data. Every rule links to the source it was checked against (Dec 2026).
   Official sources (regulator, law, government) are preferred; news links remain only where no official text is reachable. */
window.CS_CHECKED = "2026-12-19";
window.CS = window.CS || {};

CS.SOURCES = {
  irdaiFaq: { t: "IRDAI – Health insurance FAQ (waiting periods, PED definition)", u: "https://irdai.gov.in/health-dept" },
  moratorium: { t: "IRDAI Master Circular on Health Insurance Business (29 May 2024, IRDAI/HLT/CIR/PRO/84/5/2024) – 60-month moratorium, 36-month PED limit", u: "https://irdai.gov.in/document-detail?documentId=4942918" },
  moratorium2: { t: "IRDAI Master Circular on Health Insurance Business (29 May 2024) – after 60 months, only established fraud", u: "https://irdai.gov.in/document-detail?documentId=4942918" },
  lokSabhaRejection: { t: "Lok Sabha answer – rejections need PMC/CRC approval and must cite policy terms", u: "https://eparlib.sansad.in/bitstream/123456789/2989107/1/AU93_3riLi5.pdf" },
  lateIrdai: { t: "Moneylife – IRDA circular: delay from unavoidable circumstances shouldn't stop genuine claims", u: "https://www.moneylife.in/article/irda-asks-insurers-not-to-reject-claims-mechanically/19993.html" },
  lateSC: { t: "Deccan Herald – Supreme Court: claim can't be rejected for delay if the delay is explained", u: "https://www.deccanherald.com/india/insurer-cant-deny-claim-over-2028123" },
  noDocs2: { t: "Outlook Business – IRDAI: no claim shall be rejected for want of documents", u: "https://www.outlookbusiness.com/personal-finance/insurance/no-claim-shall-be-rejected-for-want-of-documents-this-is-what-it-means-for-you" },
  rajyaSabhaInterest: { t: "Rajya Sabha answer (Feb 2025) – interest at bank rate + 2% on delayed claims; ombudsman award penalty", u: "https://rsdebate.nic.in/bitstream/123456789/757783/1/PQ_267_04022025_U235_p352_p353.pdf" },
  cashless: { t: "IRDAI Master Circular on Health Insurance Business (29 May 2024) – cashless decision in 1 hour, discharge in 3 hours", u: "https://irdai.gov.in/document-detail?documentId=4942918" },
  noDocsRejection: { t: "IRDAI Master Circular on Health Insurance Business (29 May 2024) – no claim rejected for want of documents", u: "https://irdai.gov.in/document-detail?documentId=4942918" },
  proportionate: { t: "IRDAI circular (2020) on proportionate deduction – text via TaxGuru", u: "https://taxguru.in/?p=725992" },
  proportionate2: { t: "Business Standard – no proportionate deduction on pharmacy, implants, diagnostics, ICU", u: "https://business-standard.com/amp/article/economy-policy/soon-pay-less-and-get-better-health-cover-irdai-hints-at-new-changes-120031900053_1.html" },
  portability: { t: "IRDAI Policyholder site – portability: new insurer must credit waiting period", u: "https://policyholder.gov.in/portability-of-health-insurance" },
  bimaBharosa: { t: "IRDAI Policyholder site – Bima Bharosa complaint channels", u: "https://policyholder.gov.in/web/guest/igms1" },
  fourteenDays: { t: "Upstox (DFS statement) – insurers must resolve complaints within 14 days", u: "https://upstox.com/news/personal-finance/insurance/freedom-from-unfair-insurance-claim-rejections-finance-ministry-explains-how-to-file-complaints/article-198692/" },
  ombudsman: { t: "Council for Insurance Ombudsmen – who can complain, time limit, ₹50 lakh cap", u: "https://www.cioins.co.in/" },
  ombudsmanForm: { t: "Council for Insurance Ombudsmen – specimen complaint form", u: "https://cioins.co.in/speciemen/Specimen%20complaint%20form.docx" },
  ejagriti: { t: "e-Jagriti – consumer commission online filing", u: "https://e-jagriti.gov.in/" },
  railLate: { t: "Lok Sabha answer on the Railway refund rules, 2015 – train more than 3 hours late at the starting station: refund up to actual departure", u: "https://eparlib.nic.in/bitstream/123456789/958718/1/AU2759.pdf" },
  railRule13: { t: "Railway Passengers (Cancellation of Ticket and Refund of Fare) Rules, 2015 – rule 13: full fare, no charge or clerkage, train more than 3 hours late", u: "https://future.indiankanoon.org/doc/178452969/" },
  railRules: { t: "Indian Railways – Revised Refund Rules w.e.f. 12.11.2015", u: "https://www.indianrail.gov.in/refund_Rules.html" },
  railTdrTimes: { t: "TDR filing time limits – AC failure / lower class within 20 hours of arrival; no room given within 3 hours of departure", u: "https://erail.in/info/cancel-refund-tdr" },
  railDivert: { t: "IRCTC refund rules (12 Nov 2015) – diverted train: TDR within 72 hours of scheduled departure", u: "https://st.indiarailinfo.com/kjfdsuiemjvcya22/0/8/6/0/5636860/0/refundruleswef12nov151839039.pdf" },
  railConnect: { t: "Linked-PNR connecting journey – first train late, refund of the untravelled portion", u: "https://amp.scroll.in/announcements/934854/scroll_in" },
  rail2026: { t: "March 2026: Railways announces e-ticket refunds without a separate TDR (processed on cancellation)", u: "https://upstox.com/news/business-news/latest-updates/new-refund-rules-no-tdr-for-e-tickets-flexible-train-boarding-what-passengers-should-know/article-191221" },
  railSlow: { t: "TDR refunds are decided by the zonal railway and can take 60 days or more", u: "https://confirmtkthelp.freshdesk.com/support/solutions/articles/44002559204-trains-tdr-ticket-deposit-receipt-" },
  railMadad: { t: "Rail Madad – Indian Railways' official complaint portal (helpline 139)", u: "https://railmadad.indianrailways.gov.in/" },
  ntes: { t: "NTES – Indian Railways' official live running status", u: "https://enquiry.indianrail.gov.in/mntes/" },
  epfNew: { t: "Business Today – EPF Scheme 2026: 3-day settlement, 12% penal interest for delays", u: "https://www.businesstoday.in/personal-finance/news/story/epfos-new-pf-rules-explained-3-day-settlement-12-penalty-for-delays-says-sanjeev-sanyal-541003-2026-07-04" },
  epfNew2: { t: "Outlook Money – EPFO 20-day outer limit and 12% penal interest (EPF Scheme 2026)", u: "https://www.outlookmoney.com/retirement/epfo-introduces-faster-claim-settlement-20-day-deadline-12-per-cent-delay-penalty" },
  epfReasons: { t: "Outlook Money – Lok Sabha reply on common EPF claim rejection reasons", u: "https://www.outlookmoney.com/retirement/pension/epf-claim-settlement-why-epfo-rejects-the-claims-and-what-subscribers-can-do" },
  epfExit: { t: "Outlook Money – EPF rejection reasons; members can update exit date themselves", u: "https://www.outlookmoney.com/amp/story/news/reasons-for-epf-claim-rejections-heres-how-to-avoid-it" },
  epfStats: { t: "Business Today – 174 lakh of 796 lakh EPF claims rejected in 2024-25", u: "https://www.businesstoday.in/personal-finance/news/story/epfos-instant-pf-withdrawal-promise-has-a-catch-one-in-five-claims-still-gets-rejected-541466-2026-07-07" },
  epfigms: { t: "EPFiGMS – EPFO's official grievance portal (log in with your UAN)", u: "https://epfigms.gov.in/" },
  rbiTat: { t: "RBI circular – TAT and ₹100/day compensation for failed transactions", u: "https://rbi.org.in/Scripts/NotificationUser.aspx?Id=11693&Mode=0" },
  rbiIos: { t: "RBI – Integrated Ombudsman Scheme 2026 FAQ (cms.rbi.org.in, 90-day limit)", u: "https://rbi.org.in/Scripts/FAQDisplay.aspx?Id=153" },
  rbiIos2: { t: "Bank of America India – RB-IOS 2026 salient features (30 days, then 90 days)", u: "https://business.bofa.com/content/dam/flagship/in/en/regulatory-legal-and-policy-documents/Salient-features-and-Integrated-Ombudsman-Scheme-2026.pdf" },
  wages17: { t: "Code on Wages, 2019 (India Code) – s.17(2): wages on resignation/removal within two working days; s.45 claims", u: "https://www.indiacode.nic.in/bitstream/123456789/15793/1/aA2019-29.pdf" },
  wagesLL: { t: "LiveLaw – Two working days: Code on Wages and the employee's final settlement (in force 21 Nov 2025)", u: "https://www.livelaw.in/articles/two-working-days-code-wages-employee-final-settlement-552780" },
  wagesAll: { t: "PIB – Code on Wages: timely payment now applies to all employees irrespective of wage ceiling", u: "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251123703501.pdf" },
  wages45: { t: "Code on Wages, 2019 (India Code) – s.45: claim by the employee, compensation up to ten times, three-year limit", u: "https://www.indiacode.nic.in/bitstream/123456789/15793/1/aA2019-29.pdf" },
  wagesParts: { t: "JSA (via ET) – which parts of the F&F count as 'wages' for the two-day rule", u: "https://www.jsalaw.com/?p=55692" },
  gratuity: { t: "Code on Social Security, 2020 (India Code) – ss.53–58: gratuity, 30-day payment, interest on delay", u: "https://www.indiacode.nic.in/bitstream/123456789/16823/1/aA2020-36.pdf" },
  gratuity240: { t: "Code on Social Security, 2020 – s.54 continuous service (240 days); High Courts have counted 4 years + 240 days as 5 years", u: "https://www.taxaj.com/learn/gratuity-eligibility-5-years-rules/" },
  gratuityCap: { t: "Ministry of Labour – FAQs on Labour Codes: maximum gratuity as notified, currently ₹20 lakh", u: "https://labour.gov.in/en/faqs-labour-codes" },
  gratuityLKS: { t: "Lakshmikumaran & Sridharan – gratuity under the Code on Social Security (5 years / 1 year fixed-term, ₹20 lakh ceiling)", u: "https://employmentlaw.lkslaw.com/gratuity-guide-2025" },
  rbiGold: { t: "RBI (Lending Against Gold and Silver Collateral) Directions, 2025 – return pledged gold same day, at most 7 working days; ₹5,000/day for delay", u: "https://rbi.org.in/Scripts/NotificationUser.aspx?Id=12859&Mode=0" },
  rbiDocs: { t: "RBI circular (13 Sep 2023) – release property documents within 30 days of loan closure, ₹5,000/day compensation", u: "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12535&Mode=0" },
  rbiOmbReport: { t: "Moneylife – RBI Ombudsman report 2025-26: loan closure, NOC and recovery after repayment", u: "https://www.moneylife.in/article/digital-payment-failures-and-loan-closure-woes-drive-rbi-ombudsman-complaints-to-368-lakh/82351.html" },
  rbiCredit: { t: "RBI – ₹100/day compensation for delayed credit information correction", u: "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554&Mode=0" },
  cibilComp: { t: "TransUnion CIBIL – compensation framework", u: "https://www.cibil.com/framework-for-compensation" },
  sec45: { t: "ICICI Prudential – text of Section 45, Insurance Act (3-year rule)", u: "https://campaign.iciciprulife.com/public/pdf/Section_45_Incontestability.pdf" },
  sec45b: { t: "Business Standard – IRDAI: no life claim can be rejected after three years", u: "https://www.business-standard.com/article/finance/irdai-directive-fuels-concern-among-insurers-115102901004_1.html" },
  lifeTimelines: { t: "Business Today – IRDAI: death claims in 15 days (45 with investigation), interest at bank rate + 2%", u: "https://www.businesstoday.in/personal-finance/insurance/story/insurance-policy-irdai-issues-guidelines-on-holders-protection-rights-for-life-health-plans-check-details-444666-2024-09-05" },
  stats: { t: "Rajya Sabha answer (Feb 2025) – 36.4 lakh health claims repudiated in FY24", u: "https://rsdebate.nic.in/bitstream/123456789/758796/1/PQ_267_11022025_U870_p289_p290.pdf" }
};

CS.LIFE_INSURERS = ["LIC", "HDFC Life", "ICICI Prudential Life", "SBI Life", "Axis Max Life", "Bajaj Life (Bajaj Allianz Life)", "Tata AIA", "Kotak Life", "Aditya Birla Sun Life", "PNB MetLife", "Canara HSBC Life", "Other / not listed"];
CS.INSURERS = [
  "Star Health", "Care Health", "Niva Bupa", "Aditya Birla Health", "ManipalCigna",
  "HDFC ERGO", "ICICI Lombard", "Bajaj General (Bajaj Allianz)", "Tata AIG", "SBI General",
  "New India Assurance", "United India", "National Insurance", "Oriental Insurance",
  "Reliance General", "Go Digit", "Acko", "IFFCO Tokio", "Chola MS", "Royal Sundaram",
  "Zurich Kotak", "Future Generali", "Galaxy Health", "Narayana Health", "Other / not listed"
];

/* Rejection reasons. kw = words looked for in a pasted or uploaded rejection letter. */
CS.REASONS = {
  ped:        { name: "Pre-existing disease / non-disclosure", kw: ["pre-existing", "pre existing", "ped", "non-disclosure", "non disclosure", "suppression", "misrepresentation", "prior to inception", "prior history", "known case"] },
  waiting:    { name: "Waiting period not completed", kw: ["waiting period", "first 30 days", "within 24 months", "within 2 years", "specific disease", "initial waiting"] },
  necessity:  { name: "Hospitalisation not needed / not medically necessary", kw: ["not medically necessary", "medical necessity", "opd", "out patient", "outpatient", "could have been", "investigation only", "evaluation purpose", "active line of treatment", "no active treatment"] },
  documents:  { name: "Documents missing / not submitted", kw: ["documents not received", "non submission", "non-submission", "deficiency", "pending documents", "query not replied", "closed for want", "want of documents"] },
  late:       { name: "Late intimation / late submission", kw: ["delay in intimation", "late intimation", "delayed intimation", "late submission", "beyond the time", "not intimated"] },
  roomrent:   { name: "Room-rent cap / proportionate deduction (partly paid)", kw: ["proportionate", "room rent", "room category", "eligible room", "associated medical"] },
  consumables:{ name: "Consumables / non-payable items deducted", kw: ["consumable", "non-payable", "non payable", "non medical", "nonmedical", "disposables"] },
  cashless:   { name: "Cashless denied at the hospital", kw: ["cashless denied", "cashless request", "pre-authorisation", "pre-authorization", "preauth", "pre auth", "reimbursement basis"] },
  delay:      { name: "No decision yet / payment delayed", kw: [] },
  fraud:      { name: "Fraud / misrepresentation alleged after many years", kw: ["fraud", "fraudulent", "fabricated", "tampered"] },
  other:      { name: "Exclusion / other reason", kw: ["exclusion", "excluded", "not payable", "not covered"] }
};

CS.REASONS_BY_TYPE = {
  health: ["ped", "waiting", "necessity", "documents", "late", "roomrent", "consumables", "cashless", "delay", "fraud", "other"],
  life: ["l_nondisc", "l_fraud", "l_lapse", "l_delay", "l_other"],
  pf: ["p_kyc", "p_bank", "p_exit", "p_elig", "p_delay", "p_other"],
  pay: ["y_atm", "y_upi", "y_merchant"],
  credit: ["c_closed", "c_late", "c_notmine", "c_other"],
  job: ["j_ff", "j_short", "j_gratuity"],
  loan: ["n_docs", "n_noc", "n_recovery"],
  train: ["t_late", "t_cancelled", "t_connect", "t_ac", "t_lower", "t_diverted", "t_rejected"]
};
Object.assign(CS.REASONS, {
  t_late: { name: "Train running 3+ hours late – I don't want to travel", kw: ["late", "delay", "running late", "3 hours", "three hours"] },
  t_cancelled: { name: "Train cancelled – refund not received", kw: ["train cancelled", "cancelled train", "cancellation of train", "is cancelled", "has been cancelled", "stands cancelled", "canceled"] },
  t_connect: { name: "Missed my connecting train because the first one was late", kw: ["connecting", "connection", "missed train"] },
  t_ac: { name: "AC didn't work during the journey", kw: ["ac fail", "ac not working", "air condition", "ac failure"] },
  t_lower: { name: "Put in a lower class / no berth in my class", kw: ["lower class", "downgrade", "no berth", "no room", "coach not attached"] },
  t_diverted: { name: "Train diverted – didn't travel", kw: ["diverted", "diversion"] },
  t_rejected: { name: "TDR / train refund rejected or never paid", kw: ["repudiated", "tdr rejected", "tdr", "refund not received", "regret"] },
  l_nondisc: { name: "Non-disclosure / misstatement in proposal", kw: ["non-disclosure", "non disclosure", "suppression", "concealment", "misstatement", "material fact"] },
  l_fraud: { name: "Fraud alleged", kw: ["fraud", "fraudulent", "fabricated"] },
  l_lapse: { name: "Policy lapsed / premium not paid", kw: ["lapse", "lapsed", "premium not paid", "grace period"] },
  l_delay: { name: "Death claim not settled / delayed", kw: [] },
  l_other: { name: "Other reason", kw: [] },
  p_kyc: { name: "Name / date of birth / Aadhaar mismatch or KYC", kw: ["name mismatch", "date of birth", "dob", "aadhaar", "kyc", "father"] },
  p_bank: { name: "Bank account / IFSC details", kw: ["bank", "ifsc", "account number", "cheque", "passbook"] },
  p_exit: { name: "Date of exit / employment record", kw: ["date of exit", "doe", "exit date", "date of leaving", "date of joining", "doj"] },
  p_elig: { name: "Not eligible / service period / wrong form", kw: ["not eligible", "service", "form 19", "form 10c", "form 31", "purpose", "minimum"] },
  p_delay: { name: "Claim not settled / pending too long", kw: [] },
  p_other: { name: "Other reason", kw: [] },
  y_atm: { name: "ATM debited but no cash", kw: [] },
  y_upi: { name: "UPI / IMPS sent but not received by the person", kw: [] },
  y_merchant: { name: "Paid a shop / app (UPI or card) but payment failed", kw: [] },
  c_closed: { name: "Closed / paid loan still shown open or overdue", kw: [] },
  c_late: { name: "Wrong late payment (DPD) or settled status", kw: [] },
  c_notmine: { name: "Loan or card that isn't mine", kw: [] },
  c_other: { name: "Other error in my credit report", kw: [] },
  j_ff: { name: "Final salary / full and final (F&F) not paid", kw: ["full and final", "f&f", "fnf", "final settlement", "last salary", "not paid"] },
  j_short: { name: "F&F paid, but less / unexplained deductions", kw: ["deduct", "recovery", "notice pay", "shortfall", "less"] },
  j_gratuity: { name: "Gratuity not paid", kw: ["gratuity"] },
  n_docs: { name: "Property / vehicle papers or pledged gold not returned after closing the loan", kw: ["title deed", "sale deed", "original documents", "property papers", "form 35", "hypothecation", "documents", "pledged gold", "gold ornaments", "gold jewellery"] },
  n_noc: { name: "No NOC / closure letter after full repayment", kw: ["noc", "no objection", "closure letter", "no dues"] },
  n_recovery: { name: "Still getting recovery calls / EMI debits after closing", kw: ["recovery", "overdue", "emi", "bounce", "agent"] }
});
CS.TYPE_LABEL = { train: "Train ticket refund (TDR)", health: "Health insurance", life: "Life insurance", pf: "PF / EPF", pay: "Failed UPI / ATM / card", credit: "Credit report (CIBIL)", job: "Salary / F&F after leaving a job", loan: "Loan closed – papers / NOC" };

/* ---------- grievance contacts ----------
   Insurers: IRDAI's list of GROs (policyholder.gov.in) and the Council for Insurance Ombudsmen's GRO lists (cioins.co.in),
   plus the insurer's own website where checked. "ok": 2 = two official sources agree; 1 = one official source; 0 = official lists differ (both shown).
   Banks/NBFCs/bureaus: the organisation's own website (RBI requires banks to publish their Principal Nodal Officer's details there). */
CS.CONTACTS_CHECKED = "2026-12-19";
CS.CONTACT_SRC = {
  irdai: ["IRDAI – list of insurers' Grievance Redressal Officers", "https://policyholder.gov.in/web/guest/list-of-gros"],
  cio: ["Council for Insurance Ombudsmen – GROs of general & health insurers", "https://cioins.co.in/GRONonLife"],
  cioLife: ["Council for Insurance Ombudsmen – GROs of life insurers", "https://cioins.co.in/GROLife"],
  own: ["the company's own website", ""]
};
CS.CONTACTS = [
  /* health & general insurers – names match CS.INSURERS */
  { n: "Star Health", email: "gro@starhealth.in", ok: 2, phone: "1800 425 2255", url: "https://www.starhealth.in/grievance-redressal", src: ["irdai", "cio"] },
  { n: "Care Health", email: "gro@careinsurance.com", ok: 2, phone: "1800 102 4488", url: "https://www.careinsurance.com/customer-grievance-redressal.html", src: ["irdai", "cio"] },
  { n: "Niva Bupa", ok: 0, alt: [["gro@nivabupa.com", "cio"], ["gro@maxbupa.com", "irdai"]], phone: "1860 500 8888", src: ["irdai", "cio"] },
  { n: "Aditya Birla Health", email: "gro.healthinsurance@adityabirlacapital.com", ok: 2, phone: "1800 270 7000", src: ["irdai", "cio"] },
  { n: "ManipalCigna", email: "gro@manipalcigna.com", ok: 2, phone: "1800 102 4462", url: "https://www.manipalcigna.com/grievance-redressal", src: ["irdai", "cio"] },
  { n: "HDFC ERGO", email: "gro@hdfcergo.com", ok: 2, phone: "1800 102 0333", url: "https://www.hdfcergo.com/customer-voice/grievances", src: ["irdai", "cio"] },
  { n: "ICICI Lombard", email: "gro@icicilombard.com", ok: 2, phone: "022 6687 7111", url: "https://www.icicilombard.com/grievance-redressal", src: ["irdai", "cio"] },
  { n: "Bajaj General (Bajaj Allianz)", ok: 0, alt: [["ggro@bajajgeneral.com", "cio"], ["ggro@bajajallianz.co.in", "irdai"]], phone: "80809 45060", src: ["irdai", "cio"] },
  { n: "Tata AIG", email: "gro@tataaig.com", ok: 2, phone: "022 6693 3715", url: "https://www.tataaig.com/grievance-redressal-policy", src: ["irdai", "cio"] },
  { n: "SBI General", email: "gro@sbigeneral.in", ok: 2, phone: "1800 22 1111", url: "https://www.sbigeneral.in/portal/grievance-redressal", src: ["irdai", "cio"] },
  { n: "New India Assurance", ok: 0, alt: [["gro.io@newindia.co.in", "cio"], ["gro@newindia.co.in", "irdai"]], phone: "1800 209 1415", src: ["irdai", "cio"] },
  { n: "United India", email: "gro@uiic.co.in", ok: 2, url: "https://uiic.co.in/en/customercare/grievance", src: ["irdai", "cio"] },
  { n: "National Insurance", email: "griho@nic.co.in", ok: 2, phone: "1800 345 0330", src: ["irdai", "cio"] },
  { n: "Oriental Insurance", email: "gro@orientalinsurance.co.in", ok: 2, phone: "1800 118 485", src: ["irdai", "cio"] },
  { n: "Reliance General", ok: 0, note: "Now IndusInd General Insurance.", alt: [["legalclaimshelpdesk@indusindinsurance.com", "cio"], ["rgicl.grievances@relianceada.com", "irdai"]], src: ["irdai", "cio"] },
  { n: "Go Digit", ok: 0, alt: [["gro@godigit.com", "cio"], ["grievance@godigit.com", "irdai"]], phone: "1800 258 5956", src: ["irdai", "cio"] },
  { n: "Acko", email: "gro@acko.com", ok: 2, url: "https://www.acko.com/customer-service/grievance-redressal/", src: ["irdai", "cio"] },
  { n: "IFFCO Tokio", email: "gro@iffcotokio.co.in", ok: 2, phone: "1800 103 5499", src: ["irdai", "cio"] },
  { n: "Chola MS", email: "gro@cholams.murugappa.com", ok: 2, phone: "1800 208 5544", url: "https://www.cholainsurance.com/grievance-redressal", src: ["irdai", "cio"] },
  { n: "Royal Sundaram", email: "gro@royalsundaram.in", ok: 2, phone: "1860 425 0000", src: ["irdai", "cio"] },
  { n: "Zurich Kotak", email: "grievanceofficer@kotak.com", ok: 2, phone: "1800 266 4545", src: ["irdai", "cio"] },
  { n: "Future Generali", ok: 0, note: "Now Generali Central Insurance.", alt: [["gcigro@generalicentral.com", "cio"], ["fggro@futuregenerali.in", "irdai"]], src: ["irdai", "cio"] },
  { n: "Galaxy Health", email: "gro@galaxyhealth.com", ok: 1, src: ["cio"] },
  { n: "Narayana Health", email: "gro@narayanahealth.insurance", ok: 1, src: ["cio"] },
  /* life insurers – names match CS.LIFE_INSURERS */
  { n: "LIC", email: "co_complaints@licindia.com", ok: 1, url: "https://licindia.in/grievances", src: ["cioLife"] },
  { n: "HDFC Life", email: "gro@hdfclife.com", ok: 2, url: "https://hdfclife.com/customer-service/grievance-redressal", src: ["cioLife", "own"] },
  { n: "ICICI Prudential Life", ok: 0, alt: [["gro@icicilife.com", "cioLife"], ["gro@iciciprulife.com", "cioLife"]], src: ["cioLife"] },
  { n: "SBI Life", ok: 0, alt: [["gro@sbilife.co.in", "cioLife"], ["ccseoffice@sbilife.co.in", "cioLife"]], src: ["cioLife"] },
  { n: "Axis Max Life", ok: 0, alt: [["gro@axismaxlife.com", "cioLife"], ["gro@maxlifeinsurance.com", "cioLife"]], src: ["cioLife"] },
  { n: "Bajaj Life (Bajaj Allianz Life)", ok: 0, alt: [["gro@bajajlife.com", "cioLife"], ["gro@bajajallianz.co.in", "cioLife"]], src: ["cioLife"] },
  { n: "Tata AIA", email: "gro@tataaia.com", ok: 2, url: "https://www.tataaia.com/customer-service/grievance-redressal.html", src: ["cioLife", "own"] },
  { n: "Kotak Life", email: "gro@kotak.com", ok: 1, src: ["cioLife"] },
  { n: "Aditya Birla Sun Life", ok: 0, alt: [["grievance.lifeinsurance@adityabirlacapital.com", "cioLife"]], src: ["cioLife"] },
  { n: "PNB MetLife", email: "gro@pnbmetlife.co.in", ok: 1, src: ["cioLife"] },
  { n: "Canara HSBC Life", email: "gro@canarahsbclife.in", ok: 2, url: "https://www.canarahsbclife.com/contact-us/grievance-redressal", src: ["cioLife", "own"] },
  /* banks & NBFCs – matched from the typed name */
  { n: "State Bank of India", m: /\bsbi\b(?!\s*(life|general|card))|state\s+bank\s+of\s+india/i, kind: "bank", pno: "gm.customer@sbi.co.in", url: "https://sbi.bank.in/web/customer-care/contact-us", src: ["own"] },
  { n: "HDFC Bank", m: /hdfc\s*bank|^hdfc$/i, kind: "bank", url: "https://www.hdfc.bank.in/need-help/grievance-redressal", src: ["own"] },
  { n: "ICICI Bank", m: /icici\s*bank|^icici$/i, kind: "bank", pno: "pno@icicibank.com", url: "https://www.icici.bank.in/personal-banking/loans/cardless-emi/grievance-redressal", src: ["own"] },
  { n: "Axis Bank", m: /axis\s*bank|^axis$/i, kind: "bank", url: "https://application.axis.bank.in/Webforms/axis-support/GRODetails.aspx", src: ["own"] },
  { n: "Kotak Mahindra Bank", m: /kotak(\s*mahindra)?\s*bank|^kotak$/i, kind: "bank", url: "https://www.kotak.bank.in/en/customer-service/grievance-redressal.html", src: ["own"] },
  { n: "Punjab National Bank", m: /\bpnb\b(?!\s*(met|housing))|punjab\s+national/i, kind: "bank", pno: "care@pnb.bank.in", url: "https://pnb.bank.in/Lodge-Complaint.html", src: ["own"] },
  { n: "Bank of Baroda", m: /bank\s+of\s+baroda|\bbob\b/i, kind: "bank", url: "https://www.bankofbaroda.bank.in/customer-support/grievance-redressal", src: ["own"] },
  { n: "Bajaj Finance", m: /bajaj\s*(finance|finserv)/i, kind: "nbfc", gro: "grievanceredressalteam@bajajfinserv.in", pno: "ospno@bajajfinserv.in", url: "https://www.bajajfinserv.in/raise-a-complaint-query-or-request", src: ["own"] },
  /* credit bureaus – shown for every credit-report case */
  { n: "TransUnion CIBIL", m: /cibil|transunion/i, kind: "bureau", url: "https://www.cibil.com/consumer-dispute-resolution", src: ["own"] },
  { n: "Experian", m: /experian/i, kind: "bureau", url: "https://consumer.experian.in/ECSINDIA-DCE/", src: ["own"] },
  { n: "Equifax", m: /equifax/i, kind: "bureau", url: "https://d2c.equifax.co.in/eport/dispute.jsp", src: ["own"] },
  { n: "CRIF High Mark", m: /crif|high\s*mark/i, kind: "bureau", url: "https://crifhighmark.com/raise-a-dispute", src: ["own"] }
];
