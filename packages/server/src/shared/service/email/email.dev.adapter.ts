import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { writeDevFile } from "#src/shared/service/dev.file";
import type { EmailPortType } from "#src/shared/service/email/email.port";

export function createDevEmail(dataDir: string): EmailPortType {
  return {
    send: async (message) => {
      const id = `${Date.now()}-${randomUUID()}`;
      const mail = { id, sentAt: new Date().toISOString(), ...message };
      await writeDevFile(join(dataDir, "mail", `${id}.json`), JSON.stringify(mail, null, 2));
    },
  };
}
