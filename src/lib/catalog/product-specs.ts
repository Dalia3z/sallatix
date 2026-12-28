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
  "projecteur-led": {
    contents: "Projecteur LED, format portable",
    use: "Films, jeux, présentations",
  },
  "machine-professionnelle-d-etirement-des-jambes": {
    material: "Cadre renforcé, poignées antidérapantes",
    use: "Souplesse et grand écart, à la maison ou en salle",
  },
  "booster-de-batterie-avec-compresseur": {
    capacity: "Batterie lithium",
    contents: "Câbles de démarrage, gonfleur, batterie externe, lampe d'urgence",
  },
  "demarreur-de-batterie-avec-lampe-led": {
    power: "12 V, ports USB",
    use: "Gonflage des pneus et recharge en déplacement",
  },
  "coupe-bordures-sans-fil": {
    contents: "Batterie rechargeable, lames de coupe",
    use: "Bordures de jardin et coins étroits",
  },
  "polisseuse-rotative": {
    use: "Voiture, meubles, métal",
    contents: "Vitesse de rotation réglable",
  },
  "fer-a-souder-a-gaz": {
    power: "Fonctionne au gaz, sans électricité",
    use: "Soudure sur chantier ou en endroit difficile d'accès",
  },
  "brosse-de-douche-a-long-manche": {
    material: "Picots souples, manche antidérapant",
    use: "Dos et endroits difficiles à atteindre",
  },
  "support-telephone-magnetique-pour-voiture": {
    contents: "Support magnétique",
    use: "Conduite, fixation sur grille d'aération ou surface plane",
  },
  "genouillere-de-soutien": {
    material: "Matière souple et respirante",
    use: "Sport, marche, récupération",
  },
  "ceinture-de-sudation-ajustable": {
    material: "Matière légère et respirante",
    use: "Soutien du ventre, sudation, post-partum",
  },
  "support-telephone-pour-voiture": {
    use: "Tableau de bord ou pare-brise",
    contents: "Rotule 360°, fixation sans outils",
  },
  "pate-de-fixation-pour-carrelage": {
    material: "Base d'eau",
    use: "Joints et fissures du carrelage",
  },
  "masseur-de-nuque-et-d-epaules": {
    use: "Nuque et épaules",
  },
  "harnais-de-securite-pour-enfant": {
    material: "Sangles réglables",
    use: "Vélo et moto",
  },
  "rouleau-a-motif-peau-de-crocodile": {
    dimensions: "7 pouces (environ 18 cm)",
    use: "Effet peau de crocodile à la peinture",
  },
  "brosse-de-nettoyage-pliable": {
    material: "Manche en acier inoxydable, pliable",
    use: "Plinthes, encadrements, coins du plafond",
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
  "projecteur-led": {
    contents: "جهاز عرض LED بحجم محمول",
    use: "أفلام وألعاب وعروض تقديمية",
  },
  "machine-professionnelle-d-etirement-des-jambes": {
    material: "هيكل مقوّى ومقابض مانعة للانزلاق",
    use: "المرونة والسبليت، في البيت أو القاعة",
  },
  "booster-de-batterie-avec-compresseur": {
    capacity: "بطارية ليثيوم",
    contents: "كابلات التشغيل، منفاخ، بطارية خارجية، مصباح طوارئ",
  },
  "demarreur-de-batterie-avec-lampe-led": {
    power: "12 فولت، منافذ USB",
    use: "نفخ العجلات وشحن الأجهزة أثناء التنقل",
  },
  "coupe-bordures-sans-fil": {
    contents: "بطارية قابلة للشحن وشفرات قص",
    use: "حواف الحديقة والزوايا الضيقة",
  },
  "polisseuse-rotative": {
    use: "السيارة والأثاث والمعدن",
    contents: "سرعة دوران قابلة للتعديل",
  },
  "fer-a-souder-a-gaz": {
    power: "يعمل بالغاز، بدون كهرباء",
    use: "اللحام في الورشة أو في مكان صعب الوصول",
  },
  "brosse-de-douche-a-long-manche": {
    material: "شعيرات ناعمة ومقبض مانع للانزلاق",
    use: "الظهر والأماكن الصعبة",
  },
  "support-telephone-magnetique-pour-voiture": {
    contents: "حامل مغناطيسي",
    use: "أثناء السياقة، على فتحة التهوية أو سطح مستوٍ",
  },
  "genouillere-de-soutien": {
    material: "خامة مرنة تسمح بالتهوية",
    use: "الرياضة والمشي والتعافي",
  },
  "ceinture-de-sudation-ajustable": {
    material: "خامة خفيفة تسمح بالتهوية",
    use: "دعم البطن، التعرّق، بعد الولادة",
  },
  "support-telephone-pour-voiture": {
    use: "لوحة القيادة أو الزجاج الأمامي",
    contents: "رأس دوّار 360 درجة، تركيب بدون أدوات",
  },
  "pate-de-fixation-pour-carrelage": {
    material: "أساس مائي",
    use: "فواصل وشقوق البلاط",
  },
  "masseur-de-nuque-et-d-epaules": {
    use: "الرقبة والكتفان",
  },
  "harnais-de-securite-pour-enfant": {
    material: "أحزمة قابلة للتعديل",
    use: "الدراجة الهوائية والنارية",
  },
  "rouleau-a-motif-peau-de-crocodile": {
    dimensions: "7 بوصات (حوالي 18 سم)",
    use: "تأثير جلد التمساح أثناء الطلاء",
  },
  "brosse-de-nettoyage-pliable": {
    material: "عصا من الفولاذ المقاوم للصدأ، قابلة للطي",
    use: "الألواح السفلية والإطارات وزوايا السقف",
  },
};

/** The specs for one product in the page's language, or null when none are recorded. */
export function specsFor(slug: string, locale: "fr" | "ar"): ProductSpecs | null {
  const table = locale === "ar" ? productSpecsAr : productSpecs;
  const specs = table[slug] ?? (locale === "ar" ? productSpecs[slug] : undefined);
  if (!specs) return null;
  return SPEC_KEYS.some((key) => Boolean(specs[key])) ? specs : null;
}
