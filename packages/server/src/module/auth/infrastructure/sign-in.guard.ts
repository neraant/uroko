import { randomUUID } from "node:crypto";
import type { GenericEndpointContext } from "better-auth";
import { APIError } from "better-auth/api";
import type { AttemptLimiter } from "#src/module/auth/infrastructure/attempt.limiter";

const SIGN_IN_RULE = { max: 10, windowMs: 15 * 60 * 1000 };
const DEVICE_COOKIE_SECONDS = 365 * 24 * 60 * 60;

export class SignInGuard {
  constructor(private readonly limiter: AttemptLimiter) {}

  async checkAttempt(ctx: GenericEndpointContext, email: string): Promise<void> {
    const attempt = await this.limiter.consume(await this.getDeviceOrAccountKey(ctx, email), SIGN_IN_RULE);
    if (!attempt.isAllowed) {
      throw new APIError(
        "TOO_MANY_REQUESTS",
        { code: "TOO_MANY_REQUESTS", message: "Too many requests" },
        { "X-Retry-After": String(attempt.retryAfterSeconds) },
      );
    }
  }

  async trustDevice(ctx: GenericEndpointContext, email: string): Promise<void> {
    await this.limiter.reset(await this.getDeviceOrAccountKey(ctx, email));
    const { name, attributes } = this.getCookie(ctx);
    const value = (await this.getDevice(ctx, email)) ?? `${this.limiter.hashEmail(email)}.${randomUUID()}`;
    await ctx.setSignedCookie(name, value, ctx.context.secret, attributes);
  }

  private async getDeviceOrAccountKey(ctx: GenericEndpointContext, email: string): Promise<string> {
    return `sign-in:${(await this.getDevice(ctx, email)) ?? this.limiter.hashEmail(email)}`;
  }

  private async getDevice(ctx: GenericEndpointContext, email: string): Promise<string | null> {
    const device = await ctx.getSignedCookie(this.getCookie(ctx).name, ctx.context.secret);
    return device && device.startsWith(`${this.limiter.hashEmail(email)}.`) ? device : null;
  }

  private getCookie(ctx: GenericEndpointContext) {
    return ctx.context.createAuthCookie("device", { maxAge: DEVICE_COOKIE_SECONDS });
  }
}
