import { getApp } from "@workspace/server/app";

export const maxDuration = 300;

const handleRequest = (request: Request) => getApp().services.job.handleRequest(request);

export { handleRequest as GET, handleRequest as POST, handleRequest as PUT };
