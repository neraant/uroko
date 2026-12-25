type QueryErrorType = Error & { query: string };

// Next.js bundles several copies of Drizzle, so `instanceof DrizzleQueryError` is not reliable.
export function isQueryError(err: unknown): err is QueryErrorType {
  return err instanceof Error && "query" in err && typeof err.query === "string" && "params" in err;
}

const getCause = (err: unknown) =>
  isQueryError(err) ? (err.cause as { code?: string; constraint?: string } | undefined) : undefined;

/** @public */
export function isUniqueViolation(err: unknown, constraintName: string): boolean {
  const cause = getCause(err);
  return cause?.code === "23505" && cause.constraint === constraintName;
}

export const isForeignKeyViolation = (err: unknown): boolean => getCause(err)?.code === "23503";
