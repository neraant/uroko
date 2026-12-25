import { expect, type Page, test } from "@playwright/test";
import { signUp, waitForForm } from "./helpers";

const LIST_RPC = "**/api/rpc/example/list";
const PAGE_SIZE = 20;

async function createByApi(page: Page, title: string): Promise<void> {
  const response = await page.request.post("/api/v1/examples", { data: { title } });
  expect(response.status()).toBe(201);
}

async function openExamples(page: Page): Promise<void> {
  await page.goto("/examples");
  await waitForForm(page);
}

async function submitTitle(page: Page, title: string): Promise<void> {
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByRole("button", { name: "Create" }).click();
}

test("a created example is listed and stays after a reload", async ({ page }, testInfo) => {
  await signUp(page);
  await openExamples(page);
  await expect(page).toHaveTitle("Examples | Uroko");
  await expect(page.getByText("No examples yet")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("empty.png"), fullPage: true });

  await page.getByRole("button", { name: "Create" }).click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveAccessibleDescription("Fill in this field");

  await submitTitle(page, "First");
  await expect(page.getByRole("heading", { name: "First" })).toBeVisible();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("");
  await expect(page.getByText("No examples yet")).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath("created.png"), fullPage: true });

  await page.reload();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "First" })).toBeVisible();
});

test("a taken title shows an error on the field and creates nothing", async ({ page }, testInfo) => {
  await signUp(page);
  await createByApi(page, "Twice");
  await openExamples(page);

  const answer = page.waitForResponse("**/api/rpc/example/create");
  await submitTitle(page, "Twice");

  expect((await answer).status()).toBe(409);
  await expect(page.getByLabel("Title", { exact: true })).toHaveAccessibleDescription("This title already exists");
  await page.screenshot({ path: testInfo.outputPath("title-taken.png"), fullPage: true });

  await page.reload();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(1);
});

test("an example is renamed, but not to a taken title", async ({ page }, testInfo) => {
  await signUp(page);
  await createByApi(page, "Taken");
  await createByApi(page, "Draft");
  await openExamples(page);

  await page
    .getByRole("main")
    .getByRole("listitem")
    .filter({ hasText: "Draft" })
    .getByRole("button", { name: "Rename" })
    .click();
  const newTitle = page.getByLabel("New title");
  await newTitle.fill("Taken");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(newTitle).toHaveAccessibleDescription("This title already exists");
  await page.screenshot({ path: testInfo.outputPath("rename-taken.png"), fullPage: true });

  await newTitle.fill("Final");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Final" })).toBeVisible();
  await expect(newTitle).toBeHidden();

  await page.reload();
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["Final", "Taken"]);
});

test("load more adds the next page, and a failure can be retried", async ({ page }, testInfo) => {
  await signUp(page);
  for (let number = 1; number <= PAGE_SIZE + 1; number++) {
    await createByApi(page, `Example ${number}`);
  }
  let answers = 0;
  page.on("response", (response) => (answers += response.url().endsWith("/example/list") ? 1 : 0));
  await openExamples(page);
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(PAGE_SIZE);
  // The page loads the list once more when it starts to listen for changes.
  await expect.poll(() => answers).toBe(2);
  await expect(page.getByRole("heading", { name: "Example 1", exact: true })).toBeHidden();

  await page.route(LIST_RPC, (route) => route.fulfill({ status: 500, json: {} }));
  await page.getByRole("button", { name: "Load more" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Something went wrong" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(PAGE_SIZE);
  await page.screenshot({ path: testInfo.outputPath("list-error.png"), fullPage: true });

  await page.unroute(LIST_RPC);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(PAGE_SIZE + 1);
  await expect(page.getByRole("heading", { name: "Example 1", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Load more" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Try again" })).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath("all-loaded.png"), fullPage: true });
});

test("another tab shows a change without a reload, and catches up after losing the connection", async ({
  page,
  context,
}, testInfo) => {
  await signUp(page);
  const connected = page.waitForResponse("**/api/realtime?*");
  await openExamples(page);
  await connected;
  const other = await context.newPage();
  await openExamples(other);

  await submitTitle(other, "Live");
  await expect(page.getByRole("heading", { name: "Live" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("live.png"), fullPage: true });

  await context.setOffline(true);
  await createByApi(page, "Missed");
  await expect(page.getByRole("heading", { name: "Live" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Missed" })).toBeHidden();
  await context.setOffline(false);
  await expect(page.getByRole("heading", { name: "Missed" })).toBeVisible();
});
