import type { GoogleConnectionDtoType } from "@workspace/contract/google/google.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GoogleConnectionRepositoryType } from "#src/module/google/application/port/google.port";

export class GetConnectionUseCase {
  constructor(private readonly connections: GoogleConnectionRepositoryType) {}

  async execute({ workspace }: ScopeType): Promise<GoogleConnectionDtoType | null> {
    const connection = await this.connections.find(workspace.userId);
    return connection && { email: connection.email, status: connection.status, calendarId: connection.calendarId };
  }
}
