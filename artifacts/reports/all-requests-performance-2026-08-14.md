# All Requests - performance check

Date: 2026-08-14  
Target: `https://worldcentraldev.com/inventory-management/all`

## Method

An authenticated Playwright Chromium session was used. Every operation was repeated three times; values below are medians. UI request is the time from the filtering action to the `v1/EventRequests/datatable` HTTP response. API duration is the browser resource duration for that request.

## Results

| Operation | UI request | API duration | HTTP status |
|---|---:|---:|---|
| Initial All Requests table state | 1,244 ms | 359 ms | 200 |
| O/B/SS | 312 ms | 237 ms | 200 |
| Status | 329 ms | 241 ms | 200 |
| Category | 344 ms | 229 ms | 200 |
| Residence # | 261 ms | 240 ms | 200 |
| Last Name | 259 ms | 239 ms | 200 |
| First Name | 260 ms | 239 ms | 200 |
| Event Code | 255 ms | 238 ms | 200 |
| Program Name | 264 ms | 245 ms | 200 |
| Port | 270 ms | 249 ms | 200 |
| Event Date | 279 ms | 237 ms | 200 |
| Start Time | 249 ms | 227 ms | 200 |
| End Time | 249 ms | 227 ms | 200 |
| CXL Deadline | 289 ms | 248 ms | 200 |
| Clearance Deadline | 278 ms | 238 ms | 200 |

## Result and limitation

All 14 filters initiated an EventRequests datatable request and received HTTP 200 in all three runs. The test environment returned `No records found` without filters and after every tested filter. The results therefore describe request and UI responsiveness for an empty result set, not search performance with real or high-volume request data.

Credentials were read only from the local prompt file and are not included in this report.
