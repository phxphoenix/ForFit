import { z } from "zod";

const emptyToUndefined = (value: unknown): unknown => {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
};

const ServerEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.preprocess(
    emptyToUndefined,
    z.string().min(1).default("file:./data/forfit.db")
  ),
  DATABASE_AUTH_TOKEN: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  APP_URL: z.preprocess(
    emptyToUndefined,
    z.string().url().default("http://localhost:3000")
  ),
  VAPID_PUBLIC_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.preprocess(
    emptyToUndefined,
    z.string().min(1).optional()
  ),
  VAPID_PRIVATE_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  VAPID_SUBJECT: z.preprocess(
    emptyToUndefined,
    z.string().min(1).default("mailto:kontakt@forfit.app")
  ),
  CRON_SECRET: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (cachedEnv && process.env.NODE_ENV !== "test") {
    return cachedEnv;
  }
  const parsed = ServerEnvSchema.parse({
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    DATABASE_AUTH_TOKEN: process.env.DATABASE_AUTH_TOKEN,
    APP_URL: process.env.APP_URL,
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
    VAPID_SUBJECT: process.env.VAPID_SUBJECT,
    CRON_SECRET: process.env.CRON_SECRET,
  });
  cachedEnv = parsed;
  return parsed;
}

export const env = getEnv();

export type PushConfig = {
  publicKey: string;
  privateKey: string;
  subject: string;
};

/**
 * Lazily reads VAPID push credentials at runtime so missing keys never break
 * local tests, builds, or non-push flows.
 */
export function getPushConfig(): PushConfig | null {
  const current = getEnv();
  const publicKey = current.VAPID_PUBLIC_KEY ?? current.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = current.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    return null;
  }
  return {
    publicKey,
    privateKey,
    subject: current.VAPID_SUBJECT,
  };
}

/**
 * Lazily reads CRON_SECRET for authenticating scheduled push dispatch calls.
 */
export function getCronSecret(): string | null {
  return getEnv().CRON_SECRET ?? null;
}
