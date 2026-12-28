import type { Metadata } from "next";
import { pageAlternates } from "@/lib/seo/alternates";
import { Link } from "@/components/locale-link";
import { SellerIdentityBlock } from "@/components/seller-identity";
import { deliveryCopy } from "@/lib/commerce/delivery";

export const metadata: Metadata = {
  title: "Livraison",
  description:
    "Zones et délais de livraison, paiement à la livraison et suivi de commande.",
  alternates: pageAlternates("/delivery"),
};

/**
 * Delivery terms.
 *
 * The delivery paragraphs come from deliveryCopy(), which reads the same
 * DELIVERY_MODE the checkout charges from: the page cannot claim delivery is
 * included while the checkout adds a fee, or the reverse.
 */
export default function DeliveryPage() {
  const delivery = deliveryCopy();

  return (
    <main className="mx-auto max-w-[68ch] px-4 py-10 md:py-14">
      <h1 className="font-display text-title font-semibold tracking-tight text-ink">Livraison</h1>
      <p className="mt-2 text-sm text-sand-700">
        Comment votre commande vous parvient, et ce que vous payez au livreur.
      </p>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">
          Zones desservies
        </h2>
        <p className="mt-2 text-sm text-sand-700">
          Nous livrons dans toutes les villes du Maroc. Si une adresse ne peut pas
          être desservie, nous vous contactons avant l&apos;expédition et la
          commande est annulée sans frais.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">
          Délais
        </h2>
        <p className="mt-2 text-sm text-sand-700">
          La commande est préparée puis remise au transporteur. La livraison
          intervient sous 2 à 4 jours ouvrables après confirmation de la commande.
          Les délais peuvent s&apos;allonger les jours fériés et pendant les périodes
          de forte activité ; nous vous prévenons si un retard est prévisible.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">
          Frais de livraison
        </h2>
        <p className="mt-2 text-sm text-sand-700">{delivery.feeParagraph}</p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">
          Paiement à la livraison
        </h2>
        <p className="mt-2 text-sm text-sand-700">{delivery.paymentParagraph}</p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">
          Réception du colis
        </h2>
        <p className="mt-2 text-sm text-sand-700">
          Vérifiez le colis en présence du livreur. Si l&apos;emballage est
          endommagé, refusez le colis ou signalez-le immédiatement : c&apos;est la
          preuve qui permet le remplacement. Le livreur peut vous appeler avant de
          se présenter ; gardez votre téléphone joignable le jour de la livraison.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">
          Suivi de votre commande
        </h2>
        <p className="mt-2 text-sm text-sand-700">
          Chaque commande reçoit une référence, par exemple{" "}
          <span className="font-mono">ORD-1A2B3C4D</span>, envoyée par e-mail avec un
          lien de suivi. Ce lien fonctionne sans compte. Conservez-le : c&apos;est
          la référence utilisée pour toute question ou tout retour.
        </p>
        <p className="mt-2 text-sm text-sand-700">
          Pour un retour, voir{" "}
          <Link href="/returns" className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600">
            Retours et remboursements
          </Link>
          . Les conditions de vente complètes sont dans les{" "}
          <Link href="/terms" className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600">
            conditions générales de vente
          </Link>
          .
        </p>
      </section>

      <SellerIdentityBlock />
    </main>
  );
}
