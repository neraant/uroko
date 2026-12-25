import type { ProfileDtoType, ProfilePreferencesType } from "@workspace/contract/profile/profile.schema";
import { isOwnWorkspace } from "@workspace/contract/shared/scope.permission";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ProfileRepositoryType } from "#src/module/profile/application/port/profile.port";

export class InitializeProfileUseCase {
  constructor(private readonly profiles: ProfileRepositoryType) {}

  async execute(scope: ScopeType, input: ProfilePreferencesType): Promise<ProfileDtoType> {
    const { userId } = scope.workspace;
    if (isOwnWorkspace(scope)) {
      await this.profiles.savePreferencesOnce(userId, input);
    }
    return this.profiles.read(userId);
  }
}
