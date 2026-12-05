import { z } from "zod";

// The only place that reads process.env. Invalid values stop the boot with a clear message.
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(["error", "warn", "info", "http", "verbose", "debug", "silly"]).default("info"),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(1).max(100000).default(120),
  // Reverse proxies in front of the app (nginx, a load balancer). 0 = none: the client IP is the socket IP.
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
});

export type TConfig = z.infer<typeof envSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): TConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment configuration: ${fields}`);
  }
  return parsed.data;
}

export const config: TConfig = loadConfig();
