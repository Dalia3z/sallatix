/**
 * Apply the COD SKU map, from a machine that has DATABASE_URL and COD_API_KEY.
 *
 *   npx tsx scripts/map-cod-skus.ts            # report only
 *   npx tsx scripts/map-cod-skus.ts --apply    # write
 */
import { applyCodSkuMappings } from "../src/lib/cod/mapping";

async function main() {
  const apply = process.argv.includes("--apply");
  const report = await applyCodSkuMappings({
    includeSkuPass: true,
    includeList: true,
    dryRun: !apply,
  });
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
