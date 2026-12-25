import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { invitationContract } from "@workspace/contract/invitation/invitation.contract";
import type { AcceptInvitationUseCase } from "#src/module/invitation/application/accept-invitation.use-case";
import type { DisconnectStudentUseCase } from "#src/module/invitation/application/disconnect-student.use-case";
import type { GetStudentAccessUseCase } from "#src/module/invitation/application/get-student-access.use-case";
import type { InviteStudentUseCase } from "#src/module/invitation/application/invite-student.use-case";
import type { PreviewInvitationUseCase } from "#src/module/invitation/application/preview-invitation.use-case";
import type { RevokeInvitationUseCase } from "#src/module/invitation/application/revoke-invitation.use-case";
import type { SignUpInvitedUseCase } from "#src/module/invitation/application/sign-up-invited.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const os = implement(invitationContract).$context<RequestContextType>().use(requestContextMiddleware);
const authed = os.use(authedMiddleware);
const tutor = authed.use(requireWorkspaceRole(UserRole.Tutor));

export type InvitationUseCasesType = {
  getAccess: GetStudentAccessUseCase;
  invite: InviteStudentUseCase;
  revoke: RevokeInvitationUseCase;
  disconnect: DisconnectStudentUseCase;
  preview: PreviewInvitationUseCase;
  signUp: SignUpInvitedUseCase;
  accept: AcceptInvitationUseCase;
};

export function createInvitationRouter(useCases: InvitationUseCasesType) {
  return os.router({
    get: tutor.get.handler(({ input, context }) => useCases.getAccess.execute(context.scope, input)),
    create: tutor.create.handler(({ input, context }) => useCases.invite.execute(context.scope, input)),
    revoke: tutor.revoke.handler(({ input, context }) => useCases.revoke.execute(context.scope, input)),
    disconnect: tutor.disconnect.handler(({ input, context }) => useCases.disconnect.execute(context.scope, input)),
    preview: os.preview.handler(({ input }) => useCases.preview.execute(input)),
    signUp: os.signUp.handler(({ input, context }) => useCases.signUp.execute(input, context.headers)),
    accept: authed.accept.handler(({ input, context }) => useCases.accept.execute(context.scope, input)),
  });
}
