import pino from "pino";
import { isQueryError } from "#src/shared/database/query-error";

const SECRET_KEYS = ["password", "token", "secret", "authorization", "cookie"];

export type LoggerType = pino.Logger;

function readField(source: object, key: string): string | undefined {
  const value: unknown = Object.entries(source).find(([name]) => name === key)?.[1];
  return typeof value === "string" ? value : undefined;
}

function toCauseChain(err: unknown): Error[] {
  const chain: Error[] = [];
  for (let current = err; current instanceof Error && !chain.includes(current); current = current.cause) {
    chain.push(current);
  }
  return chain;
}

// Drizzle and Postgres errors, and errors that wrap them, contain query parameters and row values in their messages.
function serializeError(err: unknown): object[] {
  const chain = toCauseChain(err);
  const isSensitive = chain.some(isQueryError);

  return chain.map((error) => ({
    type: error.name,
    code: readField(error, "code"),
    constraint: readField(error, "constraint"),
    ...(isQueryError(error) && { query: error.query }),
    ...(!isSensitive && { message: error.message, stack: error.stack }),
  }));
}

const hasError = (value: unknown): boolean =>
  typeof value === "object" && value !== null && "err" in value && value.err instanceof Error;

export function createLogger(level: pino.LevelWithSilent = "info", destination?: pino.DestinationStream): LoggerType {
  const options: pino.LoggerOptions = {
    level,
    serializers: { err: serializeError },
    hooks: {
      logMethod(args, method) {
        const [first, message]: unknown[] = args;
        const isBareError = message === undefined && (first instanceof Error || hasError(first));
        method.apply(this, isBareError ? [first, "error"] : args);
      },
    },
    redact: {
      paths: SECRET_KEYS.flatMap((key) => [key, `*.${key}`]),
      censor: "[REDACTED]",
    },
  };
  return destination ? pino(options, destination) : pino(options);
}
