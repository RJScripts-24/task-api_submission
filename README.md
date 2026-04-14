# Task Manager API - Assignment Submission

## What I Changed

I added a full automated test suite for the service layer and API routes, implemented a new assign endpoint, and documented discovered bugs.

### Code changes
- Added [tests/taskService.test.js](tests/taskService.test.js) with unit tests for all service methods.
- Added [tests/tasks.integration.test.js](tests/tasks.integration.test.js) with Supertest coverage for all routes.
- Updated [src/routes/tasks.js](src/routes/tasks.js) to add PATCH /tasks/:id/assign.
- Updated [src/services/taskService.js](src/services/taskService.js) to fix pagination offset.
- Added [BUGS.md](BUGS.md) with bug details, root causes, and fix notes.
- Added [DELIVERY_NOTES.md](DELIVERY_NOTES.md) with implementation and release notes.

## Tests I Wrote

### Service tests
In [tests/taskService.test.js](tests/taskService.test.js), I added tests for:
- create
- getAll
- findById
- getByStatus
- getPaginated
- getStats
- update
- remove
- completeTask

These tests include bug-exposing assertions for:
- status substring filtering in getByStatus
- priority overwrite in completeTask

### Integration tests
In [tests/tasks.integration.test.js](tests/tasks.integration.test.js), I added route-level tests for:
- GET /tasks
- GET /tasks?status=todo
- GET /tasks?page=1&limit=2
- GET /tasks/stats
- POST /tasks
- PUT /tasks/:id
- DELETE /tasks/:id
- PATCH /tasks/:id/complete
- PATCH /tasks/:id/assign

## Bug I Fixed

I fixed the pagination bug in [src/services/taskService.js](src/services/taskService.js):
- Before: offset used page * limit
- After: offset uses (page - 1) * limit

This makes page 1 return the first records as expected.

## Known Bugs Intentionally Left Unfixed

As required by the assignment, these were documented but not fixed:
- Status filtering uses substring matching in getByStatus
- completeTask resets priority to medium

Details are in [BUGS.md](BUGS.md).

## Coverage Screenshot

![npm coverage result](Coverage.png)

## Current Test Status

- Coverage is above the required threshold.
- Two tests are intentionally failing because they assert correct behavior for the two known bugs that were required to remain unfixed.
