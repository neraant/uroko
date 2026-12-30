import type { BetterAuthPlugin, OAuthProvider } from "better-auth";
import { GOOGLE_PROVIDER } from "@workspace/contract/auth/auth.return-path";
import { z } from "zod";
import type { GooglePortType, GoogleProfileType } from "#src/shared/service/google/google.port";

const tokensSchema = z.object({
  raw: z.object({
    profile: z.object({ id: z.string().min(1), email: z.string(), emailVerified: z.boolean(), name: z.string() }),
  }),
});

type GoogleProviderDepsType = {
  google: Pick<GooglePortType, "createAuthorizationUrl" | "exchangeCode">;
  claimEmail: (email: string) => Promise<void>;
};

export function createGooglePlugin({ google, claimEmail }: GoogleProviderDepsType): BetterAuthPlugin {
  const provider: OAuthProvider<GoogleProfileType> = {
    id: GOOGLE_PROVIDER,
    name: "Google",
    accountSubject: ({ profile }) => profile.id,
    createAuthorizationURL: ({ state, redirectURI }) =>
      new URL(google.createAuthorizationUrl({ purpose: "sign-in", state, redirectUri: redirectURI })),
    // Better Auth would save the tokens, and signing in does not need them again.
    validateAuthorizationCode: async ({ code, redirectURI }) => {
      const { profile } = await google.exchangeCode({ purpose: "sign-in", code, redirectUri: redirectURI });
      return { raw: { profile } };
    },
    getUserInfo: async (tokens) => {
      const { profile } = tokensSchema.parse(tokens).raw;
      const { name, emailVerified } = profile;
      const email = profile.email.toLowerCase();
      if (emailVerified) {
        await claimEmail(email);
      }
      return { user: { name, email, emailVerified }, data: profile };
    },
  };

  return {
    id: "uroko-google",
    init: ({ socialProviders }) => ({ context: { socialProviders: [...socialProviders, provider] } }),
  };
}
