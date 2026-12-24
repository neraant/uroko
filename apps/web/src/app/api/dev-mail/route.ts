import { getApp } from "@workspace/server/app";

const notFound = () => new Response("Not found", { status: 404 });

export async function GET(request: Request): Promise<Response> {
  const { mailbox } = getApp().services.email;
  const to = new URL(request.url).searchParams.get("to") ?? undefined;
  return mailbox ? Response.json(await mailbox.list({ to })) : notFound();
}

export async function POST(): Promise<Response> {
  const { mailbox } = getApp().services.email;
  if (!mailbox) {
    return notFound();
  }
  await mailbox.addSamples();
  return new Response(null, { status: 204 });
}
