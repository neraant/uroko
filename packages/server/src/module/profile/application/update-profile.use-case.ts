import type { ProfileDtoType, UpdateProfileInputType } from "@workspace/contract/profile/profile.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ProfileRepositoryType } from "#src/module/profile/application/port/profile.port";

export class UpdateProfileUseCase {
  constructor(private readonly profiles: ProfileRepositoryType) {}

  async execute({ workspace }: ScopeType, input: UpdateProfileInputType): Promise<ProfileDtoType> {
    await this.profiles.update(workspace.userId, input);
    return this.profiles.read(workspace.userId);
  }
}
