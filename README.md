# AtkaPaisa

Free self-help checker for rejected or underpaid health insurance claims in India.

- Claim checker: one question per screen (assets/wizard.js), big tap answers, progress bar; compares your answers with the IRDAI rule for your rejection reason (every rule links to its source).
- Letters: grievance to the insurer, Bima Bharosa text, Insurance Ombudsman form text. Calendar reminders for the deadlines.
- Runs in the browser: nothing typed or uploaded leaves the device. Anonymous counts via GoatCounter.
- 28 pages: 10 rejection-reason pages, 3 escalation guides, outcomes (open data), privacy, about.

Live: https://atkapaisa.com/

## Tests

Every calculation (₹100/day refunds, ₹5,000/day loan papers, F&F two working days, gratuity, Section 45, EPF and IRDAI timelines), the input checks, the outcome form and saved answers are covered by automated tests that run on GitHub on every push.

```
cd tests && npm install && npm test   # run the tests
python3 tests/stamp.py                # after editing assets: update ?v= versions + offline cache
```

Not legal or medical advice. Rules checked 2026-12-19.
