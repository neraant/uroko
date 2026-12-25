import type { DbClientType } from "#src/client";
import { groupMemberTable, groupTable } from "#src/schema/group.schema";
import { profileTable, tutorSettingsTable } from "#src/schema/profile.schema";
import { studentTable } from "#src/schema/student.schema";
import { seedUser } from "./seed-user";

const GROUP_ID = "00000000-0000-4000-8000-000000000201";
const MIA_ID = "00000000-0000-4000-8000-000000000101";
const LEO_ID = "00000000-0000-4000-8000-000000000102";
const SOFIA_ID = "00000000-0000-4000-8000-000000000103";
const MIA_AT_SECOND_TUTOR_ID = "00000000-0000-4000-8000-000000000104";

export type SeededPeopleType = Awaited<ReturnType<typeof seedPeople>>;

export async function seedPeople(db: DbClientType, passwordHash: string) {
  const save = (role: "tutor" | "student" | "admin", email: string, name: string) =>
    seedUser(db, { name, email, role, passwordHash });

  const adminId = await save("admin", "admin@example.com", "Admin");
  const tutorId = await save("tutor", "tutor@example.com", "Anna Petrova");
  const secondTutorId = await save("tutor", "tutor2@example.com", "James Miller");
  const miaUserId = await save("student", "student@example.com", "Mia Novak");
  const leoUserId = await save("student", "student2@example.com", "Leo Brown");
  const sofiaUserId = await save("student", "student3@example.com", "Sofia Ivanova");

  await db
    .insert(profileTable)
    .values([
      { userId: adminId, locale: "en", timeZone: "Europe/London" },
      { userId: tutorId, locale: "ru", timeZone: "Europe/Warsaw" },
      { userId: secondTutorId, locale: "en", timeZone: "Europe/London" },
      { userId: miaUserId, locale: "en", timeZone: "Europe/Prague" },
      { userId: leoUserId, locale: "en", timeZone: "America/New_York" },
      { userId: sofiaUserId, locale: "ru", timeZone: "Europe/Warsaw" },
    ])
    .onConflictDoNothing();

  await db
    .insert(tutorSettingsTable)
    .values([
      { userId: tutorId, currency: "EUR", lessonPrice: 25_00 },
      { userId: secondTutorId, currency: "GBP", lessonPrice: 30_00, lessonDurationMinutes: 45 },
    ])
    .onConflictDoNothing();

  await db
    .insert(studentTable)
    .values([
      {
        id: MIA_ID,
        tutorId,
        userId: miaUserId,
        name: "Mia Novak",
        email: "student@example.com",
        subject: "English",
        level: "B1",
        lessonPrice: 25_00,
        currency: "EUR",
      },
      {
        id: LEO_ID,
        tutorId,
        userId: leoUserId,
        name: "Leo Brown",
        email: "student2@example.com",
        subject: "English",
        level: "A2",
        payerName: "Helen Brown",
        payerEmail: "helen.brown@example.com",
        currency: "EUR",
      },
      {
        id: SOFIA_ID,
        tutorId,
        userId: sofiaUserId,
        name: "Sofia Ivanova",
        email: "student3@example.com",
        subject: "English",
        level: "A2",
        currency: "EUR",
      },
      {
        id: MIA_AT_SECOND_TUTOR_ID,
        tutorId: secondTutorId,
        userId: miaUserId,
        name: "Mia Novak",
        subject: "Maths",
        lessonPrice: 30_00,
        currency: "GBP",
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(groupTable)
    .values({
      id: GROUP_ID,
      tutorId,
      name: "English A2",
      subject: "English",
      lessonPrice: 15_00,
      currency: "EUR",
    })
    .onConflictDoNothing();
  await db
    .insert(groupMemberTable)
    .values([
      { groupId: GROUP_ID, studentId: LEO_ID },
      { groupId: GROUP_ID, studentId: SOFIA_ID, lessonPrice: 12_00 },
    ])
    .onConflictDoNothing();

  return {
    tutorId,
    secondTutorId,
    miaUserId,
    leoUserId,
    sofiaUserId,
    studentIds: { mia: MIA_ID, leo: LEO_ID, sofia: SOFIA_ID, miaAtSecondTutor: MIA_AT_SECOND_TUTOR_ID },
    groupId: GROUP_ID,
  };
}
