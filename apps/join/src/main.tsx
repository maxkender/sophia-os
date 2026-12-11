import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App";
import { chargerLangue, estRtl, langueInitiale } from "./i18n";
import { detecterPays } from "./paysConnu";
import "./styles.css";

// La langue de départ est chargée avant le premier rendu (pas d'anglais qui clignote), avec son sens d'écriture.
// 09/12 (Max) : le pays du visiteur d'abord (1,2 s au plus), pour partir dans la langue de son pays.
detecterPays().then(() => {
  const langue = langueInitiale();
  document.documentElement.lang = langue;
  document.documentElement.dir = estRtl(langue) ? "rtl" : "ltr";
  return chargerLangue(langue);
}).then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
