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
  stats: { t: "Rajya Sabha answer (Feb 2025) – 36.4 lakh health claims repudiated in FY24", u: "https://rsdebate.nic.in/bitstream/123456789/758796/1/PQ_267_11022025_U870_p289_p290.pdf" }
};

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
