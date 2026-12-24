import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { type DevMailType, devMailSchema } from "@workspace/contract/dev-mail/dev-mail.schema";
import { z } from "zod";
import { isMissingFile, readDevJson, toFileName, writeDevFile } from "#src/shared/service/dev.file";
import type { EmailMessageType, EmailPortType } from "#src/shared/service/email/email.port";
import { createSampleEmails } from "#src/shared/service/email/email.sample";

const LIST_LIMIT = 100;
// Brevo accepts only a UUID.
const keySchema = z.uuid();

type DevMailboxType = {
  list: (filter: { to?: string }) => Promise<DevMailType[]>;
  addSamples: () => Promise<void>;
};

export type DevEmailType = EmailPortType & { mailbox: DevMailboxType };

export function createDevEmail({ dataDir, baseUrl }: { dataDir: string; baseUrl: string }): DevEmailType {
  const mailDir = join(dataDir, "mail");

  async function send({ idempotencyKey, ...message }: EmailMessageType): Promise<void> {
    const path = join(mailDir, toFileName(keySchema.parse(idempotencyKey), "json"));
    if (await readDevJson(path)) {
      return;
    }
    const mail: DevMailType = { id: idempotencyKey, sentAt: new Date().toISOString(), ...message };
    await writeDevFile(path, JSON.stringify(mail, null, 2));
  }

  async function listFiles(): Promise<string[]> {
    try {
      return (await readdir(mailDir)).filter((name) => name.endsWith(".json"));
    } catch (error) {
      if (isMissingFile(error)) {
        return [];
      }
      throw error;
    }
  }

  return {
    send,
    mailbox: {
      list: async ({ to }) => {
        const contents = await Promise.all((await listFiles()).map((name) => readDevJson(join(mailDir, name))));
        return contents
          .map((content) => devMailSchema.parse(content))
          .filter((mail) => !to || mail.to.email === to)
          .sort((first, second) => second.sentAt.localeCompare(first.sentAt))
          .slice(0, LIST_LIMIT);
      },
      addSamples: async () => {
        for (const content of createSampleEmails(baseUrl)) {
          await send({ ...content, idempotencyKey: randomUUID(), to: { email: "ada@example.com", name: "Ada" } });
        }
      },
    },
  };
}
