import { expect, it } from "vitest";
import { createEmailLayout } from "#src/shared/service/email/template/email.layout";

const INJECTION = `<img src=x onerror="alert('1')">&`;

it("escapes every value in HTML and keeps it readable in the text", () => {
  const { html, text } = createEmailLayout({
    locale: "en",
    subject: INJECTION,
    title: INJECTION,
    paragraphs: [INJECTION],
    action: { label: INJECTION, url: `https://example.com/?a=1&b="><img src=x>` },
    note: INJECTION,
  });

  expect(html).not.toContain("<img");
  expect(html).toContain('href="https://example.com/?a=1&amp;b=&quot;&gt;&lt;img src=x&gt;"');
  expect(text).toContain(INJECTION);
});

it("keeps the subject on one line", () => {
  const action = { label: "Open", url: "https://example.com" };
  const { subject } = createEmailLayout({
    locale: "en",
    subject: "Lesson\r\nBcc: eve@example.com",
    title: "",
    paragraphs: [],
    action,
  });

  expect(subject).toBe("Lesson Bcc: eve@example.com");
});
