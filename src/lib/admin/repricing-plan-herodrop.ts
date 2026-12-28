// Second pass of the December 2026 repricing: the 27 HeroDrop products, with
// HeroDrop's real fee stack of 50 DH per delivered order (35 DH delivery,
// 5 DH packaging, 10 DH call-centre confirmation), not the 35 DH used in the
// first pass. Same rule otherwise: floor = cost + fees + 40 DH margin, never
// lower a price, cap at a verified market ceiling.

export interface RepricingItem {
  id: string;
  slug: string;
  name: string;
  action: "raise" | "drop";
  beforeMinor: number;
  priceMinor: number;
  salePriceMinor: number | null;
  floorMinor: number | null;
  status: string | null;
}

export const REPRICING_PLAN_HERODROP: RepricingItem[] = [
{
"id": "cmy6875au000s08js6fi0jksp",
"slug": "brosse-anti-poils-pour-animaux-et-tissus",
"name": "Brosse anti-poils pour animaux et tissus",
"action": "raise",
"beforeMinor": 10000,
"priceMinor": 11500,
"salePriceMinor": null,
"floorMinor": 11500,
"status": null
},
{
"id": "cmy682xzx000508jti318zf9o",
"slug": "carrousel-a-epices-rotatif",
"name": "Carrousel à épices rotatif",
"action": "raise",
"beforeMinor": 12900,
"priceMinor": 13500,
"salePriceMinor": null,
"floorMinor": 13500,
"status": null
},
{
"id": "cmy6iy3u1000008i99f66wpgk",
"slug": "chaussettes-spa-en-gel-pour-les-pieds",
"name": "Chaussettes spa en gel pour les pieds",
"action": "raise",
"beforeMinor": 9500,
"priceMinor": 11000,
"salePriceMinor": null,
"floorMinor": 10800,
"status": null
},
{
"id": "cmy6iut4m000c08jn4r9pm96k",
"slug": "coussin-chauffant-pour-douleurs-menstruelles",
"name": "Coussin chauffant pour douleurs menstruelles",
"action": "raise",
"beforeMinor": 16900,
"priceMinor": 17500,
"salePriceMinor": null,
"floorMinor": 17500,
"status": null
},
{
"id": "cmy6it9hg000408jn9zydullr",
"slug": "disque-de-rotation-pour-la-taille-et-les-abdos",
"name": "Disque de rotation pour la taille et les abdos",
"action": "raise",
"beforeMinor": 13500,
"priceMinor": 15000,
"salePriceMinor": null,
"floorMinor": 15000,
"status": null
},
{
"id": "cmy682451000008jsb365begy",
"slug": "extracteur-de-points-noirs-et-de-comedons",
"name": "Extracteur de points noirs et de comédons",
"action": "raise",
"beforeMinor": 13900,
"priceMinor": 14000,
"salePriceMinor": null,
"floorMinor": 14000,
"status": null
},
{
"id": "cmy687qnz000y08js7sb5c78k",
"slug": "fer-a-lisser-les-vetements-et-anti-peluches-2-en-1",
"name": "Fer à lisser les vêtements et anti-peluches 2 en 1",
"action": "raise",
"beforeMinor": 14900,
"priceMinor": 15500,
"salePriceMinor": null,
"floorMinor": 15500,
"status": null
},
{
"id": "cmy680h7b000007jpsqgarlrb",
"slug": "garde-evier-anti-eclaboussures-en-silicone",
"name": "Garde-évier anti-éclaboussures en silicone",
"action": "raise",
"beforeMinor": 10500,
"priceMinor": 12000,
"salePriceMinor": null,
"floorMinor": 11700,
"status": null
},
{
"id": "cmy6iq93b000007jks83z40k8",
"slug": "hachoir-de-legumes-14-en-1-v3",
"name": "Hachoir de légumes 14 en 1 V3",
"action": "raise",
"beforeMinor": 15900,
"priceMinor": 17000,
"salePriceMinor": null,
"floorMinor": 17000,
"status": null
},
{
"id": "cmy685ur8000b08jt3t8esvth",
"slug": "hydropulseur-bucco-dentaire-portable",
"name": "Hydropulseur bucco-dentaire portable",
"action": "raise",
"beforeMinor": 14900,
"priceMinor": 15000,
"salePriceMinor": null,
"floorMinor": 15000,
"status": null
},
{
"id": "cmy6iz1e3000008icjcnujmtf",
"slug": "lampe-cristal-led-decorative",
"name": "Lampe cristal LED décorative",
"action": "raise",
"beforeMinor": 12500,
"priceMinor": 14000,
"salePriceMinor": null,
"floorMinor": 14000,
"status": null
},
{
"id": "cmy6iw1lz000808jytzssvoj5",
"slug": "lampe-frontale-rechargeable-pour-le-sport",
"name": "Lampe frontale rechargeable pour le sport",
"action": "raise",
"beforeMinor": 11000,
"priceMinor": 12500,
"salePriceMinor": null,
"floorMinor": 12500,
"status": null
},
{
"id": "cmy6iwc9t000o08jnm24ozmyl",
"slug": "lumieres-decoratives-effet-feu-d-artifice",
"name": "Lumières décoratives effet feu d'artifice",
"action": "raise",
"beforeMinor": 15000,
"priceMinor": 16500,
"salePriceMinor": null,
"floorMinor": 16500,
"status": null
},
{
"id": "cmy6iv46x000g08jn47ebuy7b",
"slug": "mini-aspirateur-portable-3-en-1",
"name": "Mini aspirateur portable 3 en 1",
"action": "raise",
"beforeMinor": 14000,
"priceMinor": 15500,
"salePriceMinor": null,
"floorMinor": 15500,
"status": null
},
{
"id": "cmy6isfo1000008jnk026o3ps",
"slug": "mini-blender-portable-rechargeable",
"name": "Mini blender portable rechargeable",
"action": "raise",
"beforeMinor": 14000,
"priceMinor": 15500,
"salePriceMinor": null,
"floorMinor": 15500,
"status": null
},
{
"id": "cmy683g6m000507jp64cuc1ee",
"slug": "nettoyant-mousse-multi-surfaces-100-ml",
"name": "Nettoyant mousse multi-surfaces 100 ml",
"action": "raise",
"beforeMinor": 10500,
"priceMinor": 12000,
"salePriceMinor": null,
"floorMinor": 12000,
"status": null
},
{
"id": "cmy684k3p000508js1fe68iqc",
"slug": "organisateur-d-accoudoir-de-voiture-avec-porte-gobelets",
"name": "Organisateur d'accoudoir de voiture avec porte-gobelets",
"action": "raise",
"beforeMinor": 12900,
"priceMinor": 13000,
"salePriceMinor": null,
"floorMinor": 13000,
"status": null
},
{
"id": "cmy6itk8i000808jnc40x4ti2",
"slug": "planche-de-pompes-multifonction-9-en-1",
"name": "Planche de pompes multifonction 9 en 1",
"action": "raise",
"beforeMinor": 15000,
"priceMinor": 16500,
"salePriceMinor": null,
"floorMinor": 16500,
"status": null
},
{
"id": "cmy683ygu000008jqvldi7j8o",
"slug": "pate-d-etancheite-pour-toiture-murs-et-tuyaux",
"name": "Pâte d'étanchéité pour toiture, murs et tuyaux",
"action": "raise",
"beforeMinor": 10500,
"priceMinor": 12000,
"salePriceMinor": null,
"floorMinor": 12000,
"status": null
},
{
"id": "cmy6ivexz000k08jn4t4juclm",
"slug": "roulettes-de-deplacement-pour-meubles-2-pieces",
"name": "Roulettes de déplacement pour meubles (2 pièces)",
"action": "raise",
"beforeMinor": 14000,
"priceMinor": 15500,
"salePriceMinor": null,
"floorMinor": 15500,
"status": null
},
{
"id": "cmy681lv7000008jtoa2qiqms",
"slug": "ruban-led-rgb-5-m-avec-telecommande",
"name": "Ruban LED RGB 5 m avec télécommande",
"action": "raise",
"beforeMinor": 12900,
"priceMinor": 13000,
"salePriceMinor": null,
"floorMinor": 13000,
"status": null
},
{
"id": "cmy6ivqu3000408jya6vbg65j",
"slug": "sac-isotherme-porte-gourde-2-en-1",
"name": "Sac isotherme porte-gourde 2 en 1",
"action": "raise",
"beforeMinor": 16900,
"priceMinor": 18000,
"salePriceMinor": null,
"floorMinor": 18000,
"status": null
},
{
"id": "cmy686huw000508jqi885d3t0",
"slug": "tondeuse-professionnelle-kemei-km-034",
"name": "Tondeuse professionnelle Kemei KM-034",
"action": "raise",
"beforeMinor": 15900,
"priceMinor": 16500,
"salePriceMinor": null,
"floorMinor": 16500,
"status": null
}
];
