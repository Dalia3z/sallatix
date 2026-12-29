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
 *
 * A Vercel preview deployment is not production and must never behave like it.
 * Previews used to inherit the production connection string and the production
 * signing secret, so a preview could write to the real catalogue and hand out
 * cookies that production would accept. In a preview the database and the
 * secret are therefore read from their own variables, and their absence is a
 * hard failure: no preview falls back to production.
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

export type DeploymentKind = "production" | "preview" | "development";

/**
 * Which deployment this is.
 *
 * Vercel says so in VERCEL_ENV, but a project can be configured not to expose
 * Vercel's system variables, and then VERCEL_ENV is simply absent. The
 * environment itself still tells the two apart: a preview has a database of its
 * own and no production one, so that shape is read as a preview too. Anything
 * else is production.
 */
export function deploymentKind(): DeploymentKind {
  const declared = process.env.VERCEL_ENV;
  if (declared === "production" || declared === "preview") return declared;
  if (declared === "development") return "development";
  if (process.env.PREVIEW_DATABASE_URL && !process.env.DATABASE_URL) return "preview";
  return process.env.NODE_ENV === "production" ? "production" : "development";
}

export function isVercelPreview(): boolean {
  return deploymentKind() === "preview";
}

function missing(variable: string, what: string): Error {
  return new Error(
    `Preview deployment: ${variable} is not set, so there is no ${what} of its own. ` +
      `Refusing to run: a preview must never reach the production database or sign ` +
      `sessions with the production secret.`,
  );
}

/** The connection string this deployment may use. */
export function resolveDatabaseUrl(): string {
  if (isVercelPreview()) {
    const preview = process.env.PREVIEW_DATABASE_URL?.trim();
    if (!preview) throw missing("PREVIEW_DATABASE_URL", "database");
    if (process.env.DATABASE_URL && preview === process.env.DATABASE_URL) {
      throw new Error(
        "Preview deployment: PREVIEW_DATABASE_URL points at the production database. Refusing to start.",
      );
    }
    return preview;
  }
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL is not set.");
  return url;
}

/** The HMAC key this deployment signs session cookies with. */
export function resolveSessionSecret(): string {
  if (isVercelPreview()) {
    const preview = process.env.PREVIEW_SESSION_SECRET?.trim();
    if (!preview) throw missing("PREVIEW_SESSION_SECRET", "session secret");
    if (process.env.SESSION_SECRET && preview === process.env.SESSION_SECRET) {
      throw new Error(
        "Preview deployment: PREVIEW_SESSION_SECRET is the production secret. Refusing to start.",
      );
    }
    return preview;
  }
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret) throw new Error("SESSION_SECRET is not set.");
  return secret;
}

/**
 * Fail fast on a preview that is not isolated. Called from instrumentation.ts
 * when the server starts, so a misconfigured preview deployment stops here
 * instead of serving pages against the wrong database.
 */
export function assertPreviewIsolation(): void {
  if (!isVercelPreview()) return;
  const databaseUrl = resolveDatabaseUrl();
  const secret = resolveSessionSecret();
  if (process.env.DATABASE_URL && databaseUrl === process.env.DATABASE_URL) {
    throw new Error("Preview deployment is using the production database. Refusing to start.");
  }
  if (process.env.SESSION_SECRET && secret === process.env.SESSION_SECRET) {
    throw new Error("Preview deployment is using the production session secret. Refusing to start.");
  }
  console.log("preview isolation check passed: own database, own session secret");
  // Email is the other way a preview can reach the real world. Say out loud
  // which way it is, every start, instead of finding out from a customer.
  if ((process.env.PREVIEW_RESEND_API_KEY ?? "").trim()) {
    console.log("preview email: enabled through PREVIEW_RESEND_API_KEY");
  } else {
    console.error(
      "preview email: disabled - no PREVIEW_RESEND_API_KEY, so every send fails loudly and nothing leaves the server",
    );
  }
}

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
    DATABASE_URL: resolveDatabaseUrl(),
    DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED,
    SESSION_SECRET: resolveSessionSecret(),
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
