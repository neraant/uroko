import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import type { AppClientType } from "@workspace/contract/app.contract";

const client: AppClientType = createORPCClient(new RPCLink({ url: () => `${window.location.origin}/api/rpc` }));

export const orpc = createTanstackQueryUtils(client);
