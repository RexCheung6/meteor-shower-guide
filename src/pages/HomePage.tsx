import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { editions, isActive, detailPath, nextShower, DAY, peakLabel, zhrText } from "../lib/showers";
import type { Shower } from "../types";
import SkyAtlas from "../components/SkyAtlas";
import { localizedName, type Locale } from "../lib/locale";
import ObservationScoreCard from "../components/ObservationScoreCard";
import { CITIES } from "../data/cities";
import darkSitesData from "../data/dark-sites.json";
import type { City, DarkSite } from "../types";
import { useLocation } from "../context/LocationContext";
import SearchableSelect, { type SelectOption } from "../components/SearchableSelect";
const darkSites = darkSitesData as DarkSite[];

export default function HomePage() {
  const { t } = useTranslation();
  const { locale } = useParams();
  const current: Locale = locale === "en" ? "en" : "zh";
  const { location, setLocation } = useLocation();
  const [now, setNow] = useState(() => Date.now());
  const [selectKey, setSelectKey] = useState("");
  const [locating, setLocating] = useState(false);
  const [locateFailed, setLocateFailed] = useState(false);
  const functionalAreaRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const next = nextShower(now);
  const active = editions.filter((s) => isActive(s, now));
  const nearby = editions.filter(
    (s) => s !== next && Date.parse(s.peakUTC) > now && Date.parse(s.peakUTC) <= now + 30 * DAY
  );
  const locationOptions = useMemo<SelectOption[]>(
    () => [
      ...CITIES.map((city: City) => ({
        key: `city:${city.id}`,
        label: `${localizedName(city.names, current)} · ${localizedName(city.region, current)}`,
        searchText: `${city.names.zh} ${city.names.en} ${city.region.zh} ${city.region.en}`
      })),
      ...darkSites.map((site) => ({
        key: `site:${site.id}`,
        label: `${localizedName(site.names, current)} (Bortle ${site.bortleClass})`,
        searchText: `${site.names.zh} ${site.names.en} ${site.region.zh} ${site.region.en}`
      }))
    ],
    [current]
  );

  const geolocate = () => {
    if (!navigator.geolocation) {
      setLocateFailed(true);
      return;
    }
    setLocating(true);
    setLocateFailed(false);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          name: { zh: "我的位置", en: "My location" },
          bortleClass: 8
        });
        setSelectKey("");
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocateFailed(true);
      },
      { timeout: 10000 }
    );
  };

  const startObserving = () => {
    functionalAreaRef.current?.scrollIntoView({
      behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start"
    });
  };

  return (
    <div className="page">
      <SkyAtlas locale={current} initialSite={location} onPlan={startObserving} />
      <section
        ref={functionalAreaRef}
        id="home-functional-area"
        className="home-functional-area"
        aria-labelledby="home-functional-title"
      >
        <div className="functional-area-heading">
          <p className="hero-eyebrow">{t("home.functionalEyebrow")}</p>
          <h2 id="home-functional-title">{t("home.functionalTitle")}</h2>
        </div>
        <section className="home-location card">
          <div>
            <h2>{t("home.locationTitle")}</h2>
            <p className="muted">{t("home.locationSubtitle")}</p>
          </div>
          <div className="location-picker">
            <SearchableSelect
              options={locationOptions}
              value={selectKey}
              onChange={(key) => {
                setSelectKey(key);
                const [type, id] = key.split(":");
                if (type === "city") {
                  const city = CITIES.find((item) => item.id === id);
                  if (city)
                    setLocation({
                      lat: city.lat,
                      lng: city.lng,
                      name: city.names,
                      bortleClass: city.bortleClass,
                      region: city.region
                    });
                } else if (type === "site") {
                  const site = darkSites.find((item) => item.id === id);
                  if (site)
                    setLocation({
                      lat: site.lat,
                      lng: site.lng,
                      name: site.names,
                      bortleClass: site.bortleClass,
                      region: site.region
                    });
                }
              }}
              placeholder={localizedName(location.name, current)}
              searchPlaceholder={t("home.locationSearch")}
              emptyLabel={t("home.locationNoMatch")}
            />
            <button type="button" className="btn-small" onClick={geolocate} disabled={locating}>
              {locating ? t("home.locationLocating") : t("home.locationUseCurrent")}
            </button>
          </div>
          {locateFailed && <p className="muted location-error">{t("home.locationFailed")}</p>}
        </section>
        {active.map((s) => (
          <div className="banner" key={s.id}>
            {t("home.banner", { name: localizedName(s.names, current) })}{" "}
            <Link to={detailPath(s, current)}>{t("home.action")}</Link>
          </div>
        ))}
        {next && (
          <div className="card">
            <h2>{t("home.nextPeak")}</h2>
            <Link to={detailPath(next, current)}>
              {next.names[current]} · {peakLabel(next, current)} UTC · {zhrText(next)} ZHR
            </Link>
          </div>
        )}
        <ObservationScoreCard />
        <div className="home-shortcuts">
          <Link className="btn-small" to={`/${current}/favorites`}>
            {t("common.viewFavorites")}
          </Link>
          <Link className="btn-small" to={`/${current}/observe`}>
            {t("observationMode.open")}
          </Link>
          <Link className="btn-small" to={`/${current}/compare`}>
            {t("compare.open")}
          </Link>
          <Link className="btn-small" to={`/${current}/log`}>
            {t("common.log")}
          </Link>
        </div>
        {!next && (
          <section className="card">
            <p className="muted">{t("home.noUpcoming")}</p>
          </section>
        )}
        {nearby.length > 0 && (
          <div className="card">
            <h2>{t("home.upcoming30")}</h2>
            {nearby.map((event: Shower) => (
              <p key={event.id}>
                <Link to={detailPath(event, current)}>
                  {event.names[current]} · {peakLabel(event, current)} UTC
                </Link>
                {Date.parse(event.peakUTC) <= now + 7 * DAY && ` · ${t("home.upcoming7")}`}
              </p>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
