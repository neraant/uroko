import { expect, test } from "@playwright/test";

const isProductionBuild = Boolean(process.env.CI);

for (const [name, path] of [
  ["a page", "/sign-in"],
  ["a redirect", "/"],
  ["an API answer", "/api/rpc/unknown"],
] as const) {
  test(`${name} carries the security headers`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 });
    const headers = response.headers();

    expect(headers).toMatchObject({
      "content-security-policy": "frame-ancestors 'none'",
      "x-frame-options": "DENY",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "permissions-policy": "camera=(self), microphone=(self), display-capture=(self)",
    });
    expect("strict-transport-security" in headers).toBe(isProductionBuild);
  });
}
