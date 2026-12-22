import type { Metadata } from "next";
import Link from "next/link";
import { SellerIdentityBlock } from "@/components/seller-identity";

export const metadata: Metadata = {
  title: "Livraison",
  description:
    "Zones et délais de livraison, paiement à la livraison et suivi de commande.",
};

/**
 * Delivery terms.
 *
 * Neutral on the delivery figure on purpose: the fee depends on the
 * cash-on-delivery fulfilment agreement and is decided by the seller, so this
 * page states how delivery works and where the amount appears, never a number
 * that would have to be rewritten when the agreement changes.
 */
export default function DeliveryPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">Livraison</h1>
      <p className="mt-2 text-sm text-brand-900/70">
        Comment votre commande vous parvient, et ce que vous payez au livreur.
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Zones desservies
        </h2>
        <p className="mt-2 text-sm text-brand-900/80">
          Nous livrons dans toutes les villes du Maroc. Si une adresse ne peut pas
          être desservie, nous vous contactons avant l&apos;expédition et la
          commande est annulée sans frais.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Délais
        </h2>
        <p className="mt-2 text-sm text-brand-900/80">
          La commande est préparée puis remise au transporteur. La livraison
          intervient sous 2 à 4 jours ouvrables après confirmation de la commande.
          Les délais peuvent s&apos;allonger les jours fériés et pendant les périodes
          de forte activité ; nous vous prévenons si un retard est prévisible.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Frais de livraison
        </h2>
        <p className="mt-2 text-sm text-brand-900/80">
          Les frais de livraison applicables sont indiqués dans le récapitulatif de
          votre commande, avant sa validation : le montant total affiché au moment
          du paiement est celui que vous réglez au livreur, sans frais
          supplémentaires.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Paiement à la livraison
        </h2>
        <p className="mt-2 text-sm text-brand-900/80">
          Vous payez en espèces au moment de la remise du colis. Aucun paiement
          n&apos;est demandé à la commande et aucune carte bancaire n&apos;est
          nécessaire. Préparez le montant exact : le livreur ne dispose pas toujours
          de monnaie.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Réception du colis
        </h2>
        <p className="mt-2 text-sm text-brand-900/80">
          Vérifiez le colis en présence du livreur. Si l&apos;emballage est
          endommagé, refusez le colis ou signalez-le immédiatement : c&apos;est la
          preuve qui permet le remplacement. Le livreur peut vous appeler avant de
          se présenter ; gardez votre téléphone joignable le jour de la livraison.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Suivi de votre commande
        </h2>
        <p className="mt-2 text-sm text-brand-900/80">
          Chaque commande reçoit une référence, par exemple{" "}
          <span className="font-mono">ORD-1A2B3C4D</span>, envoyée par e-mail avec un
          lien de suivi. Ce lien fonctionne sans compte. Conservez-le : c&apos;est
          la référence utilisée pour toute question ou tout retour.
        </p>
        <p className="mt-2 text-sm text-brand-900/80">
          Pour un retour, voir{" "}
          <Link href="/returns" className="font-medium text-brand-600 hover:text-brand-700">
            Retours et remboursements
          </Link>
          . Les conditions de vente complètes sont dans les{" "}
          <Link href="/terms" className="font-medium text-brand-600 hover:text-brand-700">
            conditions générales de vente
          </Link>
          .
        </p>
      </section>

      <SellerIdentityBlock />
    </main>
  );
}
