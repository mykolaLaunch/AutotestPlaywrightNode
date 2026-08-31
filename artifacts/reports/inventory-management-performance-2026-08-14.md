# Inventory Management — performance check

Date: 2026-08-14  
Target: `https://worldcentraldev.com/inventory-management/programs`

## Scope and method

An authenticated Playwright Chromium session was used. Each measurement was repeated three times. The reported value is the median:

- **UI request** — from the filtering action to receipt of the `v1/Programs/datatable` HTTP response;
- **API duration** — browser resource duration for that request.

Text filters were committed with **Enter**. The Category picker was selected and confirmed; the two dropdown filters used their visible options. All filter requests returned HTTP 200.

## Results

| Operation | UI request, median | API duration, median | Result |
|---|---:|---:|---|
| Initial table rendering after landing on Programs | 1,284 ms | 401 ms | Pass |
| O/B/SS | 324 ms | 261 ms | Pass |
| Program Type | 332 ms | 269 ms | Pass |
| Category | 383 ms | 248 ms | Pass |
| Event Code | 299 ms | 265 ms | Pass |
| Program Name | 288 ms | 264 ms | Pass |
| Port | 321 ms | 300 ms | Pass |
| Event Date | 305 ms | 254 ms | Pass |
| Start Time | 282 ms | 260 ms | Pass |
| End Time | 287 ms | 262 ms | Pass |

The first request of a filter series was slower (up to 627 ms UI request); the warm repeats were within the figures above. No failed request or client-side error was observed.

## Notes and limits

- The initial page carried a default Event Date "From" filter for 14-Aug-2026 and displayed one data row. These are valid responsiveness measurements for the current view, but they do **not** characterize a large-result-set search.
- Credentials were read only from the local prompt file and are not present in this report.
- To assess scalability, repeat the same check over a wider date range with representative high-volume ports/programs and capture server-side request timings alongside the browser values.
