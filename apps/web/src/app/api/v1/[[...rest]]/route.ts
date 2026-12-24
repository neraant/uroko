import { getApp } from "@workspace/server/app";

const handle = (request: Request) => getApp().handleOpenApi(request);

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
