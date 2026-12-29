// Genuine discount promo approved by Aissa on 29 December 2026 (msg 294554279),
// revised the same night (msg 294597174) to a 30 DH minimum margin per order.
//
// It applies the 12-product promo set from the December 2026 promo study
// (todo-01MAX0XJBVHKQCR9KNRWFF63FC). The study was run before the two repricing
// passes, so its absolute sale prices were recomputed against the live price of
// each product and the real HeroDrop fee stack (10 DH confirmation + 35 DH
// delivery + 5 DH packaging = 50 DH per delivered order). Nothing here is a
// reference price that was inflated: regularMinor is the price the product is on
// sale for right now, and the route refuses to apply if it has moved since.
//
// Revision of 30 December 2026 (Aissa, msg 294622881): the fee stack was wrong.
// HeroDrop bills 45 DH of delivery in most cities, not 35, and COD Solutions
// bills 60 DH flat, so the same promo products were earning 20 DH an order in
// the worst case, not 30. Aissa chose a 25 DH floor with every discount kept
// rather than a 30 DH floor with ten of the twelve products losing their
// discount. Every sale price is now cost + 60 DH of fees + 25 DH of margin,
// except the chauffe-pieds, which already cleared the floor at 285 and stays
// there. The real discount is now 2.9 to 4.3 percent on eleven of them and 10.7
// percent on the chauffe-pieds. No regular price changed, so the struck price
// is still the price the product actually sells for.
//
// Applied through POST /api/admin/promo, reversible through the same route.
// Kept in the repo so the change is auditable and revertible.

export interface PromoItem {
  id: string;
  slug: string;
  name: string;
  regularMinor: number;
  salePriceMinor: number;
  costMinor: number;
  feeMinor: number;
  marginMinor: number;
  discountPercent: number;
}

export const PROMO_FLOOR_MINOR = 2500;

export const PROMO_PLAN: PromoItem[] = [
  {
    "id": "cmy6izpeb000408i9a1cae0q3",
    "slug": "combinaison-de-sauna-pour-homme-et-femme",
    "name": "Combinaison de sauna pour homme et femme",
    "regularMinor": 20900,
    "salePriceMinor": 20000,
    "costMinor": 11500,
    "feeMinor": 6000,
    "marginMinor": 2500,
    "discountPercent": 4.31
  },
  {
    "id": "cmy6iuhh7000507jk8ypnai96",
    "slug": "chauffe-pieds-massant-avec-chaleur",
    "name": "Chauffe-pieds massant avec chaleur",
    "regularMinor": 31900,
    "salePriceMinor": 28500,
    "costMinor": 19000,
    "feeMinor": 6000,
    "marginMinor": 3500,
    "discountPercent": 10.66
  },
  {
    "id": "cmy6iz1e3000008icjcnujmtf",
    "slug": "lampe-cristal-led-decorative",
    "name": "Lampe cristal LED décorative",
    "regularMinor": 14000,
    "salePriceMinor": 13500,
    "costMinor": 5000,
    "feeMinor": 6000,
    "marginMinor": 2500,
    "discountPercent": 3.57
  },
  {
    "id": "cmy6iv46x000g08jn47ebuy7b",
    "slug": "mini-aspirateur-portable-3-en-1",
    "name": "Mini aspirateur portable 3 en 1",
    "regularMinor": 15500,
    "salePriceMinor": 15000,
    "costMinor": 6500,
    "feeMinor": 6000,
    "marginMinor": 2500,
    "discountPercent": 3.23
  },
  {
    "id": "cmy6it9hg000408jn9zydullr",
    "slug": "disque-de-rotation-pour-la-taille-et-les-abdos",
    "name": "Disque de rotation pour la taille et les abdos",
    "regularMinor": 15000,
    "salePriceMinor": 14500,
    "costMinor": 6000,
    "feeMinor": 6000,
    "marginMinor": 2500,
    "discountPercent": 3.33
  },
  {
    "id": "cmy6iq93b000007jks83z40k8",
    "slug": "hachoir-de-legumes-14-en-1-v3",
    "name": "Hachoir de légumes 14 en 1 V3",
    "regularMinor": 17000,
    "salePriceMinor": 16500,
    "costMinor": 8000,
    "feeMinor": 6000,
    "marginMinor": 2500,
    "discountPercent": 2.94
  },
  {
    "id": "cmy682xzx000508jti318zf9o",
    "slug": "carrousel-a-epices-rotatif",
    "name": "Carrousel à épices rotatif",
    "regularMinor": 13500,
    "salePriceMinor": 13000,
    "costMinor": 4500,
    "feeMinor": 6000,
    "marginMinor": 2500,
    "discountPercent": 3.7
  },
  {
    "id": "cmy686huw000508jqi885d3t0",
    "slug": "tondeuse-professionnelle-kemei-km-034",
    "name": "Tondeuse professionnelle Kemei KM-034",
    "regularMinor": 16500,
    "salePriceMinor": 16000,
    "costMinor": 7500,
    "feeMinor": 6000,
    "marginMinor": 2500,
    "discountPercent": 3.03
  },
  {
    "id": "cmy685ur8000b08jt3t8esvth",
    "slug": "hydropulseur-bucco-dentaire-portable",
    "name": "Hydropulseur bucco-dentaire portable",
    "regularMinor": 15000,
    "salePriceMinor": 14500,
    "costMinor": 6000,
    "feeMinor": 6000,
    "marginMinor": 2500,
    "discountPercent": 3.33
  },
  {
    "id": "cmy684k3p000508js1fe68iqc",
    "slug": "organisateur-d-accoudoir-de-voiture-avec-porte-gobelets",
    "name": "Organisateur d'accoudoir de voiture avec porte-gobelets",
    "regularMinor": 13000,
    "salePriceMinor": 12500,
    "costMinor": 4000,
    "feeMinor": 6000,
    "marginMinor": 2500,
    "discountPercent": 3.85
  },
  {
    "id": "cmy687qnz000y08js7sb5c78k",
    "slug": "fer-a-lisser-les-vetements-et-anti-peluches-2-en-1",
    "name": "Fer à lisser les vêtements et anti-peluches 2 en 1",
    "regularMinor": 15500,
    "salePriceMinor": 15000,
    "costMinor": 6500,
    "feeMinor": 6000,
    "marginMinor": 2500,
    "discountPercent": 3.23
  },
  {
    "id": "cmy683ygu000008jqvldi7j8o",
    "slug": "pate-d-etancheite-pour-toiture-murs-et-tuyaux",
    "name": "Pâte d'étanchéité pour toiture, murs et tuyaux",
    "regularMinor": 12000,
    "salePriceMinor": 11500,
    "costMinor": 3000,
    "feeMinor": 6000,
    "marginMinor": 2500,
    "discountPercent": 4.17
  }
];
