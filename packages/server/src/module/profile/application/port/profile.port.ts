import type {
  ProfileDtoType,
  ProfilePreferencesType,
  TeachingSettingsType,
  UpdateProfileInputType,
} from "@workspace/contract/profile/profile.schema";

export type ProfileRepositoryType = {
  read(userId: string): Promise<ProfileDtoType>;
  update(userId: string, changes: UpdateProfileInputType): Promise<void>;
  savePreferencesOnce(userId: string, preferences: ProfilePreferencesType): Promise<void>;
  saveTeachingSettings(userId: string, settings: TeachingSettingsType): Promise<void>;
};
