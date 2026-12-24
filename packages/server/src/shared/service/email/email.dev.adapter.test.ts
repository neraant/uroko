import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { createDevEmail, type DevEmailType } from "#src/shared/service/email/email.dev.adapter";

const CONTENT = { subject: "Hello", html: "<p>Hello</p>", text: "Hello" };
const FIRST_KEY = "0b0f6c0e-5a0e-4a52-9d53-2f5d3f2c7f11";
const SECOND_KEY = "5c1c7f7e-0c39-4d0c-8a38-6f0b7f3e9a22";

let dataDir: string;
let email: DevEmailType;

beforeEach(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "email-"));
  email = createDevEmail({ dataDir, baseUrl: "http://localhost:3000" });
});

afterEach(async () => {
  await rm(dataDir, { recursive: true });
});

it("does not deliver a retry twice, like Brevo", async () => {
  const message = { ...CONTENT, idempotencyKey: FIRST_KEY, to: { email: "ada@example.com" } };
  await email.send(message);
  await email.send(message);

  expect(await email.mailbox.list({})).toHaveLength(1);
});

it("finds the emails of one recipient", async () => {
  expect(await email.mailbox.list({})).toEqual([]);

  await email.send({ ...CONTENT, idempotencyKey: FIRST_KEY, to: { email: "ada@example.com" } });
  await email.send({ ...CONTENT, idempotencyKey: SECOND_KEY, to: { email: "grace@example.com" } });

  expect(await email.mailbox.list({ to: "grace@example.com" })).toMatchObject([{ id: SECOND_KEY }]);
});
