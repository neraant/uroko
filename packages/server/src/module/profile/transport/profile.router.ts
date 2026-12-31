import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { profileContract } from "@workspace/contract/profile/profile.contract";
import type { ConfirmAccountDeletionUseCase } from "#src/module/profile/application/confirm-account-deletion.use-case";
import type { GetAccountDeletionUseCase } from "#src/module/profile/application/get-account-deletion.use-case";
import type { GetProfileUseCase } from "#src/module/profile/application/get-profile.use-case";
import type { GetTeachingSettingsUseCase } from "#src/module/profile/application/get-teaching-settings.use-case";
import type { InitializeProfileUseCase } from "#src/module/profile/application/initialize-profile.use-case";
import type { RequestAccountDeletionUseCase } from "#src/module/profile/application/request-account-deletion.use-case";
import type { UpdateProfileUseCase } from "#src/module/profile/application/update-profile.use-case";
import type { UpdateTeachingSettingsUseCase } from "#src/module/profile/application/update-teaching-settings.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const os = implement(profileContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);
const forTutor = os.use(requireWorkspaceRole(UserRole.Tutor));

type ProfileRouterDepsType = {
  getProfile: GetProfileUseCase;
  updateProfile: UpdateProfileUseCase;
  initializeProfile: InitializeProfileUseCase;
  getTeachingSettings: GetTeachingSettingsUseCase;
  updateTeachingSettings: UpdateTeachingSettingsUseCase;
  getDeletion: GetAccountDeletionUseCase;
  requestDeletion: RequestAccountDeletionUseCase;
  confirmDeletion: ConfirmAccountDeletionUseCase;
};

export function createProfileRouter({
  getProfile,
  updateProfile,
  initializeProfile,
  getTeachingSettings,
  updateTeachingSettings,
  getDeletion,
  requestDeletion,
  confirmDeletion,
}: ProfileRouterDepsType) {
  return os.router({
    get: os.get.handler(({ context }) => getProfile.execute(context.scope)),
    update: os.update.handler(({ input, context }) => updateProfile.execute(context.scope, input)),
    initialize: os.initialize.handler(({ input, context }) => initializeProfile.execute(context.scope, input)),
    getTeachingSettings: forTutor.getTeachingSettings.handler(({ context }) =>
      getTeachingSettings.execute(context.scope),
    ),
    updateTeachingSettings: forTutor.updateTeachingSettings.handler(({ input, context }) =>
      updateTeachingSettings.execute(context.scope, input),
    ),
    getDeletion: os.getDeletion.handler(({ context }) => getDeletion.execute(context.scope)),
    requestDeletion: os.requestDeletion.handler(({ context }) => requestDeletion.execute(context.scope)),
    confirmDeletion: os.confirmDeletion.handler(({ input, context }) => confirmDeletion.execute(context.scope, input)),
  });
}
