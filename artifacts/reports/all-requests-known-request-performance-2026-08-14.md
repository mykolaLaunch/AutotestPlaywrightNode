# All Requests - known request performance check

Date: 2026-08-14  
Target: `https://worldcentraldev.com/inventory-management/all`

## Method

An authenticated Playwright Chromium session used the request fixture supplied for this check. Initial loading and every filter action were repeated three times. The reported values are medians:

- UI request: from the user filtering action to the `v1/EventRequests/datatable` response;
- API duration: browser resource duration for that data-table request.

Each response was checked locally to ensure it contained exactly one row matching the supplied fixture. The report intentionally omits the fixture's personal data.

## Results

| Operation | UI request | API duration | Validation |
|---|---:|---:|---|
| Initial All Requests loading | 1,374 ms | 422 ms | 1 expected row, HTTP 200 |
| Status | 364 ms | 305 ms | 1 expected row, HTTP 200 |
| Last Name | 349 ms | 318 ms | 1 expected row, HTTP 200 |
| First Name | 342 ms | 319 ms | 1 expected row, HTTP 200 |
| Event Code | 327 ms | 304 ms | 1 expected row, HTTP 200 |
| Program Name | 325 ms | 303 ms | 1 expected row, HTTP 200 |
| Event Date (From) | 405 ms | 293 ms | 1 expected row, HTTP 200 |
| Start Time | 294 ms | 271 ms | 1 expected row, HTTP 200 |
| End Time | 296 ms | 272 ms | 1 expected row, HTTP 200 |

## Result

All eight tested filters returned HTTP 200 and exactly one expected row in all three runs. The result is representative of the supplied single-request fixture; it is not a load test for large result sets.
