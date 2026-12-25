import { getApp } from "@workspace/server/app";
import { SAMPLE_BODIES } from "@/app/api/dev-files/[name]/sample-bodies";
import { DEV_FILES } from "@/module/dev-file/utils/dev-file.const";

type ContextType = { params: Promise<{ name: string }> };

const LINK_LIFETIME_SECONDS = 60;

export async function GET(request: Request, { params }: ContextType): Promise<Response> {
  const { storage } = getApp().services;
  const { name } = await params;
  const file = DEV_FILES.find((candidate) => candidate.name === name);
  if (!storage.handleDevRequest || !file) {
    return new Response("Not found", { status: 404 });
  }

  const key = `dev-files/${file.name}`;
  await storage.put({ key, contentType: file.contentType, body: SAMPLE_BODIES[file.name] });
  const url = await storage.createDownloadUrl({
    key,
    fileName: file.name,
    disposition: new URL(request.url).searchParams.has("download") ? "attachment" : "inline",
    expiresInSeconds: LINK_LIFETIME_SECONDS,
  });
  return Response.redirect(url);
}
