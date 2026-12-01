import { useTranslation } from "react-i18next";

import { Replie } from "@/components/ui/replie";

import { AgentRuul } from "./AgentRuul";
import { AjouterSurRuul } from "./AjouterSurRuul";
import { PageAjoutRuul } from "./PagesRuul";

/**
 * 30/11 (nettoyage, étape 2) : « À ajouter / inviter sur Ruul », UN seul endroit
 * (la page Ruul). Avant, la liste existait trois fois : dans le bloc Ruul de Paie
 * et deux fois dans la partie repliée de cette page.
 *
 * Les trois blocs restent, sous ce seul titre, parce qu'ils ne lisent pas la même
 * chose et ne font pas la même action (les fusionner changerait ce qui se passe en base) :
 *  - AjouterSurRuul (RPC ruul_posteurs) : les posteurs au statut « à ajouter », même
 *    sans email Ruul (email modifiable ici) ; « Ajouté sur Ruul » passe par
 *    ruul_statut_changer, qui remet les relances à zéro et déclenche le message pour
 *    créer son compte ; plus les invités à « Marquer prêt » et les arrêtés.
 *  - PageAjoutRuul (RPC ruul_a_ajouter_liste, la liste du mail du dimanche) : seulement
 *    ceux qui ont un email Ruul, avec zone et tarif ; « Marquer ajouté » en lot
 *    (ruul_marquer_ajoutes), sans toucher aux relances.
 *  - AgentRuul (RPC ruul_agent_a_inviter) : le texte à copier pour l'agent qui invite
 *    dans Ruul (sans les pays fermés ni les « ne pas inviter », avec l'étiquette
 *    « renvoyer l'invitation ») et « Marquer invités » en collant des emails.
 */
export function SectionAjoutRuul() {
  const { t } = useTranslation();
  return (
    <section className="space-y-3" data-testid="section-ajout-ruul">
      <h2 className="text-base font-semibold">{t("auto.ajoutRuul.titre")}</h2>
      <AjouterSurRuul />
      <Replie titre={t("auto.ajoutRuul.autres")} aide={t("auto.ajoutRuul.autresAide")} paresseux testId="ruul-autres-listes">
        <PageAjoutRuul />
        <AgentRuul />
      </Replie>
    </section>
  );
}
