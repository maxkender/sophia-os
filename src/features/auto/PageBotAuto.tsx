import { useTranslation } from "react-i18next";

import { useAuth } from "@/features/auth/AuthContext";
import { PageReponsesOfficielles } from "@/features/officielles/PageReponsesOfficielles";
import { PageReglesBots } from "@/features/problemes/PageReglesBots";
import { AdminChatbotPage } from "@/pages/admin/AdminChatbotPage";

import { OngletsAuto, PanneauOnglet } from "./OngletsAuto";
import { useOnglet } from "./useOnglet";

type OngletBot = "faq" | "officielles" | "regles";

/**
 * 30/11 (nettoyage, étape 2) : « Bot », ce que le bot sait, sur une page. Trois
 * onglets : FAQ (l'ancienne page Bot FAQ), Réponses officielles (ancienne page
 * /admin/auto/reponses-officielles) et Règles des bots (ancienne page
 * /admin/auto/regles-bots). Les anciennes adresses ouvrent le bon onglet.
 *
 * Règles des bots reste admin seulement, comme sa page d'avant : l'onglet n'est
 * montré qu'à l'admin (un Head of Ops qui arrive avec ?onglet=regles voit la FAQ).
 * Le support (/admin/auto/support) n'est pas ici.
 */
export function PageBotAuto() {
  const { t } = useTranslation();
  const admin = useAuth().role === "admin";
  const onglets: readonly OngletBot[] = admin ? ["faq", "officielles", "regles"] : ["faq", "officielles"];
  const [onglet, choisir] = useOnglet<OngletBot>(onglets, "faq");
  return (
    <div className="space-y-6" data-testid="page-bot-auto">
      <OngletsAuto
        id="bot"
        libelle={t("autoOnglets.bot.ongletsAria")}
        onglets={onglets.map((o) => ({ cle: o, titre: t(`autoOnglets.bot.onglets.${o}`) }))}
        actif={onglet}
        onChange={choisir}
      />
      <PanneauOnglet id="bot" actif={onglet}>
        {onglet === "faq" ? <AdminChatbotPage /> : onglet === "officielles" ? <PageReponsesOfficielles /> : <PageReglesBots />}
      </PanneauOnglet>
    </div>
  );
}
