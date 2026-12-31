import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { AcceptInvitationUseCase } from "#src/module/invitation/application/accept-invitation.use-case";
import { DisconnectStudentUseCase } from "#src/module/invitation/application/disconnect-student.use-case";
import { GetInvitedRoleUseCase } from "#src/module/invitation/application/get-invited-role.use-case";
import { GetStudentAccessUseCase } from "#src/module/invitation/application/get-student-access.use-case";
import { InviteStudentUseCase } from "#src/module/invitation/application/invite-student.use-case";
import type {
  InvitationTransactionType,
  StudentPortType,
  StudentSignUpPortType,
  UserPortType,
} from "#src/module/invitation/application/port/invitation.port";
import { PreviewInvitationUseCase } from "#src/module/invitation/application/preview-invitation.use-case";
import { RevokeInvitationUseCase } from "#src/module/invitation/application/revoke-invitation.use-case";
import {
  createInvitationEmailJob,
  INVITATION_EMAIL_KIND,
} from "#src/module/invitation/application/send-invitation-email.job";
import { SignUpInvitedUseCase } from "#src/module/invitation/application/sign-up-invited.use-case";
import { StudentAccessReader } from "#src/module/invitation/application/student-access.reader";
import { InvitationDrizzleRepository } from "#src/module/invitation/infrastructure/invitation.drizzle.repository";
import { createInvitationLink } from "#src/module/invitation/infrastructure/invitation.link";
import { createInvitationRouter } from "#src/module/invitation/transport/invitation.router";
import type { createTransactionalEventBus } from "#src/shared/event/event.bus";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";
import type { EmailPortType } from "#src/shared/service/email/email.port";

type InvitationModuleDepsType = {
  db: DatabaseType;
  services: { email: Pick<EmailPortType, "send"> };
  config: { secret: string; baseUrl: string };
  outbox: { bindTo: (client: DbClientType) => OutboxPortType };
  publish: ReturnType<typeof createTransactionalEventBus<TransactionType>>["publish"];
  modules: () => {
    student: { api: { links: (client?: DbClientType) => StudentPortType } };
    auth: { api: UserPortType & StudentSignUpPortType };
  };
};

export function createInvitationModule({ db, services, config, outbox, publish, modules }: InvitationModuleDepsType) {
  const link = createInvitationLink(config);
  const invitations = new InvitationDrizzleRepository(db);
  const users: UserPortType = { findUser: (userId) => modules().auth.api.findUser(userId) };
  const accounts: StudentSignUpPortType = {
    signUpStudent: (...args) => modules().auth.api.signUpStudent(...args),
  };
  const students: Pick<StudentPortType, "findCard"> = {
    findCard: (id) => modules().student.api.links().findCard(id),
  };
  const getInvitedRole = new GetInvitedRoleUseCase(invitations, link);
  const access = new StudentAccessReader(users, link);

  const transaction: InvitationTransactionType = (work) =>
    db.transaction((tx) =>
      work({
        invitations: new InvitationDrizzleRepository(tx),
        students: modules().student.api.links(tx),
        outbox: outbox.bindTo(tx),
        publish: (event) => publish(tx, event),
      }),
    );

  return {
    api: {
      getInvitedRole: (path: string) => getInvitedRole.execute(path),
      hasInvited: (tutorId: string) => invitations.existsForTutor(tutorId),
    },
    router: createInvitationRouter({
      getAccess: new GetStudentAccessUseCase(students, invitations, access),
      invite: new InviteStudentUseCase(transaction, link, access),
      revoke: new RevokeInvitationUseCase(transaction, invitations, access),
      disconnect: new DisconnectStudentUseCase(transaction, access),
      preview: new PreviewInvitationUseCase({ invitations, students, users, link }),
      signUp: new SignUpInvitedUseCase(invitations, students, accounts, link),
      accept: new AcceptInvitationUseCase(transaction, link),
    }),
    events: {},
    outbox: {
      [INVITATION_EMAIL_KIND]: createInvitationEmailJob({ invitations, students, users, link, email: services.email }),
    },
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
