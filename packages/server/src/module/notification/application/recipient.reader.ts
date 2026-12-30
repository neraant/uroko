import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";
import type {
  PreferencesPortType,
  RecipientType,
  StudentCardPortType,
} from "#src/module/notification/application/port/notification.port";

export class RecipientReader {
  constructor(
    private readonly students: StudentCardPortType,
    private readonly preferences: PreferencesPortType,
  ) {}

  async read(userId: string): Promise<RecipientType> {
    const cards = await this.students.listOfUser(userId);
    return { userId, ownStudentIds: cards.map(({ id }) => id) };
  }

  async readFormat(userId: string): Promise<{ locale: LocaleType; timeZone: string }> {
    const saved = await this.preferences.findPreferences(userId);
    return { locale: saved?.locale ?? Locale.En, timeZone: saved?.timeZone ?? "UTC" };
  }
}
