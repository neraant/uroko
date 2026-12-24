import { getApp } from "@workspace/server/app";
import { z } from "zod";
import { renderAccounts, renderConsent } from "@/app/dev/google/google-page";

const utcTimeSchema = z.iso.datetime({ local: true }).transform((value) => new Date(`${value}Z`));
const consentSchema = z.object({ redirectUri: z.string(), state: z.string() });
const formSchema = z.discriminatedUnion("action", [
  consentSchema.extend({ action: z.literal("allow"), email: z.string(), calendar: z.string().optional() }),
  consentSchema.extend({ action: z.literal("deny") }),
  z.object({ action: z.literal("revoke"), email: z.string() }),
  z.object({
    action: z.literal("addEvent"),
    email: z.string(),
    title: z.string(),
    startsAt: utcTimeSchema,
    endsAt: utcTimeSchema,
  }),
]);

const notFound = () => new Response(null, { status: 404 });
const redirect = (location: string) => new Response(null, { status: 303, headers: { location } });
const html = (content: string) => new Response(content, { headers: { "content-type": "text/html; charset=utf-8" } });

export async function GET(request: Request): Promise<Response> {
  const { dev } = getApp().services.google;
  if (!dev) {
    return notFound();
  }
  const params = new URL(request.url).searchParams;
  const redirectUri = params.get("redirect_uri");
  if (redirectUri === null) {
    return html(renderAccounts(await dev.listAccounts()));
  }
  const isCalendar = params.get("scope")?.includes("/auth/calendar") ?? false;
  return html(renderConsent({ redirectUri, state: params.get("state") ?? "", isCalendar }));
}

export async function POST(request: Request): Promise<Response> {
  const { dev, revoke } = getApp().services.google;
  if (!dev) {
    return notFound();
  }
  const form = formSchema.safeParse(Object.fromEntries(await request.formData()));
  if (!form.success) {
    return new Response(z.prettifyError(form.error), { status: 400 });
  }

  const { data } = form;
  switch (data.action) {
    case "allow": {
      const consent = { email: data.email, isCalendarGranted: data.calendar !== undefined };
      return redirect(dev.answerConsent({ ...data, consent }));
    }
    case "deny":
      return redirect(dev.answerConsent({ ...data, consent: null }));
    case "revoke":
      await revoke(data.email);
      return redirect("/dev/google");
    case "addEvent":
      await dev.addExternalEvent(data);
      return redirect("/dev/google");
  }
}
