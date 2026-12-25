import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { billingContract } from "@workspace/contract/billing/billing.contract";
import type { CreateChargeUseCase } from "#src/module/billing/application/create-charge.use-case";
import type { DeleteChargeUseCase } from "#src/module/billing/application/delete-charge.use-case";
import type { ListChargesUseCase } from "#src/module/billing/application/list-charges.use-case";
import type { SetLessonDiscountUseCase } from "#src/module/billing/application/set-lesson-discount.use-case";
import type { UpdateChargeUseCase } from "#src/module/billing/application/update-charge.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const os = implement(billingContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);
const tutor = os.charge.use(requireWorkspaceRole(UserRole.Tutor));

type BillingRouterDepsType = {
  listCharges: ListChargesUseCase;
  createCharge: CreateChargeUseCase;
  updateCharge: UpdateChargeUseCase;
  setLessonDiscount: SetLessonDiscountUseCase;
  deleteCharge: DeleteChargeUseCase;
};

export function createBillingRouter(deps: BillingRouterDepsType) {
  return os.router({
    charge: {
      list: tutor.list.handler(({ input, context }) => deps.listCharges.execute(context.scope, input)),
      create: tutor.create.handler(({ input, context }) => deps.createCharge.execute(context.scope, input)),
      update: tutor.update.handler(({ input, context }) => deps.updateCharge.execute(context.scope, input)),
      setLessonDiscount: tutor.setLessonDiscount.handler(({ input, context }) =>
        deps.setLessonDiscount.execute(context.scope, input),
      ),
      delete: tutor.delete.handler(({ input, context }) => deps.deleteCharge.execute(context.scope, input)),
    },
  });
}
