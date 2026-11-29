import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().default(3001),

  HOST: z.string().default("0.0.0.0"),

  DATABASE_URL: z.string().min(1),

  REDIS_HOST: z.string().default("localhost"),

  REDIS_PORT: z.coerce.number().default(6379),

  REDIS_PASSWORD: z.string().min(1),

  JWT_ACCESS_SECRET: z.string().min(64),

  JWT_REFRESH_SECRET: z.string().min(64),

  CORS_ORIGIN: z.string().default("http://localhost:5173"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment configuration:");
  console.error(z.treeifyError(parsedEnv.error));
  process.exit(1);
}

export const env = parsedEnv.data;