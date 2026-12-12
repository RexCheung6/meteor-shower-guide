import { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { detailPath, observingTarget, resolveShower, yearOf } from "../lib/showers";
import { siteZone } from "../lib/zone";
import { bestObservingWindow, formatDateTime } from "../lib/astro";
import { useLocation } from "../context/LocationContext";
import { localizedName, type Locale } from "../lib/locale";
import { enableNotifications, notificationsEnabled } from "../lib/notifications";
import { useState } from "react";


export default function ObservationModePage() {
  const { t } = useTranslation();
  const { locale } = useParams();
  const [searchParams] = useSearchParams();
  const current: Locale = locale === "en" ? "en" : "zh";
  const { location } = useLocation();
  const [notificationState, setNotificationState] = useState<"off" | "on" | "denied">(() => notificationsEnabled() ? "on" : "off");
  const zone = siteZone(location);
  const shower = resolveShower(searchParams.get("shower"), searchParams.get("year")) ?? observingTarget(Date.now());
  const visibility = useMemo(
    () => bestObservingWindow(shower, location.lat, location.lng, { bortle: location.bortleClass }),
    [location, shower]
  );
  const best = visibility.best;

  return (
    <div className="observation-mode page">
      <section className="observation-mode-head">
        <div>
          <p className="hero-eyebrow">{t("observationMode.eyebrow")}</p>
          <h1>{localizedName(shower.names, current)}</h1>
          <p className="muted">{yearOf(shower)} · {localizedName(location.name, current)} · {zone} · Bortle {location.bortleClass}</p>
        </div>
        <Link className="btn-ghost" to={detailPath(shower, current)}>{t("observationMode.backDetails")}</Link>
      </section>
      <section className="observation-mode-grid">
        <div className="observation-mode-primary">
          <span className="mode-label">{t("observationMode.bestWindow")}</span>
          <strong>{best ? formatDateTime(best.bestTime, current, zone) : "—"}</strong>
          <span className="muted">{best ? `${best.bestRadiantAlt}° · ${best.bestRate} ${t("shower.perHour")}` : t("shower.bestWindowNone")}</span>
        </div>
        <div className="mode-stat"><span>{t("observationMode.radiant")}</span><strong>{best ? `${best.bestRadiantAlt}°` : "—"}</strong></div>
        <div className="mode-stat"><span>{t("observationMode.moon")}</span><strong>{best ? `${Math.round(best.moonIllumFraction * 100)}%` : "—"}</strong></div>
        <div className="mode-stat"><span>{t("observationMode.expected")}</span><strong>{best ? `${best.bestRate}` : "—"}</strong></div>
      </section>
      <section className="card mode-checklist">
        <div className="reminder-row">
          <div><h2>{t("observationMode.reminderTitle")}</h2><p className="muted">{t("observationMode.reminderSubtitle")}</p></div>
          <button type="button" className="btn-primary" onClick={async () => {
            const permission = await enableNotifications();
            setNotificationState(permission === "granted" ? "on" : permission === "denied" ? "denied" : "off");
          }} disabled={notificationState === "on"}>{notificationState === "on" ? t("observationMode.reminderOn") : notificationState === "denied" ? t("observationMode.reminderDenied") : t("observationMode.enableReminder")}</button>
        </div>
        <hr className="section-divider" />
        <h2>{t("observationMode.checklistTitle")}</h2>
        <ul className="tips-list">
          {(t("observationMode.checklist", { returnObjects: true }) as unknown as string[]).map((item, index) => <li key={index}>{item}</li>)}
        </ul>
      </section>
    </div>
  );
}
