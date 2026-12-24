import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBrevoEmail } from "#src/shared/service/email/email.brevo.adapter";
import { EmailNotSentError } from "#src/shared/service/email/email.port";

const MESSAGE = {
  idempotencyKey: "0b0f6c0e-5a0e-4a52-9d53-2f5d3f2c7f11",
  to: { email: "ada@example.com", name: "Ada" },
  subject: "Hello",
  html: "<p>Hello</p>",
  text: "Hello",
};

describe("Brevo", () => {
  const fetchFake = vi.fn<typeof fetch>();
  const email = createBrevoEmail({ apiKey: "key", from: "no-reply@example.com", replyTo: "help@example.com" });

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchFake);
    fetchFake.mockReset().mockResolvedValue(Response.json({ messageId: "<1@brevo>" }, { status: 201 }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function readRequest(): Record<string, unknown> {
    const body = fetchFake.mock.calls[0]?.[1]?.body;
    return JSON.parse(typeof body === "string" ? body : "") as Record<string, unknown>;
  }

  it("sends the message in the format of Brevo", async () => {
    await email.send(MESSAGE);

    expect(fetchFake.mock.calls[0]?.[0]).toBe("https://api.brevo.com/v3/smtp/email");
    expect(fetchFake.mock.calls[0]?.[1]).toMatchObject({ method: "POST", headers: { "api-key": "key" } });
    expect(readRequest()).toEqual({
      sender: { email: "no-reply@example.com", name: "Uroko" },
      replyTo: { email: "help@example.com" },
      to: [{ email: "ada@example.com", name: "Ada" }],
      subject: "Hello",
      htmlContent: "<p>Hello</p>",
      textContent: "Hello",
      headers: { idempotencyKey: MESSAGE.idempotencyKey },
    });
  });

  it("does not let user text become a Brevo placeholder", async () => {
    const injection = "{{{contact.EMAIL}}} {% if 1 %}";
    await email.send({ ...MESSAGE, subject: injection, html: injection, text: injection });

    const { subject, htmlContent, textContent } = readRequest();
    expect(htmlContent).toBe("&#123;&#123;{contact.EMAIL}}} &#123;% if 1 %}");
    for (const content of [subject, htmlContent, textContent]) {
      expect(content).not.toMatch(/\{[{%#]/);
    }
  });

  it("cuts a long name to the limit of Brevo without splitting an emoji", async () => {
    await email.send({ ...MESSAGE, to: { email: "ada@example.com", name: `${"a".repeat(69)}🎓` } });

    expect(readRequest().to).toEqual([{ email: "ada@example.com", name: "a".repeat(69) }]);
  });

  it("treats a repeated key as sent", async () => {
    fetchFake.mockResolvedValue(Response.json({ code: "duplicate_parameter", message: "" }, { status: 400 }));

    await expect(email.send(MESSAGE)).resolves.toBeUndefined();
  });

  it("reports a refusal without the address of the recipient", async () => {
    const message = "ada@example.com is not valid";
    fetchFake.mockResolvedValue(Response.json({ code: "invalid_parameter", message }, { status: 400 }));

    const error: unknown = await email.send(MESSAGE).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(EmailNotSentError);
    expect(String(error)).toContain("400 invalid_parameter");
    expect(String(error)).not.toContain("ada@example.com");
  });

  it("reports an answer that is not JSON", async () => {
    fetchFake.mockResolvedValue(new Response("Bad gateway", { status: 502 }));

    await expect(email.send(MESSAGE)).rejects.toThrow("502 unknown");
  });
});
