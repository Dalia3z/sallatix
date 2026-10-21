# Environment Variable Reference

Copy `.env.example` to `.env` and fill in real values. **Never commit secrets.**
The application validates required variables at startup and fails clearly when
a mandatory value is missing. Optional providers are mocked in development so
their absence does not block unrelated work.

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `APP_URL` | yes | — | Public application URL (no trailing slash). |
| `APP_ENV` | yes | `development` | `development` / `test` / `production`. |
| `SESSION_SECRET` | yes | — | Long random string used to sign sessions. |
| `DATABASE_URL` | yes | — | PostgreSQL connection string (Prisma). |
| `SHADOW_DATABASE_URL` | no | — | Shadow DB for `prisma migrate dev` in some setups. |
| `R2_ACCOUNT_ID` | no | — | Cloudflare R2 account id (object storage). |
| `R2_ACCESS_KEY_ID` | no | — | R2 access key id. |
| `R2_SECRET_ACCESS_KEY` | no | — | R2 secret access key. |
| `R2_BUCKET_NAME` | no | `sallatix` | R2 bucket name. |
| `R2_PUBLIC_BASE_URL` | no | — | Public base URL for stored objects. |
| `UPLOAD_MAX_BYTES` | no | `10485760` | Max upload size (10 MB). |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | no | — | Email provider. Leave unset to disable email in dev. |
| `AI_PROVIDER` / `AI_API_KEY` / `AI_MODEL` / `AI_MAX_TOKENS_PER_REQUEST` | no | — | AI model provider (server-side only). Leave unset to keep AI disabled. |
| `CARRIER_MOCK_ENABLED` | no | `true` | Enables the mock carrier in development. |
| `DIGYLOG_API_BASE_URL` / `DIGYLOG_API_KEY` / `DIGYLOG_MODE` / `DIGYLOG_WEBHOOK_SECRET` | no | — | Digylog. **Unverified** — requires official docs, credentials and agreement. |
| `PAYMENT_PROVIDER` / `PAYMENT_API_KEY` / `PAYMENT_WEBHOOK_SECRET` | no | — | Payment provider. No provider is configured for MVP. |
| `ANALYTICS_ENABLED` | no | `false` | Consent-aware analytics toggle. |
| `ALLOWED_ORIGINS` | no | — | Comma-separated allowed CORS origins. |

## Notes

- No real credentials are committed anywhere. `.env.example` contains
  placeholders only.
- Production secrets belong in the deployment environment (Coolify env or a
  secret manager), never in source control.
- The mock carrier is the only carrier available until a real adapter is
  verified (spec 11.9).
