"use client";

import { ORPCError } from "@orpc/client";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { type PropsWithChildren, useEffect, useState } from "react";
import { endSessionChange, isSessionChanging } from "@/shared/auth/session-change";
import { getSignInPath, isPublicPath, routes } from "@/shared/routes.const";

const MAX_RETRIES = 2;
const STALE_TIME_MS = 30_000;

export function QueryProvider({ children }: PropsWithChildren) {
  const router = useRouter();
  const pathname = usePathname();
  const [queryClient] = useState(() => createQueryClient((path) => router.replace(getSignInPath(path))));

  useEffect(() => {
    if (!isSessionChanging() || pathname !== routes.signIn) {
      return;
    }
    router.refresh();
    endSessionChange();
  }, [pathname, router]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

function createQueryClient(goToSignIn: (returnPath: string) => void): QueryClient {
  function onError(error: Error) {
    const { pathname, search } = window.location;
    if (isExpiredSession(error) && !isPublicPath(pathname) && !isSessionChanging()) {
      goToSignIn(`${pathname}${search}`);
    }
  }

  return new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: { retry: shouldRetry, staleTime: STALE_TIME_MS },
      mutations: { networkMode: "always" },
    },
  });
}

function shouldRetry(failureCount: number, error: Error): boolean {
  return !(error instanceof ORPCError) && failureCount < MAX_RETRIES;
}

function isExpiredSession(error: Error): boolean {
  return error instanceof ORPCError && error.code === "UNAUTHORIZED";
}
