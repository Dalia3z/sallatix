import type { Metadata } from "next";
import { pageAlternates } from "@/lib/seo/alternates";
import { Link } from "@/components/locale-link";
import { SellerIdentityBlock } from "@/components/seller-identity";

export const metadata: Metadata = {
  title: "Conditions générales de vente",
  description:
    "Conditions générales de vente : commande, prix, paiement à la livraison, livraison, rétractation, garanties et responsabilité.",
  alternates: pageAlternates("/terms"),
};

/**
 * Conditions générales de vente.
 *
 * Neutral on the delivery figure: the fee is set by the seller's fulfilment
 * agreement and appears in the order summary, so the CGV points there instead
 * of stating a number that would have to be rewritten.
 */
export default function TermsPage() {
  return (
    <main className="mx-auto max-w-[68ch] px-4 py-10 md:py-14">
      <h1 className="font-display text-title font-semibold tracking-tight text-ink">
        Conditions générales de vente
      </h1>
      <p className="mt-2 text-sm text-sand-700">
        Version en vigueur au 22 décembre 2026.
      </p>

      <div className="mt-8 space-y-8 text-body leading-relaxed text-sand-700">
        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">1. Objet</h2>
          <p className="mt-2">
            Les présentes conditions régissent la vente à distance des produits
            proposés sur le site Sallatix aux clients consommateurs au Maroc. Toute
            commande passée sur le site implique l&apos;acceptation sans réserve de
            ces conditions. Le vendeur est identifié en bas de page.
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            2. Produits et disponibilité
          </h2>
          <p className="mt-2">
            Les produits sont décrits et illustrés avec le plus grand soin ; les
            photographies sont indicatives et de légères différences de teinte
            peuvent exister. Les offres sont valables dans la limite des stocks
            disponibles. En cas d&apos;indisponibilité après commande, le client est
            informé et remboursé ou remplacé sans frais.
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">3. Prix</h2>
          <p className="mt-2">
            Les prix sont indiqués en dirhams marocains (MAD), toutes taxes
            comprises. Le montant total dû, frais de livraison compris lorsqu&apos;ils
            s&apos;appliquent, est affiché dans le récapitulatif de la commande avant
            sa validation : c&apos;est le montant réglé au livreur, sans frais
            supplémentaires. Le vendeur peut modifier ses prix à tout moment ; le
            prix applicable est celui affiché au moment de la commande.
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            4. Commande et paiement
          </h2>
          <p className="mt-2">
            La commande peut être passée avec ou sans compte client, en indiquant un
            nom, un téléphone, une adresse de livraison et un e-mail. Le paiement se
            fait en espèces à la livraison (paiement à la livraison). Aucun paiement
            n&apos;est prélevé à la commande et aucune carte bancaire n&apos;est
            demandée. La commande est confirmée par téléphone ou sur WhatsApp, au
            numéro indiqué lors de la commande, en rappelant la référence de
            commande ; le lien affiché après la commande permet de consulter son
            état à tout moment.
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">5. Livraison</h2>
          <p className="mt-2">
            La livraison est assurée dans toutes les villes du Maroc sous 2 à 4 jours
            ouvrables après confirmation de la commande. Les modalités et le coût de
            la livraison sont détaillés sur la page{" "}
            <Link href="/delivery" className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600">
              Livraison
            </Link>{" "}
            et rappelés dans le récapitulatif de commande.
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            6. Droit de rétractation et retours
          </h2>
          <p className="mt-2">
            Conformément à la loi n° 31-08 édictant des mesures de protection du
            consommateur, le client dispose d&apos;un délai de{" "}
            <span className="font-semibold">7 jours</span> à compter de la réception
            pour exercer son droit de rétractation, sans justification ni pénalité.
            Les conditions, les exclusions (produits d&apos;hygiène descellés) et les
            modalités de remboursement sont précisées sur la page{" "}
            <Link href="/returns" className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600">
              Retours et remboursements
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            7. Garanties et produits défectueux
          </h2>
          <p className="mt-2">
            Le client bénéficie de la garantie légale contre les vices cachés et les
            défauts de conformité. Un article reçu endommagé, incomplet ou différent
            de la commande est remplacé ou remboursé sans frais, à condition d&apos;être
            signalé dans les 48 heures suivant la réception.
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            8. Responsabilité
          </h2>
          <p className="mt-2">
            Le vendeur est responsable de la bonne exécution de la commande jusqu&apos;à
            sa remise au client. Sa responsabilité ne peut être engagée en cas
            d&apos;adresse ou de numéro de téléphone erronés communiqués par le
            client, ni en cas d&apos;indisponibilité du client lors des tentatives de
            livraison.
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            9. Données personnelles
          </h2>
          <p className="mt-2">
            Les données collectées servent uniquement à traiter et livrer les
            commandes. Elles sont traitées conformément à la{" "}
            <Link href="/privacy" className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600">
              politique de confidentialité
            </Link>{" "}
            et à la loi n° 09-08 relative à la protection des personnes physiques à
            l&apos;égard du traitement des données à caractère personnel.
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            10. Réclamations et droit applicable
          </h2>
          <p className="mt-2">
            Toute réclamation s&apos;adresse via la{" "}
            <Link href="/contact" className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600">
              page de contact
            </Link>{" "}
            en rappelant la référence de commande. Les présentes conditions sont
            soumises au droit marocain. En cas de litige, une solution amiable est
            recherchée en priorité ; à défaut, les tribunaux marocains sont
            compétents.
          </p>
        </section>
      </div>

      <SellerIdentityBlock />
    </main>
  );
}
