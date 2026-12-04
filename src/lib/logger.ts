export type LogLevel = "info" | "warn" | "error";

export type LogContext = {
  requestId?: string;
  route?: string;
  userId?: string | null;
  status?: number;
  durationMs?: number;
  message?: string;
  [key: string]: unknown;
};

const REDACTED_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "rawtoken",
  "tokenhash",
  "cookie",
  "authorization",
  "vapidprivatekey",
  "cronsecret",
  "databaseauthtoken",
]);

function sanitizeContext(ctx: LogContext): Record<string, unknown> {
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(ctx)) {
    if (REDACTED_KEYS.has(key.toLowerCase())) {
      safe[key] = "[REDACTED]";
    } else {
      safe[key] = value;
    }
  }
  return safe;
}

export function logEvent(level: LogLevel, event: string, context: LogContext = {}): void {
  if (process.env.NODE_ENV === "test" && level === "info") {
    return;
  }
  const payload = {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...sanitizeContext(context),
  };
  const line = JSON.stringify(payload);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export const logger = {
  info: (event: string, context?: LogContext) => logEvent("info", event, context),
  warn: (event: string, context?: LogContext) => logEvent("warn", event, context),
  error: (event: string, context?: LogContext) => logEvent("error", event, context),
};
