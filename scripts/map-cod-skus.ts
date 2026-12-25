/**
 * Map the store catalogue to the COD catalogue, from a machine that has
 * DATABASE_URL and COD_API_KEY.
 *
 *   npx tsx scripts/map-cod-skus.ts            # report only
 *   npx tsx scripts/map-cod-skus.ts --apply    # write the matches
 */
import { mapCatalogueToCod } from "../src/lib/cod/mapping";

async function main() {
  const apply = process.argv.includes("--apply");
  const report = await mapCatalogueToCod({ apply });
  console.log(`store products: ${report.storeProducts}`);
  console.log(`COD products:   ${report.codProducts}`);
  console.log(`matched by sku:      ${report.matchedBySku}`);
  console.log(`matched exact name:  ${report.matchedExact}`);
  console.log(`matched similar:     ${report.matchedSimilar}`);
  console.log(`unmatched:           ${report.unmatched.length}`);
  console.log(`applied: ${report.applied}`);
  for (const example of report.examples) {
    console.log(`  ${example.how.padEnd(7)} ${example.store}  ->  ${example.cod}`);
  }
  for (const miss of report.unmatched.slice(0, 40)) {
    console.log(`  UNMATCHED ${miss.name.slice(0, 70)}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
