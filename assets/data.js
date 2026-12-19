/* ClaimShield rule data. Every rule links to the source it was checked against (Dec 2026). */
window.CS = window.CS || {};

CS.SOURCES = {
  irdaiFaq: { t: "IRDAI – Health insurance FAQ (waiting periods, PED definition)", u: "https://irdai.gov.in/health-dept" },
  moratorium: { t: "Business Today – IRDAI cuts PED waiting period to 3 years, moratorium to 60 months (Apr 2024)", u: "https://www.businesstoday.in/amp/personal-finance/insurance/story/irdai-reduces-pre-existing-disease-waiting-period-from-4-to-3-years-here-is-what-existing-policyholders-should-know-425325-2024-04-12" },
  moratorium2: { t: "India TV – IRDAI master circular: claims after 60 months only rejectable for proven fraud", u: "https://www.indiatvnews.com/business/personal-finance/health-insurance-policy-irdai-mandates-additional-costs-for-insurers-on-late-health-claim-settlements-ombudsman-cancellation-charges-2024-06-14-936907" },
  lokSabhaRejection: { t: "Lok Sabha answer – rejections need PMC/CRC approval and must cite policy terms", u: "https://eparlib.sansad.in/bitstream/123456789/2989107/1/AU93_3riLi5.pdf" },
  lateIrdai: { t: "Moneylife – IRDA circular: delay from unavoidable circumstances shouldn't stop genuine claims", u: "https://www.moneylife.in/article/irda-asks-insurers-not-to-reject-claims-mechanically/19993.html" },
  lateSC: { t: "Deccan Herald – Supreme Court: claim can't be rejected for delay if the delay is explained", u: "https://www.deccanherald.com/india/insurer-cant-deny-claim-over-2028123" },
  noDocs2: { t: "Outlook Business – IRDAI: no claim shall be rejected for want of documents", u: "https://www.outlookbusiness.com/personal-finance/insurance/no-claim-shall-be-rejected-for-want-of-documents-this-is-what-it-means-for-you" },
  rajyaSabhaInterest: { t: "Rajya Sabha answer (Feb 2025) – interest at bank rate + 2% on delayed claims; ombudsman award penalty", u: "https://rsdebate.nic.in/bitstream/123456789/757783/1/PQ_267_04022025_U235_p352_p353.pdf" },
  thirtyDays: { t: "InsuranceDekho – penal interest if not settled within 30 days of last document", u: "https://www.insurancedekho.com/health-insurance/news/irdai-issues-new-health-insurance-guidelines-to-protect-the-policyholders-283" },
  cashless: { t: "Business Today – IRDAI: cashless decision in 1 hour, discharge in 3 hours (May 2024)", u: "https://www.businesstoday.in/personal-finance/insurance/story/health-insurance-irdai-sets-3-hour-time-limit-for-insurers-to-clear-cashless-claims-details-here-431354-2024-05-29" },
  noDocsRejection: { t: "Policybazaar news – IRDAI: don't reject health claims for want of documents", u: "https://policybazaar.com/health-insurance/general-info/news/dont-reject-claims-due-to-lack-of-documents-irdai-to-insurers" },
  proportionate: { t: "IRDAI circular (2020) on proportionate deduction – text via TaxGuru", u: "https://taxguru.in/?p=725992" },
  proportionate2: { t: "Business Standard – no proportionate deduction on pharmacy, implants, diagnostics, ICU", u: "https://business-standard.com/amp/article/economy-policy/soon-pay-less-and-get-better-health-cover-irdai-hints-at-new-changes-120031900053_1.html" },
  portability: { t: "IRDAI Policyholder site – portability: new insurer must credit waiting period", u: "https://policyholder.gov.in/portability-of-health-insurance" },
  bimaBharosa: { t: "IRDAI Policyholder site – Bima Bharosa complaint channels", u: "https://policyholder.gov.in/web/guest/igms1" },
  fourteenDays: { t: "Upstox (DFS statement) – insurers must resolve complaints within 14 days", u: "https://upstox.com/news/personal-finance/insurance/freedom-from-unfair-insurance-claim-rejections-finance-ministry-explains-how-to-file-complaints/article-198692/" },
  ombudsman: { t: "Council for Insurance Ombudsmen – who can complain, time limit, ₹50 lakh cap", u: "https://www.cioins.co.in/" },
  ombudsmanForm: { t: "Council for Insurance Ombudsmen – specimen complaint form", u: "https://cioins.co.in/speciemen/Specimen%20complaint%20form.docx" },
  ejagriti: { t: "e-Jagriti – consumer commission online filing", u: "https://e-jagriti.gov.in/" },
  epfNew: { t: "Business Today – EPF Scheme 2026: 3-day settlement, 12% penal interest for delays", u: "https://www.businesstoday.in/personal-finance/news/story/epfos-new-pf-rules-explained-3-day-settlement-12-penalty-for-delays-says-sanjeev-sanyal-541003-2026-07-04" },
  epfNew2: { t: "Outlook Money – EPFO 20-day outer limit and 12% penal interest (EPF Scheme 2026)", u: "https://www.outlookmoney.com/retirement/epfo-introduces-faster-claim-settlement-20-day-deadline-12-per-cent-delay-penalty" },
  epfReasons: { t: "Outlook Money – Lok Sabha reply on common EPF claim rejection reasons", u: "https://www.outlookmoney.com/retirement/pension/epf-claim-settlement-why-epfo-rejects-the-claims-and-what-subscribers-can-do" },
  epfExit: { t: "Outlook Money – EPF rejection reasons; members can update exit date themselves", u: "https://www.outlookmoney.com/amp/story/news/reasons-for-epf-claim-rejections-heres-how-to-avoid-it" },
  epfStats: { t: "Business Today – 174 lakh of 796 lakh EPF claims rejected in 2024-25", u: "https://www.businesstoday.in/personal-finance/news/story/epfos-instant-pf-withdrawal-promise-has-a-catch-one-in-five-claims-still-gets-rejected-541466-2026-07-07" },
  epfigms: { t: "RTI Wiki – file EPF grievances on EPFiGMS (epfigms.gov.in) with your UAN", u: "https://righttoinformation.wiki/complaints/epfo-grievance" },
  rbiTat: { t: "RBI circular – TAT and ₹100/day compensation for failed transactions", u: "https://rbi.org.in/Scripts/NotificationUser.aspx?Id=11693&Mode=0" },
  rbiIos: { t: "RBI – Integrated Ombudsman Scheme 2026 FAQ (cms.rbi.org.in, 90-day limit)", u: "https://rbi.org.in/Scripts/FAQDisplay.aspx?Id=153" },
  rbiIos2: { t: "Bank of America India – RB-IOS 2026 salient features (30 days, then 90 days)", u: "https://business.bofa.com/content/dam/flagship/in/en/regulatory-legal-and-policy-documents/Salient-features-and-Integrated-Ombudsman-Scheme-2026.pdf" },
  wages17: { t: "Code on Wages, 2019 (India Code) – s.17(2): wages on resignation/removal within two working days; s.45 claims", u: "https://www.indiacode.nic.in/bitstream/123456789/15793/1/aA2019-29.pdf" },
  wagesLL: { t: "LiveLaw – Two working days: Code on Wages and the employee's final settlement (in force 21 Nov 2025)", u: "https://www.livelaw.in/articles/two-working-days-code-wages-employee-final-settlement-552780" },
  wagesAll: { t: "PIB – Code on Wages: timely payment now applies to all employees irrespective of wage ceiling", u: "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251123703501.pdf" },
  wages45: { t: "Code on Wages s.45 – claim by the employee, compensation up to ten times, three-year limit", u: "https://future.indiankanoon.org/doc/138728918/" },
  wagesParts: { t: "JSA (via ET) – which parts of the F&F count as 'wages' for the two-day rule", u: "https://www.jsalaw.com/?p=55692" },
  gratuity: { t: "Code on Social Security, 2020 (India Code) – ss.53–58: gratuity, 30-day payment, interest on delay", u: "https://www.indiacode.nic.in/bitstream/123456789/16823/1/aA2020-36.pdf" },
  gratuityLKS: { t: "Lakshmikumaran & Sridharan – gratuity under the Code on Social Security (5 years / 1 year fixed-term, ₹20 lakh ceiling)", u: "https://employmentlaw.lkslaw.com/gratuity-guide-2025" },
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
  loan: ["n_docs", "n_noc", "n_recovery"]
};
Object.assign(CS.REASONS, {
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
  n_docs: { name: "Property / vehicle papers not returned after closing the loan", kw: ["title deed", "sale deed", "original documents", "property papers", "form 35", "hypothecation", "documents"] },
  n_noc: { name: "No NOC / closure letter after full repayment", kw: ["noc", "no objection", "closure letter", "no dues"] },
  n_recovery: { name: "Still getting recovery calls / EMI debits after closing", kw: ["recovery", "overdue", "emi", "bounce", "agent"] }
});
CS.TYPE_LABEL = { health: "Health insurance", life: "Life insurance", pf: "PF / EPF", pay: "Failed UPI / ATM / card", credit: "Credit report (CIBIL)", job: "Salary / F&F after leaving a job", loan: "Loan closed – papers / NOC" };
