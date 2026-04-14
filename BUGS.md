# Bugs Found While Testing

## 1. Status filtering uses substring matching instead of exact status
Expected behavior: Filtering by status should return only tasks whose status exactly matches the requested value.

Actual behavior: Filtering uses substring logic, so partial strings such as "in" return tasks with status "in_progress".

Where in code: `src/services/taskService.js` in `getByStatus`.

Why it happens: The code calls `t.status.includes(status)` instead of strict equality.

How discovered: While writing `taskService` tests, the assertion in "does not return tasks when the filter is only a status substring" failed.

Fix: Replace substring matching with strict equality (`t.status === status`).

## 2. Pagination skips the first page of results (Fixed in taskService.js)
Expected behavior: Page 1 with limit 2 should return the first two tasks.

Actual behavior: Page 1 starts from index 2 and skips the first records.

Where in code: `src/services/taskService.js` in `getPaginated`.

Why it happens: The offset used `page * limit`, which is incorrect for 1-based page numbers.

How discovered: While writing pagination tests, the assertion in "returns the first two tasks when requesting page one with a limit of two" failed.

Fix: Use `(page - 1) * limit` for offset calculation.

## 3. Completing a task resets priority to medium
Expected behavior: Completing a task should preserve its existing priority value.

Actual behavior: Completing a task overwrites priority to "medium".

Where in code: `src/services/taskService.js` in `completeTask`.

Why it happens: The completion payload hardcodes `priority: 'medium'` when constructing the updated task object.

How discovered: While writing `completeTask` tests, the assertion in "keeps the existing high priority after completion" failed.

Fix: Remove the hardcoded priority override and keep the current priority from the original task.
