# ADR-0006: Authentication via scrypt passwords + stateless signed sessions

- **Status:** Accepted
- **Date:** 2026-10-21

## Context

Cycle 2 requires real authentication and server-side RBAC without introducing
unnecessary dependencies or a paid service. The existing foundation already
had scrypt password hashing, HMAC session tokens, and a permission matrix
(ADR-0005); what remained was issuing sessions from credentials and guarding
protected routes.

## Decision

- Password-based authentication using Node's built-in `scrypt` (already in
  `src/lib/auth/password.ts`). No plaintext passwords, per-user salt, and a
  self-describing hash format.
- **Stateless, HMAC-SHA256-signed session cookies** (`sallatix_session`):
  HttpOnly, `Secure` in production, `SameSite=Lax`, 7-day expiry. The token
  carries only `{ sub, sid, iat, exp }` — never a role.
- The role is reloaded from the database on every request (`getAuthContext`),
  which fails closed on any error.
- Login returns a generic error for unknown email / wrong password / inactive
  account to prevent enumeration; a per-IP in-memory rate limiter protects the
  login/register endpoints (documented as a development alternative — a
  shared store such as Redis is required for multi-instance production).
- Buyer self-registration assigns `role = BUYER` only. Seller capability comes
  from owning a `Merchant` record, so a user remains a buyer while selling.
- Server-side guards for admin (`guardAdminPage`) and seller (`guardSellerPage`)
  areas; every mutation (product create, merchant create) re-checks the session.

## Consequences

- No new runtime dependency; the whole auth path is unit/integration tested.
- Logout clears the cookie; server-side session revocation (a persistent
  session store) is deferred and documented.
- Rate limiting is per-process in development; production must use a shared
  store (Redis/Upstash) — noted, not implemented.
