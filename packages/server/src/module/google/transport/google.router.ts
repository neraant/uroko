import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { googleContract } from "@workspace/contract/google/google.contract";
import type { ChooseCalendarUseCase } from "#src/module/google/application/choose-calendar.use-case";
import type { DisconnectUseCase } from "#src/module/google/application/disconnect.use-case";
import type { GetConnectionUseCase } from "#src/module/google/application/get-connection.use-case";
import type { GetSettingsUseCase } from "#src/module/google/application/get-settings.use-case";
import type { StartConnectUseCase } from "#src/module/google/application/start-connect.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const os = implement(googleContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware)
  .use(requireWorkspaceRole(UserRole.Tutor));

type GoogleRouterDepsType = {
  getConnection: GetConnectionUseCase;
  getSettings: GetSettingsUseCase;
  startConnect: StartConnectUseCase;
  chooseCalendar: ChooseCalendarUseCase;
  disconnect: DisconnectUseCase;
};

export function createGoogleRouter(useCases: GoogleRouterDepsType) {
  return os.router({
    getConnection: os.getConnection.handler(({ context }) => useCases.getConnection.execute(context.scope)),
    getSettings: os.getSettings.handler(({ context }) => useCases.getSettings.execute(context.scope)),
    startConnect: os.startConnect.handler(({ context }) => useCases.startConnect.execute(context.scope)),
    chooseCalendar: os.chooseCalendar.handler(({ input, context }) =>
      useCases.chooseCalendar.execute(context.scope, input),
    ),
    disconnect: os.disconnect.handler(({ context }) => useCases.disconnect.execute(context.scope)),
  });
}
