import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { OpenAPIReferencePlugin } from "@orpc/openapi/plugins";
import type { Router } from "@orpc/server";
import { type FetchHandler, RPCHandler } from "@orpc/server/fetch";
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4";
import type { AppContractType } from "@workspace/contract/app.contract";
import type { RequestContextType } from "#src/shared/orpc/orpc.middleware";

export type AppRouterType = Router<AppContractType, RequestContextType>;

type OrpcHandlersDepsType = Omit<RequestContextType, "headers"> & {
  router: AppRouterType;
  apiDocs: boolean;
  trustedOrigins: string[];
};

const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];

export function createOrpcHandlers({ router, apiDocs, trustedOrigins, ...baseContext }: OrpcHandlersDepsType) {
  const docsPlugin = new OpenAPIReferencePlugin<RequestContextType>({
    schemaConverters: [new ZodToJsonSchemaConverter()],
    specGenerateOptions: { info: { title: "API", version: "1.0.0" } },
  });
  const rpcHandler = new RPCHandler(router);
  const openApiHandler = new OpenAPIHandler(router, { plugins: apiDocs ? [docsPlugin] : [] });

  async function handle(
    handler: FetchHandler<RequestContextType>,
    prefix: `/${string}`,
    request: Request,
  ): Promise<Response> {
    // SameSite cookies alone do not stop writes from sibling subdomains.
    const origin = request.headers.get("origin");
    if (!SAFE_METHODS.includes(request.method) && origin !== null && !trustedOrigins.includes(origin)) {
      return Response.json({ code: "FORBIDDEN_ORIGIN" }, { status: 403 });
    }

    const { response } = await handler.handle(request, {
      prefix,
      context: { ...baseContext, headers: request.headers },
    });
    return response ?? new Response("Not found", { status: 404 });
  }

  return {
    handleRpc: async (request: Request) =>
      // oRPC runs mutations over HEAD, which skips the origin check.
      request.method === "POST"
        ? handle(rpcHandler, "/api/rpc", request)
        : new Response("Method not allowed", { status: 405, headers: { allow: "POST" } }),
    handleOpenApi: (request: Request) => handle(openApiHandler, "/api/v1", request),
  };
}
