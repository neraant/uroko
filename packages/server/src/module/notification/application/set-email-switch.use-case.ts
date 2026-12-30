import {
  EMAIL_SWITCHES,
  type SetEmailSwitchInputType,
} from "@workspace/contract/notification/notification-center.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { EmailSwitchRepositoryType } from "#src/module/notification/application/port/notification.port";
import { NotificationErrors } from "#src/module/notification/domain/notification.error";

export class SetEmailSwitchUseCase {
  constructor(private readonly switches: EmailSwitchRepositoryType) {}

  async execute({ workspace }: ScopeType, { type, isEnabled }: SetEmailSwitchInputType): Promise<void> {
    if (!EMAIL_SWITCHES[workspace.role].includes(type)) {
      throw NotificationErrors.typeUnavailable();
    }
    await this.switches.save(workspace.userId, type, isEnabled);
  }
}
