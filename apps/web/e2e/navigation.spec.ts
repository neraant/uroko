import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { createDatabase } from "@workspace/database/client";
import { accountTable, userTable } from "@workspace/database/schema/auth.schema";
import { getTestDatabaseUrl } from "@workspace/database/testing";
import { PASSWORD, signIn, signUp } from "./helpers";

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
  const { db, close } = createDatabase(getTestDatabaseUrl("app_e2e"));
  const id = randomUUID();
  const email = `${role}-${id}@example.com`;
  try {
    await db.insert(userTable).values({ id, name: "Mia Novak", email, role, emailVerified: true });
    await db.insert(accountTable).values({
      id,
      accountId: id,
      providerId: "credential",
      userId: id,
      password: await hashPassword(PASSWORD),
    });
  } finally {
    await close();
  }
  await signIn(page, email);
}

test("a tutor opens every section from the menu", async ({ page }, testInfo) => {
  await signUp(page);
  await expect(menu(page).getByRole("link")).toHaveText(TUTOR_SECTIONS.map(([name]) => name));

  for (const [name, path] of TUTOR_SECTIONS) {
    await menu(page).getByRole("link", { name }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(menu(page).locator("[aria-current=page]")).toHaveText(name);
    await page.screenshot({ path: testInfo.outputPath(`${path.split("/")[1]}.png`) });
  }

  const response = await page.request.post("/api/v1/students", { data: { name: "Mia Novak" } });
  const { id } = (await response.json()) as { id: string };
  await page.goto(`/students/${id}`);
  await expect(page).toHaveURL(`/students/${id}/lessons`);
  await page.getByRole("navigation", { name: "Student", exact: true }).getByRole("link", { name: "Payments" }).click();
  await expect(page).toHaveURL(`/students/${id}/payments`);
  await expect(page).toHaveTitle("Payments | Uroko");
  await expect(page.getByText("No payments yet")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("student-payments.png") });

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("not-found.png") });
});

test("the lesson and its call show a place for every part", async ({ page }, testInfo) => {
  await signUp(page);
  const parts = page.getByRole("main").getByRole("heading", { level: 2 });

  await page.goto("/lessons/any");
  await expect(parts).toHaveText([
    "Call",
    "Materials",
    "Whiteboards",
    "Homework",
    "Recordings",
    "Attendance",
    "Payment",
  ]);
  await page.screenshot({ path: testInfo.outputPath("lesson.png"), fullPage: true });

  await page.goto("/lessons/any/call");
  await expect(parts).toHaveText(["Whiteboards", "Materials", "Plan", "Chat"]);
  await page.screenshot({ path: testInfo.outputPath("call.png"), fullPage: true });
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
  await expect(page.getByText("Your next lesson, homework and new messages")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("student.png") });

  for (const path of ["/students", "/groups/any", "/boards", "/homework/review", "/settings/teaching", "/admin/log"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  }
});

test("an admin starts in the admin section and can open a tutor's screens", async ({ page }, testInfo) => {
  await signInAs(page, "admin");
  await expect(page).toHaveURL("/admin");
  await menu(page).getByRole("link", { name: "Users" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
  await expect(menu(page).locator("[aria-current=page]")).toHaveText("Users");
  await page.screenshot({ path: testInfo.outputPath("admin.png") });

  await page.goto("/students");
  await expect(page.getByRole("heading", { level: 1, name: "Students" })).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("a screen that fails to load keeps the menu and recovers", async ({ page }, testInfo) => {
  await signUp(page);
  // TEMPLATE-EXAMPLE: use the first real page that loads data.
  await page.route("**/api/rpc/example/list", (route) => route.fulfill({ status: 500, json: {} }));
  await page.goto("/examples");

  await expect(page.getByRole("alert").filter({ hasText: "Something went wrong" })).toBeVisible();
  await expect(menu(page)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("error.png") });

  await page.unroute("**/api/rpc/example/list");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("No examples yet")).toBeVisible();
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
