# Delivery Notes

## Bug Report Details

### 1. Status filter bug
- Where it lives: `src/services/taskService.js`, function `getByStatus`.
- Why it happens: The implementation uses `t.status.includes(status)`, so substring inputs match unintentionally.
- Impact: Partial values can return tasks that should not match.

### 2. Pagination offset bug (fixed)
- Where it lives: `src/services/taskService.js`, function `getPaginated`.
- Why it happens: The old formula used `page * limit`, which assumes zero-based page numbering while routes use one-based defaults.
- Change made: Offset now uses `(page - 1) * limit`.

### 3. Complete task priority bug
- Where it lives: `src/services/taskService.js`, function `completeTask`.
- Why it happens: The completion update payload hardcodes `priority: 'medium'` and overwrites existing priority.
- Impact: Completing a high-priority task silently downgrades it.

## Assign Endpoint Design Decisions
- New route added at `PATCH /tasks/:id/assign` in `src/routes/tasks.js`.
- Validation is done at the route boundary to fail early with `400` for missing, empty, or non-string assignee.
- Existence is checked with `findById` before update so missing tasks return `404` with a stable error payload.
- Assignment uses `taskService.update(id, { assignee })` to reuse existing merge behavior and avoid adding service-specific assign logic.
- Reassignment intentionally overwrites the current value and returns `200` to keep behavior idempotent and simple.

## Surprises And Tradeoffs
- Surprise: The two service bugs became obvious immediately once I wrote strict behavior-first tests. The failing assertions made the root causes very clear.
- Tradeoff: I kept assignee validation in the route instead of moving it into shared validators because that kept the feature change focused and low-risk.
- Tradeoff: I intentionally left the status-filter and complete-task priority bugs unfixed because the assignment required fixing only pagination.

## What I Would Test Next
- Add integration coverage for query parsing edge cases like `page=0`, negative values, and non-numeric values.
- Add tests for whitespace-only assignee values and whether trimming should be persisted or only validated.
- Add assertions around timestamp formats and timezone behavior for `createdAt` and `completedAt`.
- Add tests around concurrent updates to confirm behavior under rapid repeated writes.

## Questions Before Production
- Should unknown `status` query filters return `400` instead of empty arrays for stricter client feedback?
- Should completing a task preserve priority permanently, or should priority become irrelevant when status is `done`?
- Should assignee values be normalized (trimmed, case policy) before storing?
- Do we want persistent storage and optimistic locking semantics before shipping beyond in-memory usage?

## Personal Reflection
From my perspective as the developer, this felt like a clean, focused API exercise where tests quickly paid off. The biggest "aha" moment was how fast the intentionally failing tests exposed hidden behavior issues. I felt comfortable with the route and service structure, but I would want clearer product decisions around status filtering behavior and assignee normalization before calling this production-ready.
