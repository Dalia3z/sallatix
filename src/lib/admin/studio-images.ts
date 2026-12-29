/**
 * The studio photo set, by product slug.
 *
 * One entry per product that has a clean studio photograph. The files are the
 * ones committed under `catalog/studio/`, named `<slug>-<position>.png`; the
 * first is the hero shot the image work started from, the rest are the extra
 * views generated from it. The order here is the order a buyer sees.
 *
 * Only products whose photos are faithful to the real article are listed. The
 * rest of the catalogue keeps whatever supplier photo it has: inventing a view
 * of a product nobody photographed would be a lie on a shop page.
 */
export const STUDIO_IMAGES: ReadonlyArray<{ slug: string; files: readonly string[] }> = [
  {
    slug: "collier-en-titane",
    files: ["collier-en-titane-1.png", "collier-en-titane-2.png", "collier-en-titane-3.png", "collier-en-titane-4.png"],
  },
  {
    slug: "gel-douche-a-la-boue-volcanique",
    files: [
      "gel-douche-a-la-boue-volcanique-1.png",
      "gel-douche-a-la-boue-volcanique-2.png",
      "gel-douche-a-la-boue-volcanique-3.png",
      "gel-douche-a-la-boue-volcanique-4.png",
    ],
  },
  {
    slug: "ruban-adhesif-aluminium",
    files: ["ruban-adhesif-aluminium-1.png", "ruban-adhesif-aluminium-2.png", "ruban-adhesif-aluminium-3.png", "ruban-adhesif-aluminium-4.png"],
  },
  {
    slug: "lampe-led-a-detecteur-de-mouvement-rechargeable",
    files: [
      "lampe-led-a-detecteur-de-mouvement-rechargeable-1.png",
      "lampe-led-a-detecteur-de-mouvement-rechargeable-2.png",
      "lampe-led-a-detecteur-de-mouvement-rechargeable-3.png",
      "lampe-led-a-detecteur-de-mouvement-rechargeable-4.png",
    ],
  },
  {
    slug: "chargeur-multiport-rapide-avec-prises-universelles",
    files: [
      "chargeur-multiport-rapide-avec-prises-universelles-1.png",
      "chargeur-multiport-rapide-avec-prises-universelles-2.png",
      "chargeur-multiport-rapide-avec-prises-universelles-3.png",
      "chargeur-multiport-rapide-avec-prises-universelles-4.png",
    ],
  },
  {
    slug: "casque-oreilles-de-chat-pour-enfants",
    files: [
      "casque-oreilles-de-chat-pour-enfants-1.png",
      "casque-oreilles-de-chat-pour-enfants-2.png",
      "casque-oreilles-de-chat-pour-enfants-3.png",
      "casque-oreilles-de-chat-pour-enfants-4.png",
    ],
  },
  {
    slug: "cure-dents-en-inox-portables",
    files: [
      "cure-dents-en-inox-portables-1.png",
      "cure-dents-en-inox-portables-2.png",
      "cure-dents-en-inox-portables-3.png",
      "cure-dents-en-inox-portables-4.png",
    ],
  },
  {
    slug: "collier-pendentif-vajra",
    files: ["collier-pendentif-vajra-1.png", "collier-pendentif-vajra-2.png", "collier-pendentif-vajra-3.png", "collier-pendentif-vajra-4.png"],
  },
];
