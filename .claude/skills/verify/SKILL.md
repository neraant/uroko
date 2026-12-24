---
name: verify
description: Prove a user-visible change in the running app with Playwright and screenshots. Use after changing UI, routes or API behavior, and before opening a PR.
---

# Verify

Passing unit tests do not prove that the feature works for a user. Drive the real app and look at the result.

`pnpm e2e` starts the app on port 3107 with its own database, `app_e2e`. It does not touch the dev server or the dev database. It needs `pnpm db:start`.

## Steps

1. List the acceptance criteria in `SPEC.md` that the change affects.
2. Extend a spec in `apps/web/e2e/` or add one, following the existing specs. One main flow per feature and the failure that matters most are enough: rules and edge cases belong in use-case tests. Go through the real path: open the page, fill in the form, click. Find elements by role and label. Create data through the UI or the public API, not by writing to the database.
3. Assert the visible result, and that one failure (invalid input, no access, duplicate).
4. Check the side effect separately from the screen: call the API with the same session (`page.request`), or reload the page and check that the data is still there.
5. Save a screenshot of each important state. First wait for its content with `await expect(...).toBeVisible()`, or you will capture the loading screen:

   ```ts
   await page.screenshot({ path: testInfo.outputPath("created.png"), fullPage: true });
   ```

6. Run `pnpm e2e <spec file>` while working and the full `pnpm e2e` at the end.
7. Open every screenshot under `apps/web/test-results/` with the Read tool. Look for broken layout, missing text, error messages and wrong data. A file you did not open is not evidence.

If a run fails, read the error and the trace, then fix the cause. Do not add sleeps or retries, or loosen assertions, to make it pass.

## Report

For each criterion: the spec that covers it, what the screenshot shows (with its path), and the side effect you checked. State plainly what you did not verify. Put the same evidence in the PR description.
