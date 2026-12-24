import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import type { AppClientType } from "@workspace/contract/app.contract";
import { NetworkError } from "@/shared/error/network.error";

const link = new RPCLink({
  url: () => `${window.location.origin}/api/rpc`,
  fetch: (request, init) =>
    fetch(request, init).catch((error: unknown) => {
      throw request.signal.aborted ? error : new NetworkError();
    }),
});

const client: AppClientType = createORPCClient(link);

export const orpc = createTanstackQueryUtils(client);
