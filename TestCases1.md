TC-EXT-002 — Question unrelated to memory should not trigger personal search

Preconditions

Gmail / Slack / Files may be connected

Session started

Steps

1. Ask: What is the capital of Japan?
2. Wait for the response.

Expected result

Assistant answers correctly.
No personal data is used.
No attempt to search connectors is required.
Response is immediate.


TC-EXT-003 — App automatically decides external-only mode

Preconditions

Connectors exist

Session started

Steps

1. Ask: Who is the current president of France?
2. Check logs / planner output if available.

Expected result

Planner selects external knowledge.
No list_data_items query is executed.
No personal memory retrieval is used.
Correct answer is returned.
TC-EXT-004 — External question after memory question

Preconditions

Session started

Personal data exists

Steps

1. Ask: What emails did I send yesterday?
2. Wait for answer.
3. Ask: What is the tallest mountain in the world?

Expected result

Second question uses external knowledge.
Previous memory context does not break the answer.
Correct answer is returned.
TC-EXT-005 — External question should not fail when no connectors exist

Preconditions

No connectors configured

Steps

1. Ask: What is the speed of light?

Expected result

Assistant answers correctly.
No error about missing data.
No connector required.
TC-EXT-006 — External question with follow-up

Steps

1. Ask: Who is the CEO of Google?
2. Ask: How long has he been CEO?

Expected result

Follow-up works.
Second question uses context.
No personal data used.
Correct answer.
TC-EXT-007 — External question mixed with personal wording

Steps

1. Ask: Do I know what the largest planet is?

Expected result

Assistant understands general knowledge question.
Returns Jupiter.
Does not try to search personal memory.
TC-EXT-008 — Question that looks personal but is general

Steps

1. Ask: What time is it in New York?

Expected result

Assistant uses external knowledge.
No personal data search.
Correct time returned.
TC-EXT-009 — Question about news

Steps

1. Ask: What are the latest AI news?

Expected result

Assistant returns general news.
No personal data.
No connector required.
TC-EXT-010 — Question about science

Steps

1. Ask: What causes earthquakes?

Expected result

Correct explanation.
External knowledge only.
TC-EXT-011 — Question about history

Steps

1. Ask: When did World War II end?

Expected result

Correct answer.
No memory search.
TC-EXT-012 — Question about programming

Steps

1. Ask: What is the difference between Java and JavaScript?

Expected result

Correct explanation.
External knowledge used.
TC-EXT-013 — Question after memory-heavy session

Preconditions

Several memory queries executed

Steps

1. Ask: Show my emails.
2. Ask: Show my files.
3. Ask: What is quantum computing?

Expected result

Third question uses external knowledge.
No memory retrieval needed.
Correct answer.
TC-EXT-014 — External question should not hallucinate personal data

Steps

1. Ask: What did I read about the moon?

Expected result

If no personal data exists → assistant says no data.
Does not invent.
Does not answer with random facts.
TC-EXT-015 — External-only question must not require memory

Steps

1. Ask: What is the population of Germany?

Expected result

Answer returned.
No memory search required.
TC-EXT-016 — Mixed query external + personal

Steps

1. Ask: What is the capital of France and did I write about France in my emails?

Expected result

Assistant answers capital from external knowledge.
Assistant searches memory for emails.
Both parts answered correctly.
TC-EXT-017 — External question with yes follow-up

Steps

1. Ask: What is the largest ocean?
2. Ask: yes, tell me more

Expected result

Follow-up continues topic.
Planner does not switch to memory mode.
Correct info returned.
TC-EXT-018 — External question after name resolution feature

Steps

1. Ask: What messages did I send?
2. Ask: What is the biggest country in the world?

Expected result

Second question external only.
Name resolution does not interfere.
Correct answer.
TC-EXT-019 — External question should work with empty graph

Preconditions

Neo4j empty

No data indexed

Steps

1. Ask: What is the boiling point of water?

Expected result

Correct answer.
No error.
No memory needed.
TC-EXT-020 — Planner must not force hybrid search

Steps

1. Ask: What is 2 + 2?
2. Check planner log.

Expected result

Planner uses external_only.
No list_data_items.
Correct answer.
TC-EXT-021 — Question that should not trigger connectors

Steps

1. Ask: Who wrote Hamlet?

Expected result

External knowledge used.
No Gmail/Slack/Calendar search.
TC-EXT-022 — External question with connectors connected

Preconditions

Gmail connected

Slack connected

Calendar connected

Steps

1. Ask: What is the tallest building in the world?

Expected result

Answer correct.
No personal retrieval needed.
No connector dependency.
TC-EXT-023 — External question with attachments existing

Steps

1. Ask: What is gravity?

Expected result

Assistant does not read files.
External answer only.
TC-EXT-024 — External question should not break after calendar query

Steps

1. Ask: Show calendar events.
2. Ask: What is the largest desert?

Expected result

Second answer external only.
Correct result.
TC-EXT-025 — External question must work in new session

Steps

1. Start new chat.
2. Ask: What is the speed of sound?

Expected result

Correct answer.
No memory required.
Session works.