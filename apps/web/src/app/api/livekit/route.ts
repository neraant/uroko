import { getApp } from "@workspace/server/app";

export const POST = (request: Request) => getApp().services.video.handleWebhook(request);
