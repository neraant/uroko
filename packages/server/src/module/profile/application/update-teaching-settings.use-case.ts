import type { TeachingSettingsType } from "@workspace/contract/profile/profile.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ProfileRepositoryType } from "#src/module/profile/application/port/profile.port";

export class UpdateTeachingSettingsUseCase {
  constructor(private readonly profiles: ProfileRepositoryType) {}

  async execute({ workspace }: ScopeType, input: TeachingSettingsType): Promise<TeachingSettingsType> {
    await this.profiles.saveTeachingSettings(workspace.userId, input);
    return input;
  }
}
