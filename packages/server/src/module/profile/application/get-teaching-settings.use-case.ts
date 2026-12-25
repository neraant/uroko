import type { TeachingSettingsDtoType } from "@workspace/contract/profile/profile.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { UserSettingsRepositoryType } from "#src/module/profile/application/port/user-settings.port";

const UNSAVED_SETTINGS: TeachingSettingsDtoType = { currency: null, lessonDurationMinutes: 60, lessonPrice: null };

export class GetTeachingSettingsUseCase {
  constructor(private readonly settings: UserSettingsRepositoryType) {}

  async execute({ workspace }: ScopeType): Promise<TeachingSettingsDtoType> {
    return (await this.settings.findTutorDefaults(workspace.userId)) ?? UNSAVED_SETTINGS;
  }
}
