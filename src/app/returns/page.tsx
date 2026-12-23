import type { Metadata } from "next";
import Link from "next/link";
import { SellerIdentityBlock } from "@/components/seller-identity";
import { deliveryCopy } from "@/lib/commerce/delivery";

export const metadata: Metadata = {
  title: "Retours et remboursements",
  description:
    "Délai de retour, conditions, frais de retour et remboursement des commandes payées à la livraison.",
};

export default function ReturnsPage() {
  const delivery = deliveryCopy();

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">
        Retours et remboursements
      </h1>
      <p className="mt-2 text-sm text-brand-900/70">
        Ce que vous pouvez renvoyer, dans quel délai, et comment vous êtes remboursé.
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Délai de retour
        </h2>
        <p className="mt-2 text-sm text-brand-900/80">
          Vous disposez de <span className="font-semibold">7 jours</span> à compter
          de la réception du colis pour demander un retour, sans avoir à justifier
          votre décision.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Conditions
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-brand-900/80">
          <li>
            L&apos;article doit être complet, non utilisé et dans son emballage
            d&apos;origine, avec ses éventuels accessoires.
          </li>
          <li>
            Les produits d&apos;hygiène et de beauté ouverts (cosmétiques, soins,
            parfums) ne peuvent pas être repris une fois descellés.
          </li>
          <li>
            Un article reçu endommagé ou différent de la commande est remplacé ou
            remboursé sans frais : signalez-le dans les 48 heures suivant la
            réception, photos à l&apos;appui.
          </li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Comment demander un retour
        </h2>
        <p className="mt-2 text-sm text-brand-900/80">
          Écrivez-nous depuis la{" "}
          <Link href="/contact" className="font-medium text-brand-600 hover:text-brand-700">
            page de contact
          </Link>{" "}
          en indiquant la référence de la commande (par exemple{" "}
          <span className="font-mono">ORD-1A2B3C4D</span>) et le motif. Nous
          répondons sous 2 jours ouvrables avec l&apos;adresse de retour et les
          instructions.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Frais de retour
        </h2>
        <p className="mt-2 text-sm text-brand-900/80">
          Le retour est gratuit lorsque l&apos;article est défectueux, incomplet ou
          ne correspond pas à la commande. Dans les autres cas, les frais de renvoi
          sont à la charge du client.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Livraison et paiement
        </h2>
        <p className="mt-2 text-sm text-brand-900/80">{delivery.feeParagraph}</p>
        <p className="mt-2 text-sm text-brand-900/80">{delivery.paymentParagraph}</p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Remboursement
        </h2>
        <p className="mt-2 text-sm text-brand-900/80">
          Les commandes sont payées en espèces à la livraison. Après réception et
          contrôle de l&apos;article retourné, le remboursement est effectué sous 7
          jours ouvrables, en espèces ou par virement bancaire, selon ce que vous
          préférez. Nous vous confirmons le montant et la date par e-mail ou par
          téléphone.
        </p>
        <p className="mt-2 text-sm text-brand-900/80">{delivery.returnParagraph}</p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">
          Article non retiré
        </h2>
        <p className="mt-2 text-sm text-brand-900/80">
          Si le colis revient après plusieurs tentatives de livraison ou un refus,
          la commande est annulée et aucun montant n&apos;est dû. Les frais de
          transport aller-retour restent à la charge du client en cas de refus
          injustifié.
        </p>
      </section>

      <SellerIdentityBlock />
    </main>
  );
}
