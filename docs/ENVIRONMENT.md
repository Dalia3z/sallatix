# Environment Variable Reference

Copy `.env.example` to `.env` (and `.env.local` for local overrides) and fill in
real values. **Never commit secrets.**

The server validates its environment at the session-issuance boundary via
`src/lib/env.ts` (Zod); the Prisma Client validates `DATABASE_URL` lazily on
first use. Invalid configuration fails fast with a message that names the
variable and the rule — never the value. Validated variables: `DATABASE_URL`
(required PostgreSQL connection string), `DATABASE_URL_UNPOOLED` (optional,
migrations only), `SESSION_SECRET` (required, ≥ 32 characters).

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | yes (runtime) | — | Pooled PostgreSQL connection string (Prisma Client). |
| `DATABASE_URL_UNPOOLED` | no (migrations only) | — | Direct connection string (`directUrl`). |
| `SESSION_SECRET` | yes | — | Long random string used to sign sessions (≥ 32 chars). |
| `APP_URL` | no | Vercel production hostname, else `http://localhost:3000` | Public application URL (no trailing slash). Consumed by `src/lib/site-url.ts` for the absolute order link in the confirmation email. When unset, the Vercel production hostname (`VERCEL_PROJECT_PRODUCTION_URL`) is used, so a deployment without it still links to the real site; `http://localhost:3000` is the last resort for local dev only. |
| `APP_ENV` | no (unused) | `development` | Environment label; not yet consumed by source. |
| `NODE_ENV` | auto | — | Set by Next.js (`development` / `test` / `production`). |
| `SHADOW_DATABASE_URL` | no | — | Shadow DB for `prisma migrate dev` in some setups. |
| `R2_ACCOUNT_ID` | no | — | Cloudflare R2 account id (object storage). |
| `R2_ACCESS_KEY_ID` | no | — | R2 access key id. |
| `R2_SECRET_ACCESS_KEY` | no | — | R2 secret access key. |
| `R2_BUCKET_NAME` | no | `sallatix` | R2 bucket name. |
| `R2_PUBLIC_BASE_URL` | no | — | Public base URL for stored objects. |
| `UPLOAD_MAX_BYTES` | no | `10485760` | Max upload size (10 MB). |
| `RESEND_API_KEY` | no | — | Resend API key. With it unset, `sendEmail()` sends nothing and reports a failure (recorded on the order), never a false success. |
| `SALLATIX_EMAIL_FROM` | no | `Sallatix <service@cinevoapp.com>` | The only override for the From address of buyer and account email. Must be on a domain verified in Resend, or Resend rejects the send. `EMAIL_FROM` and `RESEND_FROM` are deliberately **not read**: a stale value in a deployment environment silently replaced the sender with an unverified domain and every buyer email was refused. |
| `SALLATIX_SELLER_NOTIFY_EMAIL` | no | store owner's account email | Where the new-order email goes. Set it to override the owner's login email. |
| `SALLATIX_SELLER_NOTIFY_FROM` | no | `Sallatix <service@cinevoapp.com>` | From address for the new-order email. If unset, the same code default as buyer and verification emails is used. |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | no | — | Legacy SMTP placeholders. Not read by the source; email goes through Resend. |
| `AI_PROVIDER` / `AI_API_KEY` / `AI_MODEL` / `AI_MAX_TOKENS_PER_REQUEST` | no | — | AI model provider (server-side only). Leave unset to keep AI disabled. |
| `CARRIER_MOCK_ENABLED` | no | `true` | Enables the mock carrier in development. |
| `DIGYLOG_API_BASE_URL` / `DIGYLOG_API_KEY` / `DIGYLOG_MODE` / `DIGYLOG_WEBHOOK_SECRET` | no | — | Digylog. **Unverified** — requires official docs, credentials and agreement. |
| `PAYMENT_PROVIDER` / `PAYMENT_API_KEY` / `PAYMENT_WEBHOOK_SECRET` | no | — | Payment provider. No provider is configured for MVP. |
| `ANALYTICS_ENABLED` | no | `false` | Consent-aware analytics toggle. |
| `ALLOWED_ORIGINS` | no | — | Comma-separated allowed CORS origins. |
| `COD_CRON_SECRET` | no | — | Guards the maintenance routes by the `x-cod-cron-secret` header (`/api/cod/status`, `/api/cod/map-skus`), for a manual run. |
| `CRON_SECRET` | no | — | Vercel Cron bearer token. With it set on the project, Vercel sends `Authorization: Bearer <CRON_SECRET>` on every scheduled call, which is how the daily COD status refresh declared in `vercel.json` reaches `/api/cod/status`. |

## Notes

- No real credentials are committed anywhere. `.env.example` contains
  placeholders only.
- Production secrets belong in the deployment environment (Coolify env or a
  secret manager), never in source control.
- The mock carrier is the only carrier available until a real adapter is
  verified (spec 11.9).
