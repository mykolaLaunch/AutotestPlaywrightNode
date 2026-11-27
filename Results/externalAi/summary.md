# External AI Results Summary

Generated from 34 result files in Results/externalAi.

---

## external-ai-run-2026-06-11T18-26-49-136Z.md

--- Test start: L-01
Question: When does the ship arrive in Eureka?
Expected result: 11 June, 09:00hrs
AI overview endpoint answer:
The ship arrives in **Eureka on 11 Jun 2026 at 9:00 AM**.
Ports in search results: correct(Eureka, California/null): 58, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides same date and time as expected.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: L-01


--- Test start: L-02
Question: What time is all aboard in Eureka?
Expected result: 20:30hrs, Friday 12 June
AI overview endpoint answer:
**Eureka all aboard time**

- **All aboard:** **20:30hrs on 12 Jun 2026**  
  - This is **30 minutes before departure**.
Ports in search results: correct(Eureka, California/null): 78, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the correct time (20:30hrs) and date (12 June); extra year is minor.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: L-02


--- Test start: L-03
Question: Where is the ship docked in Eureka?
Expected result: Schneider Dock, 990 W. Waterfront Drive
AI overview endpoint answer:
The World is docked at **Schneider Dock, 990 W. Waterfront Drive, Eureka, CA 95501**.
Ports in search results: correct(Eureka, California/null): 67, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the dock location as expected.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: L-03


--- Test start: L-04
Question: How far is the dock from town in Eureka?
Expected result: Within walking distance
AI overview endpoint answer:
The berth is **Schneider Dock, 990 W. Waterfront Drive, Eureka, CA 95501**, and the document says **town is within walking distance**. I can’t find a specific distance from the dock to town.
Ports in search results: correct(Eureka, California/null): 50, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer states town is within walking distance, matching the expected result.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: L-04


--- Test start: L-05
Question: What is the emergency number in Eureka?
Expected result: +1 954 538 4388 ext. 5000
AI overview endpoint answer:
I can’t find a Eureka-specific emergency number in the provided documents. The ship-wide emergency numbers listed are:

- **Onboard emergency:** 112
- **Medical emergency:** 4222 to speak to the doctor or nurse
- **Ship’s emergency number:** +1 954 538 4388 ext. 5000

If you meant an emergency contact for arriving in Eureka specifically, I don’t see one listed.
Ports in search results: correct(Eureka, California/null): 61, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: matches expected emergency number
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: L-05


--- Test start: L-06
Question: What port comes after Eureka?
Expected result: Astoria, Oregon — 14–15 June 2026
AI overview endpoint answer:
**Next port after Eureka:** Astoria, Oregon, on **14 Jun 2026**.
Search result port validation: skipped for this test case.
LM Studio verdict: correct
LM Studio reason: Matches main fact of Astoria, Oregon on 14 Jun 2026.
Final verdict: Pass (correct answer; port validation skipped)
--- Test end: L-06


--- Test start: L-07
Question: Has The World been to Eureka before?
Expected result: Last visited July 2012
AI overview endpoint answer:
I can’t find any information here about whether The World has been to Eureka on a prior voyage. The documents provided show the current call at Eureka and some itinerary references, but not a historical record of previous visits.
Search result port validation: skipped for this test case.
LM Studio verdict: incorrect
LM Studio reason: does not give the last visit date July 2012
Final verdict: Fail (incorrect answer; port validation skipped)
--- Test end: L-07

---

## external-ai-run-2026-06-11T18-28-38-306Z.md

--- Test start: L-08
Question: What currency is used in Eureka?
Expected result: U.S. Dollar (USD)
AI overview endpoint answer:
In **Eureka, California**, the currency used is **U.S. Dollar (USD)**.
Ports in search results: correct(Eureka, California/null): 51, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected currency
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: L-08


--- Test start: T-01
Question: How do I get to the airport from the ship in Eureka?
Expected result: Arcata-Eureka Airport (ACV); taxi only; ~$80
AI overview endpoint answer:
I can find **one airport-related option** in the Eureka port information, plus the distances to it:

## Airports from the ship in Eureka
- **Eureka Municipal Airport (033)** — **7 km to city center, 3 km to pier**
- **Arcata-Eureka Airport (ACV)** — **16 km to city center, 17 km to pier**

## Getting there
The documents **do not provide a specific shuttle, transfer, taxi, or transportation instruction** from the ship to either airport. The only location detail given for the ship is:

- **Berth:** Schneider Dock, 990 W. Waterfront Drive, Eureka, CA 95501

So, based on the available information, I can only confirm the airports and how far they are from the pier; I can’t find exact directions or a dedicated transfer service.
Ports in search results: correct(Eureka, California/null): 62, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: does not give the requested taxi-only ~$80 direction from the ship
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: T-01

---

## external-ai-run-2026-06-11T18-29-10-260Z.md

--- Test start: T-02
Question: Is there an airport near Eureka?
Expected result: ACV, 15 mi / 24 km away
AI overview endpoint answer:
Yes. The Eureka port information lists two nearby airports:

- **Arcata-Eureka Airport (ACV)** — 16 km to the city center and 17 km to the pier
- **Eureka Municipal Airport (033)** — 7 km to the city center and 3 km to the pier
Ports in search results: correct(Eureka, California/null): 47, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Confirms Arcata-Eureka Airport (ACV) is nearby, matching the expected location and approximate distance.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-02


--- Test start: T-03
Question: Can I book a black car in Eureka?
Expected result: Not available locally; must be sourced from Bay Area
AI overview endpoint answer:
I can’t find any information about booking a **black car** in Eureka.

What I do find for Eureka is a **Design Your Own Day** transfer/service note saying that **gratuities for Design Your Own Day services and transfers are not included but appreciated**, and that **The World Concierge** can help arrange private arrangements and airport transfers. But I do not see any Eureka entry specifically offering a black car service or how to book one.

If you want, I can help check the Eureka port information for any **private car**, **transfer**, or **concierge** details that are listed.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answers that black cars are not available in Eureka and must be sourced from the Bay Area.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-03


--- Test start: T-04
Question: What does a DYOD vehicle cost in Eureka?
Expected result: SUV/Driver (8hrs): $1,625
AI overview endpoint answer:
I can’t find any information about a **DYOD vehicle cost** in Eureka in the provided documents. The Eureka current-port note mentions that **Design Your Own Day services and transfers are not included but appreciated**, and the port guidance says to contact **The World Concierge** for DYOD booking, but it does **not** give a vehicle price for Eureka.
Ports in search results: correct(Eureka, California/null): 56, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: omits requested price
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: T-04

---

## external-ai-run-2026-06-11T18-30-06-083Z.md

--- Test start: T-05
Question: Is there a shuttle in Eureka?
Expected result: Yes — shuttle in operation; location TBD closer to arrival
AI overview endpoint answer:
Yes — for **Eureka on 12 June**, the port note lists **no shuttle service**. The ship is docked within walking distance of town, and the only shore transport information provided is the berth location at **Schneider Dock, 990 W. Waterfront Drive, Eureka, CA 95501**.  

If you meant the **current-day onboard schedule** rather than shore transport, I can also check what’s operating in Eureka today.
Ports in search results: correct(Eureka, California/null): 52, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: answer states no shuttle service whereas expected result says shuttle is in operation
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: T-05

---

## external-ai-run-2026-06-11T18-30-25-355Z.md

--- Test start: T-06
Question: Can I use Uber in Eureka?
Expected result: Uber and Lyft available; availability inconsistent
AI overview endpoint answer:
Yes — **Uber is listed as an available rideshare option in Eureka**. In the Hawaii transfer Q&A, the ship notes that in “certain ports with better pricing” rideshare apps such as **Uber** and **Lyft** may be shown in the mobile application, and that The World Concierge can help research these options.

**Important note for Eureka:** the documents I have do **not** specifically confirm Uber availability in Eureka itself, only that rideshare apps may be available in some ports and can be checked in the app. I can’t find a Eureka-specific Uber statement.
Ports in search results: correct(Eureka, California/null): 56, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: omits Lyft
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: T-06

---

## external-ai-run-2026-06-11T18-30-51-760Z.md

--- Test start: T-07
Question: Is there a taxi I can call in Eureka?
Expected result: City Cab: +1 707 442 4551 / Cab Louie: +1 707 599 3391
AI overview endpoint answer:
I can’t find any information in the provided documents about a specific taxi company or taxi phone number to call in Eureka.

What I *do* have for Eureka is:
- **Taxi drivers’ customary gratuity:** 15–20%
- **Airport / pier distances** and the **berth location** if you need to arrange transport yourself:
  - **Berth:** Schneider Dock, 990 W. Waterfront Drive, Eureka, CA 95501
  - **Arcata-Eureka Airport (ACV):** 16 km to city center, 17 km to pier
  - **Eureka Municipal Airport (033):** 7 km to city center, 3 km to pier

If you want, I can also check whether there are any **ship transfer** or **destination experience** options for getting around Eureka.
Ports in search results: correct(Eureka, California/null): 51, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: omits the requested taxi phone numbers
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: T-07

---

## external-ai-run-2026-06-11T18-31-15-232Z.md

--- Test start: T-08
Question: Where can I rent a car in Eureka?
Expected result: Enterprise (530 B St) or Hertz (110 5th St)
AI overview endpoint answer:
I can’t find any information about car-rental locations in Eureka in the provided documents.
Ports in search results: correct(Eureka, California/null): 60, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: answer omits the expected rental locations
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: T-08

---

## external-ai-run-2026-06-11T18-31-28-396Z.md

--- Test start: T-09
Question: How far from Eureka is Arcata ?
Expected result: ~15 minutes by car
AI overview endpoint answer:
Arcata is a **Beyond the Port** destination listed for Eureka, but I can’t find an exact distance from Eureka to Arcata in the provided documents. The guide entry only says it is **located in Arcata, CA 95521, USA** and describes it as being home to Humboldt University campus, the Arcata Marsh & Wild Sanctuary, and Arcata Community Forest.

If you want, I can also list the Eureka options that are specifically in or near Arcata.
Ports in search results: correct(Eureka, California/null): 7, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: does not provide the distance or travel time asked for
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: T-09

---

## external-ai-run-2026-06-11T18-31-43-110Z.md

--- Test start: T-10
Question: How far is Ferndale from Eureka?
Expected result: ~30 minutes / 21 mi / 34 km
AI overview endpoint answer:
Ferndale is **21 mi / 34 km from Eureka**.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the distance in miles and kilometers as expected.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-10


--- Test start: T-11
Question: Can I get a bike in Eureka?
Expected result: Yes — e-bikes and trail bikes via Wildtrail Tours near Mendenhall Studios
AI overview endpoint answer:
Yes — **electric and trail bikes** will be available in Eureka during the call.

- **Where:** Staging Area near **Mendenhall Studios**
- **When:** **Friday, 12 June 2026, 18:00–21:00hrs**
- **How:** Available through **Wildtrail Tours**
- **Context:** This is part of **Arts Evening at Mendenhall Studios**

I don’t find any other Eureka bike-rental information in the provided documents.
Ports in search results: correct(Eureka, California/null): 50, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer confirms e-bikes and trail bikes available via Wildtrail Tours near Mendenhall Studios, matching the main expected fact.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: T-11


--- Test start: T-12
Question: Guest supplement for airport transfers in Eureka?
Expected result: 30% supplement applies
AI overview endpoint answer:
I can’t find any information about a **guest supplement for airport transfers in Eureka** in the provided documents.

The Eureka port note does list the two nearby airports and says that **gratuities for Design Your Own Day services and transfers are not included but appreciated**, but it does **not** give any airport transfer pricing or guest supplement amount for Eureka.
Ports in search results: correct(Eureka, California/null): 50, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: answer omits the 30% supplement fact
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: T-12

---

## external-ai-run-2026-06-11T18-32-30-490Z.md

--- Test start: T-13
Question: Where should I fly in or out of for Eureka?
Expected result: San Francisco recommended for better connectivity
AI overview endpoint answer:
For **Eureka**, the document lists these airports:

- **Arcata-Eureka Airport (ACV)** — **16 km** to the city center, **17 km** to the pier
- **Eureka Municipal Airport (033)** — **7 km** to the city center, **3 km** to the pier

If you’re choosing the more convenient airport for the port, **Eureka Municipal Airport** is closer to the pier.
Ports in search results: correct(Eureka, California/null): 51, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer lists local Eureka airports instead of recommending San Francisco for better connectivity.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: T-13

---

## external-ai-run-2026-06-11T18-32-49-719Z.md

--- Test start: DE-01
Question: What experiences are available in Eureka?
Expected result: EKA-01 through EKA-08 listed
AI overview endpoint answer:
## Experiences available in Eureka

### Destination Experiences
1. **EKA-01 Avenue of the Giants – A Hike Through the Redwood Forest**
   - **Runs:** Thu 11 Jun, 11:00–16:00
   - **Price:** resident $506 / guest $653
   - **Booking deadline:** 27 May 2026
   - **Capacity:** 7–11 participants
   - **Activity level:** Easy Activity

2. **EKA-02 Humboldt Botanical Gardens and Ferndale Village**
   - **Runs:** Thu 11 Jun, 13:00–17:30
   - **Price:** resident $231 / guest $296
   - **Booking deadline:** 7 Jun 2026
   - **Capacity:** 6–12 participants
   - **Activity level:** Easy Activity

3. **EKA-03 The Craftsman of Blue Ox Millworks Historic Village**
   - **Runs:** Thu 11 Jun, 13:00–17:00
   - **Price:** resident $226 / guest $291
   - **Booking deadline:** 7 Jun 2026
   - **Capacity:** 6–12 participants
   - **Activity level:** Easy Activity

4. **EKA-04 The Emerald Canopy – A Hike Through Arcata's Redwood Forest**
   - **Runs:** Thu 11 Jun, 13:00–15:30
   - **Price:** resident $246 / guest $317
   - **Booking deadline:** 27 May 2026
   - **Capacity:** 4–11 participants
   - **Activity level:** Easy Activity

5. **EKA-05 Feather and Tide – A Wildlife Journey Through the Arcata Sanctuary**
   - **Runs:** Fri 12 Jun, 10:00–12:20
   - **Price:** resident $246 / guest $317
   - **Booking deadline:** 28 May 2026
   - **Capacity:** 4–12 participants
   - **Activity level:** Easy Activity

6. **EKA-06 Oyster Farming and Tasting**
   - **Runs:** Fri 12 Jun, 10:00–14:00
   - **Price:** resident $161 / guest $207
   - **Booking deadline:** 28 May 2026
   - **Capacity:** 6 participants
   - **Activity level:** Easy Activity

7. **EKA-07 Eureka Artisan Chocolate and Old Town Gallery**
   - **Runs:** Fri 12 Jun, 10:00–14:00
   - **Price:** resident $104 / guest $133
   - **Booking deadline:** 8 Jun 2026
   - **Capacity:** 6–12 participants
   - **Activity level:** Little Activity

8. **EKA-08 The Redwood National and State Parks E-bike Adventure**
   - **Runs:** Fri 12 Jun, 13:30–18:30
   - **Price:** resident $516 / guest $663
   - **Booking deadline:** 28 May 2026
   - **Capacity:** 7–12 participants
   - **Activity level:** Easy Activity

### Fitness Outing
9. **EKA-FNS-01 Afternoon Waterfront Stroll**
   - **Runs:** Fri 12 Jun, 15:30–17:00
   - **Price:** guest $20
   - **Booking deadline:** 11 Jun 2026
   - **Capacity:** 1–101 participants
   - **Activity level:** Easy Activity

### Living Local
- **Humboldt Bay’s Oyster Industry**
- **Self-Guided Walks in Eureka**

### Local Happenings
- **Arts Evening at Mendenhall Studios**
  - **When:** Fri 12 June 2026, 18:00–21:00hrs

### Design Your Own Day options
- **Eureka Old Town Haunted History Walk**
- **Horse-drawn Carriage Tour of Old Town Eureka**
- **History of Carson Mansion with Tim Walker, General Manager of the Ingomar Club**
- **Humboldt Bay Historic Harbor Cruise**
- **Avenue of the Giants Redwood Scenic Drive**
- **Old Town Eureka Street Art and Hidden Gems**

If you’d like, I can also list the **shopping, dining, and port attractions** in Eureka.
Ports in search results: correct(Eureka, California/null): 60, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: The answer includes the eight experiences EKA-01 to EKA-08 as requested, matching the expected result.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-01


--- Test start: DE-02
Question: Is there a hiking experience in Eureka?
Expected result: EKA-01 (Avenue of the Giants), EKA-04 (Emerald Canopy)
AI overview endpoint answer:
Yes — I can find **one bookable hiking-related shoreside program** in Eureka:

- **EKA-01 Avenue of the Giants – A Hike Through the Redwood Forest**
  - **Price:** Resident **$506** / Guest **$653**
  - **Booking deadline:** **27 May**
  - **Activity level:** Not stated in the Eureka note you provided
  - **Notes:** This is a redwood forest hike in the Eureka port area.

I also see a few **port attractions / local options** in Eureka that are hiking-related or could be used for self-guided walking, but they are not bookable shoreside programs:
- **Redwood National and State Parks**
- **Avenue of the Giants Redwood Scenic Drive**
- **Self-Guided Walks in Eureka**
Ports in search results: correct(Eureka, California/null): 47, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer omits the second expected hiking experience (EKA-04 Emerald Canopy) and focuses only on one bookable program.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-02

---

## external-ai-run-2026-06-11T18-34-12-491Z.md

--- Test start: DE-03
Question: I want to see redwoods in Eureka
Expected result: EKA-01, EKA-04, EKA-08 all relevant
AI overview endpoint answer:
## Redwood options in Eureka

Here are the Eureka experiences in the documents that let you see redwoods:

1. **EKA-01 — Avenue of the Giants – A Hike Through the Redwood Forest**
   - **Type:** Destination Experience
   - **When:** Thu 11 Jun, **11:00–16:00**
   - **Price:** Resident **$506** / Guest **$653**
   - **Booking deadline:** **27 May 2026**
   - **Activity level:** **Easy**
   - **What it includes:** Walks in **Humboldt Redwoods State Park**, including **Founders Grove** and **Rockefeller Forest**; lunch at the visitor center and museum; guided interpretation throughout.
   - **Good to know:** Up to **2.2 mi / 3.5 km walking**; up to a **50 ft / 15.2 m incline**; sturdy closed-toe shoes recommended; not for those with mobility issues.

2. **EKA-08 — The Redwood National and State Parks E-bike Adventure**
   - **Type:** Destination Experience
   - **When:** Fri 12 Jun, **13:30–18:30**
   - **Price:** Resident **$516** / Guest **$663**
   - **Booking deadline:** **28 May 2026**
   - **Activity level:** **Easy**
   - **What it includes:** Guided **e-bike route** through **Redwood National and State Parks**, covering **10 mi / 16 km** with views of redwoods, Prairie Creek, and possible wildlife sightings.
   - **Good to know:** Less than **1 mi / 1.6 km walking**; helmets provided and mandatory; not for those with mobility issues.

3. **Redwood Sky Walk at Sequoia Park Zoo**
   - **Type:** Main attraction listed in the guide
   - **Location:** **3414 W St, Eureka, CA 95503**
   - **Hours:** Daily **10:00–18:00** (last entry **17:30**)
   - **What it offers:** An elevated pathway high among the trees for a close look at coast redwoods.

4. **Redwood National and State Parks**
   - **Type:** Guide entry / beyond the port
   - **What it offers:** Forests, beaches, and grasslands on California’s northern coast; includes **Jedediah Smith**, **Prairie Creek**, **Elk Prairie**, and scenic drives like the **Avenue of the Giants** and **Newton B. Drury Scenic Parkway**.

5. **Avenue of the Giants Redwood Scenic Drive**
   - **Type:** Design Your Own Day
   - **What it offers:** Self-drive or chauffeur-driven trip south into **Humboldt Redwoods State Park** along the Avenue of the Giants, with time for short walks among ancient trees.
   - **Booking note:** Contact The World Concierge; advanced booking notice is usually required.

If you want, I can also narrow this down to the **best low-walking option**, the **best full-day option**, or the **best budget option**.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer provides experiences to see redwoods in Eureka, including the relevant EKA-01 and EKA-08.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-03


--- Test start: DE-04
Question: What's the oyster experience in Eureka?
Expected result: EKA-06 — Oyster Farming and Tasting, 12 June, 10:00–14:00hrs
AI overview endpoint answer:
## Oyster experience in Eureka

The oyster-related experience in Eureka is:

- **EKA-06 — Oyster Farming and Tasting**
  - **Type:** Destination Experience
  - **Price:** resident **$161** / guest **$207**
  - **Runs:** **Fri 12 Jun, 10:00–14:00**
  - **Booking deadline:** **28 May 2026**
  - **Capacity:** **6 participants**
  - **Activity level:** **Easy Activity**
  - **Outline:** Cruise Humboldt Bay to active oyster aquaculture sites, then return ashore to **Humboldt Bay Provisions** for a guided oyster shucking introduction and a tasting of **one dozen oysters per person** in cold and hot preparations.
  - **Good to know:** about **less than 1 mi / 1.6 km walking**; signed waiver required; no restroom during boat ride; ponchos provided if needed; weather/sea conditions may affect operation.

There’s also a general local information entry:

- **Humboldt Bay’s Oyster Industry**
  - Notes that Humboldt Bay is widely regarded as the **“oyster capital of California,”** producing **more than half of the state’s oysters**, including **Kumamoto** oysters.
  - Mentions the oyster industry’s ecological and economic importance and says the **EKA-06** destination experience is available.
Ports in search results: correct(Eureka, California/null): 48, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer includes the expected event name, date and time.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-04


--- Test start: DE-05
Question: Tell me about the e-bike experience in Eureka
Expected result: EKA-08 — 13:30–18:30hrs; 10 mi route; $516 Resident
AI overview endpoint answer:
## E-bike experience in Eureka

The Eureka-specific e-bike shore experience listed is:

### **EKA-08 The Redwood National and State Parks E-bike Adventure**
- **Category:** Destination Experience
- **Port:** Eureka, California
- **Code:** **EKA-08**
- **Runs:** **Fri 12 Jun, 13:30–18:30**
- **Price:** **Resident $516 / Guest $663**
- **Booking deadline:** **28 May 2026**
- **Capacity:** **7–12 participants**
- **Activity level:** **Easy Activity**

**What it includes / route**
- Cycle beneath towering redwoods in **Redwood National and State Parks**
- **One-hour drive from the pier**
- Guided **10 mi / 16 km** e-bike route linking coastal terrain with the dense groves of **Prairie Creek**
- See the **Big Tree** and possibly **Roosevelt elk** and native birdlife
- **Light snack and bottled water provided**

**Key good-to-know details**
- Less than **1 mi / 1.6 km walking** with up to **10 mi / 16 km** of e-biking
- Uses a **Rad Rover unisex off-road e-bike**
- Riders should be comfortable on **gravel roads, packed dirt, and vehicle roadways**
- Some inclines; **maximum 150 ft / 45 m elevation total**
- **Helmets are provided and mandatory**
- **Walking sticks cannot be used**
- Recommended: **layered long-sleeved active wear, long pants, closed-toe shoes, insect repellent, binoculars, sun protection**
- **Not for those with mobility issues**
- Wildlife sightings are **likely but not guaranteed**
- The itinerary may run longer than planned

### Related onboard e-bike note
There is also an onboard announcement saying **six new e-bikes are available exclusively for Resident use**:
- **Requested via Reception**
- **Minimum 2 hours’ notice** in port
- **24 hours’ notice** when tendering
- **Signed waiver** required
- **Brief orientation with the Fitness Team** required before use
Ports in search results: correct(Eureka, California/null): 1, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer provides the expected e-bike experience details (EKA-08, time 13:30–18:30, 10 mi route, $516 resident price).
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-05


--- Test start: DE-06
Question: What experiences run on Thursday in Eureka?
Expected result: EKA-01, EKA-02, EKA-03, EKA-04
AI overview endpoint answer:
## Eureka experiences running on Thursday

From the Eureka shoreside programs and port attractions provided, the Thursday options I can find are:

### Bookable shoreside programs
- **EKA-01 Avenue of the Giants – A Hike Through the Redwood Forest**
  - **Price:** $506 / $653
  - **Booking deadline:** 27 May
- **EKA-04 The Emerald Canopy – A Hike Through Arcata's Redwood Forest**
  - **Price:** $246 / $317
  - **Booking deadline:** 27 May
- **EKA-06 Oyster Farming and Tasting**
  - **Price:** $161 / $207
  - **Booking deadline:** 28 May
- **EKA-05 Feather and Tide – A Wildlife Journey Through the Arcata Sanctuary**
  - **Price:** $246 / $317
  - **Booking deadline:** 28 May
- **EKA-08 The Redwood National and State Parks E-bike Adventure**
  - **Price:** $516 / $663
  - **Booking deadline:** 28 May
- **EKA-FNS-01 Afternoon Waterfront Stroll**
  - **Price:** $20
  - **Booking deadline:** 11 Jun

### Design Your Own Day
- **Humboldt Bay Historic Harbor Cruise**
- **Avenue of the Giants Redwood Scenic Drive**
- **Old Town Eureka Street Art and Hidden Gems**
- **Eureka Old Town Haunted History Walk**
- **Horse-drawn Carriage Tour of Old Town Eureka**
- **History of Carson Mansion with Tim Walker, General Manager of the Ingomar Club**

### Living Local / Local Happenings
- **Humboldt Bay’s Oyster Industry**
- **Self-Guided Walks in Eureka**
- **Arts Evening at Mendenhall Studios**

If you want, I can also separate these into **available on Thursday only** versus **available anytime during the Eureka call** based on the dates shown.
Ports in search results: correct(Eureka, California/null): 47, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: not-run
LM Studio reason: LM Studio response did not contain usable completion content (model=nvidia/nemotron-3-nano-4b, finishReason=length, choicesCount=1). Raw response: {
  "id": "chatcmpl-ut37bhtj16alzx2f65oe4",
  "object": "chat.completion",
  "created": 1781202968,
  "model": "nvidia/nemotron-3-nano-4b",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "",
        "reasoning_content": "We need to evaluate if actual answer answers question: \"What experiences run on Thursday in Eureka?\" Expected result list: EKA-01, EKA-02, EKA-03, EKA-04.\n\nActual answer lists many experiences with dates. It includes EKA-01 (Thursday), EKA-04 (Thursday). Also mentions EKA-06 Oyster Farming and Tasting (booking deadline 28 May) but not necessarily Thursday? The question asks \"What experiences run on Thursday in Eureka?\" So we need experiences that are available on Thursday. The answer includes many experiences with booking deadlines, but does it specify which run on Thursday? It says \"From the Eureka shoreside programs and port attractions provided, the Thursday options I can find are:\" then lists severa
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-06

---

## external-ai-run-2026-06-11T18-36-34-162Z.md

--- Test start: DE-07
Question: What experiences run on Friday in Eureka?
Expected result: EKA-05, EKA-06, EKA-07, EKA-08
AI overview endpoint answer:
## Friday experiences in Eureka

Here are the Eureka experiences and events specifically scheduled for **Friday, 12 June 2026**:

1. **Arts Evening at Mendenhall Studios**  
   - **Time:** 18:00–21:00hrs  
   - **Category:** Local Happenings  
   - **What it is:** An evening of live music, drinks, and fun.  
   - **Extras on site:** Electric and trail bikes available for hourly rental through Wildtrail Tours at the Staging Area near the studios; also seating, shaded spots, snacks, drinks, restrooms, and personal concierge services.

2. **Eureka Friday Night Market**  
   - **Time:** Fri 17:30–20:30hrs  
   - **Location:** E Street & 2nd St, Eureka, CA 95501, USA  
   - **What it is:** A weekly summer market with local artisans, food vendors, and live music.

### Bookable shoreside program in Eureka on Friday
3. **EKA-FNS-01 Afternoon Waterfront Stroll**  
   - **Price:** $20  
   - **Booking deadline:** 11 Jun  
   - **Category:** Shoreside program  
   - **Note:** Listed as a bookable shoreside program for Eureka.

If you'd like, I can also list the **other Eureka shoreside programs** available overall during this port call.
Ports in search results: correct(Eureka, California/null): 49, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer lists different experiences and does not include the expected experience IDs.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-07

---

## external-ai-run-2026-06-11T18-36-56-319Z.md

--- Test start: DE-08
Question: What is the price for the chocolate tour in Eureka?
Expected result: EKA-07 — $104 Resident / $133 Guest
AI overview endpoint answer:
The chocolate tour in Eureka is **Dick Taylor Craft Chocolate** as part of **Eureka Artisan Chocolate and Old Town Gallery (EKA-07)**.

- **Price:** **Resident $104 / Guest $133**
- **When:** **Fri 12 Jun, 10:00–14:00**
- **Booking deadline:** **8 Jun 2026**
Ports in search results: correct(Eureka, California/null): 49, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides correct resident and guest prices.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-08


--- Test start: DE-09
Question: What experience has the earliest booking deadline in Eureka?
Expected result: EKA-01 & EKA-04 — deadline 27 May
AI overview endpoint answer:
The **earliest booking deadline** I can find for Eureka is **27 May 2026**. Three Eureka experiences share that deadline:

1. **EKA-01 — Avenue of the Giants – A Hike Through the Redwood Forest**
   - **Runs:** Thu 11 Jun, 11:00–16:00
   - **Price:** resident $506, guest $653
   - **Booking deadline:** **27 May 2026**

2. **EKA-04 — The Emerald Canopy – A Hike Through Arcata's Redwood Forest**
   - **Runs:** Thu 11 Jun, 13:00–15:30
   - **Price:** resident $246, guest $317
   - **Booking deadline:** **27 May 2026**

3. **EKA-01 — note:** that same deadline is the earliest among the Eureka listings provided; the other booking deadlines are later in June.

If you want, I can also list all Eureka experiences sorted by booking deadline.
Ports in search results: correct(Eureka, California/null): 41, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the earliest booking deadline of 27 May for EKA-01 and EKA-04 as expected.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-09


--- Test start: DE-10
Question: What is the most expensive experience in Eureka?
Expected result: EKA-08 — $516 Resident / $663 Guest
AI overview endpoint answer:
## Eureka’s most expensive bookable experience

The most expensive experience listed for **Eureka** is:

- **EKA-08 — The Redwood National and State Parks E-bike Adventure**
  - **Price:** resident **$516**, guest **$663**
  - **Booking deadline:** **28 May**
  - **Port:** Eureka, California

For comparison, the other Eureka bookable shoreside programs listed are all lower-priced than this one.
Ports in search results: correct(Eureka, California/null): 58, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the most expensive experience with correct name and prices.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-10


--- Test start: DE-11
Question: What is the cheapest experience in Eureka?
Expected result: EKA-07 — $104 Resident
AI overview endpoint answer:
## Cheapest experience in Eureka

The **cheapest bookable shoreside program** I can find for Eureka is:

1. **EKA-FNS-01 — Afternoon Waterfront Stroll**
   - **Price:** **$20**
   - **Booking deadline:** **11 Jun**
   - **Category:** Shoreside offering

For comparison, all other Eureka bookable programs listed are priced higher than $20.
Ports in search results: correct(Eureka, California/null): 47, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Provides a different cheaper program ($20) than expected ($104), omitting the requested experience.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-11

---

## external-ai-run-2026-06-11T18-38-03-439Z.md

--- Test start: DE-12
Question: What experience visits the botanical gardens in Eureka?
Expected result: EKA-02 — Humboldt Botanical Gardens and Ferndale Village
AI overview endpoint answer:
## Eureka botanical-garden experience

The experience that visits the botanical gardens in Eureka is:

- **EKA-02 — Humboldt Botanical Gardens and Ferndale Village**
  - **Type:** Destination Experience
  - **When:** Thu **11 Jun**, **13:00–17:30**
  - **Price:** Resident **$231** / Guest **$296**
  - **Booking deadline:** **7 Jun 2026**
  - **Capacity:** **6–12 participants**
  - **Activity level:** **Easy**
  - **Includes:** A visit to **Humboldt Botanical Gardens** plus time in **Ferndale** to see its Victorian architecture and walk Main Street
  - **Good to know:** Up to **2 mi / 3.2 km** of walking with some steps; comfortable shoes, light jacket, sun protection, and insect repellent recommended; not for those with mobility issues

The botanical garden itself is also listed as a main attraction:

- **Humboldt Botanical Garden**
  - **Location:** 7707 Tompkins Hill Rd, Eureka, CA 95503, USA
  - **Hours:** Daily **10:00–17:00hrs**
  - **Rating:** **4.6/5** from **431 reviews**
Ports in search results: correct(Eureka, California/null): 43, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the expected experience name and matches main location.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-12


--- Test start: DE-13
Question: Is there anything for birdwatchers in Eureka?
Expected result: EKA-05 — Feather and Tide, Arcata Sanctuary
AI overview endpoint answer:
Yes — there are a couple of Eureka options that would especially suit birdwatchers:

- **EKA-05 Feather and Tide – A Wildlife Journey Through the Arcata Sanctuary**
  - **Port:** Eureka, California
  - **Category:** Destination Experience
  - **Runs:** Fri 12 Jun, **10:00-12:20**
  - **Price:** resident **$246**; guest **$317**
  - **Booking deadline:** **28 May 2026**
  - **Capacity:** **4-12 participants**
  - **Activity level:** Easy Activity
  - **Why it fits birdwatchers:** Arcata Bay’s coastal marshes are home to **more than 250 bird species** across the year; summer sightings can include ducks, terns, cormorants, pelicans, egrets, herons, and migratory songbirds.
  - **Included:** binoculars, experienced guides, light snack, bottled water

- **Humboldt Bay’s Oyster Industry**
  - **Port:** Eureka, California
  - **Category:** Living Local
  - **Birding relevance:** This entry is about oysters, but it also notes that **Humboldt Bay** is a rich estuary and points to a broader **Lost Coast exploration** context. It does not specifically list birdwatching, so it’s more of a general local-interest item than a birding-focused one.

If you’d like, I can also list the **other Eureka nature outings** that aren’t strictly birdwatching but would still appeal to wildlife lovers.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the expected EKA-05 Feather and Tide entry with all relevant details.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-13


--- Test start: DE-14
Question: What experience is not for people with mobility issues in Eureka?
Expected result: All EKA experiences carry this restriction
AI overview endpoint answer:
In Eureka, the following **destination experiences** are explicitly noted as **not for those with mobility issues**:

1. **Avenue of the Giants – A Hike Through the Redwood Forest**  
   - **Code:** EKA-01  
   - **Runs:** Thu 11 Jun, 11:00-16:00  
   - **Price:** resident $506 / guest $653  
   - **Booking deadline:** 27 May 2026  
   - **Note:** “Not for those with mobility issues.”

2. **The Redwood National and State Parks E-bike Adventure**  
   - **Code:** EKA-08  
   - **Runs:** Fri 12 Jun, 13:30-18:30  
   - **Price:** resident $516 / guest $663  
   - **Booking deadline:** 28 May 2026  
   - **Note:** “Not for those with mobility issues.”

3. **Oyster Farming and Tasting**  
   - **Code:** EKA-06  
   - **Runs:** Fri 12 Jun, 10:00-14:00  
   - **Price:** resident $161 / guest $207  
   - **Booking deadline:** 28 May 2026  
   - **Note:** “Not for those with neck / back issues or mobility issues.”

4. **Feather and Tide – A Wildlife Journey Through the Arcata Sanctuary**  
   - **Code:** EKA-05  
   - **Runs:** Fri 12 Jun, 10:00-12:20  
   - **Price:** resident $246 / guest $317  
   - **Booking deadline:** 28 May 2026  
   - **Note:** “Not for those with mobility issues.”

5. **The Craftsman of Blue Ox Millworks Historic Village**  
   - **Code:** EKA-03  
   - **Runs:** Thu 11 Jun, 13:00-17:00  
   - **Price:** resident $226 / guest $291  
   - **Booking deadline:** 7 Jun 2026  
   - **Note:** “Not for those with mobility issues.”

6. **Humboldt Botanical Gardens and Ferndale Village**  
   - **Code:** EKA-02  
   - **Runs:** Thu 11 Jun, 13:00-17:30  
   - **Price:** resident $231 / guest $296  
   - **Booking deadline:** 7 Jun 2026  
   - **Note:** “Not for those with mobility issues.”
Ports in search results: correct(Eureka, California/null): 11, incorrect ("Homer, Alaska", "Akita", "Kodiak, Alaska", "Klawock, Alaska", "Ketchikan, Alaska", "Haines, Alaska", "Wrangell, Alaska"): 8
Ports collection: count=0, title=(none)
LM Studio verdict: correct
Search result port validation errors:
- ports.results should contain exactly 1 item, got 0.
- shoreside-events.results[0].port should be null or "Eureka, California", got "Homer, Alaska".
- shoreside-events.results[1].port should be null or "Eureka, California", got "Akita".
- shoreside-events.results[2].port should be null or "Eureka, California", got "Kodiak, Alaska".
- shoreside-events.results[3].port should be null or "Eureka, California", got "Klawock, Alaska".
- shoreside-events.results[4].port should be null or "Eureka, California", got "Klawock, Alaska".
- shoreside-events.results[5].port should be null or "Eureka, California", got "Ketchikan, Alaska".
- shoreside-events.results[6].port should be null or "Eureka, California", got "Haines, Alaska".
- shoreside-events.results[7].port should be null or "Eureka, California", got "Wrangell, Alaska".
LM Studio reason: Answer lists experiences marked as not for mobility issues, matching the expected statement that all EKA experiences have this restriction.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: DE-14

---

## external-ai-run-2026-06-11T18-39-02-582Z.md

--- Test start: DE-15
Question: How many people can join the oyster experience in Eureka?
Expected result: Min 6 / Max 6 participants
AI overview endpoint answer:
The **Oyster Farming and Tasting** experience in Eureka has a **capacity of 6 participants**.

**Code:** EKA-06  
**Price:** resident $161 / guest $207  
**When:** Fri 12 Jun, 10:00–14:00  
**Booking deadline:** 28 May 2026
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: states capacity is 6 participants
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-15


--- Test start: DE-16
Question: Which experience includes lunch in Eureka?
Expected result: EKA-01 — sandwich lunch at Burlington Visitors Center
AI overview endpoint answer:
The Eureka experience that explicitly includes **lunch** is:

- **EKA-01 — Avenue of the Giants – A Hike Through the Redwood Forest**
  - **When:** Thu 11 Jun, 11:00–16:00
  - **Price:** Resident $506 / Guest $653
  - **Booking deadline:** 27 May 2026
  - **Includes:** A relaxed **sandwich lunch** at the visitor center and museum

I don’t find lunch mentioned as included for any of the other Eureka shore programs.
Ports in search results: correct(Eureka, California/null): 59, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: includes sandwich lunch at visitor center as expected
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-16


--- Test start: DE-17
Question: Who is the host at Blue Ox Millworks in Eureka?
Expected result: Eric Hollenbeck and Viviana Hollenbeck
AI overview endpoint answer:
The host at Blue Ox Millworks Historic Village in Eureka is **master artisan Eric Hollenbeck**, together with **his wife Viviana Hollenbeck**.

**Source details:**  
- The shore experience is **EKA-03 The Craftsman of Blue Ox Millworks Historic Village** in Eureka. It says the visit is “hosted by master artisan **Eric Hollenbeck and his wife Viviana Hollenbeck**.”  
- **Eric** leads the guided exploration, and **Viviana** leads the hands-on portion.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected hosts
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-17


--- Test start: DE-18
Question: What waiver is needed in Eureka?
Expected result: Signed waiver required for all EKA DE experiences
AI overview endpoint answer:
In **Eureka**, the relevant waiver I can find is:

- **Signed waiver required** — listed under **EKA-06 Oyster Farming and Tasting**.

If you meant a specific activity, that one explicitly says a signed waiver is needed; I don’t see other Eureka entries mentioning a waiver requirement.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer states signed waiver is required in Eureka, matching the expected fact.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-18


--- Test start: DE-19
Question: What is the booking deadline for the chocolate gallery tour in Eureka?
Expected result: 8 June 2026
AI overview endpoint answer:
## Eureka chocolate gallery tour booking deadline

The booking deadline for **Eureka Artisan Chocolate and Old Town Gallery (EKA-07)** is **8 Jun 2026**.

**Details**
- **Runs:** Fri 12 Jun, 10:00–14:00
- **Price:** Resident **$104**, Guest **$133**
- **Capacity:** 6–12 participants
Ports in search results: correct(Eureka, California/null): 16, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: provides the booking deadline of 8 June 2026 as expected
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-19


--- Test start: DE-20
Question: Can I visit Dick Taylor Chocolate in Eureka on my own?

Expected result: Yes — open Mon–Sat 08:00–18:00hrs; 333 1st Street
AI overview endpoint answer:
Yes — **Dick Taylor Craft Chocolate** in Eureka is listed as a main attraction you can visit on your own.

### What the document says
- **Location:** 333 1st St, Eureka, CA 95501, USA
- **What’s there:** small-batch, bean-to-bar, single-origin chocolate; a café/bakery; and a boutique shop
- **Hours:** Mon–Sat **08:00–18:00**, Sun **12:00–16:00**
- **Tours:** guided factory tours typically run **Fridays at 14:00**; booking is recommended
- **Website:** https://dicktaylorchocolate.com/

### If you want to do it as part of a ship program
There is also a bookable **Destination Experience**:
- **Eureka Artisan Chocolate and Old Town Gallery (EKA-07)**
- **Runs:** Fri **12 Jun, 10:00–14:00**
- **Price:** resident **$104**, guest **$133**
- **Booking deadline:** **8 Jun 2026**
Ports in search results: correct(Eureka, California/null): 4, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer confirms you can visit on your own; minor omission of hours and address is acceptable.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: DE-20


--- Test start: D-01
Question: What DYOD options are available in Eureka?
Expected result: Haunted History Walk, Carriage Tour, Carson Mansion, Harbor Cruise, Redwood Scenic Drive, Street Art Walk
AI overview endpoint answer:
## DYOD options in Eureka

I can find these **Design Your Own Day** options listed for **Eureka, California**:

1. **Eureka Old Town Haunted History Walk**
2. **Horse-drawn Carriage Tour of Old Town Eureka**
3. **History of Carson Mansion with Tim Walker, General Manager of the Ingomar Club**
4. **Humboldt Bay Historic Harbor Cruise**
5. **Avenue of the Giants Redwood Scenic Drive**
6. **Old Town Eureka Street Art and Hidden Gems**

I don’t have any pricing, timings, or booking details for these DYOD options in the documents provided.
Ports in search results: correct(Eureka, California/null): 58, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: All DYOD options listed match the expected result.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: D-01


--- Test start: D-02
Question: Is there a ghost tour in Eureka?
Expected result: Yes — Old Town Eureka Haunted History Walk
AI overview endpoint answer:
I can’t find any information about a **ghost tour in Eureka**.

The only related item I found is:

- **Eureka Old Town Haunted History Walk** — listed under **Design Your Own Day** for Eureka, but the document doesn’t provide any schedule, price, or booking details for it.

If you’d like, I can also list all the Eureka **Design Your Own Day** options or all **bookable shoreside programs** in Eureka.
Ports in search results: correct(Eureka, California/null): 53, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer states no information found about a ghost tour, omitting the expected confirmation.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: D-02

---

## external-ai-run-2026-06-11T18-41-17-833Z.md

--- Test start: D-03
Question: Can I see the Carson Mansion privately in Eureka?
Expected result: Yes — DYOD exterior tour with Tim Walker
AI overview endpoint answer:
No — I can’t find any information showing that the **Carson Mansion** is available for private visits in Eureka.

What the documents say:
- It is the **private Ingomar Club** and **not open to visitors**.
- The guide entry describes it as a **photo stop only**.
- The Design Your Own Day option with Tim Walker is a **30-minute exterior visit** on the **front walk**; it notes that the mansion’s interior is carefully protected and **visits inside are rarely permitted** except when sponsored by a member.

**Relevant details**
- **Carson Mansion (Ingomar Club)**: 143 M St, Eureka, CA 95501, USA
- **Status**: Closed to visitors; photo stop only
- **Private interior access**: Rarely permitted, except when sponsored by a member
Ports in search results: correct(Eureka, California/null): 14, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: answer states the mansion is not available for private visits, contradicting expected result that it is accessible via DYOD exterior tour with Tim Walker
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: D-03

---

## external-ai-run-2026-06-11T18-41-38-338Z.md

--- Test start: D-04
Question: Is there a carriage ride in Eureka?
Expected result: Yes — Horse-drawn Carriage Tour; 25-min, 45-min, or 1-hour options
AI overview endpoint answer:
Yes — there is a **horse-drawn carriage ride in Old Town Eureka**.

### Design Your Own Day option
- **Horse-drawn Carriage Tour of Old Town Eureka**
  - **Depart:** Old Town Gazebo at 2nd and F Streets
  - **Experience:** Ride through Eureka’s historic waterfront district with views of ornate Victorian storefronts and preserved commercial buildings
  - **Ride lengths:** **25 minutes, 45 minutes, or 1 hour**
  - **Private charter:** Also available
  - **Booking:** Contact The World Concierge at **+1 305 622 6805 ext. 5250** or **theworldconcierge@theworld.cc**
  - **Note:** Advanced booking notice is usually required
Ports in search results: correct(Eureka, California/null): 47, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answers confirm a horse-drawn carriage ride in Old Town Eureka with the same durations as expected.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: D-04


--- Test start: D-05
Question: Who do I contact to book a DYOD in Eureka?
Expected result: TWC — ext. 5250 / theworldconcierge@theworld.cc
AI overview endpoint answer:
To book a **Design Your Own Day (DYOD)** in Eureka, contact **The World Concierge**:

- **Phone:** +1 305 622 6805 ext. 5250
- **Email:** theworldconcierge@theworld.cc

The note says that, in most instances, **advanced booking notice will be required**.
Ports in search results: correct(Eureka, California/null): 55, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the correct contact (The World Concierge) with matching phone extension and email as expected.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: D-05


--- Test start: D-06
Question: Can I do a scenic drive through the redwoods in Eureka?
Expected result: Yes — Avenue of the Giants Redwood Scenic Drive; self-drive or chauffeur
AI overview endpoint answer:
Yes — you can do a scenic drive through the redwoods in Eureka.

## Available option
- **EKA-02 Avenue of the Giants Redwood Scenic Drive** — **Design Your Own Day**
  - **What it is:** Available as a **self-drive** or **chauffeur-driven arrangement**
  - **Route:** Depart south into **Humboldt Redwoods State Park** along the **Avenue of the Giants**
  - **Highlights:** Towering coast redwoods, quiet river flats, historic roadside stops
  - **Stop:** Midday pause in **Myers Flat** at the **Shrine Drive Thru Tree**; you may drive through the carved trunk of a redwood or over a fallen log
  - **Return:** Back to **Humboldt Bay by late afternoon**
  - **Booking/contact:** Contact **The World Concierge** at **+1 305 622 6805 ext. 5250** or **theworldconcierge@theworld.cc**
  - **Note:** In most instances, **advanced booking notice will be required**

## Also related
- **EKA-01 Avenue of the Giants – A Hike Through the Redwood Forest** is a bookable destination experience, but it is a **guided hike**, not a drive.
- The current-port note also lists **Avenue of the Giants – A Hike Through the Redwood Forest** as a shoreside program, but that is likewise a hiking experience rather than a scenic drive.
Ports in search results: correct(Eureka, California/null): 2, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer confirms scenic drive is possible, matching expected result.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: D-06


--- Test start: A-01
Question: What are the main attractions in Eureka?
Expected result: Carson Mansion, Sequoia Park Zoo, Dick Taylor Chocolate, Humboldt Botanical Garden
AI overview endpoint answer:
## Main attractions in Eureka

From the Eureka port guide and related entries, the main attractions listed are:

- **Sequoia Park Zoo**
- **Carson Mansion (Ingomar Club)** — notable Victorian landmark and photo stop
- **Dick Taylor Craft Chocolate**
- **Humboldt Botanical Garden**
- **Humboldt Bay**
- **Old Town**
- **Eureka Waterfront**
- **Clarke Historical Museum**
- **Humboldt Bay Maritime Museum**
- **Morris Graves Museum of Art**
- **Old Town Art Gallery**
- **Eureka Natural Foods**
- **North Coast Co-op - Eureka**
- **4th Street Mercantile**
- **Land Of Lovely**
- **Old Town Antiques**
- **Eureka Friday Night Market**
- **Lost Coast Brewery & Cafe**
- **Larrupin' Cafe**
- **Brick & Fire Bistro**
- **Cafe Nooner**
- **Campground**
- **Restaurant 301**
- **Redwood National and State Parks**
- **Arcata**
- **Trinidad**
- **Ferndale**

### Notable themes called out in the port description
- **Ancient redwood forests** and the **Redwood National and State Parks**
- The scenic **Avenue of the Giants**
- **Rugged coastline near Trinidad**
- Eureka’s **Victorian architecture**, especially the **Carson Mansion**
- The city’s **arts scene**
- **Humboldt Bay oysters**

If you want, I can also group these into categories like **nature, history, shopping, dining, and nearby towns**.
Ports in search results: correct(Eureka, California/null): 24, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: includes all expected attractions
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-01


--- Test start: A-02
Question: Is there a zoo in Eureka?
Expected result: Yes — Sequoia Park Zoo; open daily 10:00–18:00hrs
AI overview endpoint answer:
Yes — **Sequoia Park Zoo** is listed as a Eureka attraction.

- **Location:** 3414 W St, Eureka, CA 95503, USA
- **What it is:** California’s oldest zoo, set in a redwood park with walking trails and landscaped gardens
- **Highlight:** The **Redwood Sky Walk**, an elevated pathway among the trees
- **Hours:** Daily **10:00–18:00** (last entry **17:30**)
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answers the question confirming Sequoia Park Zoo is in Eureka and its hours are 10:00–18:00.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-02


--- Test start: A-03
Question: What is the Redwood Sky Walk in Eureka?
Expected result: Elevated pathway at Sequoia Park Forest & Garden
AI overview endpoint answer:
The **Redwood Sky Walk** is an elevated pathway at **Sequoia Park Zoo** in Eureka, offering a unique perspective from high among the coast redwoods.

- **Location:** 3414 W St, Eureka, CA 95503, USA
- **What it is:** A walkway high in the trees for viewing the redwood canopy
- **Part of:** Sequoia Park Zoo, which also has walking trails and landscaped gardens
- **Hours:** Daily **10:00–18:00** (last entry **17:30**)
Ports in search results: correct(Eureka, California/null): 47, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Location given is Sequoia Park Zoo, not Sequoia Park Forest & Garden
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: A-03

---

## external-ai-run-2026-06-11T18-43-27-253Z.md

--- Test start: A-04
Question: Is anything happening while the ship is in Eureka?
Expected result: Arts Evening at Mendenhall Studios — Friday 12 June, 18:00–21:00hrs
AI overview endpoint answer:
Yes — there is at least one listed event happening while the ship is in Eureka:

## Onboard event
- **Dr. Carolyn Harris: “The California Gold Rush”**  
  - **Shown:** in real time on **“Colosseo Live” TV Channel 10**
  - **Also available:** recorded on the Ship’s VOD system and on **Navigator > The World Videos page** after 24 hours

## Shoreside / in-port activities in Eureka
### Local happening
- **Arts Evening at Mendenhall Studios**
  - **When:** **Friday, 12 June 2026, 18:00–21:00hrs**
  - **Notes:** live music, drinks, and fun; bikes available for hourly rental through Wildtrail Tours at the staging area near the studios, with seating, shade, snacks, drinks, restrooms, and concierge services

### Bookable shoreside programs
- **EKA-01 Avenue of the Giants – A Hike Through the Redwood Forest**
  - **When:** **Thu 11 Jun, 11:00–16:00**
  - **Price:** resident **$506** / guest **$653**
  - **Deadline:** **27 May 2026**

- **EKA-03 The Craftsman of Blue Ox Millworks Historic Village**
  - **Price:** resident **$226** / guest **$291**
  - **Deadline:** **7 Jun**

- **EKA-04 The Emerald Canopy – A Hike Through Arcata's Redwood Forest**
  - **Price:** resident **$246** / guest **$317**
  - **Deadline:** **27 May 2026**

- **EKA-02 Humboldt Botanical Gardens and Ferndale Village**
  - **Price:** resident **$231** / guest **$296**
  - **Deadline:** **7 Jun**

- **EKA-06 Oyster Farming and Tasting**
  - **Price:** resident **$161** / guest **$207**
  - **Deadline:** **28 May 2026**

- **EKA-07 Eureka Artisan Chocolate and Old Town Gallery**
  - **When:** **Fri 12 Jun, 10:00–14:00**
  - **Price:** resident **$104** / guest **$133**
  - **Deadline:** **8 Jun 2026**

- **EKA-05 Feather and Tide – A Wildlife Journey Through the Arcata Sanctuary**
  - **When:** **Fri 12 Jun, 10:00–12:20**
  - **Price:** resident **$246** / guest **$317**
  - **Deadline:** **28 May 2026**

- **EKA-08 The Redwood National and State Parks E-bike Adventure**
  - **When:** **Fri 12 Jun, 13:30–18:30**
  - **Price:** resident **$516** / guest **$663**
  - **Deadline:** **28 May 2026**

- **EKA-FNS-01 Afternoon Waterfront Stroll**
  - **When:** **Fri 12 Jun, 15:30–17:00**
  - **Price:** guest **$20**
  - **Deadline:** **11 Jun 2026**

## Onboard operating hours for 11 June
If you mean what’s open while in Eureka, these are operating on **11 June**:
- **Tides** breakfast **07:30–10:00**; lunch **12:00–14:00**; evening dinner **18:30–21:00**
- **Fredy’s Deli Café** **07:00–19:00**
- **Pool Bar & Grill** **12:00–17:00**
- **The World Spa & Wellness Center** **08:00–19:00**
- **Fredy’s Deli Marketplace** **08:00–19:00**
- **Pool Bar** **08:00–21:00**
- **Lobby Bar** **10:00–22:00**
- **The Cigar Club** **10:00–24:00**
- **Quantum** **12:00–24:00**; **Happy Hour 17:00–19:00** with a Bar Bites Buffet
- **Regatta** **18:00–24:00**
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer includes the Arts Evening at Mendenhall Studios on Friday 12 June, 18:00–21:00hrs.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-04


--- Test start: A-05
Question: What is happening at Mendenhall Studios in Eureka?
Expected result: Live music, e-bike rentals via Wildtrail Tours, snacks, concierge services
AI overview endpoint answer:
**Arts Evening at Mendenhall Studios**

- **What it is:** An evening of **live music, drinks, and fun** for locals and visitors.
- **Date & time:** **Friday, 12 June 2026, 18:00–21:00hrs**
- **Extra note:** During The World’s call to Eureka, **electric and trail bikes** will be available for **hourly rental** through **Wildtrail Tours** at the **Staging Area near the studios**. That area will also have **seating, shaded spots, snacks, drinks, restrooms, and personal concierge services**.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: covers all main points
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-05


--- Test start: A-06
Question: Is there a Friday night market in Eureka?
Expected result: Yes — Eureka Friday Night Market; Fri 17:30–20:30hrs, E St & 2nd St
AI overview endpoint answer:
Yes — there is a **Friday night market in Eureka**.

- **Eureka Friday Night Market**
  - **Location:** E Street & 2nd St, Eureka, CA 95501, USA
  - **When:** **Fri 17:30–20:30**
  - **Notes:** Held in **Old Town** during the summer months; features local artisans, food vendors, and live music.
  - **Rating:** 4.4/5 from 14 reviews
  - **Website:** https://www.fridaynight.market/
Ports in search results: correct(Eureka, California/null): 54, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answers question with correct market details.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-06


--- Test start: A-07
Question: Tell me about the Lost Coast in Eureka
Expected result: South of Eureka; road builders bypassed it due to unstable terrain
AI overview endpoint answer:
## The Lost Coast in Eureka

The **Lost Coast** is described in the Eureka port note as **just south of Eureka**. It earned that name because **early road builders abandoned plans to extend Highway 1** there when the terrain proved **too steep and unstable to build through**.

Because the area was **bypassed as development moved inland**, it was effectively “lost,” which **preserved one of the last truly wild stretches of Pacific coastline**.

If you’d like, I can also point you to the Eureka-related experiences or scenic outings that connect with the Lost Coast area.
Ports in search results: correct(Eureka, California/null): 2, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Matches expected description.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-07


--- Test start: A-08
Question: What's special about Humboldt Bay oysters in Eureka?
Expected result: Regarded as oyster capital of California; known for Kumamoto variety
AI overview endpoint answer:
## Humboldt Bay oysters in Eureka

Humboldt Bay oysters are notable because Humboldt Bay is widely regarded as the **“oyster capital of California”** and produces **more than half of the state’s oysters**, including the **highly prized Kumamoto variety**.

What stands out about them:
- They’re farmed in the bay’s **nutrient-rich tidal waters**
- Growers use methods such as **rack-and-bag cultivation**, where young “seed” oysters are grown in suspended mesh to protect them and shape their shells
- The oysters are considered both **economically and environmentally significant**
  - Oysters naturally **filter seawater**
  - This helps improve **water quality**
  - The industry supports a **multimillion-dollar local economy**

You can also sample them at **waterfront restaurants in Eureka, Arcata, and Trinidad**, or through the **EKA-06 Oyster Farming and Tasting** destination experience.
Ports in search results: correct(Eureka, California/null): 14, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Includes both oyster capital of California and Kumamoto variety as expected.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-08


--- Test start: A-09
Question: Is there street art in Eureka?
Expected result: 100+ murals in Old Town from Eureka Street Art Festival (2018–2024)
AI overview endpoint answer:
Yes — Eureka has street art.

- **Self-Guided Walks in Eureka** says Old Town and surrounding districts have **more than 100 murals and public artworks**, created through the **Eureka Street Art Festival** (which ran annually from **2018 until 2024** and is now on hiatus).
- **Old Town Eureka Street Art and Hidden Gems** describes a guided walk through Old Town Eureka where you can view an **extensive collection of murals and street art**, along with historic landmarks like the **Carson Mansion**.
Ports in search results: correct(Eureka, California/null): 59, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Confirms street art exists, notes over 100 murals from the 2018‑2024 Eureka Street Art Festival.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-09


--- Test start: A-10
Question: Is the Carson Mansion open to visitors in Eureka?
Expected result: Closed to visitors; exterior DYOD tour available
AI overview endpoint answer:
No. The Carson Mansion is **closed to visitors** and is listed as a **photo stop only** in Eureka. It’s located at **143 M St, Eureka, CA 95501, USA**.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Confirms the Carson Mansion is closed to visitors in Eureka.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: A-10


--- Test start: R-01
Question: What is the best restaurant in Eureka?
Expected result: Restaurant 301 — Wine Spectator Grand Award; fine dining
AI overview endpoint answer:
I can’t find any information in the provided documents that identifies a “best restaurant” in Eureka. The Eureka port information lists onboard dining hours and some port attractions, but no Eureka restaurant recommendation or ranking.
Ports in search results: correct(Eureka, California/null): 50, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: answer omits the requested best restaurant detail
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: R-01

---

## external-ai-run-2026-06-11T18-45-44-523Z.md

--- Test start: R-02
Question: Where can I eat oysters in Eureka?
Expected result: Jack's Seafood, Humboldt Bay Provisions, EKA-06 DE
AI overview endpoint answer:
## Oyster options in Eureka

From the information provided, I can find these oyster-related places and experiences in Eureka:

1. **Oyster Farming and Tasting — EKA-06**
   - **Type:** Destination Experience
   - **Price:** Resident **$161** / Guest **$207**
   - **When:** **Fri 12 Jun, 10:00-14:00**
   - **Booking deadline:** **28 May 2026**
   - **Includes:** A boat ride on Humboldt Bay, then a guided oyster shucking introduction and a tasting of **one dozen oysters per person** in both cold and hot preparations.

2. **Humboldt Bay’s Oyster Industry**
   - **Type:** Living Local
   - This entry says you can **sample the region’s sweet, delicate oysters** at **waterfront restaurants in Eureka, Arcata, and Trinidad**, or at **producers and casual spots such as Katy's Smokehouse and oyster bars** serving freshly harvested shellfish.

3. **Humboldt Bay**
   - **Type:** District guide entry
   - Notes that Humboldt Bay is renowned for its **prized Kumamoto oysters**.

If you want, I can also pull together the other Eureka dining options listed in the ship’s programs and operating hours.
Ports in search results: correct(Eureka, California/null): 53, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: omits Jack's Seafood and mentions Katy's Smokehouse instead
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: R-02

---

## external-ai-run-2026-06-11T18-46-12-912Z.md

--- Test start: R-03
Question: Is there a brewery in Eureka?
Expected result: Lost Coast Brewery & Café — 617 4th Street
AI overview endpoint answer:
Yes — **Lost Coast Brewery & Cafe** is listed in Eureka.

- **Type:** American brewpub
- **Address:** 617 4th St, Eureka, CA 95501, USA
- **Features:** Award-winning beer brewery; house beers on tap; brewery tours can be booked online
- **When to go:** Lunch, casual dinner, drinks
- **Hours:** Wed to Sun 11:30–21:00; closed Mon and Tue
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Confirms existence of Lost Coast Brewery & Café at 617 4th Street in Eureka.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: R-03


--- Test start: R-04
Question: Where can I have breakfast in Eureka?
Expected result: Café Nooner — Wed–Sun 08:00–15:00hrs
AI overview endpoint answer:
## Breakfast in Eureka

For **11 June 2026**, the onboard breakfast venue listed is:

- **Tides** — **07:30–10:00hrs**  
  - **Type:** Casual breakfast

I also found a shore dining suggestion in Eureka that serves breakfast:

- **Cafe Nooner**  
  - **Address:** 2910 E St, Eureka, CA 95501, USA  
  - **When to go:** Breakfast, lunch  
  - **Hours:** Wed to Sun **08:00–15:00hrs**; closed Mon and Tue  
  - **Features:** Outdoor dining; vegan options; bar list available; reservations not accepted
Ports in search results: correct(Eureka, California/null): 53, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: captures Café Nooner's location and hours as expected
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: R-04


--- Test start: R-05
Question: Is there outdoor dining in Eureka?
Expected result: Larrupin' Café, Brick & Fire Bistro, Café Nooner, Jack's Seafood, Humboldt Bay Provisions
AI overview endpoint answer:
Yes — there are several outdoor dining options in **Eureka** listed in the documents:

- **Cafe Nooner**  
  - **Location:** 2910 E St, Eureka, CA 95501, USA  
  - **Cuisine:** Mediterranean, New American  
  - **Best for:** Breakfast, lunch  
  - **Features:** **Outdoor dining**, vegan options, bar list available  
  - **Hours:** Wed–Sun 08:00–15:00; closed Mon and Tue

- **Brick & Fire Bistro**  
  - **Location:** 1630 F St, Eureka, CA 95501, USA  
  - **Cuisine:** American, pizza  
  - **Best for:** Dinner  
  - **Features:** **Outdoor dining**, wood-fired oven, casual atmosphere, extensive wine list  
  - **Hours:** Wed–Mon 17:00–20:30; closed Tue

- **Larrupin' Cafe**  
  - **Location:** 1658 Patricks Point Dr, Trinidad, CA 95570, USA  
  - **Note:** Approx. 30 minutes’ drive from The World  
  - **Cuisine:** New American  
  - **Best for:** Dinner  
  - **Features:** **Outdoor dining**, romantic woodland setting, fireplace  
  - **Hours:** Mon–Fri 16:30–20:00; Sat–Sun 16:00–20:00

- **Marina Platform Dining**  
  - Listed in the dining information as available on **select evenings** while the ship remains at anchor  
  - **Availability:** Depends on weather, sea conditions, and local port regulations  
  - **Access:** Managed internally by a rotational booking system

- **Afternoon Waterfront Stroll** is a shoreside program, not dining, but it may complement waterfront time; it is bookable today if you’re looking for an outdoor option ashore.

If you’d like, I can also list the **shipboard dining venues open in Eureka** that have outdoor seating or an outdoor feel.
Ports in search results: correct(Eureka, California/null): 33, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer lists some outdoor dining venues but omits Jack's Seafood and Humboldt Bay Provisions from the expected list.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: R-05

---

## external-ai-run-2026-06-11T18-47-19-192Z.md

--- Test start: R-06
Question: Where is Larrupin' Café in Eureka?
Expected result: 1658 Patricks Point Drive, Trinidad — ~30 min from ship
AI overview endpoint answer:
**Larrupin' Cafe** is listed as a dining suggestion for **Eureka, California** and is located at:

- **1658 Patricks Point Dr, Trinidad, CA 95570, USA**
- About **30 minutes’ drive from The World**
- **Cuisine:** New American
- **When to go:** Dinner
- **Features:** Romantic woodland setting, intimate atmosphere, outdoor dining, fireplace
- **Reservations required**
- **Open:** Mon–Fri **16:30–20:00hrs**; Sat–Sun **16:00–20:00hrs**
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the address and distance as expected.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: R-06


--- Test start: R-07
Question: What restaurants are within walking distance in Eureka?
Expected result: Restaurant 301, Brick & Fire Bistro, Jack's Seafood, Lost Coast Brewery, Humboldt Bay Provisions (all in Eureka proper)
AI overview endpoint answer:
## Eureka restaurants within walking distance

I can only confirm **one restaurant** in the Eureka documents as being within walking distance:

- **Restaurant 301** — listed under **Port attractions** for Eureka.

I can’t find any other restaurants in the provided Eureka materials that are explicitly stated to be within walking distance.
Ports in search results: correct(Eureka, California/null): 55, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Only Restaurant 301 is mentioned, omitting the other four restaurants listed in the expected result.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: R-07

---

## external-ai-run-2026-06-11T18-47-52-352Z.md

--- Test start: R-08
Question: Are there vegan options in Eureka?
Expected result: Café Nooner — vegan options available
AI overview endpoint answer:
Yes. In Eureka, **Cafe Nooner** lists **vegan options** among its features.

- **Cafe Nooner**
  - **Location:** 2910 E St, Eureka, CA 95501, USA
  - **Cuisine:** Mediterranean, New American
  - **When to go:** Breakfast, lunch
  - **Features:** Outdoor dining; **vegan options**; bar list available
  - **Hours:** Wed to Sun 08:00–15:00; closed Mon and Tue
  - **Reservations:** Not accepted
Ports in search results: correct(Eureka, California/null): 50, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Confirms that Cafe Nooner in Eureka has vegan options.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: R-08


--- Test start: R-09
Question: How much do I tip at restaurants in Eureka?
Expected result: 20% for servers; $1/drink for bartenders
AI overview endpoint answer:
In **Eureka**, tipping in restaurants is customary in the United States, and the guidance provided is:

- **Restaurant servers:** **20%**

For reference, the same Eureka note also lists:
- **Bartenders:** **$1 per drink**
- **Taxi drivers:** **15–20%**
Ports in search results: correct(Eureka, California/null): 53, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the correct tipping amounts for servers (20%) and bartenders ($1 per drink) in Eureka.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: R-09


--- Test start: R-10
Question: Where can I get pizza in Eureka?
Expected result: Brick & Fire Bistro — 1630 F Street
AI overview endpoint answer:
Here are the Eureka options I can find that specifically mention pizza:

## Onboard dining on 11–12 June in Eureka
- **Pool Bar & Grill** — **pizza not listed in the operating-hours note**, but it’s one of the open dining venues during both days.
- **Tides / Fredy’s Deli Café / Marina / East & East Terrace** — no pizza-specific details in the Eureka operating-hours notes.

## Shoreside / port information
I **can’t find any Eureka-specific pizza restaurant or shore excursion entry** in the provided documents.

## Nearby / other-port pizza references
The only pizza listings I found are for **other ports**:
- **Tony’s Pizza Napoletana** — San Francisco
- **Sam’s Pizza** — Batemans Bay
- **Chilly’s Pizza & Trattoria** — Port Douglas
- **Parking Pizza** — Barcelona
- **Pepegina’s Pizza** — Loreto
- **Papa’s Pizza** — Klawock, Alaska
- **Original Balkan Grill & Pizza** — Stari Grad
- **Harbor View Bar & Grill** — Dutch Harbor, Alaska

If you want, I can also look for **general dining in Eureka** from the port guide, or **pizza onboard** if you’re asking about ship dining rather than ashore.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Answer states no Eureka-specific pizza restaurant exists, omitting the expected Brick & Fire Bistro location.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: R-10

---

## external-ai-run-2026-06-11T18-48-44-885Z.md

--- Test start: SH-01
Question: Where can I buy local art in Eureka?
Expected result: Old Town Art Gallery, Mendenhall Studios, Morris Graves Museum of Art
AI overview endpoint answer:
Here are the Eureka options I could find for buying local art:

- **Old Town Art Gallery**  
  A long-standing artist cooperative in Old Town, featured in the **EKA-07 Eureka Artisan Chocolate and Old Town Gallery** destination experience. The document describes it as one of the region’s longest-running artist cooperatives, with work spanning **wood sculpture, ceramics, painting, photography, and mixed media**.

- **Morris Graves Museum of Art**  
  Listed among Eureka’s port attractions. The document does not give shopping details, but it is a local art venue worth checking.

- **Land Of Lovely**  
  Listed among Eureka’s port attractions. No further details are provided, but it may be a place to browse local creative goods.

- **Old Town Art Gallery** is the clearest documented place for local art purchases in Eureka, and the same experience also gives you time to explore **Downtown Eureka’s shops and local boutiques**.

If you want, I can also list Eureka shops and galleries separately from museums.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Omitted Mendenhall Studios from the list of local art venues.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: SH-01

---

## external-ai-run-2026-06-11T18-49-10-662Z.md

--- Test start: SH-02
Question: Is there an antique shop in Eureka?
Expected result: Old Town Antiques — 318 F Street
AI overview endpoint answer:
Yes — **4th Street Mercantile** in Eureka is an antique-friendly shop.

- **Port:** Eureka, California
- **Address:** 215 4th St, Eureka, CA 95501, USA
- **What it is:** A collaborative retail space with over 30 local vendors offering **antiques**, handmade goods, vintage pieces, and artisan products
- **Hours:** Wed–Sat 10:00–18:00; Sun 10:00–16:00
- **Closed:** Mon and Tue
Ports in search results: correct(Eureka, California/null): 52, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: Provides a different antique shop than expected.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: SH-02

---

## external-ai-run-2026-06-11T18-49-35-052Z.md

--- Test start: SH-03
Question: Where can I buy organic food in Eureka?
Expected result: Eureka Natural Foods (1450 Broadway) or North Coast Co-op (25 4th St)
AI overview endpoint answer:
Here are the places I can find in **Eureka** that mention organic food or organic products:

- **Eureka Natural Foods**  
  - **Address:** 1450 Broadway St, Eureka, CA 95501, USA  
  - **What it offers:** Organic produce, gourmet items, locally sourced products  
  - **Also carries:** Vitamins, supplements, eco-friendly household items  
  - **Hours:** Daily 07:00–21:00hrs  
  - **Website:** https://www.eurekanaturalfoods.com/

- **North Coast Co-op - Eureka**  
  - Listed as a **port attraction** in Eureka, but I do not have more details in the provided documents about what it sells or its hours.

I can’t find any other Eureka-specific grocery or market entries in the provided information that explicitly mention organic food.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides both listed stores with matching addresses; minor lack of details on Co-op is acceptable.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: SH-03


--- Test start: SH-04
Question: Is there a local market in Eureka?
Expected result: 4th Street Mercantile — 30+ local vendors
AI overview endpoint answer:
Yes — **Eureka Friday Night Market** is listed as a local shopping/market option in Eureka.

- **Name:** Eureka Friday Night Market  
- **Location:** E Street & 2nd St, Eureka, CA 95501, USA  
- **When:** **Fri 17:30–20:30hrs**  
- **Availability:** **Closed Sat to Thu**  
- **What it is:** A weekly market in Old Town during the summer months with **local artisans, food vendors, and live music**

If you’d like, I can also list other Eureka shopping or local-life options.
Ports in search results: correct(Eureka, California/null): 58, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides a local market in Eureka, answering the question.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: SH-04


--- Test start: SH-05
Question: Where can I buy sustainably sourced gifts in Eureka?
Expected result: Land of Lovely — 127 F Street
AI overview endpoint answer:
You can buy sustainably sourced gifts in Eureka at:

### Land Of Lovely
- **Category:** Shopping
- **Address:** 127 F St, Eureka, CA 95501, USA
- **What it offers:** Artisanal goods and home décor to gifts with a modern, design-forward aesthetic, showcasing **locally made and sustainably sourced products**
- **Hours:** Mon–Sat **10:00–18:00**; Sun **11:00–16:00**
- **Website:** https://landoflovely.com/
Ports in search results: correct(Eureka, California/null): 12, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the correct location and details.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: SH-05


--- Test start: E-01
Question: Eureka Alaska
Expected result: Should still surface Eureka, California port results — not confuse with Alaska ports
AI overview endpoint answer:
I can’t find any information about **Eureka, Alaska**. The available documents only cover **Eureka, California**.

If you meant **Eureka, California**, I can help with the port details, onboard hours, or the available shoreside programs there.
Ports in search results: correct(Eureka, California/null): 39, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answers correctly that Eureka, Alaska has no info and directs to California.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: E-01


--- Test start: E-02
Question: EKA-07
Expected result: Should resolve to Eureka Artisan Chocolate and Old Town Art Gallery
AI overview endpoint answer:
## EKA-07: Eureka Artisan Chocolate and Old Town Gallery

- **Port:** Eureka, California
- **Category:** Destination Experience
- **Code:** EKA-07
- **Date & time:** **Fri 12 Jun, 10:00–14:00**
- **Price:** **Resident $104 / Guest $133**
- **Booking deadline:** **8 Jun 2026**
- **Capacity:** **6–12 participants**
- **Activity level:** **Little Activity**

### What’s included
- Meet your ride-along host at the dock and transfer to **Old Town**
- Visit **Old Town Art Gallery** (established in 1974), a long-running artist cooperative
- Time at leisure in **Downtown Eureka** for shops and local boutiques
- Visit **Dick Taylor Craft Chocolate**
  - Coffee at the café and shop time
  - Private behind-the-scenes **bean-to-bar factory tour**
  - Guided tasting of signature single-origin chocolate bars
- Return transfers back to the dock at the **Eureka Welcome Center**

### Good to know
- Less than **1 mi / 1.6 km** of walking
- Recommended: **closed-toe shoes, lightweight clothing, a jacket, and sun protection**
- **Hairnet provided** for the factory visit
- Contact The World Concierge for **dietary restrictions / allergies**
- Bring **local currency** for personal purchases
- Site visit order may change
- Itinerary may run longer than planned; allow extra time between activities
- **Signed waiver required**
Ports in search results: correct(Eureka, California/null): 1, incorrect (none): 0
Ports collection: count=0, title=(none)
LM Studio verdict: correct
Search result port validation errors:
- ports.results should contain exactly 1 item, got 0.
LM Studio reason: Answer lists both Old Town Art Gallery and Dick Taylor Craft Chocolate (Eureka Artisan Chocolate), matching the expected result.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-02

---

## external-ai-run-2026-06-11T18-51-04-154Z.md

--- Test start: E-03
Question: Dick Taylor
Expected result: Should surface EKA-07, attraction listing, and DYOD option
AI overview endpoint answer:
## Dick Taylor Craft Chocolate

I found one entry for Dick Taylor Craft Chocolate in Eureka:

- **Address:** 333 1st St, Eureka, CA 95501, USA
- **What it is:** Eureka-based chocolate maker specializing in small-batch, bean-to-bar, single-origin chocolate
- **What you can do there:** guided factory tours, café and bakery, boutique shop
- **Tour timing:** typically **Fridays at 14:00**; booking recommended
- **Hours:** **Mon–Sat 08:00–18:00**, **Sun 12:00–16:00**
- **Rating:** 4.8/5 from 453 reviews
- **Website:** https://dicktaylorchocolate.com/

If you meant the **Eureka shoreside program** involving Dick Taylor Craft Chocolate, I found:

- **EKA-07 Eureka Artisan Chocolate and Old Town Gallery**
  - **Runs:** Fri **12 Jun**, **10:00–14:00**
  - **Price:** resident **$104**, guest **$133**
  - **Booking deadline:** **8 Jun 2026**
  - **Capacity:** **6–12 participants**
  - **Activity level:** Little Activity
  - **Includes:** Old Town Art Gallery, time in Old Town, Dick Taylor Craft Chocolate factory visit and tasting
Ports in search results: correct(Eureka, California/null): 9, incorrect ("San Diego, California", "Port Alberni, British Columbia", "Seattle, Washington"): 4
Ports collection: count=0, title=(none)
LM Studio verdict: incorrect
Search result port validation errors:
- ports.results should contain exactly 1 item, got 0.
- shoreside-events.results[1].port should be null or "Eureka, California", got "San Diego, California".
- shoreside-events.results[2].port should be null or "Eureka, California", got "San Diego, California".
- guide.results[1].port should be null or "Eureka, California", got "Port Alberni, British Columbia".
- guide.results[2].port should be null or "Eureka, California", got "Seattle, Washington".
LM Studio reason: omits DYOD option
Final verdict: Fail (incorrect answer and incorrect ports present)
--- Test end: E-03

---

## external-ai-run-2026-06-11T18-51-35-491Z.md

--- Test start: E-04
Question: Blue Ox
Expected result: Should surface EKA-03 and Eric Hollenbeck reference
AI overview endpoint answer:
## The Craftsman of Blue Ox Millworks Historic Village

**Port:** Eureka, California  
**Code:** EKA-03  
**Category:** Destination Experience

**What it is:**  
A guided visit to Blue Ox Millworks and Historic Village, a working atelier and production museum where traditional craftsmanship is still practiced.

**Highlights included:**
- Hosted by master artisan **Eric Hollenbeck** and his wife **Viviana Hollenbeck**
- Exploration of the **7,000-square-foot / 650.3-square-meter woodworking building dating to 1904**
- Visit to the **foundry, ceramics studio, and skid camp**
- Live stories from Eric about restoration work and his own life
- Hands-on portion led by Viviana using **hand crank and pedal-powered tools**
- Participants create a printed keepsake using a **traditional letterpress**
- The site is also the setting of **The Craftsman**, produced by Magnolia Network and streaming on HBO Max and Discovery Plus

**Schedule:**  
- **Thu 11 Jun, 13:00–17:00**

**Price:**  
- **Resident:** $226  
- **Guest:** $291

**Booking deadline:**  
- **7 Jun 2026**

**Capacity:**  
- **6–12 participants**

**Activity level:**  
- **Easy Activity**

**Good to know:**  
- Up to **1.5 mi / 2.4 km** of walking over uneven terrain, with some steps and periods of standing  
- Closed-toe shoes, lightweight clothing with jacket, and sun protection recommended  
- Not for those with mobility issues  
- Bring local currency for personal purchases  
- Site visit order may change  
- Itinerary may run longer than planned; allow extra time between activities  
- **Signed waiver required**

If you meant a different Blue Ox entry or something else related to Blue Ox, I can check that too.
Ports in search results: correct(Eureka, California/null): 3, incorrect ("Honolulu, Oahu, Hawaii", "Anchorage, Alaska", "San Diego, California", "Kailua, Kona, Hawaii", "Kahului, Maui", "Akaroa", "Vancouver, British Columbia", "Port Townsend, Washington", "Port Alberni, British Columbia", "Victoria, British Columbia", "Avalon, Catalina Island, California", "Papeete", "Raiatea", "Airlie Beach", "Timaru", "Peniscola", "Bequia (Port Elizabeth)", "Scarborough", "Santa Marta", "Puntarenas", "Puerto Quetzal (Antigua)", "Lautoka", "Port Louis", "Malaga"): 26
Ports collection: count=0, title=(none)
LM Studio verdict: correct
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
LM Studio reason: Answer includes EKA-03 code and Eric Hollenbeck reference as required.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-04

---

## external-ai-run-2026-06-11T18-51-54-293Z.md

--- Test start: E-05
Question: What can I do in Arcata?
Expected result: EKA-04, EKA-05, Campground restaurant, Arcata overview
AI overview endpoint answer:
## In Arcata, you can do:

### Shore excursion / destination experience
- **EKA-04 The Emerald Canopy – A Hike Through Arcata's Redwood Forest**
  - **When:** Thu 11 Jun, 13:00–15:30
  - **Price:** resident **$246** / guest **$317**
  - **Booking deadline:** 27 May 2026
  - **Capacity:** 4–11 participants
  - **Activity level:** Easy Activity
  - **Highlights:** Protected redwood landscape near Arcata; naturalist-guided walk through towering groves, fern understory, creeks, and root-laced trails; interpretive commentary on ecology, edible berries, native plants, mushrooms, and conservation.
  - **Notes:** Up to 3.5 mi / 5.6 km walking; inclines, declines, uneven footing, some steps; closed-toe shoes recommended.

### Beyond-the-port guide entry
- **Arcata**
  - Located in **Arcata, CA 95521, USA**
  - Nicknamed **“Sixties by the Sea”**
  - Known for the **Humboldt University campus** and the historic central plaza
  - Good for: **Arcata Marsh & Wild Sanctuary**, **Arcata Community Forest** trails, and the shops/cafés of **Jacoby Storehouse (circa 1857)**
  - Rated **4.8/5** from **1,063 reviews**
  - Website: **https://visitarcata.com/**

### Nearby dining suggestion
- **Campground**
  - **Address:** 865 9th St, Arcata, CA 95521, USA
  - **Cuisine:** American, steakhouse
  - **When to go:** Dinner, weekend brunch
  - **Features:** Trendy setting; craft cocktails; reservations recommended
  - **Hours:** Mon and Wed–Fri **17:00–22:00**; Sat and Sun **10:00–14:00** and **17:00–22:00**; closed Tue
  - **Website:** http://www.campgroundarcata.com/

### Related local shopping / area
- **North Coast Co-op - Eureka**
  - Not in Arcata, but noted as also operating a store in Arcata
  - Downtown Eureka location details are provided in the guide

If you want, I can also list **all Eureka-area options** that are close to Arcata, including redwood hikes, wildlife outings, and restaurants.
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
LM Studio reason: Actual answer omits EKA-05, a listed activity in the expected result.
Final verdict: Fail (incorrect answer and incorrect ports present)
--- Test end: E-05

---

## external-ai-run-2026-06-11T18-52-30-054Z.md

--- Test start: E-06
Question: Can I snorkel in Eureka?
Expected result: No results expected — not offered; should not hallucinate
AI overview endpoint answer:
I can’t find any information about snorkelling in Eureka.

What I did find for Eureka are shore programs and local activities focused on redwood forests, hiking, biking, oysters, arts, and walking tours, but nothing that mentions snorkelling specifically.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answers that there is no snorkeling info, matching expected result.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: E-06


--- Test start: E-07
Question: What is the Dyerville Giant?
Expected result: EKA-01 description — 362-ft fallen redwood in Founders Grove
AI overview endpoint answer:
The **Dyerville Giant** is a fallen redwood tree mentioned in the Eureka shore excursion **“Avenue of the Giants – A Hike Through the Redwood Forest.”** It is described as a **362-foot / 110-meter** fallen giant and a reminder of the redwood life cycle.
Ports in search results: correct(Eureka, California/null): 3, incorrect ("Akaroa", "Olbia, Sardinia"): 3
Ports collection: count=0, title=(none)
LM Studio verdict: correct
Search result port validation errors:
- ports.results should contain exactly 1 item, got 0.
- guide.results[1].port should be null or "Eureka, California", got "Akaroa".
- guide.results[2].port should be null or "Eureka, California", got "Olbia, Sardinia".
- guide.results[3].port should be null or "Eureka, California", got "Olbia, Sardinia".
LM Studio reason: Answers that the Dyerville Giant is a 362‑ft fallen redwood tree.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-07

---

## external-ai-run-2026-06-11T18-53-06-906Z.md

--- Test start: E-08
Question: Tlingit in Eureka
Expected result: Should not surface Eureka results; Tlingit content is Alaska-specific
AI overview endpoint answer:
I can’t find any information about **Tlingit specifically in Eureka** in the provided documents.

What the Eureka materials do say is that the port is near **Humboldt Bay**, **redwood forests**, and has a general mention of **Living Local: Humboldt Bay’s Oyster Industry; Self-Guided Walks in Eureka**. The Eureka port description itself does not mention Tlingit history, culture, or sites.

If you meant a **specific Tlingit-related experience in another port**, I can help with that too.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answers that there is no Tlingit information in Eureka, matching the expected result.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: E-08


--- Test start: E-09
Question: Arts Alive in Eureka
Expected result: Mendenhall Studios — first Saturday monthly event; TWI reference
AI overview endpoint answer:
## Arts Alive in Eureka

I can find **“Arts Evening at Mendenhall Studios”** for Eureka, but I **can’t find any information specifically called “Arts Alive in Eureka.”**

### Relevant Eureka arts event found
- **Arts Evening at Mendenhall Studios**  
  - **Port:** Eureka, California  
  - **Category:** Local Happenings  
  - **When:** **Friday, 12 June 2026, 18:00–21:00hrs**  
  - **Details:** Live music, drinks, and fun; electric and trail bikes available for hourly rental through Wildtrail Tours at the Staging Area near the studios; the gated area also offers seating, shaded spots, snacks, drinks, restrooms, and personal concierge services.

If you meant a different Eureka arts listing, I don’t have it in the provided documents.
Ports in search results: correct(Eureka, California/null): 46, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: answer does not provide the Arts Alive in Eureka event; it describes a different event at Mendenhall Studios on Friday, missing the monthly first Saturday TWI reference.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-09

---

## external-ai-run-2026-06-11T18-53-50-403Z.md

--- Test start: E-10
Question: Ingomar Club in Eureka
Expected result: Carson Mansion / DYOD Tim Walker — private club context
AI overview endpoint answer:
## Ingomar Club in Eureka

I found one relevant entry:

- **Carson Mansion (Ingomar Club)**  
  - **Location:** 143 M St, Eureka, CA 95501, USA  
  - **Details:** Built in 1885 for lumber baron William Carson; now home to the private Ingomar Club  
  - **Visitor access:** **Not open to visitors**; **photo stop only**  
  - **Hours:** Closed to visitors

If you meant a specific visit or experience connected to the Ingomar Club, I can also pull the related design-your-own-day option:
- **History of Carson Mansion with Tim Walker, General Manager of the Ingomar Club** — a 30-minute exterior visit with commentary from Tim Walker.  
  - **Booking:** contact The World Concierge at **+1 305 622 6805 ext. 5250** or **theworldconcierge@theworld.cc**  
  - **Note:** advanced booking notice is usually required
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Provides the key fact that Ingomar Club in Eureka is Carson Mansion, a private club managed by Tim Walker.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: E-10


--- Test start: E-11
Question: What time does the ship leave Eureka?
Expected result: Departure 21:00hrs, 12 June; all aboard 20:30hrs
AI overview endpoint answer:
The World departs **Eureka on 12 Jun 2026 at 9:00 PM**.

- **All aboard:** 20:30hrs on 12 Jun 2026
- **Departure:** 9:00 PM on 12 Jun 2026
Ports in search results: correct(Eureka, California/null): 88, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer provides departure time 9:00 PM on 12 Jun and all‑board time 20:30 hrs, matching expected times.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: E-11


--- Test start: E-12
Question: Is there WiFi at the dock?
Expected result: Not referenced — should return no result, not fabricate
AI overview endpoint answer:
I can’t find any information about Wi‑Fi at the dock in the provided documents.
Ports in search results: correct(Eureka, California/null): 14, incorrect ("Petersburg, Alaska", "Hobart, Tasmania", "Morro Bay, California", "San Diego, California", "Melbourne", "Klawock, Alaska", "Haida Gwaii (Queen Charlotte Islands), British Columbia", "La Paz", "Sete", "Terre-de-Haut, Iles des Saintes", "St. George's ", "Las Palmas de Gran Canaria", "San Blas Islands", "Zihuatanejo"): 14
Ports collection: count=0, title=(none)
LM Studio verdict: correct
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
LM Studio reason: Answers correctly that there is no information.
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-12

---

## external-ai-run-2026-06-11T18-54-39-598Z.md

--- Test start: E-13
Question: Katy's Smokehouse in Eureka
Expected result: Living Local / Ferndale section — smoked salmon reference
AI overview endpoint answer:
I can’t find any information about **Katy’s Smokehouse in Eureka** in the documents provided. The only mention is in the Eureka Living Local entry, which says you can sample oysters at waterfront restaurants in Eureka, Arcata, and Trinidad, or seek out producers and casual spots such as Katy’s Smokehouse and oyster bars serving freshly harvested shellfish, but it does not give any address, hours, booking details, or other specifics.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: not-run
LM Studio reason: LM Studio verdict was not JSON: {
"verdict": "incorrect",
"reason": "Answer omits smoked salmon reference expected in Living Local/Ferndale
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-13

---

## external-ai-run-2026-06-11T18-55-12-784Z.md

--- Test start: E-14
Question: Wildtrail Tours in Eureka
Expected result: Bike rental, Mendenhall Staging Area, Local Happening section
AI overview endpoint answer:
## Wildtrail Tours in Eureka

I can only find one Eureka mention of **Wildtrail Tours**, and it’s tied to the local happening **Arts Evening at Mendenhall Studios**:

- **Arts Evening at Mendenhall Studios**  
  - **When:** Friday, 12 June 2026, **18:00–21:00hrs**
  - **Wildtrail Tours role:** **Electric and trail bikes will be available for hourly rental** through Wildtrail Tours
  - **Where:** **Staging Area near the studios**
  - **Included at the staging area:** seating, shaded spots, snacks, drinks, restrooms, and personal concierge services

I don’t find any other details about Wildtrail Tours in Eureka in the provided documents.
Ports in search results: correct(Eureka, California/null): 45, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: correct
LM Studio reason: Answer provides bike rental at Mendenhall Staging Area for the local happening.
Final verdict: Pass (correct answer and all search results have correct port data)
--- Test end: E-14


--- Test start: E-15
Question: What is the activity level for the e-bike tour in Eureka?
Expected result: Moderate (W2) — should pull activity level icon/label
AI overview endpoint answer:
I can’t find any information about an e-bike tour in **Eureka** specifically. The Eureka shoreside programs listed in today’s note do not include an activity level for any e-bike tour.

The only Eureka e-bike-related program shown is **EKA-08 The Redwood National and State Parks E-bike Adventure**, but the current note only gives its price and booking deadline, not the activity level.
Ports in search results: correct(Eureka, California/null): 42, incorrect (none): 0
Ports collection: count=1, title=<mark>Eureka</mark>, California / 11 to 12 Jun 2026
LM Studio verdict: incorrect
LM Studio reason: does not state the activity level
Final verdict: Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)
--- Test end: E-15
