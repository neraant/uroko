import { toReturnPath, withReturnPath } from "@workspace/contract/auth/auth.return-path";
import { expect, test } from "vitest";

test.each([
  ["/students/1?tab=notes#last", "/students/1?tab=notes#last"],
  ["/invite/abc", "/invite/abc"],
  ["/", null],
  ["students", null],
  ["https://example.com", null],
  ["//example.com", null],
  ["/\\example.com", null],
  ["/\t/example.com", null],
  ["/.//example.com", null],
  ["/api/auth/verify-email?token=1", null],
  ["javascript:alert(1)", null],
  [null, null],
])("the return address %s becomes %s", (value, path) => {
  expect(toReturnPath(value)).toBe(path);
});

test("a return address is added to an address with and without parameters", () => {
  expect(withReturnPath("/sign-in", "/students?page=2")).toBe("/sign-in?next=%2Fstudents%3Fpage%3D2");
  expect(withReturnPath("/sign-in?reset=1", "/students")).toBe("/sign-in?reset=1&next=%2Fstudents");
  expect(withReturnPath("/sign-in", "//example.com")).toBe("/sign-in");
});
