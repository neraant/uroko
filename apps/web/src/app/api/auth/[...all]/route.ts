import { getApp } from "@workspace/server/app";
import { after } from "next/server";

const handle = (request: Request) => getApp().auth.handleRequest(request, { defer: after });

export const GET = handle;
export const POST = handle;
