import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  fetchOptions: {
    customFetchImpl: (input, init) =>
      fetch(input, init).catch(() => Response.json({ code: "NETWORK_ERROR" }, { status: 503 })),
  },
});
