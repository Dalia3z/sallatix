/**
 * The end-of-year gift collection.
 *
 * A collection, not a category: a product belongs to exactly one category, so
 * putting the watches and the lamps in a "Cadeaux" category would empty two
 * aisles to fill a third. Here each piece keeps its own category, its own page
 * and its own URL, and this list is only a curated selection on top.
 *
 * The list is data. Changing what the collection shows is a change to
 * `products` below and nothing else: the page, the homepage row, the sitemap
 * and the hreflang all read from here. A slug that is unpublished, archived or
 * renamed drops out of the page on its own rather than showing a dead card.
 */
export const GIFT_COLLECTION = {
  slug: "cadeaux-de-fin-d-annee",
  fr: {
    name: "Cadeaux de fin d'année",
    description:
      "Une sélection de cadeaux pour la fin d'année chez Sallatix : montres, bijoux, lampes décoratives et gadgets à offrir, à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.",
    intro:
      "Montres, bijoux, lampes décoratives et gadgets : une sélection de pièces à offrir, prises dans les rayons du catalogue. Chaque article garde son prix en dirhams, la livraison partout au Maroc et le paiement à la livraison.",
  },
  ar: {
    name: "كادوات رأس السنة",
    description:
      "تشكيلة هدايا رأس السنة من Sallatix: ساعات ومجوهرات ومصابيح وأدوات تزيين وهدايا إلكترونية، بأسعار بالدرهم. التوصيل إلى جميع أنحاء المغرب والدفع عند التسليم.",
    intro:
      "ساعات ومجوهرات ومصابيح وهدايا إلكترونية: قطع مختارة للإهداء من أقسام المتجر. كل قطعة تحتفظ بسعرها بالدرهم، مع التوصيل إلى جميع أنحاء المغرب والدفع عند التسليم.",
  },
  /**
   * What the homepage row shows, in this order. The catalogue sets the running
   * order: the pieces that sell the shelf best go first. A piece can sit in
   * `products` without being here - it stays on the collection page.
   */
  homeRow: [
    "lampe-projecteur-astronaute",
    "montre-homme-en-cuir-avec-briquet-integre",
    "bague-electronique-de-dhikr",
    "coffret-secret-en-forme-de-livre",
    "montre-femme-carree-style-vintage",
    "collier-je-t-aime-en-100-langues",
  ],
  /** In the order the page shows them. */
  products: [
    "montre-homme-olevs-2870",
    "montre-homme-poedagar-habillee",
    "montre-femme-carree-style-vintage",
    "montre-connectee",
    "montre-homme-en-cuir-avec-briquet-integre",
    "collier-je-t-aime-en-100-langues",
    "parure-de-colliers-geometriques",
    "bracelet-manchette-grave-en-arabe",
    "bague-electronique-de-dhikr",
    "lampe-boule-de-plasma",
    "lampe-projecteur-astronaute",
    "lampe-cristal-led-decorative",
    "coffret-secret-en-forme-de-livre",
    "parfum-aux-pheromones-pour-homme",
    "enceinte-bluetooth-astronaute-lumineuse",
    "veilleuse-musicale",
  ],
} as const;
