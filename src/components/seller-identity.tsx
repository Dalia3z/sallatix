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
 * The identity block for the legal pages.
 *
 * Only fields that have a value are printed. The block used to render
 * "[à compléter]" for a missing field and a note addressed to the owner about
 * environment variables, which is an internal to-do list shown to buyers on the
 * terms, delivery, returns and privacy pages. A buyer now sees the seller's real
 * name, address and phone, or the field is simply absent.
 */
export function SellerIdentityBlock() {
  const identity = getSellerIdentity();

  const visibleFields = FIELDS.filter((field) => identity[field.key] !== null);

  if (visibleFields.length === 0) return null;

  return (
    <section
      id="identite-du-vendeur"
      className="mt-8 rounded-xl border border-brand-100 bg-surface p-5"
    >
      <h2 className="text-sm font-semibold text-brand-950">Identité du vendeur</h2>

      <dl className="mt-3 space-y-1 text-sm">
        {visibleFields.map((field) => (
          <div key={field.key} className="flex flex-wrap gap-x-2">
            <dt className="text-brand-900/60">{field.label} :</dt>
            <dd className="text-brand-950">{identity[field.key]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
