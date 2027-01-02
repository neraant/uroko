import { expect, type Page, test } from "@playwright/test";
import { createUser, signIn, signUp } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const TUTOR_SECTIONS = [
  ["Dashboard", "/dashboard"],
  ["Calendar", "/calendar"],
  ["Students", "/students"],
  ["Groups", "/groups"],
  ["Chats", "/chats"],
  ["Whiteboards", "/boards"],
  ["Homework", "/homework"],
  ["Payments", "/payments"],
  ["Settings", "/settings/profile"],
] as const;

const menu = (page: Page) => page.getByRole("navigation", { name: "Main" });

async function signInAs(page: Page, role: "student" | "admin"): Promise<void> {
  const { email } = await createUser(role, "Mia Novak");
  await signIn(page, email);
}

test("a tutor opens every section from the menu", async ({ page }, testInfo) => {
  await signUp(page);
  await expect(menu(page).getByRole("link")).toHaveText(TUTOR_SECTIONS.map(([name]) => name));

  for (const [name, path] of TUTOR_SECTIONS) {
    await menu(page).getByRole("link", { name }).click();
    await expect(page).toHaveURL(({ pathname }) => pathname === path);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(menu(page).locator("[aria-current=page]")).toHaveText(name);
    await page.screenshot({ path: testInfo.outputPath(`${path.split("/")[1]}.png`) });
  }

  const response = await page.request.post("/api/v1/students", { data: { name: "Mia Novak" } });
  const { id } = (await response.json()) as { id: string };
  await page.goto(`/students/${id}`);
  await expect(page).toHaveURL(`/students/${id}/lessons`);
  const tabs = page.getByRole("navigation", { name: "Student", exact: true }).getByRole("link");
  await expect(tabs).toHaveText(["Lessons", "Homework", "Payments", "Notes"]);
  await tabs.filter({ hasText: "Payments" }).click();
  await expect(page).toHaveURL(`/students/${id}/payments`);
  await expect(page).toHaveTitle("Payments | Uroko");
  await expect(page.getByText("No charges yet")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("student-payments.png") });

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("not-found.png") });
});

test("on a phone the menu opens with a keyboard, leads to a section and closes", async ({ page }, testInfo) => {
  await signUp(page);
  await page.setViewportSize({ width: 390, height: 844 });

  await page.getByRole("button", { name: "Toggle sidebar" }).press("Enter");
  await expect(menu(page)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("menu.png") });
  await menu(page).getByRole("link", { name: "Homework" }).press("Enter");

  await expect(page).toHaveURL("/homework");
  await expect(menu(page)).toBeHidden();
  await page.getByRole("link", { name: "To review" }).click();
  await expect(page.getByText("Nothing to review")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("review.png") });
});

test("on a phone the open section is visible among the tabs", async ({ page }, testInfo) => {
  await signUp(page);
  await page.setViewportSize({ width: 390, height: 844 });

  for (const path of ["/settings/profile", "/settings/account", "/homework/review"]) {
    await page.goto(path);
    await expect(page.getByRole("main").locator("nav [aria-current=page]")).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: testInfo.outputPath(`${path.split("/")[2]}.png`) });
  }
});

test("a student sees only their own sections", async ({ page }, testInfo) => {
  await signInAs(page, "student");
  await expect(page).toHaveURL("/dashboard");
  await expect(menu(page).getByRole("link")).toHaveText([
    "Dashboard",
    "Calendar",
    "Homework",
    "Chats",
    "Payments",
    "Settings",
  ]);
  await expect(page.getByText("No lessons ahead")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("student.png") });

  for (const path of ["/students", "/groups/any", "/boards", "/homework/review", "/settings/teaching", "/admin/log"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  }
});

test("an admin starts in the settings and can open a tutor's screens", async ({ page }, testInfo) => {
  await signInAs(page, "admin");
  await expect(page).toHaveURL("/settings/profile");
  await expect(menu(page).getByRole("link")).toHaveText(["Settings"]);
  await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("admin.png") });

  await page.goto("/students");
  await expect(page.getByRole("heading", { level: 1, name: "Students" })).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("a screen that fails to load keeps the menu and recovers", async ({ page }, testInfo) => {
  await signUp(page);
  await page.route("**/api/rpc/student/list", (route) => route.fulfill({ status: 500, json: {} }));
  await page.goto("/students");

  await expect(page.getByRole("alert").filter({ hasText: "Something went wrong" })).toBeVisible();
  await expect(menu(page)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("error.png") });

  await page.unroute("**/api/rpc/student/list");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("No students yet")).toBeVisible();
});

test("an unknown address answers 404, an invitation opens without signing in", async ({ page }, testInfo) => {
  await page.goto("/invite/any-token");
  await expect(page).toHaveTitle("Invitation | Uroko");
  await page.screenshot({ path: testInfo.outputPath("invite.png") });

  await signUp(page);
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});
