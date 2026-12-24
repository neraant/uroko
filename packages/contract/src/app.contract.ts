import type { ContractRouterClient } from "@orpc/contract";
import { authContract } from "#src/auth/auth.contract";
import { exampleContract } from "#src/example/example.contract"; // TEMPLATE-EXAMPLE

export const appContract = {
  auth: authContract,
  example: exampleContract, // TEMPLATE-EXAMPLE
};

export type AppContractType = typeof appContract;

export type AppClientType = ContractRouterClient<AppContractType>;
