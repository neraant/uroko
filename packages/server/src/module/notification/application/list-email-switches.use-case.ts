import { EMAIL_SWITCHES, type EmailSwitchesDtoType } from "@workspace/contract/notification/notification-center.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { EmailSwitchRepositoryType } from "#src/module/notification/application/port/notification.port";

export class ListEmailSwitchesUseCase {
  constructor(private readonly switches: EmailSwitchRepositoryType) {}

  async execute({ workspace }: ScopeType): Promise<EmailSwitchesDtoType> {
    const disabled = await this.switches.listDisabled(workspace.userId);
    return { items: EMAIL_SWITCHES[workspace.role].map((type) => ({ type, isEnabled: !disabled.includes(type) })) };
  }
}
