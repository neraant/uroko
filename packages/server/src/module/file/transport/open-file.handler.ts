import { z } from "zod";
import type { OpenFileUseCase } from "#src/module/file/application/open-file.use-case";
import type { LoggerType } from "#src/shared/log/app.logger";
import { toOrpcError } from "#src/shared/orpc/orpc.error";
import type { OpenScopeType } from "#src/shared/orpc/scope";

type OpenFileHandlerDepsType = { openFile: OpenFileUseCase; logger: LoggerType };

type OpenFileRequestType = { request: Request; id: string; openScope: OpenScopeType };

export function createOpenFileHandler({ openFile, logger }: OpenFileHandlerDepsType) {
  return async ({ request, id, openScope }: OpenFileRequestType): Promise<Response> => {
    const headers = { "cache-control": "private, no-store" };
    if (!z.uuid().safeParse(id).success) {
      return new Response("File not found", { status: 404, headers });
    }

    const { searchParams } = new URL(request.url);
    try {
      const scope = await openScope({
        headers: request.headers,
        workspaceId: searchParams.get("workspace"),
        readCall: () => Promise.resolve({ procedure: "file.open", access: "read", targetId: id }),
      });
      const location = await openFile.execute(scope, { id, isDownload: searchParams.has("download") });
      return new Response(null, { status: 302, headers: { ...headers, location } });
    } catch (err) {
      const { status, message } = toOrpcError(err);
      if (status >= 500) {
        logger.error({ err, fileId: id }, "file not opened");
      }
      return new Response(message, { status, headers });
    }
  };
}
