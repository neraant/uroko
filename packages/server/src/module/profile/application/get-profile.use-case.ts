import type { ProfileDtoType } from "@workspace/contract/profile/profile.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ProfileRepositoryType } from "#src/module/profile/application/port/profile.port";

export class GetProfileUseCase {
  constructor(private readonly profiles: ProfileRepositoryType) {}

  async execute({ workspace }: ScopeType): Promise<ProfileDtoType> {
    return this.profiles.read(workspace.userId);
  }
}
