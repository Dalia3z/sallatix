/**
 * The specifications of a product, transcribed from its supplier listing.
 *
 * Every value here is read off that product's own listing at HeroDrop or COD
 * Solutions - material, size, capacity, power, what is in the box, what it is
 * for. Nothing is inferred, nothing is rounded up, and a field that the listing
 * does not state is left out rather than guessed: an empty field renders no row.
 *
 * Two tables, keyed by slug, French and Arabic. The Arabic values are written
 * for an Arabic reader, not transliterated from the French ones.
 */
export interface ProductSpecs {
  material?: string;
  dimensions?: string;
  capacity?: string;
  power?: string;
  contents?: string;
  use?: string;
}

export type SpecKey = keyof ProductSpecs;

export const SPEC_KEYS: SpecKey[] = [
  "material",
  "dimensions",
  "capacity",
  "power",
  "contents",
  "use",
];

export const productSpecs: Record<string, ProductSpecs> = {
  "coque-porte-monnaie-pour-telephone": {
    contents: "Coque avec compartiment porte-cartes et porte-monnaie",
    use: "Garder cartes et billets derrière le téléphone",
  },
  "collier-en-titane": {
    material: "Acier titane, résistant aux rayures",
    use: "Se porte seul ou en superposition",
  },
  "collier-je-t-aime-en-100-langues": {
    material: "Acier résistant au ternissement",
    contents: "Pendentif avec pierre gravée en 100 langues",
    use: "Port quotidien, cadeau",
  },
  "porte-cartes-en-aluminium": {
    material: "Aluminium",
    capacity: "Plusieurs cartes",
    use: "Poche ou sac",
  },
  "bracelets-duo-c-ur": {
    contents: "Paire de bracelets assortis",
    use: "Cadeau, à porter à deux",
  },
};

export const productSpecsAr: Record<string, ProductSpecs> = {
  "coque-porte-monnaie-pour-telephone": {
    contents: "حافظة مع جيب للبطائق والنقود",
    use: "لحفظ البطائق والنقود خلف الهاتف",
  },
  "collier-en-titane": {
    material: "فولاذ التيتانيوم، مقاوم للخدوش",
    use: "تُلبس وحدها أو مع قلادة أخرى",
  },
  "collier-je-t-aime-en-100-langues": {
    material: "فولاذ مقاوم للصدأ",
    contents: "قلادة بحجر منقوش بمئة لغة",
    use: "للاستعمال اليومي أو كهدية",
  },
  "porte-cartes-en-aluminium": {
    material: "ألومنيوم",
    capacity: "عدة بطائق",
    use: "الجيب أو الحقيبة",
  },
  "bracelets-duo-c-ur": {
    contents: "زوج أساور متطابقة",
    use: "هدية، تُلبس بين شخصين",
  },
};

/** The specs for one product in the page's language, or null when none are recorded. */
export function specsFor(slug: string, locale: "fr" | "ar"): ProductSpecs | null {
  const table = locale === "ar" ? productSpecsAr : productSpecs;
  const specs = table[slug] ?? (locale === "ar" ? productSpecs[slug] : undefined);
  if (!specs) return null;
  return SPEC_KEYS.some((key) => Boolean(specs[key])) ? specs : null;
}
