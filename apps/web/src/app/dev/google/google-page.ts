import type { getApp } from "@workspace/server/app";

type DevGoogleType = NonNullable<ReturnType<typeof getApp>["services"]["google"]["dev"]>;
type DevGoogleAccountType = Awaited<ReturnType<DevGoogleType["listAccounts"]>>[number];

const STYLES = `
  :root { color-scheme: light dark; font: 16px/1.5 system-ui, sans-serif; }
  body { max-width: 44rem; margin: 2rem auto; padding: 0 1rem; }
  form, section { display: grid; gap: 1rem; margin-block: 1.5rem; }
  section { padding: 1rem; border: 1px solid #8888; border-radius: 0.75rem; overflow-wrap: anywhere; }
  section form { margin: 0; }
  h2, ul { margin: 0; }
  label { display: grid; gap: 0.25rem; }
  label:has([type="checkbox"]) { display: block; }
  input:not([type="checkbox"]), button { font: inherit; padding: 0.5rem 0.75rem; min-width: 0; }
`;

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (text: string) => text.replaceAll(/[&<>"']/g, (char) => ESCAPES[char] ?? char);

const formatTime = (time: Date) => `${time.toISOString().slice(0, 16).replace("T", " ")} UTC`;

function renderPage(title: string, content: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width">
    <title>${title}</title>
    <style>${STYLES}</style>
  </head>
  <body><main><h1>${title}</h1>${content}</main></body>
</html>`;
}

export function renderConsent(request: { redirectUri: string; state: string; isCalendar: boolean }): string {
  const permission = `<label><input type="checkbox" name="calendar" checked> See and edit events in Google Calendar</label>`;
  return renderPage(
    "Local Google sign-in",
    `<p>This page replaces Google while Uroko runs without keys. Type any email.</p>
    <form method="post">
      <input type="hidden" name="redirectUri" value="${escapeHtml(request.redirectUri)}">
      <input type="hidden" name="state" value="${escapeHtml(request.state)}">
      <label>Email <input type="email" name="email" required autofocus></label>
      ${request.isCalendar ? permission : ""}
      <button name="action" value="allow">Allow</button>
      <button name="action" value="deny" formnovalidate>Cancel</button>
    </form>`,
  );
}

function renderAccount({ email, hasAccess, events }: DevGoogleAccountType): string {
  const items = events
    .toSorted((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
    .map(({ title, startsAt, endsAt, calendarName, meetUrl, isExternal }) => {
      const details = [calendarName, isExternal ? "not from Uroko" : "from Uroko", ...(meetUrl ? [meetUrl] : [])];
      return `<li><strong>${escapeHtml(title)}</strong><br>
        ${formatTime(startsAt)} – ${formatTime(endsAt)}<br>${escapeHtml(details.join(", "))}</li>`;
    });
  const actions = `
    <form method="post">
      <input type="hidden" name="email" value="${escapeHtml(email)}">
      <label>Title <input name="title" value="Busy" required></label>
      <label>Start, UTC <input type="datetime-local" name="startsAt" required></label>
      <label>End, UTC <input type="datetime-local" name="endsAt" required></label>
      <button name="action" value="addEvent">Add an event that is not from Uroko</button>
      <button name="action" value="revoke" formnovalidate>Take access away from Uroko</button>
    </form>`;

  return `<section>
    <h2>${escapeHtml(email)}</h2>
    <p>${hasAccess ? "Connected to Uroko" : "Uroko has no access"}</p>
    ${items.length ? `<ul>${items.join("")}</ul>` : "<p>No events</p>"}
    ${hasAccess ? actions : ""}
  </section>`;
}

export function renderAccounts(accounts: DevGoogleAccountType[]): string {
  const content = accounts.length
    ? accounts.map(renderAccount).join("")
    : "<p>No account has connected its calendar yet.</p>";
  return renderPage("Local Google calendars", content);
}
