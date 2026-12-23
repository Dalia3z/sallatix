/**
 * The seller's legal identity, as it must appear on the CGV, the legal notice
 * and the privacy page.
 *
 * It is NOT invented here. Under Moroccan e-commerce practice the seller must
 * publish its legal name, address, ICE (identifiant commun de l'entreprise),
 * phone and email. The values below are the ones the owner supplied; the
 * SALLATIX_SELLER_* environment variables still override any of them.
 *
 * The owner has no ICE yet (the business is not registered as a company), so
 * the ICE line is left out of the rendered block until he registers and the
 * value is set. It is never replaced by a placeholder that could be mistaken
 * for a real number.
 */
export interface SellerIdentity {
  legalName: string | null;
  address: string | null;
  ice: string | null;
  phone: string | null;
  email: string | null;
}

/**
 * Values supplied by the owner. Env vars win over these, so the block can be
 * completed or corrected from the Vercel project settings without a code change.
 */
const OWNER_VALUES: SellerIdentity = {
  legalName: "Sallatix",
  address:
    "RN4, Hay Al Wahda, Sidi Yahya du Gharb 14250, Province de Sidi Slimane, Rabat-Salé-Kénitra, Maroc",
  ice: null,
  phone: "+212 716 481 333",
  email: null,
};

function clean(value: string | undefined | null): string | null {
  const trimmed = (value ?? "").trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function getSellerIdentity(): SellerIdentity {
  return {
    legalName:
      clean(process.env.SALLATIX_SELLER_LEGAL_NAME) ?? OWNER_VALUES.legalName,
    address: clean(process.env.SALLATIX_SELLER_ADDRESS) ?? OWNER_VALUES.address,
    ice: clean(process.env.SALLATIX_SELLER_ICE) ?? OWNER_VALUES.ice,
    phone: clean(process.env.SALLATIX_SELLER_PHONE) ?? OWNER_VALUES.phone,
    email: clean(process.env.SALLATIX_SELLER_EMAIL) ?? OWNER_VALUES.email,
  };
}

/** The fields a buyer can rely on to identify and reach the seller. */
const REQUIRED_KEYS: Array<keyof SellerIdentity> = ["legalName", "address", "phone"];

export function isSellerIdentityComplete(identity: SellerIdentity): boolean {
  return REQUIRED_KEYS.every((key) => identity[key] !== null);
}

const FIELDS: Array<{ key: keyof SellerIdentity; label: string }> = [
  { key: "legalName", label: "Raison sociale" },
  { key: "address", label: "Adresse du siège" },
  { key: "ice", label: "ICE (identifiant commun de l'entreprise)" },
  { key: "phone", label: "Téléphone" },
  { key: "email", label: "E-mail" },
];

/**
 * The identity block for the legal pages. A field that has no value is only
 * shown as a placeholder when it is one of the required ones; optional fields
 * the owner has not supplied (ICE, email) are simply absent rather than
 * displayed as an unfinished form.
 */
export function SellerIdentityBlock() {
  const identity = getSellerIdentity();
  const complete = isSellerIdentityComplete(identity);

  const visibleFields = FIELDS.filter(
    (field) => identity[field.key] !== null || REQUIRED_KEYS.includes(field.key),
  );

  return (
    <section
      id="identite-du-vendeur"
      className="mt-8 rounded-xl border border-brand-100 bg-surface p-5"
    >
      <h2 className="text-sm font-semibold text-brand-950">Identité du vendeur</h2>

      {!complete ? (
        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <span className="font-medium">À compléter par le vendeur avant la mise
          en vente.</span>{" "}
          Les champs ci-dessous sont obligatoires dans les conditions générales de
          vente. Ils se remplissent sans toucher au code : variables
          d&apos;environnement <code>SALLATIX_SELLER_LEGAL_NAME</code>,{" "}
          <code>SALLATIX_SELLER_ADDRESS</code>, <code>SALLATIX_SELLER_ICE</code>,{" "}
          <code>SALLATIX_SELLER_PHONE</code>, <code>SALLATIX_SELLER_EMAIL</code>.
        </p>
      ) : null}

      <dl className="mt-3 space-y-1 text-sm">
        {visibleFields.map((field) => (
          <div key={field.key} className="flex flex-wrap gap-x-2">
            <dt className="text-brand-900/60">{field.label} :</dt>
            <dd className={identity[field.key] ? "text-brand-950" : "font-medium text-amber-800"}>
              {identity[field.key] ?? "[à compléter]"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
