/**
 * The storefront's words, in French.
 *
 * Every string a buyer reads in the chrome comes from here. `index.ts` picks the
 * locale in one place; adding a second language means adding a sibling file with
 * the same shape and listing it there, not editing components.
 *
 * Two things are deliberately NOT in this file: long-form legal prose (the CGV,
 * the privacy policy, the delivery and returns pages are written pages, not
 * labels) and catalogue data (product names, categories, descriptions), which
 * lives in the database.
 */
export const fr = {
  brand: {
    name: "Sallatix",
    tagline: "Boutique en ligne au Maroc",
  },

  announce: {
    delivery: "Livraison partout au Maroc",
    payment: "Paiement à la livraison",
    hours: "Lun–Ven, 9h–18h",
  },

  nav: {
    products: "Produits",
    categories: "Catégories",
    delivery: "Livraison",
    returns: "Retours",
    contact: "Contact",
    allCategories: "Toutes les catégories",
    menu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    home: "Accueil",
    accountActions: "Compte et panier",
  },

  whatsapp: {
    aria: "Nous écrire sur WhatsApp",
    productCta: "Demander sur WhatsApp",
    floatAria: "Écrire au magasin sur WhatsApp",
    message: (product: string, price: string) =>
      `Bonjour, je voudrais des détails sur ${product} à ${price}.`,
    shopMessage: "Bonjour, je voudrais des détails sur un article du magasin.",
  },

  header: {
    searchPlaceholder: "Rechercher un produit, une catégorie…",
    searchShort: "Rechercher…",
    searchAria: "Rechercher dans le catalogue",
    cart: "Panier",
    cartAria: (count: number) => `Panier, ${count} article${count > 1 ? "s" : ""}`,
    signIn: "Se connecter",
    signOut: "Se déconnecter",
    register: "Créer un compte",
    account: "Mon compte",
    orders: "Mes commandes",
    seller: "Espace vendeur",
    admin: "Administration",
    deliveries: "Livraisons",
    hello: (name: string) => `Bonjour, ${name}`,
  },

  search: {
    searching: "Recherche…",
    noResults: (q: string) => `Aucun résultat pour « ${q} »`,
    category: "Catégorie",
    product: "Produit",
    seeAll: (q: string) => `Voir tous les résultats pour « ${q} »`,
  },

  home: {
    carouselLabel: "Images de la boutique",
    slideLabel: (n: number, total: number) => `Afficher l'image ${n} sur ${total}`,
    // One set per hero photo, matching what the picture actually shows. The
    // promise leads, because on a cash-on-delivery shop that is the question a
    // first-time buyer is asking before anything else.
    heroSlides: [
      {
        eyebrow: "Boutique marocaine",
        title: "Commandez maintenant, payez à la livraison.",
        subtitle:
          "Santé, maison, téléphonie, sport : ce qu'il faut chez soi, livré partout au Maroc en 2 à 4 jours.",
      },
      {
        eyebrow: "Nouveautés",
        title: "De nouveaux articles chaque semaine.",
        subtitle: "Les arrivages de la semaine, en stock, prêts à partir.",
      },
      {
        eyebrow: "Prix réduits",
        title: "Les prix ont baissé sur une sélection.",
        subtitle: "Des articles à prix réduit, jusqu'à épuisement du stock.",
      },
    ],
    heroPrimary: "Voir les articles",
    heroSecondary: "Parcourir les rayons",
    // Read by the hero's trust line and again, in full, by the terms band at the
    // bottom of the page. Order: delivery, payment, returns.
    promises: [
      { title: "Livraison 2 à 4 jours", body: "Partout au Maroc, jours ouvrables." },
      {
        title: "Paiement à la livraison",
        body: "Aucune carte, rien à payer avant le colis.",
      },
      { title: "Retour sous 7 jours", body: "Article complet, non utilisé." },
    ],
    categoriesTitle: "Nos rayons",
    categoriesMeta: (count: number, total: number) =>
      `${count} rayons · ${total} articles`,
    categoriesAll: "Tout voir",
    categoriesAllTile: "Tout le catalogue",
    newTitle: "Nouveautés",
    newMeta: (n: number) => `${n} derniers articles`,
    newAll: "Tout le catalogue",
    dealsTitle: "Prix réduits",
    dealsMeta: (n: number) => `${n} articles à prix réduit`,
    dealsAll: "Voir tout",
    // The way out of a category row on the home page.
    rowSeeAll: "Voir plus",
    rowMeta: (n: number) => `${n} articles`,
    codEyebrow: "Paiement à la livraison",
    codTitle: "Vous ne payez qu'à la réception.",
    codBody:
      "Aucune carte, aucun paiement en ligne. Vous recevez le colis, vous le vérifiez, et vous réglez en espèces au livreur.",
    // The three terms under the band's headline: a title and one line of fact,
    // nothing repeated. The delivery line gets the fee the checkout charges,
    // appended by the page, so it cannot promise something the rule does not do.
    codFacts: [
      { title: "Livraison 2 à 4 jours", detail: "Jours ouvrables, partout au Maroc" },
      { title: "Paiement à la livraison", detail: "En espèces au livreur, rien avant" },
      { title: "Retour sous 7 jours", detail: "Article complet et non utilisé" },
    ],
    codLink: "Livraison et retours",
    unavailable: "Le catalogue est momentanément indisponible. Réessayez dans un instant.",
    empty: "Aucun produit n'est publié pour le moment.",
  },

  card: {
    soldOut: "Épuisé",
    viewProduct: "Voir le produit",
    conditionNew: "Neuf",
    conditionUsed: "Occasion",
    conditionRefurbished: "Reconditionné",
  },

  listing: {
    title: "Tous les produits",
    resultsFor: (q: string) => `Résultats pour « ${q} »`,
    count: (n: number) => `${n} produit${n > 1 ? "s" : ""}`,
    filtered: "filtres appliqués",
    filters: "Filtres",
    clearAll: "Tout effacer",
    category: "Catégorie",
    allCategories: "Toutes les catégories",
    price: "Prix (MAD)",
    min: "Min",
    max: "Max",
    rating: "Note",
    anyRating: "Toutes les notes",
    ratingUp: (n: number) => `${n}★ et plus`,
    condition: "État",
    anyCondition: "Tous les états",
    apply: "Appliquer les filtres",
    sort: "Trier les produits",
    sortNewest: "Plus récents",
    sortPriceAsc: "Prix croissant",
    sortPriceDesc: "Prix décroissant",
    unavailable: "Le catalogue est momentanément indisponible. Réessayez dans un instant.",
    noResults: "Aucun produit ne correspond à ces filtres.",
    clearFilters: "Effacer les filtres",
    seeAll: "Voir tous les produits",
    loading: "Chargement…",
  },

  product: {
    brand: "Marque",
    inStock: "En stock",
    onlyLeft: (n: number) => `Plus que ${n} en stock`,
    soldOut: "Épuisé",
    buyNow: "Commander maintenant",
    addToCart: "Ajouter au panier",
    adding: "Ajout…",
    added: "Ajouté au panier ✓",
    quantity: "Quantité",
    option: "Option",
    codNote: "Paiement à la livraison. Le stock est vérifié de nouveau à la commande.",
    category: "Catégorie",
    delivery: "Livraison",
    deliveryAndReturns: "Livraison et retours",
    weight: "Poids",
    dimensions: "Dimensions",
    description: "Description",
    reviews: "Avis",
    reviewCount: (n: number) => `${n} avis`,
    noReviews: "Aucun avis pour le moment.",
    writeReview: "Laisser un avis",
    reviewAfterPurchase: "Vous pouvez noter ce produit après l'avoir acheté.",
    yourRating: "Votre note",
    reviewTitle: "Titre (facultatif)",
    reviewBody: "Racontez votre expérience avec ce produit…",
    submitReview: "Publier l'avis",
    submitting: "Envoi…",
    reviewThanks: "Merci pour votre avis ✓",
    starsAria: (n: number) => `${n} étoile${n > 1 ? "s" : ""}`,
    ratingAria: (n: number) => `${n} sur 5 étoiles`,
    related: "Vous aimerez aussi",
    buyer: "Acheteur",
    unavailableTitle: "Produit indisponible",
    unavailableBody: "Ce produit n'a pas pu être chargé. Réessayez dans un instant.",
    specsTitle: "Caractéristiques",
    specs: {
      material: "Matière",
      dimensions: "Dimensions",
      capacity: "Capacité",
      power: "Puissance",
      contents: "Contenu de la boîte",
      use: "Utilisation",
    },
    goneTitle: "Ce produit n'est plus disponible",
    goneBody:
      "Il ne fait plus partie de notre catalogue. Voici ce que nous avons dans le même rayon.",
    goneAlternatives: "Dans le même rayon",
    goneCategory: "Voir le rayon",
    backToProducts: "Retour aux produits",
    viewImage: (n: number) => `Voir l'image ${n}`,
    gallery: {
      open: "Agrandir la photo",
      lightboxLabel: (name: string) => `Photos de ${name}`,
      close: "Fermer",
      next: "Photo suivante",
      previous: "Photo précédente",
      zoomIn: "Zoomer",
      zoomOut: "Dézoomer",
      counter: (n: number, total: number) => `${n} / ${total}`,
    },
  },

  notFound: {
    code: "404",
    title: "Cette page n'existe pas",
    body: "Le lien est peut-être ancien, ou l'adresse mal tapée. Le catalogue, lui, est toujours là.",
    home: "Retour à l'accueil",
    allProducts: "Tous les produits",
    searchLabel: "Chercher un article",
    searchPlaceholder: "Nom du produit, marque…",
    searchAction: "Chercher",
    suggestions: "Quelques articles à découvrir",
  },

  cart: {
    title: "Votre panier",
    empty: "Votre panier est vide",
    emptyBody: "Parcourez le catalogue et ajoutez ce qui vous plaît.",
    startShopping: "Commencer les achats",
    continueShopping: "Continuer les achats",
    option: "Option",
    each: (price: string) => `${price} l'unité`,
    subtotal: "Sous-total",
    delivery: "Livraison",
    total: "Total",
    totalCod: "Total (paiement à la livraison)",
    itemsPlusDelivery: (items: string, delivery: string) =>
      `${items} d'articles + ${delivery} de livraison`,
    addMoreForFree: (amount: string) => `Ajoutez ${amount} pour la livraison gratuite.`,
    checkout: "Passer la commande",
    payOnDelivery: "Vous payez à la livraison.",
    clear: "Vider le panier",
    update: "Mettre à jour",
    remove: "Retirer",
    quantity: "Quantité",
    unavailable: "Ce panier n'a pas pu être chargé. Réessayez dans un instant.",
  },

  checkout: {
    title: "Commande",
    product: "Produit",
    unavailableTitle: "La commande n'est pas disponible",
    unavailableBody:
      "Ce produit n'est pas disponible pour le moment. Réessayez dans un instant ou choisissez un autre article.",
    itemsCount: (n: number) => `${n} article${n > 1 ? "s" : ""}`,
    shipping: "Adresse de livraison",
    fullName: "Nom complet",
    phone: "Téléphone",
    email: "E-mail",
    emailHint: "La confirmation de commande est envoyée à cette adresse.",
    address: "Adresse",
    address2: "Complément d'adresse (facultatif)",
    city: "Ville",
    payment: "Paiement",
    paymentValue: "À la livraison, en espèces.",
    payWhenDelivered: "Vous payez en espèces au livreur, à la réception du colis.",
    noAccount:
      "Aucun compte n'est nécessaire. Après votre commande, vous pouvez en créer un avec le même e-mail pour suivre vos commandes.",
    placeOrder: "Valider la commande",
    placing: "Envoi de la commande…",
    signedInHint: "Vous êtes connecté : la commande sera rattachée à votre compte.",
    signInPrompt: "Vous pouvez commander sans compte. Vous en avez déjà un ?",
    signIn: "Se connecter",
    cashOnDelivery: "Paiement à la livraison",
    errorCartEmpty: "Votre panier est vide.",
    errorEmail: "Indiquez une adresse e-mail pour recevoir la confirmation de commande.",
    errorRateLimited: (minutes: number) =>
      `Trop de commandes en peu de temps. Réessayez dans ${minutes} minute${minutes > 1 ? "s" : ""}, ou appelez-nous.`,
  },

  order: {
    title: "Votre commande",
    invalidTitle: "Ce lien de commande n'est pas valide",
    invalidBody:
      "Le lien a peut-être expiré. Si vous avez passé une commande et souhaitez la retrouver, contactez-nous en indiquant sa référence.",
    contactUs: "Nous contacter",
    placed: (date: string) => `Passée le ${date}.`,
    keepLink: "Conservez ce lien : c'est par lui que vous suivez cette commande.",
    trackingTitle: "Suivre votre commande",
    trackingBody:
      "Chaque commande reçoit un lien de suivi par e-mail, juste après la validation. Ce lien ouvre votre commande, son état et l'adresse de livraison, sans mot de passe.",
    trackingGuest:
      "Vous avez commandé sans compte ? Gardez cet e-mail : le lien reste valable 90 jours. Si vous l'avez perdu, écrivez-nous avec la référence de la commande (elle commence par ORD-).",
    lookupIntro:
      "Vous avez déjà commandé et vous voulez savoir où en est votre commande ? Renseignez sa référence et l'e-mail utilisé ce jour-là.",
    lookupReference: "Référence de la commande",
    lookupReferenceHint: "Elle commence par ORD- et se trouve dans l'e-mail de confirmation.",
    lookupEmail: "E-mail utilisé pour la commande",
    lookupEmailHint: "Celui que vous avez saisi au moment de la commande.",
    lookupSubmit: "Voir ma commande",
    lookupSearching: "Recherche…",
    lookupMissing: "Renseignez la référence et l'e-mail de la commande.",
    lookupNotFound:
      "Aucune commande ne correspond à cette référence et à cet e-mail. Vérifiez les deux, ou écrivez-nous en indiquant la référence.",
    lookupTooMany: (minutes: number) =>
      `Trop de tentatives. Réessayez dans ${minutes} minute${minutes > 1 ? "s" : ""}, ou écrivez-nous en indiquant la référence.`,
    lookupPrivacy:
      "Par sécurité, nous ne dirons jamais si une commande existe : une référence inconnue et un e-mail qui ne correspond pas donnent la même réponse.",
    lookupExplainerTitle: "Le lien reçu par e-mail",
    successTitle: "Commande enregistrée",
    successBody:
      "Merci pour votre commande. Vous payez en espèces à la livraison ; la confirmation part par e-mail avec le lien de suivi.",
    // A checkout can produce one order per supplier. The buyer is told who
    // ships each one, in plain words, and never that a third party is selling:
    // it is still Sallatix.
    shippedByHerodrop: "Expédié par HeroDrop",
    shippedByWarehouse: "Expédié par nos entrepôts",
    deliveringTo: "Livraison à",
    noAddress: "Aucune adresse sur cette commande.",
    payCash:
      "Vous payez en espèces à la livraison. Une question ? Écrivez-nous en indiquant la référence.",
    total: "Total",
  },

  auth: {
    signInTitle: "Content de vous revoir",
    signInSubtitle: "Connectez-vous à votre compte acheteur, vendeur ou livreur.",
    email: "E-mail",
    password: "Mot de passe",
    signingIn: "Connexion…",
    signIn: "Se connecter",
    newHere: "Nouveau sur Sallatix ?",
    createAccount: "Créer un compte",
    createTitle: "Créer votre compte",
    createSubtitle:
      "Un compte pour suivre vos commandes et commander plus vite. Vous pouvez aussi commander sans compte.",
    name: "Nom",
    passwordHint: "Au moins 12 caractères, avec une lettre et un chiffre.",
    creating: "Création…",
    create: "Créer mon compte",
    haveAccount: "Vous avez déjà un compte ?",
    verifyBanner: "Vérifiez votre e-mail pour activer votre compte.",
    resend: "Renvoyer l'e-mail",
    sent: "Envoyé ✓",
  },

  categories: {
    title: "Toutes les catégories",
    subtitle: (n: number) =>
      `${n} catégorie${n > 1 ? "s" : ""}. Tout le catalogue est aussi visible dans`,
    allProducts: "tous les produits",
    productsCount: (n: number) => `${n} produit${n > 1 ? "s" : ""}`,
    empty: "Aucune catégorie pour le moment.",
    unavailableTitle: "Catégorie indisponible",
    others: "Autres catégories",
    previous: "Précédent",
    next: "Suivant",
    pageOf: (page: number, total: number) => `Page ${page} sur ${total}`,
    unavailable: "Les catégories n'ont pas pu être chargées. Réessayez dans un instant.",
  },

  // The buyer's words for an order state, one level deep so each label is a
  // key the i18n check can see (a nested block reads as a missing key).
  orderStates: {
    PENDING_CONFIRMATION: "En attente de confirmation",
    CONFIRMED: "Confirmée",
    AWAITING_SHIPMENT_PREPARATION: "En préparation",
    READY_FOR_PICKUP: "Prête pour l'enlèvement",
    SHIPMENT_REQUESTED: "Expédition demandée",
    SHIPPED: "Expédiée",
    IN_TRANSIT: "En livraison",
    DELIVERY_ATTEMPTED: "Tentative de livraison",
    DELIVERED: "Livrée",
    DELIVERY_DISPUTED: "Livraison contestée",
    CANCELLATION_REQUESTED: "Annulation demandée",
    CANCELLED: "Annulée",
    RETURN_REQUESTED: "Retour demandé",
    RETURN_IN_TRANSIT: "Retour en cours",
    RETURNED: "Retournée",
    CLOSED: "Clôturée",
  },

  account: {
    title: "Mon compte",
    ordersUnavailable: "Vos commandes n'ont pas pu être chargées. Réessayez dans un instant.",
    noOrders: "Vous n'avez pas encore de commande.",
    orderUnavailable: "Cette commande n'a pas pu être chargée. Réessayez dans un instant.",
    reference: "Référence",
    items: "Articles",
    status: "Statut",
    placed: "Passée le",
    placedLower: "Passée le",
    each: "l'unité",
    signOut: "Se déconnecter",
    myOrders: "Mes commandes",
    sellerDashboard: "Espace vendeur",
    shippingAddress: "Adresse de livraison",
    history: "Suivi de la commande",
    subtotal: "Sous-total",
    total: "Total",
    cancelOrder: "Annuler la commande",
    cancelling: "Annulation…",
    viewProducts: "Voir les produits",
    orderCount: (n: number) => `${n} commande${n > 1 ? "s" : ""}`,
    historyUpdate: "Mise à jour de la commande",
    noHistory: "Aucun événement pour l'instant.",
    // What the buyer reads instead of the database's state names.
  },

  contact: {
    title: "Nous contacter",
    subtitle: "Une question sur une commande ou un produit ? Écrivez-nous ou appelez-nous.",
    phone: "Téléphone",
    address: "Adresse",
    hours: "Horaires du service client",
    hoursValue: "Lundi – vendredi, 9h00 – 18h00 (GMT+1)",
  },

  footer: {
    about:
      "Boutique en ligne marocaine. Paiement à la livraison, livraison partout au Maroc, retour sous 7 jours.",
    shopTitle: "Acheter",
    helpTitle: "Aide",
    legalTitle: "Informations",
    accountTitle: "Compte",
    allProducts: "Tous les produits",
    categories: "Catégories",
    newArrivals: "Nouveautés",
    delivery: "Livraison",
    returns: "Retours et remboursements",
    trackOrder: "Suivre une commande",
    contact: "Contact",
    terms: "Conditions générales de vente",
    privacy: "Politique de confidentialité",
    signIn: "Se connecter",
    register: "Créer un compte",
    orders: "Mes commandes",
    cart: "Panier",
    rights: (year: number) => `© ${year} Sallatix. Tous droits réservés.`,
    paymentNote: "Paiement à la livraison · Aucune carte bancaire nécessaire",
    serviceTitle: "Service client",
    navLabel: "Liens du pied de page",
  },

  personalized: {
    suggestedTitle: "Suggéré pour vous",
    suggestedMeta: (n: number) => `${n} articles dans les rayons que vous avez regardés`,
    suggestedEmpty: "Parcourez un rayon et cette sélection s'ajuste à vous.",
    recentlyViewed: "Vus récemment",
    seeAll: "Tout le catalogue",
  },

  common: {
    loading: "Chargement…",
    slowConnection: "La connexion est lente, on continue…",
  },

  errors: {
    invalidCredentials: "E-mail ou mot de passe incorrect.",
    validEmail: "Une adresse e-mail valide est nécessaire.",
    nameRequired: "Le nom est nécessaire.",
    passwordWeak: (issues: string) => `Le mot de passe doit contenir : ${issues}.`,
    tooManyAttempts: "Trop de tentatives. Réessayez plus tard.",
    rateLimited: (minutes: number) =>
      `Trop de tentatives. Réessayez dans ${minutes} minute${minutes > 1 ? "s" : ""}.`,
    accountExists: "Un compte existe déjà avec cet e-mail.",
    mustSignIn: "Vous devez être connecté.",
    accountNotFound: "Compte introuvable.",
    emailNotAccepted: "L'e-mail de vérification n'a pas été accepté.",
    invalidInput: "Saisie invalide.",
    staffCart: "Les comptes du personnel n'ont pas de panier.",
    reviewSignIn: "Connectez-vous pour laisser un avis.",
    reviewRating: "Choisissez une note de 1 à 5.",
    reviewBody: "Écrivez un court avis.",
    reviewPurchase: "Vous pouvez uniquement noter un produit que vous avez acheté.",
    reviewExists: "Vous avez déjà laissé un avis sur ce produit.",
  },
};

export type Dictionary = typeof fr;
