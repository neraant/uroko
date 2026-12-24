import { getApp } from "@workspace/server/app";

const handle = (request: Request) => getApp().auth.handleRequest(request);

export const GET = handle;
export const POST = handle;
