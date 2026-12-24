import { DrizzleQueryError } from "drizzle-orm";
import { expect, it } from "vitest";
import { createLogger } from "#src/shared/log/app.logger";

class ForeignQueryError extends Error {
  constructor(
    readonly query: string,
    readonly params: unknown[],
    override readonly cause: Error,
  ) {
    super(`Failed query: ${query}\nparams: ${params.join(",")}`);
  }
}

it.each([DrizzleQueryError, ForeignQueryError])(
  "never logs query parameters or row values, however deep the error is wrapped (%o)",
  (QueryError) => {
    let output = "";
    const logger = createLogger("info", { write: (line) => void (output += line) });
    const postgresError = Object.assign(new Error("invalid input: SECRET"), {
      code: "23505",
      detail: "Key (email)=(SECRET)",
    });
    const queryError = new QueryError("select $1", ["SECRET"], postgresError);

    logger.error({ err: queryError }, "failed");
    logger.error({ err: queryError });
    logger.error(queryError);
    logger.error({ err: new Error(queryError.message, { cause: queryError }) }, "failed");

    expect(output).toContain("23505");
    expect(output).toContain("select $1");
    expect(output).not.toContain("SECRET");
  },
);
