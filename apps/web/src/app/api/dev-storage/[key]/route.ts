import { getApp } from "@workspace/server/app";

const handle = (request: Request) =>
  getApp().services.storage.handleDevRequest?.(request) ?? new Response("Not found", { status: 404 });

export const GET = handle;
export const PUT = handle;
