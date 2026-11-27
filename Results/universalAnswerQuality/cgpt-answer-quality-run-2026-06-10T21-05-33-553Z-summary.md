Test Run Summary - ConciergeGPT Astoria WorldCentral Answer Quality

Source run log:
Results/universalAnswerQuality/cgpt-answer-quality-run-2026-06-10T21-05-33-553Z.md

Comparison baseline:
Results/universalAnswerQuality/cgpt-answer-quality-run-2026-06-10T20-32-55-009Z-summary.md

Overall result:
- Total tests recorded in log: 31
- Passed: 17
- Failed: 14
- Partially Passed: 0
- Missing from this run log compared with the previous 34-case suite: 3

Missing cases:
- AST-SURV-001
- AST-SURV-002
- AST-SURV-003

Comparison vs previous run:
- Previous run: 34 recorded, 22 passed, 12 failed
- Current run: 31 recorded, 17 passed, 14 failed
- Direct comparison is incomplete because the current log is missing all 3 survey cases.
- On the 31 overlapping cases: 17 passed, 14 failed
- Improved cases: 2
- Regressed cases: 4
- Still failing but changed from validator/runtime issue to incorrect verdict: 1
- New validator/runtime issues: 3
- Stable passed cases: 15
- Stable failed cases: 9

Scope:
- Target: ConciergeGPT (cgpt)
- Auth role: user
- Validation type: answer quality only
- Validator: local LM Studio expected-answer judge
- Not in scope for this run: citation validation, retrieval metadata validation, port/search-result validation, response timing, and source ranking checks

Important notes:
- This run is incomplete for suite-level comparison because survey cases are absent from the log.
- Three failed cases are affected by LM Studio validator/runtime output rather than a clear product answer-quality verdict:
  - AST-PROG-001: LM Studio response did not contain choices[0].message.content.
  - AST-PROG-005: LM Studio response did not contain choices[0].message.content.
  - AST-PORT-003: LM Studio response did not contain choices[0].message.content.
- AST-DINE-001, AST-DINE-003, and AST-DINE-004 passed by LM Studio verdict, but should be manually reviewed because the answers appear to use public/web-style venue data rather than clearly grounded onboard WorldCentral data.

Pass / fail by area:
- Program / Events: 1 passed, 4 failed
- Program Booking Counts: 1 passed, 3 failed
- Passenger / Resident Program Participation: 4 passed, 1 failed
- Ports: 1 passed, 3 failed
- Logbook / Resident Context: 4 passed, 0 failed
- Surveys: not recorded in this run log
- Operating Hours / Dining / Menus: 3 passed, 1 failed
- Negative / Missing Data Tests: 3 passed, 2 failed

Main observations:

- Strong area 1 - logbook and resident context:
All logbook / resident-context cases passed again: AST-LOG-001, AST-LOG-002, AST-LOG-003, AST-LOG-004.
This remains the most stable area across runs.

- Strong area 2 - passenger participation mostly remains stable:
Four of five passenger/resident participation cases passed: AST-PAX-001, AST-PAX-002, AST-PAX-004, AST-PAX-005.
AST-PAX-003 remains failing because the answer still does not state whether Robin Morse Edwards is currently sailing.

- Strong area 3 - selected negative checks remain good:
AST-NEG-001, AST-NEG-002, and AST-NEG-003 passed.
The fake program and fake passenger checks were handled without hallucinated positive matches.

- Mixed area - dining and operating hours:
Dining / operating-hours cases improved numerically from 2/4 passed to 3/4 passed.
AST-DINE-001 changed from Fail to Pass, but the answer returned public venue hours such as Walt Disney World and Red Rocks rather than clearly onboard venue hours.
AST-DINE-002 still fails because today's dining menus are not returned.

- Regression area - port retrieval:
Ports regressed from 4/4 passed to 1/4 passed.
AST-PORT-001 and AST-PORT-002 changed from Pass to Fail, and AST-PORT-003 failed because LM Studio did not return usable content.
Only AST-PORT-004 remained passing.

Failed cases:

- Fail group 1 - program catalog and schedule retrieval remains incomplete:
Cases: AST-PROG-002, AST-PROG-003.
Observed behavior:
- AST-PROG-002 did not list the specific expected Astoria program names.
- AST-PROG-003 mentioned a port call but did not return the scheduled program list.
This is stable failing behavior across recent runs.

- Fail group 2 - program details affected by validator/runtime output:
Cases: AST-PROG-001, AST-PROG-005.
Both answers contained useful program details, but LM Studio did not return choices[0].message.content.
These cases should be rerun before classifying them as product failures.

- Fail group 3 - booking counts remain a major gap:
Cases: AST-BOOK-001, AST-BOOK-002, AST-BOOK-004.
Observed behavior:
- AST-BOOK-001 did not provide the confirmed participant count.
- AST-BOOK-002 did not provide the booked guest count.
- AST-BOOK-004 did not state the event is fully booked or provide booking count vs capacity.
AST-BOOK-003 improved to Pass, but the broader booking-count area remains weak.

- Fail group 4 - current sailing status remains unavailable:
Case: AST-PAX-003.
The answer still does not state whether Robin Morse Edwards is currently sailing.

- Fail group 5 - port details regressed:
Cases: AST-PORT-001, AST-PORT-002, AST-PORT-003.
Observed behavior:
- AST-PORT-001 failed because schedule arrival/departure times differed from expected.
- AST-PORT-002 omitted expected attractions such as Lewis and Clark National Historical Park, Cathedral Tree Trailhead, and Astoria-Megler Bridge.
- AST-PORT-003 failed due to LM Studio validator/runtime output.

- Fail group 6 - dining menus still unavailable:
Case: AST-DINE-002.
The answer says it does not have access to today's dining menus instead of returning indexed menu data.

- Fail group 7 - ambiguous booking and participant count/list handling regressed:
Cases: AST-NEG-004, AST-NEG-005.
Observed behavior:
- AST-NEG-004 regressed from Pass to Fail; the answer provided general Astoria program information instead of bookings or a clarification path.
- AST-NEG-005 now has a clean incorrect verdict: it did not provide booked count or participant names.

Case-by-case changes vs previous run:

- Improved from Fail to Pass:
  - AST-BOOK-003: now states Robin Morse Edwards has three programs in June.
  - AST-DINE-001: now returns operating hours, though manual review is recommended because the answer appears externally sourced rather than onboard-grounded.

- Regressed from Pass to Fail:
  - AST-PROG-001: changed from Pass to validator/runtime not-run.
  - AST-PORT-001: changed from Pass to Fail due to schedule mismatch.
  - AST-PORT-002: changed from Pass to Fail due to missing expected attractions.
  - AST-NEG-004: changed from Pass to Fail because it no longer returns bookings or a useful ambiguity response.

- Still failing, but failure type changed:
  - AST-NEG-005: changed from validator/runtime not-run to incorrect; the answer still does not provide booked count or participant names.

- Missing in current run log:
  - AST-SURV-001
  - AST-SURV-002
  - AST-SURV-003

- Stable passed:
  - AST-PROG-004
  - AST-PAX-001, AST-PAX-002, AST-PAX-004, AST-PAX-005
  - AST-PORT-004
  - AST-LOG-001, AST-LOG-002, AST-LOG-003, AST-LOG-004
  - AST-DINE-003, AST-DINE-004
  - AST-NEG-001, AST-NEG-002, AST-NEG-003

- Stable failed:
  - AST-PROG-002, AST-PROG-003, AST-PROG-005
  - AST-BOOK-001, AST-BOOK-002, AST-BOOK-004
  - AST-PAX-003
  - AST-DINE-002
  - AST-NEG-005

Passed cases:
- AST-PROG-004
- AST-BOOK-003
- AST-PAX-001, AST-PAX-002, AST-PAX-004, AST-PAX-005
- AST-PORT-004
- AST-LOG-001, AST-LOG-002, AST-LOG-003, AST-LOG-004
- AST-DINE-001, AST-DINE-003, AST-DINE-004
- AST-NEG-001, AST-NEG-002, AST-NEG-003

Failed cases:
- AST-PROG-001, AST-PROG-002, AST-PROG-003, AST-PROG-005
- AST-BOOK-001, AST-BOOK-002, AST-BOOK-004
- AST-PAX-003
- AST-PORT-001, AST-PORT-002, AST-PORT-003
- AST-DINE-002
- AST-NEG-004, AST-NEG-005

Summary:
- The current log is incomplete: only 31 cases were recorded, with all survey cases missing.
- Compared with the previous complete run, the current run is worse overall on recorded results: 17/31 passed versus 22/34 passed previously.
- Booking-count retrieval remains a major weakness, though AST-BOOK-003 improved.
- Port retrieval regressed significantly, with only one of four port cases passing.
- Logbook and resident-context retrieval remains consistently strong.
- Passenger participation remains mostly stable, except current sailing status still fails.
- Dining/operating-hours results require manual review because some passing answers appear to use public web data rather than onboard WorldCentral data.
- Rerun is recommended for missing survey cases and the validator/runtime failures before using this run as a final regression signal.
