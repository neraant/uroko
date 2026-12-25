import { getApp } from "@workspace/server/app";

export const maxDuration = 300;

export const GET = (request: Request) => getApp().handleRealtime(request);
