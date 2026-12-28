import type { Metadata } from "next";
import { pageAlternates } from "@/lib/seo/alternates";
import { Link } from "@/components/locale-link";
import { SellerIdentityBlock } from "@/components/seller-identity";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description:
    "Quelles données personnelles sont collectées, pourquoi, combien de temps et comment exercer vos droits.",
  alternates: pageAlternates("/privacy"),
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-[68ch] px-4 py-10 md:py-14">
      <h1 className="font-display text-title font-semibold tracking-tight text-ink">
        Politique de confidentialité
      </h1>
      <p className="mt-2 text-sm text-sand-700">
        Version en vigueur au 22 décembre 2026.
      </p>

      <div className="mt-8 space-y-8 text-body leading-relaxed text-sand-700">
        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            1. Responsable du traitement
          </h2>
          <p className="mt-2">
            Le vendeur identifié en bas de page est responsable des traitements
            décrits ici. Contact : la{" "}
            <Link href="/contact" className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600">
              page de contact
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            2. Données collectées
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              Commande : nom, numéro de téléphone, adresse de livraison, ville,
              adresse e-mail, contenu de la commande.
            </li>
            <li>
              Compte, si vous en créez un : nom, e-mail, mot de passe stocké sous
              forme hachée (le mot de passe en clair n&apos;est jamais conservé).
            </li>
            <li>
              Avis et messages que vous nous envoyez volontairement.
            </li>
            <li>
              Données techniques minimales nécessaires au fonctionnement du site
              (par exemple un identifiant de panier conservé dans un cookie).
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            3. Finalités et bases légales
          </h2>
          <p className="mt-2">
            Ces données servent à traiter et livrer les commandes, envoyer la
            confirmation de commande et le lien de suivi, répondre aux demandes de
            retour ou de remboursement, et gérer les avis clients. Elles ne sont
            utilisées ni pour de la prospection non sollicitée ni pour de la
            revente.
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            4. Destinataires
          </h2>
          <p className="mt-2">
            Les informations nécessaires à la livraison (nom, téléphone, adresse)
            sont transmises au transporteur ou au prestataire logistique qui livre
            la commande. Les prestataires techniques qui hébergent le site et la
            base de données y accèdent dans la limite de ce qui est nécessaire à
            leur mission. Aucune donnée n&apos;est vendue.
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            5. Durée de conservation
          </h2>
          <p className="mt-2">
            Les données de commande sont conservées le temps nécessaire à la
            gestion des commandes, des retours et des obligations comptables. Les
            données de compte sont conservées jusqu&apos;à la suppression du compte.
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">
            6. Vos droits
          </h2>
          <p className="mt-2">
            Conformément à la loi n° 09-08, vous pouvez demander l&apos;accès, la
            rectification ou la suppression de vos données, et vous opposer à leur
            traitement. Écrivez-nous depuis la page de contact en rappelant
            l&apos;adresse e-mail ou la référence de commande concernée ; nous
            répondons dans les meilleurs délais.
          </p>
        </section>

        <section>
          <h2 className="text-lead font-semibold tracking-tight text-ink">7. Sécurité</h2>
          <p className="mt-2">
            Les mots de passe sont hachés, les sessions signées et l&apos;accès aux
            données est limité par rôle et contrôlé côté serveur.
          </p>
        </section>
      </div>

      <SellerIdentityBlock />
    </main>
  );
}
