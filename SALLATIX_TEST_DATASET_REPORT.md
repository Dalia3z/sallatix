# SALLATIX — TEST DATASET REPORT (50 PRODUCTS)

**Status:** COMPLETE (dataset created on Neon `dev`; cleanup script created but NOT executed).
**Scope:** 50 synthetic products, 5 sellers, 2 buyers, 5 categories — safely removable.

---

## 1. Verified Neon branch identity

The seed/cleanup scripts run `verifyDevBranch()` (in `scripts/dataset-guard.ts`) before any write, using two independent checks:

| Check | Evidence |
|---|---|
| Host (not production) | Connection host `ep-damp-hall-baxld7w7.c-8.eu-central-1.aws.neon.tech` (production `young-hat` host is refused by the guard). |
| Schema (dev-only marker) | Phase 7A cart tables `carts`, `cart_items`, `order_groups` present — these exist **only** on dev (production is at Phase 6C, 38 tables, no cart tables). |
| Database metadata | `current_database()=neondb`, `current_user=neondb_owner`, **41 public tables**. |

Branch ID `br-square-forest-bakqzwd9` (the dev branch) is cross-referenced from `SALLATIX_PHASE_6C_NEON_DEV_BRANCH_REPORT.md`, and `.env.development.local` was pulled from that branch in Phase 6C (`neon env pull --branch dev`). The guard also **refuses** to run if the host matches the production marker or if any dev-only table is missing.

## 2. Accounts created

| Type | Count | Emails (marker) | Role |
|---|---|---|---|
| Sellers | 5 | `seller01..05@example.test` | `SELLER` (each owns an `ACTIVE` merchant + `MerchantSettings`) |
| Buyers | 2 | `buyer01..02@example.test` | `BUYER` only |
| Admin accounts | **0** | — | no ADMIN/SUPER_ADMIN/SUPPORT_AGENT created (`adminLeak=0` verified) |

Passwords are generated per-account (`crypto.randomBytes(24).toString("base64url")`), hashed with the app's own `src/lib/auth/password.ts` (`hashPassword`), and **never printed**. Credentials are written to `test-dataset-credentials.json` (7 accounts).

## 3. Products & category distribution

**Exactly 50 products** — 10 per seller, 10 per category (verified):

| Category | Slug | Products |
|---|---|---|
| Electronics & Accessories | `test-electronics` | 10 |
| Home & Kitchen | `test-home-kitchen` | 10 |
| Fashion & Clothing | `test-fashion` | 10 |
| Beauty & Personal Care | `test-beauty` | 10 |
| Sports & Musical Instruments | `test-sports` | 10 |

**Per-seller ownership (verified 10 each):** `test-atlas-bazaar`, `test-casablanca-trade`, `test-fes-market-house`, `test-marrakech-souk`, `test-rabat-emporium`.

Every product: `PUBLISHED` + `APPROVED` + merchant `ACTIVE` → **50/50 purchasable** (verified). `badMerchant=0`, `badCategory=0`, `notPurchasable=0`, `negInventory=0`.

## 4. Inventory & variant coverage

- **23 variants** across **9 variant products**; **41 non-variant products**.
- **64 inventory records** (41 base + 23 per-variant), all `onHand ≥ 1`, `reserved = 0`.
- Stock range **4–300** (limited-stock and high-stock items represented).
- Price range **490–14,990 MAD**; 2 products with `salePriceMinor`; conditions NEW (48) / REFURBISHED (1) / USED (1); `ProductAttribute` records on ~10 products; realistic Moroccan names/descriptions/brands.

## 5. Scripts

| Script | Path | Purpose |
|---|---|---|
| Seed | `scripts/seed-test-dataset.ts` | Idempotent (upserts keyed by unique email/slug/sku); creates the dataset; prints a verification summary (no credentials). |
| Cleanup | `scripts/cleanup-test-dataset.ts` | **Created, NOT executed.** Deletes only the test-marked records (after re-verifying dev) and reports any leftovers. |
| Guard | `scripts/dataset-guard.ts` | Shared dev-branch verification used by both scripts. |

**Markers** (reliable, queryable): users `*@example.test` (RFC 2606 reserved TLD); merchants/categories/products slug `test-`; product/variant sku `TEST-`.

## 6. Credentials file — Git exclusion

- File: `test-dataset-credentials.json` (emails + passwords, local only).
- Added to `.gitignore` (line 41); verified with `git check-ignore -v` → `.gitignore:41:test-dataset-credentials.json`.
- Passwords/connection strings are **not** in this report and were never printed to logs.

## 7. Production untouched

- Only the dev endpoint was contacted (host + schema verified; guard would refuse production).
- `.env` / `.env.local` (production) were **not** read or modified; only `.env.development.local` was used.
- No migrations, no schema change, no commit, no push, no deploy.
- Existing records preserved: the Super Admin (`SUPER_ADMIN` count = 1) and 13 pre-existing non-test BUYER users plus 10 pre-existing `cart-*` products (leftovers from Phase 7B integration tests) were **not** modified.

## 8. Limitations

- The seed runs a single interactive transaction; Prisma's default 5s transaction timeout was too short for ~250 operations, so it is set to `timeout: 120000`.
- The dev branch already contains pre-existing non-test records from earlier phases (Phase 7B integration-test data); the dataset only touches `@example.test` / `test-` / `TEST-` marked records.
- The cleanup script must be run with the dev branch env active; it re-verifies dev and refuses production.

---

**STOPPED** after dataset creation. Cleanup script is ready but was **not** executed (awaiting your instruction).
