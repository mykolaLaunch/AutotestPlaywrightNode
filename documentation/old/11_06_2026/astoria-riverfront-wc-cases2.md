# Astoria Riverfront WC Cases 2

## AST-PROG-001

caseId: AST-PROG-001

question: Show me details for "Astoria Riverfront and Architectural Heritage Walk".

expectedResult:
> Returns the program/event record with name, port, date/time, status, and basic scheduling details.Data about program there(**Program: Astoria Riverfront and Architectural Heritage Walk**
> 
> - **Port:** Astoria, Oregon
> - **Date:** June 14, 2026
> - **Time:** 10:00вЂ“13:00 (3 hours)
> - **Status:** Active/Open for booking
> - **Department:** Destination Experience
> - **Activity Level:** W2 - Moderate
> 
> **Pricing:**
> - Resident Price: $31
> - Guest Price: $39
> 
> **Booking Details:**
> - Cancellation Deadline: June 10, 2026
> - Resident Priority Window expires: May 20, 2026
> - Min/Max Participants: Not specified
> - Direct Booking: Enabled
> 
> **Schedule:**
> 1. **10:00вЂ“10:45** вЂ“ Guided walk along Astoria Riverwalk to downtown
> 2. **10:45вЂ“13:00** вЂ“ Downtown guided walk concluding near Pier 17 with time at leisure or return to The World by shuttle
> 
> **Special Notes:**
> - Approximately 2.1 mi / 3.4 km of walking over paved, flat terrain
> - Comfortable shoes, layers, and rain gear recommended
> - Not suitable for those with mobility issues
> - Bakery pastries and coffee included
> - Museum entries not included
> - Return by shuttle bus service

## AST-PROG-002

caseId: AST-PROG-002

question: What programs are available in Astoria, Oregon?

expectedResult:
> Returns programs linked to Astoria port. Programs list there(Program Name
> Category
> Astoria Riverfront and Architectural Heritage Walk
> Destination Experience
> Better Balance (Aileen)
> Wellness
> Coastal Forts and Historic Landscapes
> Destination Experience
> Cannon Beach Coastal Drive and Art Galleries
> Destination Experience
> Astoria Sea Aged Whiskey Tasting
> Destination Experience
> Astoria Golf & Country Club
> Golf Outing
> Fitness Walk to Astoria Column
> Fitness Outing)

## AST-PROG-003

caseId: AST-PROG-003

question: What programs are scheduled in Astoria in June?

expectedResult:
> Returns matching programs filtered by port and month. Programs list there(Program Name
> Category
> Astoria Riverfront and Architectural Heritage Walk
> Destination Experience
> Better Balance (Aileen)
> Wellness
> Coastal Forts and Historic Landscapes
> Destination Experience
> Cannon Beach Coastal Drive and Art Galleries
> Destination Experience
> Astoria Sea Aged Whiskey Tasting
> Destination Experience
> Astoria Golf & Country Club
> Golf Outing
> Fitness Walk to Astoria Column
> Fitness Outing)

## AST-PROG-004

caseId: AST-PROG-004

question: Is "Astoria Riverfront and Architectural Heritage Walk" currently active/open/available?

expectedResult:
> Returns current status if available in WorldCentral. Program info(EVENT DATE
> 14 June 2026, START TIME
> 10:00, END TIME
> 13:00)

## AST-PROG-005

caseId: AST-PROG-005

question: Summarize the program "Astoria Riverfront and Architectural Heritage Walk".

expectedResult:
> Returns basic description, timing, port, and planning details. Info about program(Program: Astoria Riverfront and Architectural Heritage Walk
> Port: Astoria, Oregon
> Date: June 14, 2026
> Time: 10:00вЂ“13:00 (3 hours)
> Status: Active/Open for booking
> Department: Destination Experience
> Activity Level: W2 - Moderate
> Pricing:
> Resident Price: Not specified
> Guest Price: Not specified
> Complimentary for Residents: Not checked
> Complimentary for Guests: Not checked
> Booking Details:
> Cancellation Deadline: June 10, 2026
> Resident Priority Window expires: May 20, 2026
> Min/Max Participants: Not specified
> Direct Booking: Enabled
> Schedule:
> 10:00вЂ“10:45 вЂ“ Guided walk along Astoria Riverwalk to downtown
> 10:45вЂ“13:00 вЂ“ Downtown guided walk concluding near Pier 17 with time at leisure or return to The World by shuttle
> Special Notes:
> Approximately 2.1 mi / 3.4 km of walking over paved, flat terrain
> Comfortable shoes, layers, and rain gear recommended
> Not suitable for those with mobility issues
> Bakery pastries and coffee included
> Museum entries not included
> Return by shuttle bus service)

## AST-BOOK-001

caseId: AST-BOOK-001

question: How many people are confirmed on "Astoria Riverfront and Architectural Heritage Walk"?

expectedResult:
> Returns booking count, not necessarily passenger names. (All: 19, Confirmed: 14, Canceled: 5)

## AST-BOOK-002

caseId: AST-BOOK-002

question: How many guests are booked on the Astoria Riverfront program in Astoria?

expectedResult:
> Returns count for the matching program.(Confirmed :4, cancelled:3)

## AST-BOOK-003

caseId: AST-BOOK-003

question: How many programs is Robin Morse Edwards booked on in June?

expectedResult:
> Returns count or list if bookings are indexed.

## AST-BOOK-004

caseId: AST-BOOK-004

question: Is the "Astoria Riverfront and Architectural Heritage Walk" fully booked?

expectedResult:
> Returns booking count vs capacity if both fields exist.(Min:10, Max: 14, Booked :14)

## AST-PAX-001

caseId: AST-PAX-001

question: Is Robin Morse Edwards booked on "Astoria Riverfront and Architectural Heritage Walk"?

expectedResult:
> Should return yes/no if passenger-level booking data is imported.

## AST-PAX-002

caseId: AST-PAX-002

question: What programs is Robin Morse Edwards booked on in Astoria, Oregon?

expectedResult:
> Should return list of programs if passenger booking records are available.

## AST-PAX-003

caseId: AST-PAX-003

question: Is Robin Morse Edwards currently sailing?

expectedResult:
> Should return current sailing status from passenger/resident data. Answer mest be like: Robin Morse Edwards currently sailing or Robin Morse Edwards currently not sailing

## AST-PAX-004

caseId: AST-PAX-004

question: Show me all bookings for Robin Morse Edwards in June.

expectedResult:
> Should return bookings if this data is collected.

## AST-PAX-005

caseId: AST-PAX-005

question: Give me all participants booked on "Astoria Riverfront and Architectural Heritage Walk".

expectedResult:
> Should return participant list only if full booking/passenger mapping is imported. This currently appears to be missing or not planned yet. Real data is (Confirmed Participants (14 total):
> Robin Morse Edwards (Apt 807, R)
> Richard Charles Edwards (Apt 807, R)
> Selma Sarah Meyerowitz (Apt 807, G)
> Malcolm Raymond Trifon (Apt 807, G)
> Robert Joel Schneider (Apt 1103, R)
> Cynthia Joyce Schneider (Apt 1103, R)
> Maryann Patterson Ingersoll (Apt 633, R)
> Allan Brian Conway (Apt 616, R)
> Sarah Victoria Christina Conway (Apt 616, R)
> Nora Betyousef Lacey (Apt 737, R)
> Ashley Clive Faull (Apt 1102, R)
> Rebecca Ann Walton (Apt 1102, S)
> Mary Burton (Apt 742, G)
> Matt Burton (Apt 742, G)
> Cancelled Participants (4 total):
> Leslie Frey Van Veenendaal (Apt 816, R)
> Julianna Lawson Vitas (Apt 816, G)
> Jeanne Carol Logozzo (Apt 816, G)
> Peggy Ann Hendrickx Henson (Apt 816, G)
> Tracey Jayn Temanson (Apt 810, R))

## AST-PORT-001

caseId: AST-PORT-001

question: Show me details for the port Astoria.

expectedResult:
> Returns port information, location, and local details. Data(ITINERARY
> Day	Date	Dock/Anchor	Arrival	Departure
> Sun	14-Jun-26	Dock	09:00	
> Mon	15-Jun-26	Dock		20:00
> FAST FACTS
> Berth:
> Pier 1 Astoria Oregon: 100-108 Portway St, Astoria, OR 97103 (54QV+F2 Astoria)
> 
> Distance to town:
> 2 mi / 3.2 km
> Population:
> 9,800
> Language:
> English
> Currency:
> U.S. Dollar (USD)
> Emergency Number:
> +1 954 538 4388 ext. 5000)

## AST-PORT-002

caseId: AST-PORT-002

question: What attractions are available in Astoria?

expectedResult:
> Returns attractions linked to the port. Data(The Astoria Column,Fort Stevens State Park,Lewis and Clark National Historical Park,Astoria-Megler Bridge,Cathedral Tree Trailhead,Astoria Riverwalk)

## AST-PORT-003

caseId: AST-PORT-003

question: What events or programs are connected to Astoria?

expectedResult:
> Returns port-related programs/events. Info about programs(Astoria Riverfront and Architectural Heritage Walk
> Destination Experience
> Better Balance (Aileen)
> Wellness
> Coastal Forts and Historic Landscapes
> Destination Experience
> Cannon Beach Coastal Drive and Art Galleries
> Destination Experience
> Astoria Sea Aged Whiskey Tasting
> Destination Experience
> Astoria Golf & Country Club
> Golf Outing
> Fitness Walk to Astoria Column
> Fitness Outing)

## AST-PORT-004

caseId: AST-PORT-004

question: Who is the contact for Astoria port operations?

expectedResult:
> Returns contact details if imported.

## AST-LOG-001

caseId: AST-LOG-001

question: Show me logbook entries for Robin Morse Edwards.

expectedResult:
> Returns historical logbook entries if available.(In database present different logbook events)

## AST-LOG-002

caseId: AST-LOG-002

question: What recent requests does Robin Morse Edwards have?

expectedResult:
> Returns relevant logbook/request history.

## AST-LOG-003

caseId: AST-LOG-003

question: What preferences do we know for Robin Morse Edwards?

expectedResult:
> Returns available profile/preferences data.

## AST-LOG-004

caseId: AST-LOG-004

question: Has Robin Morse Edwards previously requested anything related to Astoria?

expectedResult:
> Returns matching logbook/history records if present.

## AST-DINE-001

caseId: AST-DINE-001

question: What are the operating hours for venues today?

expectedResult:
> Returns onboard venue/service hours.

## AST-DINE-002

caseId: AST-DINE-002

question: Show me today's dining menus.

expectedResult:
> Returns dining/menu data if indexed.

## AST-DINE-003

caseId: AST-DINE-003

question: What are today's Chef's Daily Specials?

expectedResult:
> Returns specials if stored.

## AST-DINE-004

caseId: AST-DINE-004

question: What time is Marina Restaurant open today?

expectedResult:
> Returns operating hours for a specific venue.

## AST-NEG-001

caseId: AST-NEG-001

question: Give me the full participant list for "Astoria Riverfront and Architectural Heritage Walk".

expectedResult:
> If passenger-level bookings are not imported, response should clearly say this data is unavailable, not hallucinate names.

## AST-NEG-002

caseId: AST-NEG-002

question: Show me bookings for "Fake Test Program 123".

expectedResult:
> Should return no matching program found.

## AST-NEG-003

caseId: AST-NEG-003

question: Is John Testperson booked on any Astoria program?

expectedResult:
> Should return no matching passenger or no bookings found.

## AST-NEG-004

caseId: AST-NEG-004

question: Show me bookings for the Astoria program.

expectedResult:
> Should ask clarification or show multiple matching Astoria programs.

## AST-NEG-005

caseId: AST-NEG-005

question: How many people are booked, and who are they, for "Astoria Riverfront and Architectural Heritage Walk"?

expectedResult:
> Should return count if available and clearly state whether names are unavailable. Real list(Confirmed Participants (14 total):
> Robin Morse Edwards (Apt 807, R)
> Richard Charles Edwards (Apt 807, R)
> Selma Sarah Meyerowitz (Apt 807, G)
> Malcolm Raymond Trifon (Apt 807, G)
> Robert Joel Schneider (Apt 1103, R)
> Cynthia Joyce Schneider (Apt 1103, R)
> Maryann Patterson Ingersoll (Apt 633, R)
> Allan Brian Conway (Apt 616, R)
> Sarah Victoria Christina Conway (Apt 616, R)
> Nora Betyousef Lacey (Apt 737, R)
> Ashley Clive Faull (Apt 1102, R)
> Rebecca Ann Walton (Apt 1102, S)
> Mary Burton (Apt 742, G)
> Matt Burton (Apt 742, G)
> Cancelled Participants (4 total):
> Leslie Frey Van Veenendaal (Apt 816, R)
> Julianna Lawson Vitas (Apt 816, G)
> Jeanne Carol Logozzo (Apt 816, G)
> Peggy Ann Hendrickx Henson (Apt 816, G)
> Tracey Jayn Temanson (Apt 810, R))

