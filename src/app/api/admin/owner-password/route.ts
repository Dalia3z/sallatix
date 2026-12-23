import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, passwordIssues } from "@/lib/auth/password";

/**
 * ONE-SHOT OWNER PASSWORD SET. Lets the store owner's account receive a new
 * password without touching his email, name, role or any other account.
 *
 * The deployment holds the only database URL, so the change runs inside it. The
 * new password is typed into the form below by the owner's own password manager
 * and is hashed here with the app's own hasher; it is never logged or returned.
 *
 * DISPOSABLE: guarded by one hardcoded token, meant to be used once and then
 * deleted from the codebase. Header/field token is compared in constant time.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const OWNER_EMAIL = "biblio.officiel@gmail.com";
const SET_TOKEN = "4849c322dc70c82bc83266b641a404b4b0fc17c76804372d253cf7bdc76559f3";

function tokenMatches(provided: string): boolean {
  const given = Buffer.from(provided, "utf8");
  const expected = Buffer.from(SET_TOKEN, "utf8");
  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
}

function html(body: string, status = 200): NextResponse {
  return new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Owner password</title></head><body style="font-family:system-ui;padding:2rem;max-width:32rem">${body}</body></html>`,
    {
      status,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-robots-tag": "noindex",
      },
    },
  );
}

export async function GET(request: Request): Promise<NextResponse> {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!tokenMatches(token)) return html("<p>unauthorized</p>", 401);
  return html(
    `<h1>Set owner password</h1><p>Account: ${OWNER_EMAIL}</p>
<form method="post" action="">
<input type="hidden" name="token" value="${SET_TOKEN}">
<label>New password <input id="password" type="password" name="password" autocomplete="new-password" required minlength="12" style="width:100%;padding:.5rem;margin-top:.5rem"></label>
<button type="submit" style="margin-top:1rem;padding:.5rem 1rem">Set password</button>
</form>`,
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return html("<p>bad request</p>", 400);
  }
  if (!tokenMatches(String(form.get("token") ?? ""))) {
    return html("<p>unauthorized</p>", 401);
  }
  const password = String(form.get("password") ?? "");
  const issues = passwordIssues(password);
  if (issues.length > 0) {
    return html(`<p>rejected: ${issues.join(", ")}</p>`, 400);
  }
  const user = await prisma.user.findUnique({
    where: { email: OWNER_EMAIL },
    select: { id: true, role: true, status: true },
  });
  if (!user) return html("<p>no account holds that email</p>", 404);
  const passwordHash = await hashPassword(password);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  return html(
    `<p id="ok">password set for ${OWNER_EMAIL} (role ${user.role}, status ${user.status})</p>`,
  );
}
