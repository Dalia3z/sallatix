import { z } from "zod";

/**
 * Server-only environment validation.
 *
 * Validates the minimal set of variables the server actually consumes at
 * runtime. Import this module ONLY from server-side code (Server Components,
 * Server Actions, Route Handlers, and server-only scripts) — never from a
 * client component. Validation errors name the variable and the rule that
 * failed, never the value, so misconfiguration can be diagnosed without
 * leaking secrets.
 */

// PostgreSQL connection strings are not strict WHATWG URLs (the password may
// contain URL-encoded special characters), so validate the scheme prefix
// rather than full URL parsing, which would reject valid Neon connection
// strings.
const postgresUrl = z.string().refine(
  (value) => {
    // dotenv/Next.js strip surrounding quotes, but the raw `.env` written by
    // `neon env pull` keeps them — strip defensively so validation works no
    // matter how the value was read.
    const trimmed = value.replace(/^["']/, "").replace(/["']$/, "");
    return (
      trimmed.startsWith("postgresql://") || trimmed.startsWith("postgres://")
    );
  },
  "must be a PostgreSQL connection string",
);

const serverEnvSchema = z.object({
  // Pooled connection used by the Prisma Client at runtime.
  DATABASE_URL: postgresUrl,
  // Direct connection used by Prisma migrations (directUrl). Optional at
  // runtime because only the Prisma CLI (migrate/db push) consumes it.
  DATABASE_URL_UNPOOLED: postgresUrl.optional(),
  // HMAC session-signing key. Must be at least 32 characters.
  SESSION_SECRET: z.string().min(32, "must be at least 32 characters"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | null = null;

/**
 * Return the validated server environment, caching the result. Throws a clear
 * error (listing only variable names and rules) when configuration is invalid.
 */
export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  const result = serverEnvSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED,
    SESSION_SECRET: process.env.SESSION_SECRET,
  });
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid server environment: ${problems}`);
  }
  cached = result.data;
  return cached;
}
