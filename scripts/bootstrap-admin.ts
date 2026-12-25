/**
 * Super Admin bootstrap — SERVER-SIDE ONLY.
 *
 * Provisions the initial platform-owner account (role SUPER_ADMIN) from
 * environment variables. This is a one-time, controlled administrative
 * procedure. It is a standalone script, never a public route: public
 * registration can never grant administrative privileges.
 *
 * Usage (from the project root, server-side only):
 *   npm run admin:bootstrap
 *
 * Required env vars: ADMIN_EMAIL, ADMIN_PASSWORD (>= 12 chars, letter + digit).
 * Optional env var:  ADMIN_NAME.
 *
 * The password is hashed with scrypt (see src/lib/auth/password.ts); it is
 * never stored or logged in plaintext.
 */
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword, passwordIssues } from "../src/lib/auth/password";

// Load .env if the runtime supports it (Node >= 20.12). Optional in production
// where secrets come from the deployment environment.
const proc = process as unknown as { loadEnvFile?: (path?: string) => void };
if (typeof proc.loadEnvFile === "function") {
  try {
    proc.loadEnvFile();
  } catch {
    /* .env is optional */
  }
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

function fail(message: string): never {
  console.error(`Bootstrap failed: ${message}`);
  process.exit(1);
}

async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Sallatix Owner";

  if (!email || !email.includes("@")) {
    fail("ADMIN_EMAIL is required and must be a valid email address.");
  }
  if (!password) {
    fail("ADMIN_PASSWORD is required.");
  }
  const issues = passwordIssues(password);
  if (issues.length > 0) {
    fail(`ADMIN_PASSWORD is too weak (must be ${issues.join(", ")}).`);
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.upsert({
    where: { email },
    update: { role: "SUPER_ADMIN", passwordHash, status: "ACTIVE" },
    create: {
      email,
      name,
      role: "SUPER_ADMIN",
      passwordHash,
      status: "ACTIVE",
      locale: "ar",
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: "ADMIN_BOOTSTRAP",
      entityType: "User",
      entityId: user.id,
      metadata: { email },
    },
  });

  console.log(`Bootstrap complete. Owner account: ${email} (role: SUPER_ADMIN).`);
  console.log(
    "Store these credentials securely and rotate this password after first use.",
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
