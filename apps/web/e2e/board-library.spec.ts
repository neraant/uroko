import { expect, type Page, test } from "@playwright/test";
import { changeLanguage, signUp } from "./helpers";

const LIST_RPC = "**/api/rpc/board/list";
const DELETE_RPC = "**/api/rpc/board/delete";
const PAGE_SIZE = 20;

test.use({ contextOptions: { reducedMotion: "reduce" } });

const items = (page: Page) =>
  page
    .getByRole("main")
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading") });
const dialog = (page: Page) => page.getByRole("dialog");
const canvas = (page: Page) => page.locator("canvas.interactive");

async function createByApi(page: Page, name: string): Promise<string> {
  const response = await page.request.post("/api/v1/boards", { data: { name } });
  expect(response.status()).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

async function chooseAction(page: Page, board: string, action: string): Promise<void> {
  await page.getByRole("button", { name: `Actions for ${board}`, exact: true }).click();
  await page.getByRole("menuitem", { name: action }).click();
}

async function addRectangle(page: Page): Promise<void> {
  await expect(canvas(page)).toBeVisible({ timeout: 30_000 });
  const box = await canvas(page).boundingBox();
  if (!box) {
    throw new Error("The canvas is not visible");
  }
  await page.getByTitle(/^Rectangle/).click();
  await page.mouse.move(box.x + 300, box.y + 150);
  await page.mouse.down();
  await page.mouse.move(box.x + 400, box.y + 250, { steps: 8 });
  const saved = page.waitForResponse((response) => {
    const body = response.request().postData() ?? "";
    return response.url().includes("board/save") && body.includes('"change"');
  });
  await page.mouse.up();
  expect((await saved).ok()).toBe(true);
  await expect(page.getByRole("main").getByRole("status")).toHaveText("Saved");
}

async function countRectangles(page: Page): Promise<number> {
  await expect(canvas(page)).toBeVisible({ timeout: 30_000 });
  await page.getByTitle(/^Selection/).click();
  await page.evaluate(() => navigator.clipboard.writeText(""));
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+c");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  await page.keyboard.press("Escape");
  const { elements } = JSON.parse(text || '{"elements":[]}') as { elements: { type: string }[] };
  return elements.filter(({ type }) => type === "rectangle").length;
}

test("a tutor creates, renames, copies and deletes a whiteboard", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await signUp(page);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/boards");
  await expect(page.getByText("No whiteboards yet")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("empty.png") });

  await page.getByRole("button", { name: "Create the first whiteboard" }).click();
  await dialog(page).getByRole("button", { name: "Create" }).click();
  await expect(dialog(page).getByLabel("Name")).toHaveAccessibleDescription("Fill in this field");
  await dialog(page).getByLabel("Name").fill("Fractions");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/boards\/[\w-]{36}$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Fractions" })).toBeVisible();
  await addRectangle(page);

  await page.getByRole("link", { name: "Whiteboards" }).click();
  await chooseAction(page, "Fractions", "Rename");
  await dialog(page).getByLabel("Name").fill("Fractions, grade 5");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(items(page)).toHaveCount(1);
  await expect(items(page)).toContainText("Fractions, grade 5");

  await chooseAction(page, "Fractions, grade 5", "Make a copy");
  await expect(dialog(page).getByLabel("Name")).toHaveValue("Fractions, grade 5 (copy)");
  await dialog(page).getByRole("button", { name: "Copy" }).click();
  await expect(page.getByText("Copy created")).toBeVisible();
  await expect(items(page)).toHaveCount(2);
  await expect(items(page).first()).toContainText("Fractions, grade 5 (copy)");
  await page.screenshot({ path: testInfo.outputPath("library.png") });

  await page.route(DELETE_RPC, (route) => route.fulfill({ status: 500, json: {} }));
  await chooseAction(page, "Fractions, grade 5", "Delete");
  const confirmation = page.getByRole("alertdialog");
  await confirmation.getByRole("button", { name: "Delete" }).click();
  await expect(confirmation.getByRole("alert")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("delete-failed.png") });
  await page.unroute(DELETE_RPC);
  await confirmation.getByRole("button", { name: "Delete" }).click();
  await expect(confirmation).toBeHidden();
  await page.reload();
  await expect(items(page)).toHaveCount(1);

  await page.getByRole("link", { name: "Fractions, grade 5 (copy)" }).click();
  await expect.poll(() => countRectangles(page)).toBe(1);
});

test("a whiteboard made from a template does not change the template", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await signUp(page);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(`/boards/${await createByApi(page, "Fractions")}`);
  await addRectangle(page);

  await page.goto("/boards/templates");
  await expect(page.getByText("No templates yet")).toBeVisible();
  await page.getByRole("navigation", { name: "Whiteboards" }).getByRole("link", { name: "My whiteboards" }).click();
  await chooseAction(page, "Fractions", "Save as template");
  await dialog(page).getByLabel("Name").fill("Fractions template");
  await page.screenshot({ path: testInfo.outputPath("save-template.png") });
  await dialog(page).getByRole("button", { name: "Save template" }).click();
  await expect(page.getByText("Template saved")).toBeVisible();
  await expect(items(page)).toHaveCount(1);

  await page.getByRole("link", { name: "Templates" }).click();
  await expect(page.getByRole("button", { name: "Use Fractions template" })).toBeVisible();
  await expect(items(page)).toHaveCount(1);
  await page.screenshot({ path: testInfo.outputPath("templates.png") });
  await page.getByRole("button", { name: "Use Fractions template" }).click();
  await dialog(page).getByLabel("Name").fill("Monday lesson");
  await dialog(page).getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Monday lesson" })).toBeVisible();
  await expect.poll(() => countRectangles(page)).toBe(1);
  await addRectangle(page);
  await expect.poll(() => countRectangles(page)).toBe(2);

  await page.goto("/boards/templates");
  await page.getByRole("link", { name: "Fractions template" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Fractions template" })).toBeVisible();
  await expect(page.getByText("Template", { exact: true })).toBeVisible();
  await expect.poll(() => countRectangles(page)).toBe(1);
  await page.screenshot({ path: testInfo.outputPath("template.png") });
});

test("the library loads more, and a failure can be retried", async ({ page }, testInfo) => {
  await signUp(page);
  for (let number = 1; number <= PAGE_SIZE + 1; number++) {
    await createByApi(page, `Board ${number}`);
  }
  await page.goto("/boards");
  await expect(items(page)).toHaveCount(PAGE_SIZE);

  await page.route(LIST_RPC, (route) => route.fulfill({ status: 500, json: {} }));
  await page.getByRole("button", { name: "Load more" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Something went wrong" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("list-error.png"), fullPage: true });
  await page.unroute(LIST_RPC);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(items(page)).toHaveCount(PAGE_SIZE + 1);
  await expect(page.getByRole("button", { name: "Load more" })).toBeHidden();
});

test("the library works with a keyboard on a phone in Russian", async ({ page }, testInfo) => {
  const { name } = await signUp(page);
  const id = await createByApi(page, "Дроби и проценты для пятого класса");
  await page.request.post(`/api/v1/boards/${id}/copies`, {
    data: { name: "Шаблон урока по дробям", kind: "template" },
  });
  await changeLanguage(page, name, "ru");
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/boards");
  await page.getByRole("button", { name: "Действия: Дроби и проценты для пятого класса" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Переименовать" })).toBeFocused();
  await page.screenshot({ path: testInfo.outputPath("menu-ru.png") });
  await page.keyboard.press("Enter");
  await expect(dialog(page).getByLabel("Название")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Дроби");
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toBeHidden();
  await expect(page.getByRole("link", { name: "Дроби", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Шаблоны" }).click();
  await expect(page.getByRole("button", { name: "Использовать Шаблон урока по дробям" })).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: testInfo.outputPath("templates-ru.png") });
});
