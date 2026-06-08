## external-ai-run-2026-06-05T19-52-51-918Z.md

--- Test start: L-01
Question: When does the ship arrive in Eureka?
Expected result: 11 June, 09:00hrs
AI overview endpoint answer:
The ship arrives in Eureka, California on 11 Jun 2026 at 9:00 AM.
Ports in search results: correct(Eureka, California/null): 58, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected arrival date and time; minor format variations are acceptable.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: L-01


--- Test start: L-02
Question: What time is all aboard in Eureka?
Expected result: 20:30hrs, Friday 12 June
AI overview endpoint answer:
All aboard in Eureka is 9:30 PM.
Ports in search results: correct(Eureka, California/null): 78, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: time differs (9:30 PM vs 20:30) and date is omitted
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: L-02


## external-ai-run-2026-06-05T19-53-30-145Z.md

--- Test start: L-03
Question: Where is the ship docked in Eureka?
Expected result: Schneider Dock, 990 W. Waterfront Drive
AI overview endpoint answer:
The ship is docked at Schneider Dock, 990 W. Waterfront Drive, Eureka, CA 95501. Town is within walking distance.
Ports in search results: correct(Eureka, California/null): 66, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected location.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: L-03


--- Test start: L-04
Question: How far is the dock from town in Eureka?
Expected result: Within walking distance
AI overview endpoint answer:
Town is within walking distance from the dock in Eureka.
Ports in search results: correct(Eureka, California/null): 50, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected result.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: L-04


--- Test start: L-05
Question: What is the emergency number in Eureka?
Expected result: +1 954 538 4388 ext. 5000
AI overview endpoint answer:
ShipвЂ™s Emergency Number: +1 954 538 4388 ext. 5000. For medical assistance, dial 4222. For onboard emergency, dial 112. I canвЂ™t find a Eureka-specific emergency number in the provided information.
Ports in search results: correct(Eureka, California/null): 61, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the required emergency number (+1 954 538 4388 ext. 5000) as requested.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: L-05


--- Test start: L-06
Question: What port comes after Eureka?
Expected result: Astoria, Oregon вЂ” 14вЂ“15 June 2026
AI overview endpoint answer:
After Eureka, the next port is Astoria, Oregon on 14 Jun 2026.
Search result port validation: skipped for this test case.
LM Studio verdict: correct
LM Studio reason: Matches expected port and date.
Final verdict: Pass (correct answer; port validation skipped)
--- Test end: L-06


--- Test start: L-07
Question: Has The World been to Eureka before?
Expected result: Last visited July 2012
AI overview endpoint answer:
Yes вЂ” the вЂњAvenue of the Giants вЂ“ A Hike Through the Redwood ForestвЂќ experience says a guide accompanies you on the way from Eureka, and the вЂњOld Town Eureka Street Art and Hidden GemsвЂќ and вЂњAvenue of the Giants Redwood Scenic DriveвЂќ offerings also show Eureka as an active port. I canвЂ™t find a note here that states whether The World has visited Eureka before.
Search result port validation: skipped for this test case.
LM Studio verdict: incorrect
LM Studio reason: answer omits the expected lastвЂ‘visit date (JulyвЂЇ2012) and does not confirm a prior visit
Final verdict: Fail (incorrect answer; port validation skipped)
--- Test end: L-07


## external-ai-run-2026-06-05T19-55-01-003Z.md

--- Test start: L-08
Question: What currency is used in Eureka?
Expected result: U.S. Dollar (USD)
AI overview endpoint answer:
U.S. Dollar (USD).
Ports in search results: correct(Eureka, California/null): 51, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected currency U.S. Dollar (USD).
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: L-08


--- Test start: T-01
Question: How do I get to the airport from the ship in Eureka?
Expected result: Arcata-Eureka Airport (ACV); taxi only; ~$80
AI overview endpoint answer:
In Eureka, airport transfers are available by taxi only. The airport is Arcata-Eureka Airport (ACV), about 15 mi / 24 km away, and a taxi transfer is listed at USD 80. Black car airport transfers are not available locally.
Ports in search results: correct(Eureka, California/null): 62, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected details.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-01


--- Test start: T-02
Question: Is there an airport near Eureka?
Expected result: ACV, 15 mi / 24 km away
AI overview endpoint answer:
Yes. The airport near Eureka is Arcata-Eureka Airport (ACV), about 16 km from the city center and 17 km from the pier; Eureka Municipal Airport (033) is also listed, about 7 km from the city center and 3 km from the pier.
Ports in search results: correct(Eureka, California/null): 47, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides Arcata-Eureka Airport (ACV) at ~16 km (~10 mi), matching the expected ACV within rounding.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-02


--- Test start: T-03
Question: Can I book a black car in Eureka?
Expected result: Not available locally; must be sourced from Bay Area
AI overview endpoint answer:
I canвЂ™t find any information about booking a black car specifically in Eureka. I can see that airport transfers are available by taxi only, and Design Your Own Day vehicles are not available locally; any black car service would need to be sourced from the Bay Area and requires fleet repositioning fees and advance booking.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected that black cars in Eureka must be sourced from Bay Area.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-03


--- Test start: T-04
Question: What does a DYOD vehicle cost in Eureka?
Expected result: SUV/Driver (8hrs): $1,625
AI overview endpoint answer:
In Eureka, Design Your Own Day vehicle pricing is listed as not available locally; any such vehicle would need to be sourced from the Bay Area, with fleet repositioning fees and advance booking required.
Ports in search results: correct(Eureka, California/null): 56, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer says pricing unavailable in Eureka, contradicting expected $1,625.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: T-04


## external-ai-run-2026-06-05T19-56-26-691Z.md

--- Test start: T-05
Question: Is there a shuttle in Eureka?
Expected result: Yes вЂ” shuttle in operation; location TBD closer to arrival
AI overview endpoint answer:
Yes вЂ” there will be a shuttle in operation during the visit to Eureka.
Ports in search results: correct(Eureka, California/null): 52, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer confirms shuttle will be in operation, matching expected result.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-05


--- Test start: T-06
Question: Can I use Uber in Eureka?
Expected result: Uber and Lyft available; availability inconsistent
AI overview endpoint answer:
Yes. In Eureka, Uber and Lyft operate, though availability can be inconsistent, especially during peak hours or in more remote areas.
Ports in search results: correct(Eureka, California/null): 56, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected answer.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-06


--- Test start: T-07
Question: Is there a taxi I can call in Eureka?
Expected result: City Cab: +1 707 442 4551 / Cab Louie: +1 707 599 3391
AI overview endpoint answer:
Yes. In Eureka, taxi services are limited but available. The notes list:
- City Cab: +1 707 442 4551
- Cab Louie: +1 707 599 3391
Ports in search results: correct(Eureka, California/null): 51, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected phone numbers.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-07


--- Test start: T-08
Question: Where can I rent a car in Eureka?
Expected result: Enterprise (530 B St) or Hertz (110 5th St)
AI overview endpoint answer:
You can rent a car in Eureka from Enterprise at 530 B Street, and Hertz at 110 5th Street.
Ports in search results: correct(Eureka, California/null): 60, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected locations and addresses.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-08


--- Test start: T-09
Question: How far from Eureka is Arcata ?
Expected result: ~15 minutes by car
AI overview endpoint answer:
Arcata is approximately 15 minutesвЂ™ drive from Eureka, and the two towns are close enough that Arcata is also described as being within the broader Eureka area.
Ports in search results: correct(Eureka, California/null): 7, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected distance.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-09


--- Test start: T-10
Question: How far is Ferndale from Eureka?
Expected result: ~30 minutes / 21 mi / 34 km
AI overview endpoint answer:
Ferndale is 21 mi / 34 km from Eureka.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides correct distance values 21 mi and 34 km.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-10


--- Test start: T-11
Question: Can I get a bike in Eureka?
Expected result: Yes вЂ” e-bikes and trail bikes via Wildtrail Tours near Mendenhall Studios
AI overview endpoint answer:
Yes вЂ” during The WorldвЂ™s call to Eureka, electric and trail bikes will be available for hourly rental through Wildtrail Tours at the Staging Area near the studios.
Ports in search results: correct(Eureka, California/null): 50, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer provides same bike types and provider with equivalent location.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-11


--- Test start: T-12
Question: Guest supplement for airport transfers in Eureka?
Expected result: 30% supplement applies
AI overview endpoint answer:
Guest airport transfers in Eureka are subject to a 30% supplement.
Ports in search results: correct(Eureka, California/null): 50, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected 30% supplement.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-12


--- Test start: T-13
Question: Where should I fly in or out of for Eureka?
Expected result: San Francisco recommended for better connectivity
AI overview endpoint answer:
For Eureka, the port note says the recommended airport is Arcata-Eureka Airport (ACV), 15 mi / 24 km from the port. It also notes that for greater connectivity and flight flexibility, embarking and disembarking Residents and Guests should utilize San Francisco as their primary port of embarkation and disembarkation.
Ports in search results: correct(Eureka, California/null): 51, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected recommendation to use San Francisco for better connectivity.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-13


--- Test start: DE-01
Question: What experiences are available in Eureka?
Expected result: EKA-01 through EKA-08 listed
AI overview endpoint answer:
In Eureka, the available experiences listed are:

- Avenue of the Giants вЂ“ A Hike Through the Redwood Forest
- Humboldt Botanical Gardens and Ferndale Village
- The Craftsman of Blue Ox Millworks Historic Village
- The Emerald Canopy вЂ“ A Hike Through Arcata's Redwood Forest
- Oyster Farming and Tasting
- Eureka Artisan Chocolate and Old Town Gallery
- Feather and Tide вЂ“ A Wildlife Journey Through the Arcata Sanctuary
- The Redwood National and State Parks E-bike Adventure
- Afternoon Waterfront Stroll
Ports in search results: correct(Eureka, California/null): 60, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer lists experiences but does not match expected EKA-01 through EKA-08 and adds an extra item.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-01


## external-ai-run-2026-06-05T19-59-09-532Z.md

--- Test start: DE-02
Question: Is there a hiking experience in Eureka?
Expected result: EKA-01 (Avenue of the Giants), EKA-04 (Emerald Canopy)
AI overview endpoint answer:
Yes. In Eureka there are two hiking-oriented shoreside programs listed: вЂњAvenue of the Giants вЂ“ A Hike Through the Redwood ForestвЂќ and вЂњThe Emerald Canopy вЂ“ A Hike Through Arcata's Redwood Forest.вЂќ ThereвЂ™s also вЂњThe Redwood National and State Parks E-bike Adventure,вЂќ though thatвЂ™s not a hike.
Ports in search results: correct(Eureka, California/null): 47, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer includes both expected programs and confirms existence of hiking experiences.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-02


--- Test start: DE-03
Question: I want to see redwoods in Eureka
Expected result: EKA-01, EKA-04, EKA-08 all relevant
AI overview endpoint answer:
Yes вЂ” there are several ways to see redwoods in Eureka, including:
- Avenue of the Giants вЂ“ A Hike Through the Redwood Forest
- The Redwood National and State Parks E-bike Adventure
- Redwood National and State Parks
- Humboldt Botanical Gardens and Ferndale Village
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: not-run
LM Studio reason: LM Studio verdict was not JSON: 
{
  "verdict": "incorrect",
  "reason": "Answer does not include the specified identifiers EKA-01,
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-03


## external-ai-run-2026-06-05T20-00-02-050Z.md

--- Test start: DE-04
Question: What's the oyster experience in Eureka?
Expected result: EKA-06 вЂ” Oyster Farming and Tasting, 12 June, 10:00вЂ“14:00hrs
AI overview endpoint answer:
In Eureka, the oyster experience is **Oyster Farming and Tasting**. The port notes say Humboldt Bay yields some of CaliforniaвЂ™s finest oysters, and there is also a вЂњLiving LocalвЂќ item on **Humboldt BayвЂ™s Oyster Industry**.
Ports in search results: correct(Eureka, California/null): 48, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Missing the event date and time specified in expected result.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-04


## external-ai-run-2026-06-05T20-00-28-072Z.md

--- Test start: DE-05
Question: Tell me about the e-bike experience in Eureka
Expected result: EKA-08 вЂ” 13:30вЂ“18:30hrs; 10 mi route; $516 Resident
AI overview endpoint answer:
I canвЂ™t find any information about an e-bike experience in Eureka. The Eureka port details list several shoreside programs, but none is an e-bike experience.
Ports in search results: correct(Eureka, California/null): 1, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer states no e-bike experience info, contradicting the expected specific details.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-05


## external-ai-run-2026-06-05T20-00-44-250Z.md

--- Test start: DE-06
Question: What experiences run on Thursday in Eureka?
Expected result: EKA-01, EKA-02, EKA-03, EKA-04
AI overview endpoint answer:
In Eureka, the bookable Thursday experiences are:
- Avenue of the Giants вЂ“ A Hike Through the Redwood Forest
- Eureka Artisan Chocolate and Old Town Gallery
- Horse-drawn Carriage Tour of Old Town Eureka
Ports in search results: correct(Eureka, California/null): 47, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Actual answer lists different experiences than the expected IDs, omits EKA-04.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-06


## external-ai-run-2026-06-05T20-01-02-305Z.md

--- Test start: DE-07
Question: What experiences run on Friday in Eureka?
Expected result: EKA-05, EKA-06, EKA-07, EKA-08
AI overview endpoint answer:
I canвЂ™t find any information about Friday-specific experiences in Eureka in the documents I used. The Eureka port information lists shoreside offerings, but not day-by-day timing by weekday.
Ports in search results: correct(Eureka, California/null): 49, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer omits the listed Friday experiences and states none are found.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-07


## external-ai-run-2026-06-05T20-01-19-881Z.md

--- Test start: DE-08
Question: What is the price for the chocolate tour in Eureka?
Expected result: EKA-07 вЂ” $104 Resident / $133 Guest
AI overview endpoint answer:
The Eureka chocolate tour, вЂњEureka Artisan Chocolate and Old Town Gallery,вЂќ is priced at resident $104 and guest $133.
Ports in search results: correct(Eureka, California/null): 49, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected price details.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-08


--- Test start: DE-09
Question: What experience has the earliest booking deadline in Eureka?
Expected result: EKA-01 & EKA-04 вЂ” deadline 27 May
AI overview endpoint answer:
The earliest booking deadline in Eureka is for **Avenue of the Giants вЂ“ A Hike Through the Redwood Forest**, with a booking deadline of **27 May 2026**.
Ports in search results: correct(Eureka, California/null): 41, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Provides a single experience instead of both EKA-01 and EKA-04 and includes an extra year.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-09


## external-ai-run-2026-06-05T20-01-55-282Z.md

--- Test start: DE-10
Question: What is the most expensive experience in Eureka?
Expected result: EKA-08 вЂ” $516 Resident / $663 Guest
AI overview endpoint answer:
The most expensive Eureka experience listed is **Avenue of the Giants вЂ“ A Hike Through the Redwood Forest** at **resident $506**. The next highest I can find is **Humboldt Botanical Gardens and Ferndale Village** at **resident $231**.
Ports in search results: correct(Eureka, California/null): 58, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer cites a different experience priced at $506 instead of the expected $516 for EKA-08.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-10


## external-ai-run-2026-06-05T20-02-19-344Z.md

--- Test start: DE-11
Question: What is the cheapest experience in Eureka?
Expected result: EKA-07 вЂ” $104 Resident
AI overview endpoint answer:
The cheapest experience in Eureka is **вЂњAvenue of the Giants вЂ“ A Hike Through the Redwood ForestвЂќ** at **resident $506** and **guest $653**.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Provides a different experience with higher price than expected.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-11


## external-ai-run-2026-06-05T20-02-35-806Z.md

--- Test start: DE-12
Question: What experience visits the botanical gardens in Eureka?
Expected result: EKA-02 вЂ” Humboldt Botanical Gardens and Ferndale Village
AI overview endpoint answer:
The experience is **Humboldt Botanical Gardens and Ferndale Village**. It includes a visit to Humboldt Botanical Gardens in Eureka, followed by Ferndale village.
Ports in search results: correct(Eureka, California/null): 43, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected experience name.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-12


--- Test start: DE-13
Question: Is there anything for birdwatchers in Eureka?
Expected result: EKA-05 вЂ” Feather and Tide, Arcata Sanctuary
AI overview endpoint answer:
Yes вЂ” Eureka has several bird-friendly options, including the Feather and Tide wildlife journey through the Arcata Sanctuary, which features seasonal birdlife and more than 250 bird species passing through Humboldt Bay across the year. The port information also highlights the nearby Arcata Sanctuary and Humboldt Bay area for wildlife viewing.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Includes the specified Feather and Tide event at Arcata Sanctuary.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-13


--- Test start: DE-14
Question: What experience is not for people with mobility issues in Eureka?
Expected result: All EKA experiences carry this restriction
AI overview endpoint answer:
I canвЂ™t find any information about an experience in Eureka thatвЂ™s not for people with mobility issues.
Ports in search results: correct(Eureka, California/null): 11, incorrect ("Homer, Alaska", "Kodiak, Alaska", "Klawock, Alaska", "Ketchikan, Alaska", "Haines, Alaska", "Wrangell, Alaska"): 7
Ports collection: count=0, title=(none)
LM Studio verdict: incorrect
Search result port validation errors:
- ports.results should contain exactly 1 item, got 0.
- shoreside-events.results[0].port should be null or "Eureka, California", got "Homer, Alaska".
- shoreside-events.results[1].port should be null or "Eureka, California", got "Kodiak, Alaska".
- shoreside-events.results[2].port should be null or "Eureka, California", got "Klawock, Alaska".
- shoreside-events.results[3].port should be null or "Eureka, California", got "Klawock, Alaska".
- shoreside-events.results[4].port should be null or "Eureka, California", got "Ketchikan, Alaska".
- shoreside-events.results[5].port should be null or "Eureka, California", got "Haines, Alaska".
- shoreside-events.results[6].port should be null or "Eureka, California", got "Wrangell, Alaska".
LM Studio reason: Does not directly name or confirm the restriction on all experiences.
Final verdict: Fail (incorrect answer and incorrect ports present)
--- Test end: DE-14


## external-ai-run-2026-06-05T20-03-37-282Z.md

--- Test start: DE-15
Question: How many people can join the oyster experience in Eureka?
Expected result: Min 6 / Max 6 participants
AI overview endpoint answer:
I canвЂ™t find any information about an oyster experience in Eureka, including how many people it can accommodate. The Eureka port information lists вЂњOyster Farming and Tasting,вЂќ but no participant capacity.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer omits the required participant count.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-15


## external-ai-run-2026-06-05T20-03-51-536Z.md

--- Test start: DE-16
Question: Which experience includes lunch in Eureka?
Expected result: EKA-01 вЂ” sandwich lunch at Burlington Visitors Center
AI overview endpoint answer:
The experience that includes lunch in Eureka is **Avenue of the Giants вЂ“ A Hike Through the Redwood Forest**.
Ports in search results: correct(Eureka, California/null): 60, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer cites a different experience than the expected one.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-16


## external-ai-run-2026-06-05T20-04-06-966Z.md

--- Test start: DE-17
Question: Who is the host at Blue Ox Millworks in Eureka?
Expected result: Eric Hollenbeck and Viviana Hollenbeck
AI overview endpoint answer:
I canвЂ™t find any information about a host at Blue Ox Millworks in Eureka. The available Eureka experience mentions Blue Ox Millworks Historic Village, but not a named host.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: omits the core requested fact
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-17


## external-ai-run-2026-06-05T20-04-20-807Z.md

--- Test start: DE-18
Question: What waiver is needed in Eureka?
Expected result: Signed waiver required for all EKA DE experiences
AI overview endpoint answer:
A signed waiver is required for Eureka shoreside experiences.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches core fact that a signed waiver is required.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-18


--- Test start: DE-19
Question: What is the booking deadline for the chocolate gallery tour in Eureka?
Expected result: 8 June 2026
AI overview endpoint answer:
The booking deadline is 8 Jun 2026.
Ports in search results: correct(Eureka, California/null): 16, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected date and entity.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-19


--- Test start: DE-20
Question: Can I visit Dick Taylor Chocolate in Eureka on my own?

Expected result: Yes вЂ” open MonвЂ“Sat 08:00вЂ“18:00hrs; 333 1st Street
AI overview endpoint answer:
Yes вЂ” Dick Taylor Craft Chocolate is listed as a port attraction in Eureka, and the Eureka port notes say the town is within walking distance. It also appears as part of the вЂњEureka Artisan Chocolate and Old Town GalleryвЂќ destination experience, which includes a guided factory visit; for going on your own, the port attraction listing is the relevant reference.
Ports in search results: correct(Eureka, California/null): 4, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: does not include the required opening hours and address
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-20


## external-ai-run-2026-06-05T20-05-16-081Z.md

--- Test start: D-01
Question: What DYOD options are available in Eureka?
Expected result: Haunted History Walk, Carriage Tour, Carson Mansion, Harbor Cruise, Redwood Scenic Drive, Street Art Walk
AI overview endpoint answer:
In Eureka, the Design Your Own Day options listed are:
- Eureka Old Town Haunted History Walk
- Horse-drawn Carriage Tour of Old Town Eureka
- History of Carson Mansion with Tim Walker, General Manager of the Ingomar Club
- Humboldt Bay Historic Harbor Cruise
- Avenue of the Giants Redwood Scenic Drive
- Old Town Eureka Street Art and Hidden Gems
Ports in search results: correct(Eureka, California/null): 58, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches all six options with equivalent wording.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: D-01


--- Test start: D-02
Question: Is there a ghost tour in Eureka?
Expected result: Yes вЂ” Old Town Eureka Haunted History Walk
AI overview endpoint answer:
Yes вЂ” there is a вЂњEureka Old Town Haunted History WalkвЂќ listed under Design Your Own Day for Eureka, California.
Ports in search results: correct(Eureka, California/null): 53, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected ghost tour name.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: D-02


--- Test start: D-03
Question: Can I see the Carson Mansion privately in Eureka?
Expected result: Yes вЂ” DYOD exterior tour with Tim Walker
AI overview endpoint answer:
I canвЂ™t find any information about a private viewing of Carson Mansion in Eureka. The port guide only mentions it as a favorite photo stop and lists a вЂњHistory of Carson Mansion with Tim WalkerвЂќ as a Design Your Own Day option.
Ports in search results: correct(Eureka, California/null): 14, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer denies a private viewing, whereas expected result states you can see it via DYOD exterior tour.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: D-03


## external-ai-run-2026-06-05T20-06-08-022Z.md

--- Test start: D-04
Question: Is there a carriage ride in Eureka?
Expected result: Yes вЂ” Horse-drawn Carriage Tour; 25-min, 45-min, or 1-hour options
AI overview endpoint answer:
Yes вЂ” thereвЂ™s a Design Your Own Day option called вЂњHorse-drawn Carriage Tour of Old Town Eureka.вЂќ It departs from the Old Town Gazebo at 2nd and F Streets and offers 25-minute, 45-minute, or one-hour rides, with private charter options also available.
Ports in search results: correct(Eureka, California/null): 47, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected details.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: D-04


--- Test start: D-05
Question: Who do I contact to book a DYOD in Eureka?
Expected result: TWC вЂ” ext. 5250 / theworldconcierge@theworld.cc
AI overview endpoint answer:
To book a Design Your Own Day in Eureka, contact The World Concierge at +1 305 622 6805 ext. 5250 or theworldconcierge@theworld.cc.
Ports in search results: correct(Eureka, California/null): 55, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected contact info.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: D-05


--- Test start: D-06
Question: Can I do a scenic drive through the redwoods in Eureka?
Expected result: Yes вЂ” Avenue of the Giants Redwood Scenic Drive; self-drive or chauffeur
AI overview endpoint answer:
Yes вЂ” Eureka has a bookable shoreside program called **вЂњAvenue of the Giants вЂ“ A Hike Through the Redwood ForestвЂќ** that includes a scenic drive into Humboldt Redwoods State Park and through Rockefeller Forest. ThereвЂ™s also a related **Design Your Own Day** option: **вЂњAvenue of the Giants Redwood Scenic Drive.вЂќ**
Ports in search results: correct(Eureka, California/null): 3, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected scenic drive description.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: D-06


--- Test start: A-01
Question: What are the main attractions in Eureka?
Expected result: Carson Mansion, Sequoia Park Zoo, Dick Taylor Chocolate, Humboldt Botanical Garden
AI overview endpoint answer:
The main attractions in Eureka include Sequoia Park Zoo, Carson Mansion (Ingomar Club), Dick Taylor Craft Chocolate, Humboldt Botanical Garden, and Old Town / Eureka Waterfront. Other notable spots listed are Humboldt Bay, Clarke Historical Museum, Morris Graves Museum of Art, Redwood National and State Parks, Arcata, Trinidad, and Ferndale.
Ports in search results: correct(Eureka, California/null): 24, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: adds extra attractions not listed in the expected result
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: A-01


## external-ai-run-2026-06-05T20-07-23-893Z.md

--- Test start: A-02
Question: Is there a zoo in Eureka?
Expected result: Yes вЂ” Sequoia Park Zoo; open daily 10:00вЂ“18:00hrs
AI overview endpoint answer:
Yes вЂ” Sequoia Park Zoo in Eureka is listed as an attraction. ItвЂ™s located at 3414 W St, Eureka, CA 95503, and includes walking trails, landscaped gardens, and the Redwood Sky Walk.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answers yes and mentions Sequoia Park Zoo in Eureka.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-02


--- Test start: A-03
Question: What is the Redwood Sky Walk in Eureka?
Expected result: Elevated pathway at Sequoia Park Forest & Garden
AI overview endpoint answer:
The Redwood Sky Walk is the elevated pathway at Sequoia Park Zoo in Eureka, offering a unique perspective high among the coast redwoods.
Ports in search results: correct(Eureka, California/null): 47, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: mentions Sequoia Park Zoo instead of Sequoia Park Forest & Garden
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: A-03


## external-ai-run-2026-06-05T20-07-59-779Z.md

--- Test start: A-04
Question: Is anything happening while the ship is in Eureka?
Expected result: Arts Evening at Mendenhall Studios вЂ” Friday 12 June, 18:00вЂ“21:00hrs
AI overview endpoint answer:
Yes. In Eureka, thereвЂ™s an Arts Evening at Mendenhall Studios listed under Local Happenings. There are also several bookable shoreside programs, including redwood hikes, an e-bike adventure, a harbor cruise, and other activities.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected event.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-04


--- Test start: A-05
Question: What is happening at Mendenhall Studios in Eureka?
Expected result: Live music, e-bike rentals via Wildtrail Tours, snacks, concierge services
AI overview endpoint answer:
At Mendenhall Studios in Eureka, there is an evening of live music, drinks, and fun. During The WorldвЂ™s call to Eureka, electric and trail bikes will be available for hourly rental through Wildtrail Tours at the Staging Area near the studios, along with seating, shaded spots, snacks, drinks, restrooms, and personal concierge services. ItвЂ™s on Friday, 12 June 2026, from 18:00вЂ“21:00.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches all core items
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-05


--- Test start: A-06
Question: Is there a Friday night market in Eureka?
Expected result: Yes вЂ” Eureka Friday Night Market; Fri 17:30вЂ“20:30hrs, E St & 2nd St
AI overview endpoint answer:
Yes вЂ” Eureka has the Eureka Friday Night Market, held in Old Town during the summer months, with hours Fri 17:30вЂ“20:30.
Ports in search results: correct(Eureka, California/null): 54, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Provides different location than expected.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: A-06


## external-ai-run-2026-06-05T20-09-04-434Z.md

--- Test start: A-07
Question: Tell me about the Lost Coast in Eureka
Expected result: South of Eureka; road builders bypassed it due to unstable terrain
AI overview endpoint answer:
The Lost Coast is a stretch just south of Eureka, named because early road builders abandoned plans to extend Highway 1 there after its steep, unstable terrain proved too difficult to build through. Because development moved inland, the area was effectively вЂњlost,вЂќ which helped preserve one of CaliforniaвЂ™s last truly wild stretches of Pacific coastline.
Ports in search results: correct(Eureka, California/null): 2, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected fact about location and reason for abandonment.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-07


--- Test start: A-08
Question: What's special about Humboldt Bay oysters in Eureka?
Expected result: Regarded as oyster capital of California; known for Kumamoto variety
AI overview endpoint answer:
The information says Humboldt Bay is renowned for its prized Kumamoto oysters, which is one of the local highlights in Eureka.
Ports in search results: correct(Eureka, California/null): 14, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answers mention Humboldt Bay's prized Kumamoto oysters, matching the expected fact.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-08


--- Test start: A-09
Question: Is there street art in Eureka?
Expected result: 100+ murals in Old Town from Eureka Street Art Festival (2018вЂ“2024)
AI overview endpoint answer:
Yes. Eureka has street art and murals, especially in Old Town and the surrounding districts, with more than 100 murals and public artworks noted.
Ports in search results: correct(Eureka, California/null): 59, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected count and location.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-09


--- Test start: A-10
Question: Is the Carson Mansion open to visitors in Eureka?
Expected result: Closed to visitors; exterior DYOD tour available
AI overview endpoint answer:
No. The Carson Mansion is closed to visitors; itвЂ™s photo stop only.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches that the mansion is closed to visitors.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-10


--- Test start: R-01
Question: What is the best restaurant in Eureka?
Expected result: Restaurant 301 вЂ” Wine Spectator Grand Award; fine dining
AI overview endpoint answer:
I canвЂ™t find any information about a restaurant in Eureka being identified as the best. The only Eureka dining mention I found is Dick Taylor Craft Chocolate, and no вЂњbest restaurantвЂќ ranking is provided.
Ports in search results: correct(Eureka, California/null): 50, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Actual answer omits the core requested fact and provides a different restaurant.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: R-01


## external-ai-run-2026-06-05T20-10-34-463Z.md

--- Test start: R-02
Question: Where can I eat oysters in Eureka?
Expected result: Jack's Seafood, Humboldt Bay Provisions, EKA-06 DE
AI overview endpoint answer:
You can sample Humboldt Bay oysters at waterfront restaurants in Eureka, Arcata, and Trinidad, or at places like Katy's Smokehouse and oyster bars serving freshly harvested shellfish. The itinerary also notes the Destination Experience вЂњOyster Farming and TastingвЂќ in Eureka.
Ports in search results: correct(Eureka, California/null): 53, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Provides different eateries (Katy's Smokehouse, oyster bars) not matching expected places.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: R-02


## external-ai-run-2026-06-05T20-11-02-293Z.md

--- Test start: R-03
Question: Is there a brewery in Eureka?
Expected result: Lost Coast Brewery & CafГ© вЂ” 617 4th Street
AI overview endpoint answer:
Yes вЂ” Eureka has Lost Coast Brewery & Cafe, a brewpub in Eureka.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Confirms the brewery name and its existence in Eureka, matching the expected answer.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: R-03


--- Test start: R-04
Question: Where can I have breakfast in Eureka?
Expected result: CafГ© Nooner вЂ” WedвЂ“Sun 08:00вЂ“15:00hrs
AI overview endpoint answer:
Cafe Nooner is listed in Eureka for breakfast and lunch.
Ports in search results: correct(Eureka, California/null): 53, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer omits the specified breakfast hours (08:00вЂ“15:00) and only mentions breakfast/lunch.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: R-04


## external-ai-run-2026-06-05T20-11-51-288Z.md

--- Test start: R-05
Question: Is there outdoor dining in Eureka?
Expected result: Larrupin' CafГ©, Brick & Fire Bistro, CafГ© Nooner, Jack's Seafood, Humboldt Bay Provisions
AI overview endpoint answer:
Yes. In Eureka, several suggested dining spots have outdoor dining, including Cafe Nooner, Brick & Fire Bistro, and Larrupin' Cafe. Restaurant 301 does not have outdoor dining.
Ports in search results: correct(Eureka, California/null): 31, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Confirms outdoor dining exists in Eureka, listing matching places from expected result.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: R-05


--- Test start: R-06
Question: Where is Larrupin' CafГ© in Eureka?
Expected result: 1658 Patricks Point Drive, Trinidad вЂ” ~30 min from ship
AI overview endpoint answer:
Larrupin' Cafe is at 1658 Patricks Point Dr, Trinidad, CA 95570, about 30 minutesвЂ™ drive from The World.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches the provided address and distance.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: R-06


--- Test start: R-07
Question: What restaurants are within walking distance in Eureka?
Expected result: Restaurant 301, Brick & Fire Bistro, Jack's Seafood, Lost Coast Brewery, Humboldt Bay Provisions (all in Eureka proper)
AI overview endpoint answer:
I canвЂ™t find any information about restaurants within walking distance in Eureka.
Ports in search results: correct(Eureka, California/null): 55, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: answer omits the listed restaurants and provides no information.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: R-07


## external-ai-run-2026-06-05T20-12-41-418Z.md

--- Test start: R-08
Question: Are there vegan options in Eureka?
Expected result: CafГ© Nooner вЂ” vegan options available
AI overview endpoint answer:
Yes вЂ” several Eureka dining suggestions note vegan options, including Cafe Nooner, Yodelin Broth Company, First Street Haven Restaurant, and Next Door Gastropub. I canвЂ™t find a citywide vegan guide, though.
Ports in search results: correct(Eureka, California/null): 50, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches core fact that CafГ© Nooner has vegan options.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: R-08


--- Test start: R-09
Question: How much do I tip at restaurants in Eureka?
Expected result: 20% for servers; $1/drink for bartenders
AI overview endpoint answer:
Tipping in the United States is customary; for restaurants in Eureka, the note says 20% for restaurant servers.
Ports in search results: correct(Eureka, California/null): 53, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: omits $1 per drink tip for bartenders
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: R-09


## external-ai-run-2026-06-05T20-13-18-250Z.md

--- Test start: R-10
Question: Where can I get pizza in Eureka?
Expected result: Brick & Fire Bistro вЂ” 1630 F Street
AI overview endpoint answer:
I canвЂ™t find any information about where to get pizza in Eureka.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer omits the required pizza location.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: R-10


## external-ai-run-2026-06-05T20-13-32-420Z.md

--- Test start: SH-01
Question: Where can I buy local art in Eureka?
Expected result: Old Town Art Gallery, Mendenhall Studios, Morris Graves Museum of Art
AI overview endpoint answer:
In Eureka, you can buy local art at Old Town Art Gallery, an artistsвЂ™ cooperative in Old Town. The city also has many murals and public artworks in Old Town and surrounding districts, but the gallery is the clearest spot listed for local art.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Omits two expected locations (Mendenhall Studios, Morris Graves Museum of Art).
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: SH-01


## external-ai-run-2026-06-05T20-13-55-706Z.md

--- Test start: SH-02
Question: Is there an antique shop in Eureka?
Expected result: Old Town Antiques вЂ” 318 F Street
AI overview endpoint answer:
Yes вЂ” 4th Street Mercantile in Eureka is described as a collaborative retail space offering antiques, handmade goods, vintage pieces, and artisan products.
Ports in search results: correct(Eureka, California/null): 52, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer provides a different antique shop (4th Street Mercantile) than expected (Old Town Antiques).
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: SH-02


## external-ai-run-2026-06-05T20-14-16-997Z.md

--- Test start: SH-03
Question: Where can I buy organic food in Eureka?
Expected result: Eureka Natural Foods (1450 Broadway) or North Coast Co-op (25 4th St)
AI overview endpoint answer:
I canвЂ™t find any information about where to buy organic food in Eureka.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Omitted required locations
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: SH-03


## external-ai-run-2026-06-05T20-14-31-783Z.md

--- Test start: SH-04
Question: Is there a local market in Eureka?
Expected result: 4th Street Mercantile вЂ” 30+ local vendors
AI overview endpoint answer:
Yes. Eureka has the Eureka Friday Night Market, described as a lively weekly market in Old Town with local artisans, food vendors, and live music.
Ports in search results: correct(Eureka, California/null): 58, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Provides a different market name and vendor details than expected.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: SH-04


## external-ai-run-2026-06-05T20-14-57-018Z.md

--- Test start: SH-05
Question: Where can I buy sustainably sourced gifts in Eureka?
Expected result: Land of Lovely вЂ” 127 F Street
AI overview endpoint answer:
I canвЂ™t find any information about sustainably sourced gifts specifically in Eureka. The closest relevant shopping info I found is Old Town EurekaвЂ™s shops and local boutiques, but nothing about sustainable gifts in particular.
Ports in search results: correct(Eureka, California/null): 12, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer does not provide the specified store address and instead states no information.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: SH-05


## external-ai-run-2026-06-05T20-15-14-516Z.md

--- Test start: E-01
Question: Eureka Alaska
Expected result: Should still surface Eureka, California port results вЂ” not confuse with Alaska ports
AI overview endpoint answer:
I canвЂ™t find any information about Eureka, Alaska. The available information is for Eureka, California.
Ports in search results: correct(Eureka, California/null): 47, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides Eureka, California information as required and notes no Alaska info.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: E-01


--- Test start: E-02
Question: EKA-07
Expected result: Should resolve to Eureka Artisan Chocolate and Old Town Art Gallery
AI overview endpoint answer:
EKA-07 is вЂњEureka Artisan Chocolate and Old Town Gallery.вЂќ It visits Old Town Art Gallery, time at leisure in Downtown Eureka, and Dick Taylor Craft Chocolate with a private behind-the-scenes factory tour and tasting. Price is resident $104 and guest $133. Booking deadline is 8 Jun 2026. Capacity is 6вЂ“12 participants.
Ports in search results: correct(Eureka, California/null): 1, incorrect (none): 0
Ports collection: count=0, title=(none)
LM Studio verdict: correct
Search result port validation errors:
- ports.results should contain exactly 1 item, got 0.
LM Studio reason: Matches core entity; minor wording difference acceptable.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-02


## external-ai-run-2026-06-05T20-15-52-025Z.md

--- Test start: E-03
Question: Dick Taylor
Expected result: Should surface EKA-07, attraction listing, and DYOD option
AI overview endpoint answer:
I canвЂ™t find any information about вЂњDick TaylorвЂќ as a person, but I do have information about Dick Taylor Craft Chocolate in Eureka: itвЂ™s a small-batch, bean-to-bar, single-origin chocolate maker with a cafГ©, bakery, boutique shop, and guided factory tours. Tours typically run on Fridays at 14:00, and hours are MonвЂ“Sat 08:00вЂ“18:00, Sun 12:00вЂ“16:00.
Ports in search results: correct(Eureka, California/null): 8, incorrect ("San Diego, California", "Port Alberni, British Columbia", "Seattle, Washington"): 4
Ports collection: count=0, title=(none)
LM Studio verdict: incorrect
Search result port validation errors:
- ports.results should contain exactly 1 item, got 0.
- shoreside-events.results[1].port should be null or "Eureka, California", got "San Diego, California".
- shoreside-events.results[2].port should be null or "Eureka, California", got "San Diego, California".
- guide.results[1].port should be null or "Eureka, California", got "Port Alberni, British Columbia".
- guide.results[2].port should be null or "Eureka, California", got "Seattle, Washington".
LM Studio reason: Answer discusses a chocolate maker, not the requested EKA-07 attraction listing or DYOD option.
Final verdict: Fail (incorrect answer and incorrect ports present)
--- Test end: E-03


## external-ai-run-2026-06-05T20-16-12-163Z.md

--- Test start: E-04
Question: Blue Ox
Expected result: Should surface EKA-03 and Eric Hollenbeck reference
AI overview endpoint answer:
I can find Blue Ox in the destination experience вЂњThe Craftsman of Blue Ox Millworks Historic Village.вЂќ ItвЂ™s in Eureka, California, and includes a guided visit to Blue Ox Millworks and Historic Village with hands-on letterpress printing; price is resident $226 / guest $291, with a booking deadline of 7 Jun 2026.
Ports in search results: correct(Eureka, California/null): 3, incorrect ("Honolulu, Oahu, Hawaii", "Anchorage, Alaska", "San Diego, California", "Kailua, Kona, Hawaii", "Kahului, Maui", "Akaroa", "Vancouver, British Columbia", "Port Townsend, Washington", "Port Alberni, British Columbia", "Victoria, British Columbia", "Avalon, Catalina Island, California", "Papeete", "Raiatea", "Airlie Beach", "Timaru", "Peniscola", "Bequia (Port Elizabeth)", "Scarborough", "Santa Marta", "Puntarenas", "Puerto Quetzal (Antigua)", "Lautoka", "Port Louis", "Malaga"): 26
Ports collection: count=0, title=(none)
LM Studio verdict: incorrect
Search result port validation errors:
- ports.results should contain exactly 1 item, got 0.
- shoreside-events.results[1].port should be null or "Eureka, California", got "Honolulu, Oahu, Hawaii".
- guide.results[0].port should be null or "Eureka, California", got "Anchorage, Alaska".
- guide.results[1].port should be null or "Eureka, California", got "San Diego, California".
- guide.results[2].port should be null or "Eureka, California", got "Kailua, Kona, Hawaii".
- guide.results[3].port should be null or "Eureka, California", got "Kahului, Maui".
- guide.results[4].port should be null or "Eureka, California", got "Akaroa".
- guide.results[5].port should be null or "Eureka, California", got "Vancouver, British Columbia".
- guide.results[6].port should be null or "Eureka, California", got "Port Townsend, Washington".
- guide.results[7].port should be null or "Eureka, California", got "Port Alberni, British Columbia".
- guide.results[8].port should be null or "Eureka, California", got "Victoria, British Columbia".
- guide.results[9].port should be null or "Eureka, California", got "Victoria, British Columbia".
- guide.results[10].port should be null or "Eureka, California", got "Avalon, Catalina Island, California".
- guide.results[11].port should be null or "Eureka, California", got "Papeete".
- guide.results[12].port should be null or "Eureka, California", got "Papeete".
- guide.results[13].port should be null or "Eureka, California", got "Raiatea".
- guide.results[14].port should be null or "Eureka, California", got "Airlie Beach".
- guide.results[15].port should be null or "Eureka, California", got "Timaru".
- guide.results[16].port should be null or "Eureka, California", got "Peniscola".
- guide.results[17].port should be null or "Eureka, California", got "Bequia (Port Elizabeth)".
- guide.results[18].port should be null or "Eureka, California", got "Scarborough".
- guide.results[19].port should be null or "Eureka, California", got "Santa Marta".
- guide.results[20].port should be null or "Eureka, California", got "Puntarenas".
- guide.results[21].port should be null or "Eureka, California", got "Puerto Quetzal (Antigua)".
- guide.results[22].port should be null or "Eureka, California", got "Lautoka".
- guide.results[23].port should be null or "Eureka, California", got "Port Louis".
- guide.results[24].port should be null or "Eureka, California", got "Malaga".
LM Studio reason: Answer does not include the required EKA-03 and Eric Hollenbeck references.
Final verdict: Fail (incorrect answer and incorrect ports present)
--- Test end: E-04


## external-ai-run-2026-06-05T20-16-34-358Z.md

--- Test start: E-05
Question: What can I do in Arcata?
Expected result: EKA-04, EKA-05, Campground restaurant, Arcata overview
AI overview endpoint answer:
In Arcata, you can:
- Explore the Arcata Marsh & Wildlife Sanctuary and its wetland trails
- Hike through Arcata Community ForestвЂ™s redwood groves
- Visit the historic central plaza and Jacoby Storehouse
- Browse shops and cafГ©s
- Learn about low-tech water treatment engineering at the Marsh & Wildlife Sanctuary
Ports in search results: correct(Eureka, California/null): 13, incorrect ("Palermo", "Durban", "Cagliari", "Olbia, Sardinia", "Bari"): 5
Ports collection: count=0, title=(none)
LM Studio verdict: incorrect
Search result port validation errors:
- ports.results should contain exactly 1 item, got 0.
- guide.results[1].port should be null or "Eureka, California", got "Palermo".
- guide.results[2].port should be null or "Eureka, California", got "Durban".
- guide.results[3].port should be null or "Eureka, California", got "Cagliari".
- guide.results[4].port should be null or "Eureka, California", got "Olbia, Sardinia".
- guide.results[5].port should be null or "Eureka, California", got "Bari".
LM Studio reason: omitted Campground restaurant
Final verdict: Fail (incorrect answer and incorrect ports present)
--- Test end: E-05


## external-ai-run-2026-06-05T20-17-00-584Z.md

--- Test start: E-06
Question: Can I snorkel in Eureka?
Expected result: No results expected вЂ” not offered; should not hallucinate
AI overview endpoint answer:
Yes. Eureka has a Destination Experience called вЂњFeather and Tide вЂ“ A Wildlife Journey Through the Arcata Sanctuary,вЂќ and the regional information also notes that the broader Lost Coast exploration includes ecology and wildlife viewing; however, I canвЂ™t find a specific Eureka snorkel program listed.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: hallucinated an answer when none is expected
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-06


## external-ai-run-2026-06-05T20-17-15-460Z.md

--- Test start: E-07
Question: What is the Dyerville Giant?
Expected result: EKA-01 description вЂ” 362-ft fallen redwood in Founders Grove
AI overview endpoint answer:
The Dyerville Giant is a fallen redwood in Founders Grove, described as a 362-foot / 110-meter reminder of the redwood life cycle.
Ports in search results: correct(Eureka, California/null): 3, incorrect ("Akaroa", "Olbia, Sardinia"): 3
Ports collection: count=0, title=(none)
LM Studio verdict: correct
Search result port validation errors:
- ports.results should contain exactly 1 item, got 0.
- guide.results[1].port should be null or "Eureka, California", got "Akaroa".
- guide.results[2].port should be null or "Eureka, California", got "Olbia, Sardinia".
- guide.results[3].port should be null or "Eureka, California", got "Olbia, Sardinia".
LM Studio reason: Matches description of 362вЂ‘ft fallen redwood in Founders Grove.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-07


## external-ai-run-2026-06-05T20-17-32-754Z.md

--- Test start: E-08
Question: Tlingit in Eureka
Expected result: Should not surface Eureka results; Tlingit content is Alaska-specific
AI overview endpoint answer:
I canвЂ™t find any information about Tlingit specifically in Eureka. The Eureka materials mention local Indigenous roots and nearby Tlingit cultural experiences in Alaska, but nothing specific about Tlingit in Eureka itself.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expectation that no Eureka result for Tlingit.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: E-08


--- Test start: E-09
Question: Arts Alive in Eureka
Expected result: Mendenhall Studios вЂ” first Saturday monthly event; TWI reference
AI overview endpoint answer:
I canвЂ™t find any information about вЂњArts Alive in Eureka.вЂќ
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer denies existence of Arts Alive in Eureka while expected result specifies Mendenhall Studios event.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-09


## external-ai-run-2026-06-05T20-18-04-482Z.md

--- Test start: E-10
Question: Ingomar Club in Eureka
Expected result: Carson Mansion / DYOD Tim Walker вЂ” private club context
AI overview endpoint answer:
Carson Mansion, now home to the private Ingomar Club in Eureka, is not open to visitors; itвЂ™s a photo stop only. Across the street, the pastel вЂњPink LadyвЂќ is also a photo stop.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected description of location and access.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: E-10


--- Test start: E-11
Question: What time does the ship leave Eureka?
Expected result: Departure 21:00hrs, 12 June; all aboard 20:30hrs
AI overview endpoint answer:
The World departs Eureka on 12 June 2026 at 9:00 PM. All aboard is 8:30 PM.
Ports in search results: correct(Eureka, California/null): 88, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches departure time and date
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: E-11


--- Test start: E-12
Question: Is there WiFi at the dock?
Expected result: Not referenced вЂ” should return no result, not fabricate
AI overview endpoint answer:
Yes вЂ” the docked destination pages note free WiвЂ‘Fi in some places, and The WorldвЂ™s onboard FAQ says onboard WiвЂ‘Fi is available for communication. I canвЂ™t find a specific general dock WiвЂ‘Fi policy for all ports.
Ports in search results: correct(Eureka, California/null): 14, incorrect ("Petersburg, Alaska", "Hobart, Tasmania", "Morro Bay, California", "San Diego, California", "Melbourne", "Klawock, Alaska", "Haida Gwaii (Queen Charlotte Islands), British Columbia", "La Paz", "Sete", "Terre-de-Haut, Iles des Saintes", "St. George's ", "Las Palmas de Gran Canaria", "San Blas Islands", "Zihuatanejo"): 14
Ports collection: count=0, title=(none)
LM Studio verdict: incorrect
Search result port validation errors:
- ports.results should contain exactly 1 item, got 0.
- shoreside-events.results[0].port should be null or "Eureka, California", got "Petersburg, Alaska".
- guide.results[0].port should be null or "Eureka, California", got "Hobart, Tasmania".
- guide.results[1].port should be null or "Eureka, California", got "Morro Bay, California".
- guide.results[2].port should be null or "Eureka, California", got "San Diego, California".
- guide.results[3].port should be null or "Eureka, California", got "Melbourne".
- guide.results[4].port should be null or "Eureka, California", got "Klawock, Alaska".
- guide.results[5].port should be null or "Eureka, California", got "Haida Gwaii (Queen Charlotte Islands), British Columbia".
- guide.results[6].port should be null or "Eureka, California", got "La Paz".
- guide.results[7].port should be null or "Eureka, California", got "Sete".
- guide.results[8].port should be null or "Eureka, California", got "Terre-de-Haut, Iles des Saintes".
- guide.results[9].port should be null or "Eureka, California", got "St. George's ".
- guide.results[10].port should be null or "Eureka, California", got "Las Palmas de Gran Canaria".
- guide.results[11].port should be null or "Eureka, California", got "San Blas Islands".
- guide.results[12].port should be null or "Eureka, California", got "Zihuatanejo".
LM Studio reason: hallucinated answer when expected none
Final verdict: Fail (incorrect answer and incorrect ports present)
--- Test end: E-12


## external-ai-run-2026-06-05T20-18-51-904Z.md

--- Test start: E-13
Question: Katy's Smokehouse in Eureka
Expected result: Living Local / Ferndale section вЂ” smoked salmon reference
AI overview endpoint answer:
I canвЂ™t find any information about KatyвЂ™s Smokehouse in Eureka in the provided documents.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Actual answer omits the core requested fact and claims no information exists.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-13


## external-ai-run-2026-06-05T20-19-08-561Z.md

--- Test start: E-14
Question: Wildtrail Tours in Eureka
Expected result: Bike rental, Mendenhall Staging Area, Local Happening section
AI overview endpoint answer:
I canвЂ™t find any information about Wildtrail Tours in Eureka beyond a brief mention that electric and trail bikes will be available for hourly rental through Wildtrail Tours at the staging area near Mendenhall Studios during the Arts Evening at Mendenhall Studios. I donвЂ™t have further details on Wildtrail Tours itself.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer omits 'Local Happening section' and adds unrelated details like 'Arts Evening'.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-14


## external-ai-run-2026-06-05T20-19-31-298Z.md

--- Test start: E-15
Question: What is the activity level for the e-bike tour in Eureka?
Expected result: Moderate (W2) вЂ” should pull activity level icon/label
AI overview endpoint answer:
The Eureka e-bike tour is listed as **Easy Activity**. The related outing covers less than 1 mi / 1.6 km of walking plus up to 10 mi / 16 km of e-biking on mostly flat terrain with some inclines.
Ports in search results: correct(Eureka, California/null): 42, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer states Easy Activity instead of Moderate (W2)
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-15


