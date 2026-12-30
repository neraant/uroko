import { type Browser, expect, type Page } from "@playwright/test";
import { createUser, fillSignIn } from "./helpers";

export const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

export async function openAs(
  browser: Browser,
  role: "tutor" | "student",
  name: string,
  options: Parameters<Browser["newContext"]>[0] = {},
): Promise<Page> {
  const { email } = await createUser(role, name);
  const page = await (await browser.newContext({ reducedMotion: "reduce", ...options })).newPage();
  await page.goto("/sign-in");
  await fillSignIn(page, email);
  await page.waitForURL("/dashboard");
  return page;
}

export async function call<T>(
  page: Page,
  method: "GET" | "POST" | "PUT" | "PATCH",
  path: string,
  data?: object,
): Promise<T> {
  const response = await page.request.fetch(`/api/v1${path}`, { method, data });
  expect(response.ok(), `${method} ${path}: ${response.status()}`).toBe(true);
  return (await response.json().catch(() => null)) as T;
}

export const addStudent = async (tutor: Page, name: string) =>
  (await call<{ id: string }>(tutor, "POST", "/students", { name })).id;

export async function connect(tutor: Page, student: Page, studentId: string): Promise<void> {
  await call(tutor, "POST", `/students/${studentId}/invitation`, { email: null, locale: "en" });
  const { url } = await call<{ url: string }>(tutor, "GET", `/students/${studentId}/access`);
  await call(student, "POST", `/invitations/${new URL(url).pathname.split("/").pop()}/accept`);
}

export const toHomework = (studentIds: string[], dueAt: Date) => ({
  title: "Essay about autumn",
  description: "Two pages about your favourite season.",
  links: [],
  fileIds: [],
  dueAt,
  groupId: null,
  studentIds,
  lessonId: null,
  isAssigned: true,
});

export const inDays = (days: number) => new Date(Date.now() + days * 24 * 3_600_000);
