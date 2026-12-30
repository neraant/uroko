import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { billingContract } from "@workspace/contract/billing/billing.contract";
import type { ChangePaymentUseCase } from "#src/module/billing/application/change-payment.use-case";
import type { CreateChargeUseCase } from "#src/module/billing/application/create-charge.use-case";
import type { DeleteChargeUseCase } from "#src/module/billing/application/delete-charge.use-case";
import type { GetAccountUseCase } from "#src/module/billing/application/get-account.use-case";
import type { GetPeriodTotalsUseCase } from "#src/module/billing/application/get-period-totals.use-case";
import type { ListAccountsUseCase } from "#src/module/billing/application/list-accounts.use-case";
import type { ListChargesUseCase } from "#src/module/billing/application/list-charges.use-case";
import type { ListDebtsUseCase } from "#src/module/billing/application/list-debts.use-case";
import type { ListLessonPaymentsUseCase } from "#src/module/billing/application/list-lesson-payments.use-case";
import type { ListPaymentChangesUseCase } from "#src/module/billing/application/list-payment-changes.use-case";
import type { ListPeriodPaymentsUseCase } from "#src/module/billing/application/list-period-payments.use-case";
import type { RecordPaymentUseCase } from "#src/module/billing/application/record-payment.use-case";
import type { RemindDebtorUseCase } from "#src/module/billing/application/remind-debtor.use-case";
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
const tutorCharge = os.charge.use(requireWorkspaceRole(UserRole.Tutor));
const tutorOs = os.use(requireWorkspaceRole(UserRole.Tutor));
const studentOs = os.use(requireWorkspaceRole(UserRole.Student));
const memberOs = os.use(requireWorkspaceRole(UserRole.Tutor, UserRole.Student));

type BillingRouterDepsType = {
  listCharges: ListChargesUseCase;
  createCharge: CreateChargeUseCase;
  updateCharge: UpdateChargeUseCase;
  setLessonDiscount: SetLessonDiscountUseCase;
  deleteCharge: DeleteChargeUseCase;
  listAccounts: ListAccountsUseCase;
  getAccount: GetAccountUseCase;
  listLessonPayments: ListLessonPaymentsUseCase;
  recordPayment: RecordPaymentUseCase;
  changePayment: ChangePaymentUseCase;
  listPaymentChanges: ListPaymentChangesUseCase;
  listDebts: ListDebtsUseCase;
  remindDebtor: RemindDebtorUseCase;
  getPeriodTotals: GetPeriodTotalsUseCase;
  listPeriodPayments: ListPeriodPaymentsUseCase;
};

export function createBillingRouter(deps: BillingRouterDepsType) {
  return os.router({
    charge: {
      list: tutorCharge.list.handler(({ input, context }) => deps.listCharges.execute(context.scope, input)),
      create: tutorCharge.create.handler(({ input, context }) => deps.createCharge.execute(context.scope, input)),
      update: tutorCharge.update.handler(({ input, context }) => deps.updateCharge.execute(context.scope, input)),
      setLessonDiscount: tutorCharge.setLessonDiscount.handler(({ input, context }) =>
        deps.setLessonDiscount.execute(context.scope, input),
      ),
      delete: tutorCharge.delete.handler(({ input, context }) => deps.deleteCharge.execute(context.scope, input)),
    },
    listAccounts: studentOs.listAccounts.handler(({ context }) => deps.listAccounts.execute(context.scope)),
    getAccount: memberOs.getAccount.handler(({ input, context }) => deps.getAccount.execute(context.scope, input)),
    listLessonPayments: memberOs.listLessonPayments.handler(({ input, context }) =>
      deps.listLessonPayments.execute(context.scope, input),
    ),
    recordPayment: tutorOs.recordPayment.handler(({ input, context }) =>
      deps.recordPayment.execute(context.scope, input),
    ),
    updatePayment: tutorOs.updatePayment.handler(({ input, context }) =>
      deps.changePayment.update(context.scope, input),
    ),
    deletePayment: tutorOs.deletePayment.handler(({ input, context }) =>
      deps.changePayment.delete(context.scope, input),
    ),
    listPaymentChanges: tutorOs.listPaymentChanges.handler(({ input, context }) =>
      deps.listPaymentChanges.execute(context.scope, input),
    ),
    listDebts: tutorOs.listDebts.handler(({ context }) => deps.listDebts.execute(context.scope)),
    remindDebtor: tutorOs.remindDebtor.handler(({ input, context }) => deps.remindDebtor.execute(context.scope, input)),
    getPeriodTotals: tutorOs.getPeriodTotals.handler(({ input, context }) =>
      deps.getPeriodTotals.execute(context.scope, input),
    ),
    listPeriodPayments: tutorOs.listPeriodPayments.handler(({ input, context }) =>
      deps.listPeriodPayments.execute(context.scope, input),
    ),
  });
}
