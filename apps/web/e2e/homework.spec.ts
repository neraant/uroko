import { expect, type Page, test } from "@playwright/test";
import { TEXT_FILE } from "./sample-files";
import { signUp, waitForForm } from "./helpers";

const PAGE_READY_MS = 15_000;

async function addStudent(page: Page, name: string): Promise<void> {
  await page.goto("/students");
  await page.getByRole("button", { name: "Add student" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name", { exact: true }).fill(name);
  await dialog.getByRole("button", { name: "Add student" }).click();
  await expect(page).toHaveURL(/\/students\/[\w-]+\/lessons$/, { timeout: PAGE_READY_MS });
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible({ timeout: PAGE_READY_MS });
}

async function chooseDay(page: Page, label: string, date: Date): Promise<void> {
  const month = new Intl.DateTimeFormat("en", { month: "long" }).format(date);
  const day = new RegExp(`${month} ${date.getDate()}(st|nd|rd|th), ${date.getFullYear()}`);
  await page.getByLabel(label, { exact: true }).click();
  const shown = new Date();
  if (date.getMonth() !== shown.getMonth() || date.getFullYear() !== shown.getFullYear()) {
    await page.getByRole("button", { name: date < shown ? /previous month/i : /next month/i }).click();
  }
  await page.getByRole("button", { name: day }).click();
}

test("a draft goes to the library and is used again", async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  await signUp(page);
  await page.goto("/homework");
  await expect(page.getByRole("heading", { name: "No homework yet" })).toBeVisible();
  await page.getByRole("link", { name: "New homework" }).click();
  await waitForForm(page);

  await page.getByRole("button", { name: "Add a link" }).click();
  await page.getByLabel("Link 1", { exact: true }).fill("example.com");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByLabel("Title")).toHaveAccessibleDescription("Fill in this field");
  await expect(page.getByLabel("Link 1", { exact: true })).toHaveAccessibleDescription(/Enter a full link/);
  await page.screenshot({ path: testInfo.outputPath("form-errors.png"), fullPage: true });

  await page.getByLabel("Title").fill("Essay about autumn");
  await page.getByLabel("Description").fill("Two pages.\nUse at least five new words.");
  await page.getByLabel("Link 1", { exact: true }).fill("https://example.com/autumn");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("heading", { name: "Essay about autumn" })).toBeVisible();
  await expect(page.getByRole("link", { name: "https://example.com/autumn" })).toBeVisible();

  await page.getByRole("button", { name: "Save to library" }).click();
  await expect(page.getByText("Saved to the library")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("draft.png"), fullPage: true });

  const desktop = page.viewportSize();
  await page.setViewportSize({ width: 375, height: 700 });
  await page.screenshot({ path: testInfo.outputPath("draft-phone.png") });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.setViewportSize(desktop ?? { width: 1280, height: 720 });

  await page.goto("/homework/library");
  await page.getByRole("link", { name: "Essay about autumn" }).click();
  await page.getByRole("link", { name: "Use" }).click();
  await waitForForm(page);
  await expect(page.getByLabel("Description")).toHaveValue("Two pages.\nUse at least five new words.");
  await page.getByLabel("Title").fill("Essay about winter");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("heading", { name: "Essay about winter" })).toBeVisible();

  await page.goto("/homework/drafts");
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText([
    "Essay about winter",
    "Essay about autumn",
  ]);
  await page.screenshot({ path: testInfo.outputPath("drafts.png"), fullPage: true });

  await page.getByRole("link", { name: "Essay about winter" }).click();
  await page.getByRole("link", { name: "Edit" }).click();
  await waitForForm(page);
  await page.getByLabel("Title").fill("Essay about snow");
  await page.getByRole("button", { name: "Remove link 1" }).click();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("heading", { name: "Essay about snow" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Essay about snow" })).toBeVisible();
  await expect(page.getByRole("link", { name: "https://example.com/autumn" })).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath("edited.png"), fullPage: true });

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL("/homework/drafts");
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText(["Essay about autumn"]);
});

test("a tutor assigns homework to part of a group, with a due date, a file and a lesson", async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000);
  await signUp(page);
  await page.goto("/students");
  await page.getByRole("button", { name: "Add the first student" }).click();
  const studentDialog = page.getByRole("dialog");
  await studentDialog.getByLabel("Name", { exact: true }).fill("Leo Brown");
  await studentDialog.getByRole("button", { name: "Add student" }).click();
  await expect(page).toHaveURL(/\/students\/[\w-]+\/lessons$/, { timeout: PAGE_READY_MS });
  await expect(page.getByRole("heading", { level: 1, name: "Leo Brown" })).toBeVisible({ timeout: PAGE_READY_MS });
  await addStudent(page, "Mia Novak");

  await page.goto("/groups");
  await page.getByRole("button", { name: "New group" }).click();
  const groupDialog = page.getByRole("dialog");
  await groupDialog.getByLabel("Name", { exact: true }).fill("English A2");
  await groupDialog.getByLabel("Lesson price per student").fill("15");
  const members = groupDialog.getByRole("combobox", { name: "Students" });
  for (const name of ["Leo Brown", "Mia Novak"]) {
    await members.fill(name);
    await page.getByRole("option", { name }).click();
  }
  await page.keyboard.press("Tab");
  await groupDialog.getByRole("button", { name: "Create group" }).click();
  await expect(page).toHaveURL(/\/groups\/[\w-]+$/, { timeout: PAGE_READY_MS });
  await expect(page.getByRole("heading", { level: 1, name: "English A2" })).toBeVisible({ timeout: PAGE_READY_MS });

  await page.goto("/calendar");
  await page.getByRole("link", { name: "New lesson" }).click();
  await waitForForm(page);
  await page.getByLabel("Student or group").fill("English A2");
  await page.getByRole("option", { name: "English A2" }).click();
  const tomorrow = new Date(Date.now() + 24 * 3_600_000);
  await chooseDay(page, "Date", tomorrow);
  await page.getByLabel("Start", { exact: true }).fill("18:00");
  await page.getByLabel("Start", { exact: true }).press("Tab");
  await page.getByRole("button", { name: "Create lesson" }).click();
  await expect(page).toHaveURL(/\/lessons\/[\w-]+$/, { timeout: PAGE_READY_MS });
  await expect(page.getByRole("heading", { level: 1, name: "English A2" })).toBeVisible({ timeout: PAGE_READY_MS });
  const lessonUrl = page.url();

  await page.getByRole("link", { name: "New homework" }).click();
  await expect(page).toHaveURL(/\/homework\/new\?lesson=/, { timeout: PAGE_READY_MS });
  await waitForForm(page);
  await expect(page.getByRole("combobox", { name: "Lesson" })).toHaveValue(/English A2/, { timeout: PAGE_READY_MS });
  await page.getByLabel("Title").fill("Group essay");
  await page.getByLabel("Choose files or drop them here").setInputFiles(TEXT_FILE);
  const uploaded = page.getByRole("list", { name: "Files" }).getByRole("listitem");
  await expect(uploaded.getByRole("status")).toHaveText("Uploaded", { timeout: PAGE_READY_MS });
  await page.getByRole("combobox", { name: "Group" }).click();
  await page.getByRole("option", { name: "English A2" }).click();
  await expect(page.getByRole("combobox", { name: "Students" })).toBeVisible();
  await page.getByRole("button", { name: "Remove Mia Novak" }).click();
  await expect(page.getByRole("button", { name: "Remove Leo Brown" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove Mia Novak" })).toBeHidden();

  const yesterday = new Date(Date.now() - 24 * 3_600_000);
  await chooseDay(page, "Due date", yesterday);
  await page.getByRole("button", { name: "Assign" }).click();
  await expect(page.getByText("This date has already passed. Choose a later one.")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("due-in-past.png"), fullPage: true });

  await chooseDay(page, "Due date", tomorrow);
  await page.getByRole("button", { name: "Assign" }).click();
  await expect(page).toHaveURL(/\/homework\/[\w-]+$/, { timeout: PAGE_READY_MS });
  await expect(page.getByRole("heading", { name: "Group essay" })).toBeVisible({ timeout: PAGE_READY_MS });
  await expect(page.getByRole("link", { name: "Vocabulary.txt" })).toBeVisible({ timeout: PAGE_READY_MS });
  await expect(page.getByText("Leo Brown")).toBeVisible();
  await expect(page.getByText("Mia Novak")).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath("assigned.png"), fullPage: true });

  await page.reload();
  await expect(page.getByRole("heading", { name: "Group essay" })).toBeVisible({ timeout: PAGE_READY_MS });
  await expect(page.getByRole("link", { name: "Vocabulary.txt" })).toBeVisible({ timeout: PAGE_READY_MS });

  await page.goto(lessonUrl);
  await expect(page.getByRole("heading", { name: "Homework" })).toBeVisible({ timeout: PAGE_READY_MS });
  await expect(page.getByRole("link", { name: "Group essay" })).toBeVisible({ timeout: PAGE_READY_MS });
  await page.screenshot({ path: testInfo.outputPath("lesson.png"), fullPage: true });

  await page.goto("/students");
  await page.getByRole("link", { name: "Leo Brown" }).click();
  await page.getByRole("navigation", { name: "Student", exact: true }).getByRole("link", { name: "Homework" }).click();
  await expect(page).toHaveURL(/\/students\/[\w-]+\/homework$/, { timeout: PAGE_READY_MS });
  await expect(page.getByRole("link", { name: "Group essay" })).toBeVisible({ timeout: PAGE_READY_MS });

  await page.goto("/students");
  await page.getByRole("link", { name: "Mia Novak" }).click();
  await page.getByRole("navigation", { name: "Student", exact: true }).getByRole("link", { name: "Homework" }).click();
  await expect(page).toHaveURL(/\/students\/[\w-]+\/homework$/, { timeout: PAGE_READY_MS });
  await expect(page.getByRole("heading", { name: "No homework yet" })).toBeVisible({ timeout: PAGE_READY_MS });
  await page.screenshot({ path: testInfo.outputPath("partial-group.png"), fullPage: true });
});
