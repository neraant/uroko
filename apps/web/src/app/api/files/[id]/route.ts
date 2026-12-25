import { getApp } from "@workspace/server/app";

export async function GET(request: Request, { params }: RouteContext<"/api/files/[id]">): Promise<Response> {
  const { modules, openScope } = getApp();
  return modules.file.api.handleOpen({ request, id: (await params).id, openScope });
}
