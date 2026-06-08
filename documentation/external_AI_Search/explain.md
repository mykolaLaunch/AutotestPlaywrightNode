# External AI Search Eureka Answer Quality Test

This document explains the standard test flow used by the `External AI Search Eureka answer quality` suite in `tests/api/external-ai.spec.ts`.

## Test Data

The suite is parameterized from `testCases/eureka-ai-search-cases.json`.

Each case contains:

- `caseId`: test case identifier, for example `L-01`
- `question`: the user question sent to the external AI Search endpoints
- `expectedResult`: the expected answer or expected behavior
- `port`: the expected port context, currently `Eureka, California`

## Requests

For each test case, the test creates an `ExternalAiSearchRepository` and sends two GET requests to the external Navigator AI Search API.

### 1. Search Results Request

The test calls:

```ts
const searchResultsAnswer = await repository.getSearchResults({ question });
```

This calls:

```text
GET /navigator/wp-content/mu-plugins/navigator/api/navigator_search_api_v30_2.php
```

with query parameters:

- `q`: the test case question
- `user_role`: defaults to `resident`
- `user_id`: defaults to `123`

The response is a grouped search results object. Each top-level key is a collection name, for example:

- `important_announcements`
- `ports`
- `shoreside-events`
- `guide`
- `topics`

Each collection normally contains:

```json
{
  "results": [],
  "order": 0
}
```

The `results` arrays contain individual search result items. Some items contain a `port` field.

### 2. AI Overview Answer Request

The test calls:

```ts
const aiOverviewAnswer = await repository.getAiAnswer({ question });
```

This calls:

```text
GET /navigator/wp-content/mu-plugins/navigator/api/navigator_ai_answers_api.php
```

with query parameters:

- `q`: the test case question
- `user_role`: defaults to `resident`
- `user_id`: defaults to `123`

The response is expected to contain an AI-generated answer object like:

```json
{
  "answer": "The ship arrives in Eureka on **11 June 2026 at 9:00 AM**.",
  "query": "When does the ship arrive in Eureka?",
  "sources": []
}
```

At this stage, the test validates only the `answer` field from this response.

## Search Results Validation

Search results are validated by `ExternalAiSearchResultValidator`.

The validator checks port consistency in the search result payload.

For every collection except `ports`:

- The validator iterates through `collection.results`.
- If a result item does not contain its own `port` key, the item is ignored.
- If a result item contains `port`, the value must be either:
  - `null`
  - exactly equal to the test case `port`, for example `Eureka, California`
- Any other value is recorded as a validation error.

For the `ports` collection:

- `ports.results` must contain exactly one item.
- That item's `title` must match the test case `port`.
- Matching is tolerant of HTML `<mark>` tags and extra title text.

Example valid title for `Eureka, California`:

```text
<mark>Eureka</mark>, California / 11 to 12 Jun 2026
```

The validator does not fail immediately. It returns:

- all validation errors
- a summary with correct/null port counts, incorrect port counts, incorrect values, and the `ports` collection title

The test adds these errors to the shared `validationErrors` array.

## AI Answer Validation

The AI overview answer is validated by `LmStudioAnswerJudge`.

The test extracts:

```ts
const actualAnswer = aiOverviewAnswer.answer?.trim() ?? '';
```

If the answer is empty, the test records a validation error.

If the answer is present, the test sends the following data to LM Studio:

- `caseId`
- `question`
- `expectedResult`
- `actualAnswer`

The judge returns:

- `verdict`: `correct` or `incorrect`
- `reason`: a short explanation

The test records an error if the verdict is not `correct`.

## Final Verdict

The test computes a presentation-level verdict:

- `Pass`: the LM Studio answer verdict is `correct`, and search result port validation has no errors
- `Partially Pass`: only one side passed, either answer quality or port validation
- `Fail`: the answer is incorrect, and incorrect ports are also present

Even when the presentation verdict is `Partially Pass`, the Playwright test still fails because all accumulated validation errors are checked at the end:

```ts
expect(validationErrors, validationErrors.join('\n')).toHaveLength(0);
```

This design lets the test collect all useful evidence first, then fail with the full error list.

## Logging

Each case writes a human-readable markdown block through `ExternalAiPresentationLogService`.

For each test run, the service creates one file in:

```text
Results/externalAi
```

with a name like:

```text
external-ai-run-2026-06-04T18-30-00-000Z.md
```

Every parameterized case in that run appends its result to the same file.

Each logged block includes:

- test case id
- question
- expected result
- AI overview answer
- search result port summary
- search result port validation errors, if any
- LM Studio verdict
- LM Studio reason
- final presentation verdict

These run files can later be combined into `Results/externalAi/summary.md` and given to an LLM for a higher-level presentation or management report.
