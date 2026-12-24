export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { exitOnInvalidEnv } = await import("@/shared/env/check-env");
    exitOnInvalidEnv();
  }
}
