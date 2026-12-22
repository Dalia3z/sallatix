/**
 * The seller's legal identity, as it must appear on the CGV, the legal notice
 * and the privacy page.
 *
 * It is NOT invented here. Under Moroccan e-commerce practice the seller must
 * publish its legal name, address, ICE (identifiant commun de l'entreprise),
 * phone and email; the owner fills them in. Until then the block is visibly
 * marked as incomplete on the page, so it cannot be mistaken for a finished
 * legal notice.
 *
 * To complete it, either fill the values below or set the SALLATIX_SELLER_*
 * environment variables - no other file needs to change.
 */
export interface SellerIdentity {
  legalName: string | null;
  address: string | null;
  ice: string | null;
  phone: string | null;
  email: string | null;
}

function clean(value: string | undefined | null): string | null {
  const trimmed = (value ?? "").trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function getSellerIdentity(): SellerIdentity {
  return {
    legalName: clean(process.env.SALLATIX_SELLER_LEGAL_NAME),
    address: clean(process.env.SALLATIX_SELLER_ADDRESS),
    ice: clean(process.env.SALLATIX_SELLER_ICE),
    phone: clean(process.env.SALLATIX_SELLER_PHONE),
    email: clean(process.env.SALLATIX_SELLER_EMAIL),
  };
}

export function isSellerIdentityComplete(identity: SellerIdentity): boolean {
  return Object.values(identity).every((value) => value !== null);
}

const FIELDS: Array<{ key: keyof SellerIdentity; label: string }> = [
  { key: "legalName", label: "Raison sociale" },
  { key: "address", label: "Adresse du siège" },
  { key: "ice", label: "ICE (identifiant commun de l'entreprise)" },
  { key: "phone", label: "Téléphone" },
  { key: "email", label: "E-mail" },
];

/**
 * The identity block for the legal pages. Every field the owner has not filled
 * yet is shown as an explicit placeholder, and the whole block is flagged until
 * all of them are set.
 */
export function SellerIdentityBlock() {
  const identity = getSellerIdentity();
  const complete = isSellerIdentityComplete(identity);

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
        {FIELDS.map((field) => (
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
