Test Run Summary - Victoria AI Search

Source log:
- Results/victoria_12_06/external-ai-search-answer-quality-run-2026-06-12T16-18-29-711Z.md

Overall result:
- Total tests executed: 90
- Passed: 24
- Partially Passed: 0
- Failed: 66

Important note:
- 3 failed cases were caused by an LM Studio validation issue where the judge returned no usable completion content:
  L-09, D-05, A-10.
- These cases should be rechecked after the judge configuration is stabilized.
- Manual review shows the answers for these cases were still incomplete or had detail mismatches, so they should remain in the review queue.

Main observations:

- Strong areas:
The system handled several direct Victoria port facts and simple location questions correctly.
Passed logistics examples include: L-01, L-03, L-04, L-06, L-07, L-08.
The system also answered some direct attraction, dining, shopping, and negative/no-result checks correctly.
Examples include: T-02, DE-02, DE-04, DE-07, DE-16, D-01, A-02, A-05, A-08, A-11, A-12, R-03, R-05, R-06, R-09, SH-04, E-01, E-05.

- Fail group 1 - core logistics and port operations are incomplete:
Cases include: L-02, L-05, L-09, L-10, L-11, L-12.
Details:
- L-02: all aboard time was not found.
- L-05: emergency numbers were not returned.
- L-09: berth move / anchorage answer was close but used 16:00 instead of the expected 16:30 start, and LM Studio validation did not complete.
- L-10: clearance requirement was not confirmed even though the expected answer says it is required.
- L-11: departure time was not found.
- L-12: language answer was judged incorrect and needs review.

- Fail group 2 - transportation service details are mostly missing:
Cases include: T-01, T-03, T-04, T-05, T-06, T-07, T-08, T-09, T-10, T-11, T-12, T-13, T-14, T-15, T-16.
Typical missing data:
- airport transfer options, cost, and travel time
- black car providers and phone numbers
- DYOD vehicle classes
- shuttle and public transit availability
- taxi contacts
- car rental locations
- local distances such as Butchart Gardens, Sidney, and Sooke
- bike rental locations
- 30% guest supplement
- recommended airport routing via YYJ, YVR, SEA
- Seattle to Victoria ferry or flight options

- Fail group 3 - Design Experience and DYOD retrieval is inconsistent:
Cases include: DE-01, DE-03, DE-05, DE-06, DE-08, DE-09, DE-10, DE-11, DE-12, DE-13, DE-14, DE-15, DE-17, DE-18, DE-19, DE-20, D-02, D-03, D-04, D-05, D-06, D-07.
Examples:
- DE-03 returned only Eagle Wing Tours and missed Prince of Whales and Orca Spirit Adventures.
- DE-08 and DE-09 missed standard public admission and booking lead time.
- DE-10 and DE-11 returned different experience categories and price ranges.
- DE-12 and DE-13 missed Coast Salish culture and birdwatching locations.
- DE-14, DE-15, DE-17, DE-18, DE-19, DE-20 missed mobility, capacity, operator, waiver, booking, or self-guided visit details.
- D-04 returned a Eureka carriage tour instead of Victoria content.
- D-06 and D-07 denied available private harbour cruise / floatplane options.

- Fail group 4 - attractions, local happenings, restaurants, and shopping lists are incomplete:
Cases include: A-01, A-03, A-04, A-06, A-07, A-09, A-10, R-01, R-02, R-04, R-07, R-08, R-10, R-11, R-12, SH-01, SH-02, SH-03, SH-05, SH-06.
Examples:
- A-01 listed different attractions and missed several expected Victoria highlights.
- A-04 returned an unrelated AGM instead of June local events.
- R-01, R-02, R-04, R-07, R-08, R-10, R-11, R-12 missed expected restaurant names or returned different venues.
- SH-01, SH-02, SH-03, SH-05, SH-06 missed expected local art, antique, organic food, Indigenous gift, and bookstore locations.

- Fail group 5 - keyword and entity resolution needs improvement:
Cases include: E-02, E-03, E-04.
Details:
- E-02 found Butchart Gardens content, but did not cover the expected attraction page, Design Experience option, and DYOD option together.
- E-03 found Empress-related content, but missed the Inner Harbour reference.
- E-04 found general Sidney content, but missed Shaw Centre for the Salish Sea, Sidney Pier Hotel, and distance from Ogden Point.

Summary:
- Basic Victoria port identity, arrival, berth location, currency, country, airport identity, and several high-level attractions are working.
- The main weakness is detailed local-service retrieval: transportation providers, contacts, costs, distances, schedules, booking lead times, and policy details.
- Design Experience and DYOD coverage is present in some areas but often incomplete or mapped to the wrong expected detail.
- Restaurant and shopping recommendations frequently return partial or alternate document matches instead of the expected curated list.
- Re-run L-09, D-05, and A-10 after resolving the LM Studio empty-content validation issue, but keep them flagged for manual answer-quality review.
