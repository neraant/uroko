import { getApp } from "@workspace/server/app";
import { routes } from "@/shared/routes.const";

const redirect = (location: string) => new Response(null, { status: 303, headers: { location } });

export async function GET(request: Request): Promise<Response> {
  const { auth, google } = getApp().modules;
  const actor = await auth.api.getActor(request.headers);
  if (!actor) {
    return redirect(routes.signIn);
  }
  const params = new URL(request.url).searchParams;
  const result = await google.api.finishConnect(actor, { state: params.get("state"), code: params.get("code") });
  return redirect(`${routes.settingsGoogle}?result=${result}`);
}
