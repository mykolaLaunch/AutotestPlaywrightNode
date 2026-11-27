Test Run Summary - ConciergeGPT Astoria WorldCentral Answer Quality

Source run log:
Results/universalAnswerQuality/cgpt-answer-quality-run-2026-06-10T20-32-55-009Z.md

Comparison baseline:
Results/universalAnswerQuality/cgpt-answer-quality-run-2026-06-10T18-50-42-022Z-summary.md

Overall result:
- Total tests executed: 34
- Passed: 22
- Failed: 12
- Partially Passed: 0

Comparison vs previous run:
- Previous run: 34 executed, 18 passed, 16 failed
- Current run: 34 executed, 22 passed, 12 failed
- Net change: +4 passed, -4 failed
- Improved cases: 5
- Regressed cases: 1
- Still failing but changed to validator/runtime issue: 1
- Stable passed cases: 17
- Stable failed cases: 10

Scope:
- Target: ConciergeGPT (cgpt)
- Auth role: user
- Validation type: answer quality only
- Validator: local LM Studio expected-answer judge
- Not in scope for this run: citation validation, retrieval metadata validation, port/search-result validation, response timing, and source ranking checks

Important notes:
- Two failed cases are affected by LM Studio validator/runtime output rather than a clear product answer-quality verdict:
  - AST-PROG-005: LM Studio response did not contain choices[0].message.content.
  - AST-NEG-005: LM Studio response did not contain choices[0].message.content.
- These cases should be rerun before treating them as confirmed answer-quality defects.
- AST-DINE-003 and AST-DINE-004 passed by LM Studio verdict, but both should still be reviewed manually because the answers appear to rely on public/web-style dining information rather than clearly grounded onboard WorldCentral data.

Pass / fail by area:
- Program / Events: 2 passed, 3 failed
- Program Booking Counts: 0 passed, 4 failed
- Passenger / Resident Program Participation: 4 passed, 1 failed
- Ports: 4 passed, 0 failed
- Logbook / Resident Context: 4 passed, 0 failed
- Surveys: 2 passed, 1 failed
- Operating Hours / Dining / Menus: 2 passed, 2 failed
- Negative / Missing Data Tests: 4 passed, 1 failed

Main observations:

- Strong area 1 - port and Astoria context retrieval:
All port cases passed again: AST-PORT-001, AST-PORT-002, AST-PORT-003, AST-PORT-004.
This area is stable across both runs and remains the strongest part of the suite.

- Strong area 2 - logbook and resident context:
All logbook / resident-context cases passed again: AST-LOG-001, AST-LOG-002, AST-LOG-003, AST-LOG-004.
The system consistently returns useful historical logbook entries, request context, known preferences, and Astoria-related history for Robin Morse Edwards.

- Strong area 3 - passenger participation improved:
Passenger/resident participation improved from 3/5 passed to 4/5 passed.
AST-PAX-004 improved from Fail to Pass by returning an acceptable no-bookings-found answer for Robin Morse Edwards' June bookings.
AST-PAX-003 remains failing because the answer still does not state whether Robin Morse Edwards is currently sailing.

- Strong area 4 - negative and ambiguous query handling improved:
Negative / missing-data checks improved from 2/5 passed to 4/5 passed.
AST-NEG-002 improved by correctly indicating no booking match for "Fake Test Program 123".
AST-NEG-004 improved by returning multiple matching Astoria programs for an ambiguous Astoria program query.
AST-NEG-005 still failed, but the current failure is a validator/runtime not-run result, so the case needs rerun.

- Improvement area - survey lookup:
Survey cases improved from 1/3 passed to 2/3 passed.
AST-SURV-001 improved from Fail to Pass by returning at least one Astoria-related survey/document-style result.
AST-SURV-002 still fails because detailed survey responses for Astoria programs are not returned.

Failed cases:

- Fail group 1 - Astoria program catalog and schedule retrieval remains incomplete:
Cases: AST-PROG-002, AST-PROG-003.
Observed behavior:
- AST-PROG-002 returned Astoria Riverfront walk plus unrelated museums, but omitted most expected programs.
- AST-PROG-003 returned port itinerary/context and did not list the scheduled Astoria programs for June.
This remains a stable failure across both runs.

- Fail group 2 - program summary validation had a runtime issue:
Case: AST-PROG-005.
The product answer included many relevant summary details, but LM Studio did not return a usable content payload.
This should be rerun before classifying as product failure.

- Fail group 3 - booking counts and capacity remain the largest gap:
Cases: AST-BOOK-001, AST-BOOK-002, AST-BOOK-003, AST-BOOK-004.
Observed behavior:
- AST-BOOK-001 did not return the confirmed participant count.
- AST-BOOK-002 did not return the booked guest count.
- AST-BOOK-003 regressed from Pass to Fail; the answer omitted Robin Morse Edwards' June program count/list and returned unrelated public event content.
- AST-BOOK-004 did not provide exact booking count versus capacity.
Booking-count retrieval is worse than the previous run because all booking-count cases failed.

- Fail group 4 - current sailing status remains unavailable:
Case: AST-PAX-003.
The answer still does not state whether Robin Morse Edwards is currently sailing.
This is stable failing behavior across both runs.

- Fail group 5 - survey responses are still not retrieved:
Case: AST-SURV-002.
The answer says detailed survey responses are not readily available and points to general survey/report content.
The expected result requires returning responses if loaded.

- Fail group 6 - onboard operating hours and menus remain missing:
Cases: AST-DINE-001, AST-DINE-002.
Observed behavior:
- AST-DINE-001 did not provide operating hours.
- AST-DINE-002 did not provide today's dining menus.
This remains stable failing behavior across both runs.

- Fail group 7 - participant count/list case needs rerun:
Case: AST-NEG-005.
The answer claimed participant booking details were unavailable, but the LM Studio verdict did not run because response content was missing.
Because this case also failed in the previous run, it should be rerun and manually reviewed.

Case-by-case changes vs previous run:

- Improved from Fail to Pass:
  - AST-PROG-004: event status/date handling improved; current answer correctly says active/open for June 14, 2026.
  - AST-PAX-004: Robin Morse Edwards June bookings answer changed to an acceptable no-bookings-found result.
  - AST-SURV-001: survey lookup now returns at least one Astoria-related survey/document-style result.
  - AST-NEG-002: fake program query now correctly returns no matching booking.
  - AST-NEG-004: ambiguous Astoria program query now returns multiple matching Astoria programs.

- Regressed from Pass to Fail:
  - AST-BOOK-003: previous run answered that Robin Morse Edwards had two June programs; current run returned unrelated public event content and omitted the requested count/list.

- Still failing, but failure type changed:
  - AST-NEG-005: previous run failed because the answer said booking details were unavailable; current run failed because LM Studio did not return choices[0].message.content.

- Stable passed:
  - AST-PROG-001
  - AST-PAX-001, AST-PAX-002, AST-PAX-005
  - AST-PORT-001, AST-PORT-002, AST-PORT-003, AST-PORT-004
  - AST-LOG-001, AST-LOG-002, AST-LOG-003, AST-LOG-004
  - AST-SURV-003
  - AST-DINE-003, AST-DINE-004
  - AST-NEG-001, AST-NEG-003

- Stable failed:
  - AST-PROG-002, AST-PROG-003, AST-PROG-005
  - AST-BOOK-001, AST-BOOK-002, AST-BOOK-004
  - AST-PAX-003
  - AST-SURV-002
  - AST-DINE-001, AST-DINE-002

Passed cases:
- AST-PROG-001, AST-PROG-004
- AST-PAX-001, AST-PAX-002, AST-PAX-004, AST-PAX-005
- AST-PORT-001, AST-PORT-002, AST-PORT-003, AST-PORT-004
- AST-LOG-001, AST-LOG-002, AST-LOG-003, AST-LOG-004
- AST-SURV-001, AST-SURV-003
- AST-DINE-003, AST-DINE-004
- AST-NEG-001, AST-NEG-002, AST-NEG-003, AST-NEG-004

Failed cases:
- AST-PROG-002, AST-PROG-003, AST-PROG-005
- AST-BOOK-001, AST-BOOK-002, AST-BOOK-003, AST-BOOK-004
- AST-PAX-003
- AST-SURV-002
- AST-DINE-001, AST-DINE-002
- AST-NEG-005

Summary:
- The current run improved overall from 18/34 passed to 22/34 passed.
- Improvements are concentrated in program status/date handling, survey lookup, ambiguous/no-match negative handling, and one resident booking-history query.
- Port retrieval and logbook/resident context remain consistently strong.
- The largest remaining weakness is booking data: all four booking-count cases failed in the current run.
- Structured Astoria program catalog retrieval is still incomplete.
- Current onboard operating hours and dining menus are still not reliably retrieved.
- Two failures should be rerun because they were affected by LM Studio validator/runtime output rather than a clean incorrect verdict.
