import React from "react";
import ReactDOM from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import { watchRelease, safeToRefresh } from "./lib/release";
import "./i18n";
import "./styles.css";
import "./atlas.css";
import "./nocturne.css";
import "./instruments.css";

registerSW({
  immediate: true,
  onRegisteredSW: (_, registration) => {
    if (registration) watchRelease(registration);
  },
  onNeedReload: () => {
    // The activated worker already owns future navigations. Do not erase a
    // log draft, interrupt a sign-in, or reset the current sky session.
    if (safeToRefresh()) window.location.reload();
  }
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
