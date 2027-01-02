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
  { slug: "collier-en-titane", files: ["collier-en-titane-1.png", "collier-en-titane-2.png", "collier-en-titane-3.png", "collier-en-titane-4.png"] },
  { slug: "gel-douche-a-la-boue-volcanique", files: ["gel-douche-a-la-boue-volcanique-1.png", "gel-douche-a-la-boue-volcanique-2.png", "gel-douche-a-la-boue-volcanique-3.png", "gel-douche-a-la-boue-volcanique-4.png"] },
  { slug: "ruban-adhesif-aluminium", files: ["ruban-adhesif-aluminium-1.png", "ruban-adhesif-aluminium-2.png", "ruban-adhesif-aluminium-3.png", "ruban-adhesif-aluminium-4.png"] },
  { slug: "lampe-led-a-detecteur-de-mouvement-rechargeable", files: ["lampe-led-a-detecteur-de-mouvement-rechargeable-1.png", "lampe-led-a-detecteur-de-mouvement-rechargeable-2.png", "lampe-led-a-detecteur-de-mouvement-rechargeable-3.png", "lampe-led-a-detecteur-de-mouvement-rechargeable-4.png"] },
  { slug: "chargeur-multiport-rapide-avec-prises-universelles", files: ["chargeur-multiport-rapide-avec-prises-universelles-1.png", "chargeur-multiport-rapide-avec-prises-universelles-2.png", "chargeur-multiport-rapide-avec-prises-universelles-3.png", "chargeur-multiport-rapide-avec-prises-universelles-4.png"] },
  { slug: "casque-oreilles-de-chat-pour-enfants", files: ["casque-oreilles-de-chat-pour-enfants-1.png", "casque-oreilles-de-chat-pour-enfants-2.png", "casque-oreilles-de-chat-pour-enfants-3.png", "casque-oreilles-de-chat-pour-enfants-4.png"] },
  { slug: "cure-dents-en-inox-portables", files: ["cure-dents-en-inox-portables-1.png", "cure-dents-en-inox-portables-2.png", "cure-dents-en-inox-portables-3.png", "cure-dents-en-inox-portables-4.png"] },
  { slug: "collier-pendentif-vajra", files: ["collier-pendentif-vajra-1.png", "collier-pendentif-vajra-2.png", "collier-pendentif-vajra-3.png", "collier-pendentif-vajra-4.png"] },
  { slug: "sac-suspendu-pour-salle-de-bain", files: ["sac-suspendu-pour-salle-de-bain-1.png", "sac-suspendu-pour-salle-de-bain-2.png", "sac-suspendu-pour-salle-de-bain-3.png", "sac-suspendu-pour-salle-de-bain-4.png"] },
  { slug: "couvercles-en-silicone-pour-bols-et-casseroles", files: ["couvercles-en-silicone-pour-bols-et-casseroles-1.png", "couvercles-en-silicone-pour-bols-et-casseroles-2.png", "couvercles-en-silicone-pour-bols-et-casseroles-3.png", "couvercles-en-silicone-pour-bols-et-casseroles-4.png"] },
  { slug: "pate-a-polir-l-acier-inoxydable", files: ["pate-a-polir-l-acier-inoxydable-1.png", "pate-a-polir-l-acier-inoxydable-2.png", "pate-a-polir-l-acier-inoxydable-3.png", "pate-a-polir-l-acier-inoxydable-4.png"] },
  { slug: "porte-cartes-en-aluminium", files: ["porte-cartes-en-aluminium-1.png", "porte-cartes-en-aluminium-2.png", "porte-cartes-en-aluminium-3.png", "porte-cartes-en-aluminium-4.png"] },
  { slug: "kit-de-gravure-pour-enfants", files: ["kit-de-gravure-pour-enfants-1.png", "kit-de-gravure-pour-enfants-2.png", "kit-de-gravure-pour-enfants-3.png", "kit-de-gravure-pour-enfants-4.png"] },
  { slug: "porte-boisson-pour-moto-velo-et-poussette", files: ["porte-boisson-pour-moto-velo-et-poussette-1.png", "porte-boisson-pour-moto-velo-et-poussette-2.png", "porte-boisson-pour-moto-velo-et-poussette-3.png", "porte-boisson-pour-moto-velo-et-poussette-4.png"] },
  { slug: "bracelets-duo-c-ur", files: ["bracelets-duo-c-ur-1.png", "bracelets-duo-c-ur-2.png", "bracelets-duo-c-ur-3.png", "bracelets-duo-c-ur-4.png"] },
  { slug: "disque-de-rotation-pour-la-taille-et-les-abdos", files: ["disque-de-rotation-pour-la-taille-et-les-abdos-1.png", "disque-de-rotation-pour-la-taille-et-les-abdos-2.png", "disque-de-rotation-pour-la-taille-et-les-abdos-3.png", "disque-de-rotation-pour-la-taille-et-les-abdos-4.png"] },
  { slug: "lampe-frontale-rechargeable-pour-le-sport", files: ["lampe-frontale-rechargeable-pour-le-sport-1.png", "lampe-frontale-rechargeable-pour-le-sport-2.png", "lampe-frontale-rechargeable-pour-le-sport-3.png", "lampe-frontale-rechargeable-pour-le-sport-4.png"] },
  { slug: "coussin-chauffant-pour-douleurs-menstruelles", files: ["coussin-chauffant-pour-douleurs-menstruelles-1.png", "coussin-chauffant-pour-douleurs-menstruelles-2.png", "coussin-chauffant-pour-douleurs-menstruelles-3.png", "coussin-chauffant-pour-douleurs-menstruelles-4.png"] },
  { slug: "planche-de-pompes-multifonction-9-en-1", files: ["planche-de-pompes-multifonction-9-en-1-1.png", "planche-de-pompes-multifonction-9-en-1-2.png", "planche-de-pompes-multifonction-9-en-1-3.png", "planche-de-pompes-multifonction-9-en-1-4.png"] },
  { slug: "roulettes-de-deplacement-pour-meubles-2-pieces", files: ["roulettes-de-deplacement-pour-meubles-2-pieces-1.png", "roulettes-de-deplacement-pour-meubles-2-pieces-2.png", "roulettes-de-deplacement-pour-meubles-2-pieces-3.png", "roulettes-de-deplacement-pour-meubles-2-pieces-4.png"] },
  { slug: "nettoyant-mousse-multi-surfaces-100-ml", files: ["nettoyant-mousse-multi-surfaces-100-ml-1.png", "nettoyant-mousse-multi-surfaces-100-ml-2.png", "nettoyant-mousse-multi-surfaces-100-ml-3.png", "nettoyant-mousse-multi-surfaces-100-ml-4.png"] },
  { slug: "hachoir-de-legumes-14-en-1-v3", files: ["hachoir-de-legumes-14-en-1-v3-1.png", "hachoir-de-legumes-14-en-1-v3-2.png", "hachoir-de-legumes-14-en-1-v3-3.png", "hachoir-de-legumes-14-en-1-v3-4.png"] },
  { slug: "fer-a-lisser-les-vetements-et-anti-peluches-2-en-1", files: ["fer-a-lisser-les-vetements-et-anti-peluches-2-en-1-1.png", "fer-a-lisser-les-vetements-et-anti-peluches-2-en-1-2.png", "fer-a-lisser-les-vetements-et-anti-peluches-2-en-1-3.png", "fer-a-lisser-les-vetements-et-anti-peluches-2-en-1-4.png"] },
  { slug: "organisateur-d-accoudoir-de-voiture-avec-porte-gobelets", files: ["organisateur-d-accoudoir-de-voiture-avec-porte-gobelets-1.png", "organisateur-d-accoudoir-de-voiture-avec-porte-gobelets-2.png", "organisateur-d-accoudoir-de-voiture-avec-porte-gobelets-3.png", "organisateur-d-accoudoir-de-voiture-avec-porte-gobelets-4.png"] },
  { slug: "sac-isotherme-porte-gourde-2-en-1", files: ["sac-isotherme-porte-gourde-2-en-1-1.png", "sac-isotherme-porte-gourde-2-en-1-2.png", "sac-isotherme-porte-gourde-2-en-1-3.png", "sac-isotherme-porte-gourde-2-en-1-4.png"] },
  { slug: "balance-connectee-bluetooth-a90", files: ["balance-connectee-bluetooth-a90-1.png", "balance-connectee-bluetooth-a90-2.png", "balance-connectee-bluetooth-a90-3.png", "balance-connectee-bluetooth-a90-4.png"] },
  { slug: "extracteur-de-points-noirs-et-de-comedons", files: ["extracteur-de-points-noirs-et-de-comedons-1.png", "extracteur-de-points-noirs-et-de-comedons-2.png", "extracteur-de-points-noirs-et-de-comedons-3.png", "extracteur-de-points-noirs-et-de-comedons-4.png"] },
  { slug: "enceinte-bluetooth-astronaute-lumineuse", files: ["enceinte-bluetooth-astronaute-lumineuse-1.png", "enceinte-bluetooth-astronaute-lumineuse-2.png", "enceinte-bluetooth-astronaute-lumineuse-3.png", "enceinte-bluetooth-astronaute-lumineuse-4.png"] },
  { slug: "garde-evier-anti-eclaboussures-en-silicone", files: ["garde-evier-anti-eclaboussures-en-silicone-1.png", "garde-evier-anti-eclaboussures-en-silicone-2.png", "garde-evier-anti-eclaboussures-en-silicone-3.png", "garde-evier-anti-eclaboussures-en-silicone-4.png"] },
  { slug: "combinaison-de-sauna-pour-homme-et-femme", files: ["combinaison-de-sauna-pour-homme-et-femme-1.png", "combinaison-de-sauna-pour-homme-et-femme-2.png", "combinaison-de-sauna-pour-homme-et-femme-3.png", "combinaison-de-sauna-pour-homme-et-femme-4.png"] },
  { slug: "pate-d-etancheite-pour-toiture-murs-et-tuyaux", files: ["pate-d-etancheite-pour-toiture-murs-et-tuyaux-1.png", "pate-d-etancheite-pour-toiture-murs-et-tuyaux-2.png", "pate-d-etancheite-pour-toiture-murs-et-tuyaux-3.png", "pate-d-etancheite-pour-toiture-murs-et-tuyaux-4.png"] },
  { slug: "ruban-led-rgb-5-m-avec-telecommande", files: ["ruban-led-rgb-5-m-avec-telecommande-1.png", "ruban-led-rgb-5-m-avec-telecommande-2.png", "ruban-led-rgb-5-m-avec-telecommande-3.png", "ruban-led-rgb-5-m-avec-telecommande-4.png"] },
  { slug: "tondeuse-professionnelle-kemei-km-034", files: ["tondeuse-professionnelle-kemei-km-034-1.png", "tondeuse-professionnelle-kemei-km-034-2.png", "tondeuse-professionnelle-kemei-km-034-3.png", "tondeuse-professionnelle-kemei-km-034-4.png"] },
  { slug: "rape-multifonction-en-acier-inoxydable-1-m", files: ["rape-multifonction-en-acier-inoxydable-1-m-1.png", "rape-multifonction-en-acier-inoxydable-1-m-2.png", "rape-multifonction-en-acier-inoxydable-1-m-3.png", "rape-multifonction-en-acier-inoxydable-1-m-4.png"] },
  { slug: "coffret-secret-en-forme-de-livre", files: ["coffret-secret-en-forme-de-livre-1.png", "coffret-secret-en-forme-de-livre-2.png", "coffret-secret-en-forme-de-livre-3.png", "coffret-secret-en-forme-de-livre-4.png"] },
  { slug: "anti-peluches-reutilisable", files: ["anti-peluches-reutilisable-1.png", "anti-peluches-reutilisable-2.png", "anti-peluches-reutilisable-3.png", "anti-peluches-reutilisable-4.png"] },
  { slug: "montre-homme-en-cuir-avec-briquet-integre", files: ["montre-homme-en-cuir-avec-briquet-integre-1.png", "montre-homme-en-cuir-avec-briquet-integre-2.png", "montre-homme-en-cuir-avec-briquet-integre-3.png", "montre-homme-en-cuir-avec-briquet-integre-4.png"] },
  { slug: "correcteur-de-posture", files: ["correcteur-de-posture-1.png"] },
  { slug: "mini-tronconneuse-sans-fil", files: ["mini-tronconneuse-sans-fil-1.png", "mini-tronconneuse-sans-fil-2.png", "mini-tronconneuse-sans-fil-3.png", "mini-tronconneuse-sans-fil-4.png"] },
  { slug: "balancelle-pour-bebe", files: ["balancelle-pour-bebe-1.png", "balancelle-pour-bebe-2.png", "balancelle-pour-bebe-3.png", "balancelle-pour-bebe-4.png"] },
];
