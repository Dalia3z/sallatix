/**
 * The COD SKUs for the store products that name matching could not resolve.
 *
 * Produced on 26 December 2026 by the agent that published these products, from
 * its own publishing records and from COD's catalogue, one row per product with
 * the reason it is trusted. This is the source of truth for these rows: they are
 * applied as given, with no name matching and no scoring.
 *
 * The seven products marked unknown are the store's original seed products and
 * have no COD product at all, so they stay unmapped until someone decides what
 * they should be.
 */

export type CodSkuRow = { productId: string; name: string; codSku: string; source: string };

export const COD_SKU_MAP: CodSkuRow[] = [
  { productId: "cmy065ldc000jjp07k39424d8", name: "Serpent télécommandé infrarouge", codSku: "PROFFW1D159GM", source: "COD catalogue match" },
  { productId: "cmy065ypi0011l5088vfcifws", name: "Veilleuse projecteur carrousel lapin", codSku: "PRORZDHMUC1BL", source: "COD catalogue match" },
  { productId: "cmy2aire70009kx0791r30pec", name: "Piège à insectes", codSku: "PRO6FGOUP4QGL", source: "my publishing record" },
  { productId: "cmy0658960001l808okbeofcg", name: "Jeu de société en bois", codSku: "PROYRXOYOSMTL", source: "COD catalogue match" },
  { productId: "cmy2ah0bz000ljv08qb2si4o6", name: "Jeu d'adaptateurs de douilles universels", codSku: "PRO8LDUSMU3F8", source: "my publishing record" },
  { productId: "cmy064ghc000yl408fu490ujk", name: "Couverture de pique-nique imperméable et anti-sable", codSku: "PROEHL25SILKZ", source: "COD catalogue match" },
  { productId: "cmy064ump000rl508ue3ucu5u", name: "Boîte à sortilèges, casse-tête", codSku: "PRO1D4DOTW3Y8", source: "COD catalogue match" },
  { productId: "cmy0rp9uc0018l808qs2c0xkv", name: "Table pliante d'extérieur", codSku: "PRONRNLRAGCDG", source: "COD catalogue match" },
  { productId: "cmy2ah8p4000lii078c7xqano", name: "Câble en acier inoxydable", codSku: "PROGCVPHHDPSR", source: "my publishing record" },
  { productId: "cmy2aj84f000jkx07kyhw5nh1", name: "Clé à filtre à huile", codSku: "PRONCXOLHMQR8", source: "my publishing record" },
  { productId: "cmy0rq1n30022l808px7w7ms2", name: "Épilateur à double tête", codSku: "PROBTLMUR3F9C", source: "COD catalogue match" },
  { productId: "cmy2am9h10011kx07339uoxuy", name: "Rouleau de coloriage pour enfants", codSku: "PROTSAUDIJHN4", source: "my publishing record" },
  { productId: "cmy2as2p0000ljs08gyjj67ce", name: "Porte-gobelet", codSku: "PROQUXA1SYRRD", source: "my publishing record" },
  { productId: "cmy2ay8zz000vl108eojr81mn", name: "Aide à la marche", codSku: "PROOGFQCCTCUI", source: "my publishing record" },
  { productId: "cmy2az85k0001l508otf08obi", name: "Distributeur d'engrais à dos", codSku: "PROLN1L6KFBD7", source: "my publishing record" },
  { productId: "cmy2azoju0009lb087idn8d4f", name: "Sangle de yoga suspendue avec crochet de porte", codSku: "PROH16RDCQ8O7", source: "my publishing record" },
  { productId: "cmy0rten50009l108m7kuugya", name: "Ciseau électrique multi-usage pour tissu", codSku: "PROCOGS4VNELG", source: "COD catalogue match" },
  { productId: "cmy0rv0ol000ll807325kw5nv", name: "Système d'irrigation goutte à goutte", codSku: "PROEG1BE3Y9IH", source: "COD catalogue match" },
  { productId: "cmy0rur6t000bid0748h9ssmz", name: "Outil de chanfreinage pour carrelage", codSku: "PROFSFJ2MFW2P", source: "COD catalogue match" },
  { productId: "cmy2b0djt0001le07ymc49s0r", name: "Jeu de tracé de lignes", codSku: "PROGSGHQSGJVJ", source: "my publishing record" },
  { productId: "cmy2ay0p3000ll108o209nfyv", name: "Moustiquaire de lit", codSku: "PROMB6ABFPU3O", source: "my publishing record" },
  { productId: "cmy2auo7n000lic08jna7zla8", name: "Charnière à fermeture automatique", codSku: "PROILGHJNNQVU", source: "my publishing record" },
  { productId: "cmy0s0lu5000ll8085157tk0b", name: "Clous en caoutchouc pour réparer les pneus", codSku: "PROL9EC6UD0JL", source: "COD catalogue match" },
  { productId: "cmy0s28zf0001lc08aue7mf8i", name: "Verrou pour porte et fenêtre", codSku: "PRORJFPUAB3MH", source: "COD catalogue match" },
  { productId: "cmy0s3ani001fl808pegthgxb", name: "Jeu de défi : dénouer la corde", codSku: "PRO4M5CEWQ8T5", source: "COD catalogue match" },
  { productId: "cmy0s6ry1002hic07dlobs2ri", name: "Kit de toilettage pour animaux", codSku: "PRO6ROF7DVXAM", source: "COD catalogue match" },
  { productId: "cmy0s8vkp0027lc08x50l4rvh", name: "Avion télécommandé ZY-320", codSku: "PROFSCAUHZJGZ", source: "COD catalogue match" },
  { productId: "cmy2b5hgs001fic085p78sejd", name: "Jeu de perles pour apprendre les nombres", codSku: "PROSDTOINFHBC", source: "my publishing record" },
  { productId: "cmy0scwqe0025l208xsclk3xf", name: "Masseur de nuque et d'épaules Veaxa", codSku: "PROIQWBIQ1BMF", source: "COD catalogue match" },
  { productId: "cmy2b5p0u001vle07p470w7bh", name: "Coussins VEAXA pour nuque et bas du dos", codSku: "PRO6QW7OXNSVJ", source: "my publishing record" },
  { productId: "cmy2b7sai0027ic08gyj67q0e", name: "Serviette de plage avec fixations", codSku: "PROPSFYPFDZTU", source: "my publishing record" },
  { productId: "cmy0scd20003llc08ph8xewpo", name: "Masseur de genou Veaxa", codSku: "PROSAGJ071KDB", source: "COD catalogue match" },
  { productId: "cmy0scn42001xl208qu45cmon", name: "Genouillère professionnelle", codSku: "6985Q647D1037", source: "COD catalogue match" },
  { productId: "cmy0sdyau003ll808so85nh7z", name: "Appareil de massage et remodelage du corps", codSku: "160V9A1A651A9", source: "COD catalogue match" },
  { productId: "cmy0se7hf003lic0781n54lcs", name: "Masseur à aspiration Veaxa", codSku: "PROI5SX9BDCO7", source: "COD catalogue match" },
  { productId: "cmy2bbk0a000ll8072sbd74kz", name: "Manège sauteur B. Duck", codSku: "PROZ9QMOGEHVI", source: "my publishing record" },
  { productId: "cmy2bbsy60015js07tpkwmjrd", name: "Jeu de rapidité des mains", codSku: "PROPPG7VBXMJ4", source: "my publishing record" },
  { productId: "cmy2bc9g2001pjs079uv9a69a", name: "Modificateur de voix", codSku: "PROTB5DXSIV5Y", source: "my publishing record" },
  { productId: "cmy2bevu90001kz088lbetbju", name: "Étagère murale de rangement", codSku: "PROFIHJROSCNP", source: "my publishing record" },
  { productId: "cmy2bedzo000vl8087bllgi8l", name: "Kit de cueillette de fruits", codSku: "PROQ19QXU4KJS", source: "my publishing record" },
  { productId: "cmy1k81aw000jlb08dr0p8t00", name: "Multimètre numérique avec cordons de mesure", codSku: "PROV8CYPQ8TV6", source: "COD catalogue match" },
  { productId: "cmy1k6nlg0001kz081ge56mgc", name: "Siège enfant avant pliable pour vélo", codSku: "PROQKF80YJ35D", source: "my publishing record" },
  { productId: "cmy1k8v0g000bkz088tjt9r46", name: "Ciseaux électriques VEAXA", codSku: "695EBW8A276B6", source: "my publishing record" },
  { productId: "cmy1k9asu001nlb08ph3r888n", name: "Râteau-peigne télescopique pour jardin", codSku: "PRODQJWPKBUVL", source: "my publishing record" },
  { productId: "cmy1k8ngw0013lb082f9eafaj", name: "Gril de barbecue en métal démontable", codSku: "PROP1X65R77PY", source: "my publishing record" },
  { productId: "cmy2bjvkf000bjv08dk6vj8ne", name: "Rallonge flexible et renvoi d'angle pour perceuse", codSku: "PROVKKIBJVJVH", source: "my publishing record" },
  { productId: "cmy2bkc9f000bl008mj26t3ld", name: "Jeu de construction", codSku: "PRO9MC16S1GQ9", source: "my publishing record" },
  { productId: "cmy1kcp0o001xjp08b7kr8q1l", name: "Stylo masseur", codSku: "PROASXPRKC5OC", source: "my publishing record" },
  { productId: "cmy3ppow40001kz075m81j25w", name: "Semelles pour gagner de la hauteur", codSku: "176Z854D12E2B", source: "my publishing record" },
  { productId: "cmy3ppy3d0001ic08jyjeaotr", name: "Savon naturel aux plantes Seven Green", codSku: "PROVRMZXCBIMD", source: "my publishing record" },
  { productId: "cmy3pqfxf000bkz0720unchst", name: "Disque de sculpture et ponçage pour bois", codSku: "PROTIEISXLXJI", source: "my publishing record" },
  { productId: "cmy1kk27m004dlb08plz2ce3t", name: "Papier peint effet marbre", codSku: "PRO0VEGEH4STV", source: "my publishing record" },
  { productId: "cmy1knbh1004rkz08gppjoora", name: "Nettoyeur de vitres avec spray intégré", codSku: "4834Q5A768C3E", source: "my publishing record" },
  { productId: "cmy1krma90061kz08afizay6x", name: "Raclette et grattoir multi-usage", codSku: "PROOTI87BVP0V", source: "my publishing record" },
  { productId: "cmy1kyzs50081jp08xd73335z", name: "Autocollant magnétique", codSku: "PROVLFZZLICJE", source: "my publishing record" },
  { productId: "cmy0rvu8x0001jj08681ab40s", name: "Pistolet à air chaud", codSku: "PROXAMRDUE8YC", source: "COD catalogue match" },
  { productId: "cmy0rrpla000vjw0801trvp9a", name: "Masseur de cheville Veaxa", codSku: "PROCC5WAA9M5V", source: "COD catalogue match" },
  { productId: "cmy1vkbdk002tl008npkrsqmb", name: "Cintre multifonction 5 en 1", codSku: "PRO87VOM5RYZG", source: "my publishing record" },
];

export const COD_SKU_UNKNOWN: Array<{ productId: string; name: string; reason: string }> = [
  { productId: "cmxzdo3p4000bl307okte27a7", name: "Projecteur solaire 138 LED à 3 têtes avec détecteur de mouvement et télécommande", reason: "original store test product, no COD product exists" },
  { productId: "cmxzdo4f7000nl3077lfqz6ad", name: "Correcteur de posture réglable (dos et épaules)", reason: "original store test product, no COD product exists" },
  { productId: "cmxzdo5il0015l3075g5g0z2w", name: "Sac de boxe debout pour enfants, 1,20 m", reason: "original store test product, no COD product exists" },
  { productId: "cmxzdo2yu0005l307xpnzgk31", name: "Tensiomètre électronique de bras avec mémoire", reason: "original store test product, no COD product exists" },
  { productId: "cmxzdo4s8000tl307fmxclw7i", name: "Rasoir anti-peluches électrique pour vêtements et canapés", reason: "original store test product, no COD product exists" },
  { productId: "cmxzdo559000zl307n0l4lp0n", name: "Mini téléphone portable L8STAR (double SIM)", reason: "original store test product, no COD product exists" },
  { productId: "cmxzdo426000hl307l0sz98l4", name: "Étagère d'angle 4 niveaux à tringle, sans perçage", reason: "original store test product, no COD product exists" },
];
