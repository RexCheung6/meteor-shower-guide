import { useTranslation } from "react-i18next";
import { formatDateTime } from "../lib/astro";
import type { Locale } from "../lib/locale";
import type { ObservingWindow } from "../types";
import RateChart, { type RatePoint } from "./RateChart";

interface Props {
  nights: ObservingWindow[];
  points: RatePoint[];
  locale: Locale;
  zone: string;
}

// This is local editorial advice, not a new activity model. The four nights
// use the same peak ZHR, so the first tied result cannot pick a night.
export default function BeijingGeminids2026({ nights, points, locale, zone }: Props) {
  const { t } = useTranslation();
  const title = t("shower.beijingGem.chart");
  const rate = t("shower.beijingGem.rate");
  return (
    <section className="card bj-gem" aria-labelledby="bj-gem-night">
      <p className="hero-eyebrow">{t("shower.beijingGem.label")}</p>
      <h2 id="bj-gem-night">{t("shower.beijingGem.night")}</h2>
      <p>{t("shower.beijingGem.forecast")}</p>
      <p>{t("shower.beijingGem.advice")}</p>
      <p className="source-credit">
        <a href="https://www.imo.net/2026/12/viewing-the-2026-geminid-meteor-shower/" target="_blank" rel="noreferrer">
          {t("shower.beijingGem.imo")}
        </a>
        {" · "}
        <a href="https://www.bjp.org.cn/xwzx/gndt/4028c136a261940001a262d039650007.shtml" target="_blank" rel="noreferrer">
          {t("shower.beijingGem.planetarium")}
        </a>
      </p>
      {nights.length > 0 && (
        <details>
          <summary>{t("shower.beijingGem.model")}</summary>
          <p className="muted">{t("shower.beijingGem.caveat")}</p>
          <div className="table-scroll">
            <table className="data-table compact">
              <thead>
                <tr>
                  <th>{t("shower.beijingGem.start")}</th>
                  <th>{t("shower.beijingGem.sample")}</th>
                  <th>{t("shower.radiantAlt")}</th>
                  <th>{rate} ({t("shower.perHour")})</th>
                </tr>
              </thead>
              <tbody>
                {[...nights].sort((a, b) => a.nightLabel.localeCompare(b.nightLabel)).map((night) => (
                  <tr key={night.nightLabel}>
                    <td>{night.nightLabel}</td>
                    <td>{formatDateTime(night.bestTime, locale, zone)}</td>
                    <td>{night.bestRadiantAlt}°</td>
                    <td>{night.bestRate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {points.length > 0 && (
            <div className="chart-block">
              <h3>{title}</h3>
              <RateChart points={points} zone={zone} chartLabel={title} rateLabel={rate} />
            </div>
          )}
        </details>
      )}
    </section>
  );
}
