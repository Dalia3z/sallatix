/**
 * The description plan: the written French copy that goes into the product
 * records, with the value each record held before it.
 *
 * This is the audit trail. `before` is what the database said when the copy was
 * written; the route refuses to write if the record has changed since, so an
 * edit made in the dashboard between writing and applying is never overwritten.
 * The same file is what the revert pass reads, so every write here is exactly
 * reversible.
 */
export interface DescriptionChange {
  slug: string;
  before: string | null;
  after: string;
}

export const DESCRIPTION_PLAN: DescriptionChange[] = [
  {
    slug: "coque-porte-monnaie-pour-telephone",
    before: "Coque avec compartiment porte-cartes et fermeture, pour garder téléphone et cartes ensemble. Se fixe sur le téléphone.",
    after: "Coque de téléphone avec un compartiment porte-cartes et porte-monnaie intégré : les cartes et les billets se rangent derrière le téléphone au lieu de rester dans une poche séparée. Le compartiment les garde en place et la coque reste fine dans la main. Pratique pour sortir avec le téléphone seul.",
  },
  {
    slug: "collier-en-titane",
    before: "Collier léger en titane, à porter seul ou en superposition. Chaîne fine avec fermoir.",
    after: "Collier en acier titane, léger et résistant aux rayures, avec une finition dorée qui ne se ternit pas. Il se porte seul ou en superposition, et son poids léger le rend confortable toute la journée.",
  },
  {
    slug: "collier-je-t-aime-en-100-langues",
    before: "Collier avec un pendentif qui projette « je t'aime » dans cent langues. Chaîne fine avec fermoir.",
    after: "Collier dont le pendentif porte une pierre centrale gravée de « I love you » en 100 langues : l'inscription apparaît quand on éclaire la pierre avec la lumière du téléphone. Léger et résistant au ternissement, il se porte tous les jours et se donne en cadeau.",
  },
  {
    slug: "porte-cartes-en-aluminium",
    before: "Étui rigide en aluminium pour cartes bancaires, qui bloque la lecture sans contact. Se glisse dans une poche.",
    after: "Porte-cartes en aluminium qui protège les cartes de l'usure et des rayures, et les garde à l'abri des aimants. Plusieurs cartes tiennent à l'intérieur, alignées et accessibles d'un geste. Compact, il entre dans une poche ou un sac.",
  },
  {
    slug: "bracelets-duo-c-ur",
    before: "Paire de bracelets assortis avec un pendentif cœur, à porter à deux. Fermoir réglable.",
    after: "Paire de bracelets assortis en forme de cœur, à porter à deux. La matière résiste à l'usure et garde son aspect avec le temps. Un cadeau pour une occasion particulière.",
  },
  {
    slug: "projecteur-led",
    before: null,
    after: "Projecteur LED compact qui projette une image nette pour regarder un film, jouer ou présenter un document. Son format portable permet de le poser dans une chambre ou un salon, ou de l'emporter en déplacement. Il transforme un mur libre en écran.",
  },
  {
    slug: "machine-professionnelle-d-etirement-des-jambes",
    before: null,
    after: "Machine d'étirement des jambes pour travailler progressivement la souplesse et le grand écart. Le cadre supporte une charge élevée et les poignées antidérapantes gardent la prise pendant l'effort. Elle s'utilise à la maison ou en salle, et la difficulté se règle par la position du corps.",
  },
  {
    slug: "booster-de-batterie-avec-compresseur",
    before: null,
    after: "Booster de batterie qui sert aussi de gonfleur, de batterie externe et de lampe d'urgence. L'écran affiche la pression en bar ou en psi pour gonfler un pneu au bon niveau, et les câbles de démarrage sont fournis. Il se range dans le coffre pour les pannes et les départs à froid.",
  },
  {
    slug: "demarreur-de-batterie-avec-lampe-led",
    before: null,
    after: "Appareil 12 V avec ports USB : il gonfle un pneu en suivant la pression à l'écran et recharge un téléphone en déplacement. La lampe LED sert quand on travaille dehors le soir. Compact, il tient dans la boîte à gants.",
  },
  {
    slug: "coupe-bordures-sans-fil",
    before: null,
    after: "Coupe-bordures sans fil pour tailler l'herbe sans câble qui traîne : les lames coupent net et la batterie tient assez pour finir une bordure de jardin. Il passe dans les coins étroits et le long des murs où une tondeuse n'arrive pas.",
  },
  {
    slug: "polisseuse-rotative",
    before: null,
    after: "Polisseuse rotative pour faire briller et raviver une surface peinte, du métal ou du bois. La vitesse de rotation se règle selon la surface, et la poignée reste confortable pendant le travail. Elle sert sur une voiture, un meuble ou une pièce métallique.",
  },
  {
    slug: "fer-a-souder-a-gaz",
    before: null,
    after: "Fer à souder qui fonctionne au gaz, sans prise ni fil : il chauffe vite et sert là où il n'y a pas de courant, sur un chantier ou dans un endroit difficile d'accès. Son format portable le laisse dans une caisse à outils.",
  },
  {
    slug: "brosse-de-douche-a-long-manche",
    before: null,
    after: "Brosse de douche à long manche pour atteindre le dos et les endroits difficiles sans se contorsionner. Les picots délogent les peaux mortes et le manche antidérapant garde la prise quand les mains sont mouillées. Elle sert aussi à étaler du savon ou une crème.",
  },
  {
    slug: "support-telephone-magnetique-pour-voiture",
    before: null,
    after: "Support magnétique qui tient le téléphone en place pendant la conduite, sans pince ni support encombrant. Le format compact passe dans la plupart des voitures et le téléphone se pose et se retire d'une main. Il se fixe sur une grille d'aération ou une surface plane.",
  },
  {
    slug: "genouillere-de-soutien",
    before: null,
    after: "Genouillère qui maintient l'articulation pendant le mouvement et réduit la charge sur le genou. La matière est souple et laisse passer l'air, ce qui la rend supportable pendant une séance de sport ou une longue marche. Elle sert aussi pendant la récupération d'une blessure.",
  },
  {
    slug: "ceinture-de-sudation-ajustable",
    before: null,
    after: "Ceinture ajustable à porter autour de la taille : elle soutient le ventre et la posture, et fait transpirer la zone pendant l'effort. La matière est légère et respire, et la ceinture se règle soi-même sans aide. Elle sert aussi après une grossesse pour soutenir l'abdomen.",
  },
  {
    slug: "support-telephone-pour-voiture",
    before: null,
    after: "Support de téléphone pour voiture qui se fixe sur le tableau de bord ou le pare-brise. La rotule pivote à 360° pour choisir l'angle de vue, et la fixation se pose sans outils. Le téléphone reste visible et à portée de main pendant la conduite.",
  },
  {
    slug: "pate-de-fixation-pour-carrelage",
    before: null,
    after: "Pâte de fixation à base d'eau pour combler les joints et les fissures d'un carrelage qui bouge. Elle remet la dalle en place et lui redonne de la tenue sans avoir à déposer le carrelage. Elle sert aussi à stabiliser une dalle avant qu'elle ne casse.",
  },
  {
    slug: "masseur-de-nuque-et-d-epaules",
    before: null,
    after: "Masseur pour la nuque et les épaules, à poser sur le cou après une longue journée. Il détend les muscles tendus du cou et des épaules et soulage la sensation de lourdeur. Il s'utilise à la maison ou au bureau, et se range dans un tiroir.",
  },
  {
    slug: "harnais-de-securite-pour-enfant",
    before: null,
    after: "Harnais de sécurité pour enfant, prévu pour la moto ou le vélo : il garde l'enfant contre le parent et l'empêche de glisser pendant le trajet. Les sangles se règlent sur la taille et le motif coloré plaît aux enfants. Il se fixe avant de démarrer.",
  },
  {
    slug: "rouleau-a-motif-peau-de-crocodile",
    before: null,
    after: "Rouleau à motif de 7 pouces qui imprime un effet peau de crocodile sur un mur pendant la peinture. Il crée un relief en trois dimensions au passage, sans papier peint ni pochoir. Il sert pour un mur, un meuble ou une petite surface à habiller.",
  },
  {
    slug: "brosse-de-nettoyage-pliable",
    before: null,
    after: "Brosse de nettoyage à manche pliable en acier inoxydable, pour atteindre les plinthes, les encadrements de portes et les coins du plafond sans monter sur un escabeau. Le manche se replie et la brosse passe dans les angles étroits.",
  },  {
    slug: "coussinets-antiderapants-pour-talons",
    before: null,
    after: "Coussinets adhésifs à coller à l'intérieur du talon d'une chaussure à talon haut. Ils ajoutent un rembourrage à l'arrière du pied et réduisent le frottement et la pression pendant la marche. Leur forme passe sur la plupart des talons hauts et se pose en quelques secondes.",
  },
  {
    slug: "ventouses-faciales-en-silicone",
    before: null,
    after: "Ventouses en silicone à utiliser sur le visage pour un massage par succion. Elles servent à stimuler la circulation et à travailler la fermeté de la peau, et s'utilisent à la maison en quelques minutes. Le silicone souple se nettoie à l'eau.",
  },
  {
    slug: "lampe-de-poche-cob-a-porte-cles",
    before: null,
    after: "Lampe de poche à LED COB qui tient sur un porte-clés : elle donne une lumière large et nette pour un tiroir, une serrure ou un chemin mal éclairé. Elle se recharge en USB, sans pile, et son anneau la garde accrochée au trousseau.",
  },  {
    slug: "separateur-d-orteils-footmate",
    before: null,
    after: "Écarteur d'orteils à garder entre les doigts de pied : il maintient les orteils écartés et réduit la pression entre eux. Il aide aussi à détendre le pied et à améliorer sa position. Il se porte pieds nus à la maison ou dans une chaussure assez large.",
  },
  {
    slug: "tire-bosse-pour-voiture",
    before: null,
    after: "Ventouse qui se fixe sur la carrosserie pour tirer une bosse vers l'extérieur et effacer un enfoncement ou une rayure de surface. Elle s'utilise à la main, sans outil, et évite le passage au garage.",
  },  {
    slug: "pompe-manuelle-pour-huile",
    before: null,
    after: "Pompe manuelle pour transvaser de l'huile d'un bidon vers un moteur ou un équipement, sans entonnoir ni salissure. Elle s'actionne à la main et sert aussi bien sur une voiture que sur du matériel d'atelier ou à la maison.",
  },
  {
    slug: "collier-pendentif-c-ur-rose",
    before: null,
    after: "Collier à pendentif en forme de cœur rose, monté sur une chaîne fine. Le pendentif associe une monture en alliage métallique à un cristal ou zircon qui accroche la lumière, avec un plaquage rose. Il se porte tous les jours, en soirée ou comme cadeau.",
  },
  {
    slug: "creme-de-renovation-pour-voiture",
    before: null,
    after: "Crème de rénovation pour la carrosserie : elle atténue les rayures et les micro-fissures du vernis et redonne du brillant à la peinture. Elle protège aussi la surface des intempéries, de la pollution et des UV, et s'applique à la main.",
  },
  {
    slug: "lunettes-de-lecture-allongee",
    before: null,
    after: "Lunettes qui permettent de lire allongé sans lever la tête : le livre reste posé sur la poitrine et le texte arrive aux yeux. Elles servent aussi à regarder la télévision dans la même position, et soulagent la nuque et les yeux.",
  },
  {
    slug: "enceinte-bluetooth-compacte",
    before: null,
    after: "Enceinte Bluetooth compacte qui tient dans une main et se glisse dans un sac. Elle donne un son net malgré sa taille, tient de 6 à 10 heures et résiste aux éclaboussures. Les commandes sont sur l'appareil.",
  },  {
    slug: "serum-hydratant-jinshane-pour-le-visage",
    before: null,
    after: "Essence hydratante pour le visage et le front, à texture légère qui pénètre vite sans laisser de film gras. Elle aide à garder la peau souple et à lisser les fines lignes, et convient à tous les types de peau, y compris sèche, mixte et sensible. Elle se met avant la crème et le maquillage.",
  },
  {
    slug: "collier-fin-avec-pendentif-c-ur",
    before: null,
    after: "Collier à fin pendentif en forme de cœur, sur une chaîne fine. Le dessin reste discret, ce qui le laisse se porter tous les jours comme en soirée, seul ou en superposition. Il se donne aussi en cadeau.",
  },
  {
    slug: "collier-dore",
    before: null,
    after: "Collier à finition dorée, au design simple et moderne. Il se porte au quotidien comme avec une tenue d'occasion, et se combine avec d'autres chaînes.",
  },
  {
    slug: "collier-lune-et-etoile",
    before: "Collier fin avec un pendentif lune et une étoile. Chaîne légère avec fermoir.",
    after: "Collier dont le pendentif associe une lune et une étoile, monté sur une chaîne courte qui se place sur la clavicule. La surface est polie et accroche la lumière. Il se porte seul ou en superposition, et se donne en cadeau.",
  },
  {
    slug: "appareil-anti-ronflement",
    before: "Boîtier à porter la nuit pour réduire les ronflements. Se recharge en USB.",
    after: "Appareil à porter pendant la nuit : il détecte les ronflements et répond par de petites impulsions, sans douleur. Léger et discret, il fonctionne seul toute la nuit, sans réglage de votre part.",
  },
  {
    slug: "jeu-de-construction",
    before: "Blocs de construction à assembler pour créer des formes et des véhicules. Pour les enfants.",
    after: "Ce jeu de construction comprend des pièces colorées, une base de montage, des pentes, des canaux, des virages, un entonnoir et des balles, à assembler pour former des parcours de balles. L'enfant monte le parcours, place la balle au point de départ, la lance et suit sa trajectoire, puis défait la construction pour créer un nouveau tracé. Le jeu contient des balles et de petites pièces qui présentent un risque d'étouffement et s'utilise sous la surveillance d'un adulte.",
  },
  {
    slug: "balle-de-lavage-anti-poils",
    before: "Balle à mettre dans la machine avec le linge pour retenir les poils et les peluches. Se vide après lavage.",
    after: "Balle de lavage anti-poils qui flotte dans le tambour et retient le poil, le duvet et les cheveux détachés pendant la lessive. Elle convient aux foyers qui ont des chiens et des chats au pelage dense et se réutilise d'une lessive à l'autre.",
  },
  {
    slug: "support-projecteur-pour-telephone",
    before: "Support qui transforme le téléphone en petit projecteur pour regarder un film sur un mur. Se pose sur une table.",
    after: "Support réglable pour téléphone qui permet de regarder des vidéos et d'afficher du contenu. Il est léger et facile à transporter et à utiliser.",
  },
];
