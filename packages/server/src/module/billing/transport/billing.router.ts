import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { billingContract } from "@workspace/contract/billing/billing.contract";
import type { ChangePaymentUseCase } from "#src/module/billing/application/change-payment.use-case";
import type { GetAccountUseCase } from "#src/module/billing/application/get-account.use-case";
import type { ListAccountsUseCase } from "#src/module/billing/application/list-accounts.use-case";
import type { ListLessonPaymentsUseCase } from "#src/module/billing/application/list-lesson-payments.use-case";
import type { ListPaymentChangesUseCase } from "#src/module/billing/application/list-payment-changes.use-case";
import type { RecordPaymentUseCase } from "#src/module/billing/application/record-payment.use-case";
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
const tutorOs = os.use(requireWorkspaceRole(UserRole.Tutor));
const studentOs = os.use(requireWorkspaceRole(UserRole.Student));
const memberOs = os.use(requireWorkspaceRole(UserRole.Tutor, UserRole.Student));

type BillingRouterDepsType = {
  listAccounts: ListAccountsUseCase;
  getAccount: GetAccountUseCase;
  listLessonPayments: ListLessonPaymentsUseCase;
  recordPayment: RecordPaymentUseCase;
  changePayment: ChangePaymentUseCase;
  listPaymentChanges: ListPaymentChangesUseCase;
};

export function createBillingRouter({
  listAccounts,
  getAccount,
  listLessonPayments,
  recordPayment,
  changePayment,
  listPaymentChanges,
}: BillingRouterDepsType) {
  return os.router({
    listAccounts: studentOs.listAccounts.handler(({ context }) => listAccounts.execute(context.scope)),
    getAccount: memberOs.getAccount.handler(({ input, context }) => getAccount.execute(context.scope, input)),
    listLessonPayments: memberOs.listLessonPayments.handler(({ input, context }) =>
      listLessonPayments.execute(context.scope, input),
    ),
    recordPayment: tutorOs.recordPayment.handler(({ input, context }) => recordPayment.execute(context.scope, input)),
    updatePayment: tutorOs.updatePayment.handler(({ input, context }) => changePayment.update(context.scope, input)),
    deletePayment: tutorOs.deletePayment.handler(({ input, context }) => changePayment.delete(context.scope, input)),
    listPaymentChanges: tutorOs.listPaymentChanges.handler(({ input, context }) =>
      listPaymentChanges.execute(context.scope, input),
    ),
  });
}
