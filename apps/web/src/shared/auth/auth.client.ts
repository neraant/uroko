import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  fetchOptions: { customFetchImpl: fetchAuth },
});

async function fetchAuth(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  try {
    const response = await fetch(input, init);
    if (response.status !== 429) {
      return response;
    }
    const retryAfter = Number(response.headers.get("x-retry-after"));
    return Response.json({ code: "TOO_MANY_REQUESTS", retryAfter }, { status: 429 });
  } catch {
    return Response.json({ code: "NETWORK_ERROR" }, { status: 503 });
  }
}
