import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ObservationLocation, Shower } from "../types";
import type { Locale } from "../lib/locale";
import { setAppLocale } from "../lib/locale";
import { useLocation as useRoute, useNavigate } from "react-router-dom";
import {
  catalogue,
  detailPath,
  editions,
  eventKey,
  isActive,
  nextShower,
  peakLabel,
  sampleInstant,
  yearOf,
  zhrText
} from "../lib/showers";
import { siteZone } from "../lib/zone";
import { DEFAULT_LOCATION } from "../lib/location";
import { calculateSky, defaultTarget, nightPreview, type Sky } from "../lib/sky";
import { moonIlluminatedFraction, sunAltitudeAt } from "../lib/astro";
import { makeTrack, findPathTime, routes } from "../lib/track";
import { MoonPhase } from "astronomy-engine";
import { NocturneMark, Phase, SeasonRail } from "./Nocturne";
import Countdown from "./Countdown";
import Glyph from "./Glyph";
import SourceCredit from "./SourceCredit";
import SkyControls from "./SkyControls";
import StarfieldCanvas, { type Camera } from "./StarfieldCanvas";
import { SkyGuide } from "./SkyGuide";

type Props = {
  locale: Locale;
  onPlan: () => void;
  onLogin?: (path?: string) => void;
  initialSite?: ObservationLocation;
};

export default function SkyAtlas({ locale, onPlan, onLogin, initialSite = DEFAULT_LOCATION }: Props) {
  const { t } = useTranslation();
  const route = useRoute(),
    navigate = useNavigate();
  const zh = locale === "zh";
  const [now, setNow] = useState(() => Date.now());
  const [chosen, setChosen] = useState<Shower | null>(null);
  const [year, setYear] = useState("2027");
  const [ground, setGround] = useState(false);
  const [site, setSite] = useState(initialSite);
  const [time, setTime] = useState(() => new Date());
  const [guideTime, setGuideTime] = useState(time);
  const [targetId, setTargetId] = useState("");
  const [alpine, setAlpine] = useState(true);
  const [cinema, setCinema] = useState(false);
  const [trackAnchor, setTrackAnchor] = useState<number | null>(null);
  const [walk, setWalk] = useState<string[]>();
  const [lines, setLines] = useState(true);
  const [pause, setPause] = useState(() => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const [lapse, setLapse] = useState(false);
  useEffect(() => { if (!ground) setGuideTime(time); }, [ground, time]);
  useEffect(() => {
    if (!ground || !lapse || pause) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setTime((prev) => new Date(prev.getTime() + 300_000));
    }, 500);
    return () => window.clearInterval(id);
  }, [ground, lapse, pause]);
  const [heading, setHeading] = useState({ az: 0, alt: 0 });
  const [notice, setNotice] = useState("");
  const coverHeight = useRef(0);
  const scene = useRef<Camera>(null);
  const top = useRef<HTMLElement>(null);
  const next = nextShower(now);
  const current = chosen ?? next ?? catalogue[catalogue.length - 1];
  const zone = useMemo(() => siteZone(site), [site]);
  const currentCode = current.code ?? catalogue.find((x) => x.id === current.id)?.code;
  const isNext = current === next;
  const countdown = isNext && (!current.precision || current.precision === "timed") && Date.parse(current.peakUTC) > now;
  const sky: Sky | null = useMemo(
    () =>
      ground
        ? calculateSky(time, site, locale, {
            ...current.radiant,
            name: current.names[locale] + " · " + (zh ? "辐射点" : "radiant")
          })
        : null,
    [ground, time, site, locale, current, zh]
  );
  const target = sky && (sky.targets.find((o) => o.id === targetId) ?? defaultTarget(sky, site.lat));
  const track = useMemo(() => trackAnchor === null || !target ? undefined :
    makeTrack(trackAnchor,site,target.id,current.radiant), [trackAnchor,site,target?.id,current.radiant]);
  const leave = useCallback(() => {
    setTrackAnchor(null);
    setWalk(undefined);
    setLapse(false);
    setGround(false);
    setNotice("");
  }, []);
  const turn = (az: number, alt: number) =>
    setHeading((h) => (Math.abs(az - h.az) + Math.abs(alt - h.alt) > 0.05 ? { az, alt } : h));
  const reduced = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const scrollTo = (element: HTMLElement | null) =>
    element?.scrollIntoView({ behavior: reduced() ? "instant" : "smooth", block: "start" });
  const preview = (date: Date) =>
    sunAltitudeAt(date, site.lat, site.lng) > -12 ? (nightPreview(date, site) ?? date) : date;
  const open = (id = "", date?: Date) => {
    coverHeight.current = top.current?.offsetHeight ?? 0;
    setTime(date ?? preview(new Date()));
    setTargetId(id);
    setGround(true);
    setNotice("");
  };
  const takeWalk = (id: string) => {
    const path = routes[id];
    const dusk = preview(new Date());
    const best = findPathTime(dusk.getTime(), site, path);
    open(best ? path[0] : id, best ? new Date(best) : dusk);
    setWalk(path);
    setLines(true);
  };
  const pick = (id: string) => {
    if (walk && !walk.includes(id)) setWalk(undefined);
    setTargetId(id);
    setNotice("");
  };
  const toRadiant = (event: Shower) => {
    setChosen(event);
    const anchor = sampleInstant(event);
    const model = makeTrack(anchor.getTime(), site, "radiant",event.radiant);
    open("radiant", model.high ? new Date(model.high.stamp) : anchor);
    setTrackAnchor(anchor.getTime());
  };
  const night = () => {
    setLapse(false);
    const dusk = nightPreview(time, site);
    if (dusk) {
      setTime(dusk);
      if (track) setTrackAnchor(dusk.getTime());
      setNotice("");
    } else setNotice(zh ? "未来 24 小时内无航海暮光结束时刻。" : "No end of nautical twilight in the next 24 hours.");
  };
  const detail = (s: Shower) => {
    const path = detailPath(s, locale);
    if (onLogin) onLogin(path);
    else navigate(path);
  };
  const at = editions.indexOf(current);
  const step = (delta: number) => setChosen(editions[(at + delta + editions.length) % editions.length]);
  const changeLocale = () => {
    const other = zh ? "en" : "zh";
    setAppLocale(other);
    navigate(`/${other}/login`, { replace: true, state: route.state });
  };
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);
  const jumpTo = (id: string) => scrollTo(document.getElementById(id));
  useEffect(() => {
    if (!cinema) return;
    const back = (e: KeyboardEvent) => { if (e.key === "Escape") setCinema(false); };
    window.addEventListener("keydown", back);
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
      window.removeEventListener("keydown", back);
    };
  }, [cinema]);
  useEffect(() => {
    const pref = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const adjust = () => { if (pref?.matches) { setPause(true); setLapse(false); } };
    pref?.addEventListener?.("change", adjust);
    return () => pref?.removeEventListener?.("change", adjust);
  }, []);
  const buttonLabel = pause ? t("atlas.animate") : t("atlas.pause");
  const moon = useMemo(() => Math.round(100 * moonIlluminatedFraction(sampleInstant(current))), [current]);
  return (
    <div lang={locale} className={`atlas nocturne ${cinema ? "cinema" : ""} ${pause ? "calm" : ""} ${onLogin ? "public-atlas" : "member-atlas"}`}>
      {onLogin && (
        <header className="atlas-bar" inert={ground || cinema}>
          <a className="brand" href="#sky">
            <NocturneMark/>
            <span>{t("common.appName")}<small>NOCTURNE</small></span>
          </a>
          <nav>
            <button onClick={() => open()}>{t("atlas.firstPerson")}</button>
            <button onClick={() => jumpTo("annual")}>{t("atlas.calendar")}</button>
            <button onClick={() => jumpTo("phenomena")}>{t("atlas.field")}</button>
          </nav>
          <div>
            <button onClick={changeLocale}>{zh ? "EN" : "中文"}</button>
            <button className="login-trigger" onClick={() => onLogin()}>
              <Glyph icon="user" size={16}/>{zh ? "登录" : "Sign in"}
            </button>
          </div>
        </header>
      )}
      {(ground || cinema) && <div aria-hidden="true" style={{height:coverHeight.current}}/>}
      <section ref={top} id="sky" className={`atlas-hero ${ground ? "immersive" : ""}`}>
        <StarfieldCanvas
          ref={scene}
          alpine={alpine}
          track={track}
          route={walk}
          clean={cinema}
          radiant={current.radiant}
          code={currentCode}
          sky={sky ?? undefined}
          focus={target ?? undefined}
          locale={locale}
          paused={pause}
          lines={lines}
          onPick={pick}
          onView={ground ? turn : undefined}
        />
        {ground && sky && target ? (
          <>
            <div aria-hidden="true" className="sky-entry-flare" />
            <SkyControls
              track={track}
              walk={walk}
              closeWalk={() => setWalk(undefined)}
              toggleTrack={() => {
                setLapse(false);
                setTargetId(target.id);
                setWalk(undefined);
                setTrackAnchor(track ? null : time.getTime());
              }}
              scrub={(value) => { setTime(value); setNotice(""); }}
              lapse={lapse}
              setLapse={(value) => {
                setLapse(value);
                if (value) {
                  setPause(false);
                  setTrackAnchor(null);
                  setTargetId(target.id);
                  setNotice("");
                }
              }}
              site={site}
              zone={zone}
              time={time}
              locale={locale}
              sky={sky}
              target={target}
              setTime={(date) => {
                setLapse(false);
                setTime(date);
                if (track) setTrackAnchor(date.getTime());
                setNotice("");
              }}
              select={pick}
              changeSite={(value) => {
                setTargetId(target.id);
                setSite(value);
                setNotice("");
              }}
              exit={leave}
              camera={scene}
              lines={lines}
              toggleLines={() => setLines(!lines)}
              paused={pause}
              togglePause={() => {
                setLapse(false);
                setPause(!pause);
              }}
              night={night}
              heading={heading}
            />
            {notice && (
              <div className="sky-notice" role="status">
                {notice}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="orbital-shade" />
            <div className="veil" key={String(alpine)} aria-hidden="true"/>
            <div className="hero-body" key={eventKey(current)} inert={cinema}>
              <p className="atlas-kicker">
                <i/>
                {isNext ? t("home.nextPeak") : zh ? "流星雨预演" : "Shower preview"}
                <span>/</span>{currentCode}
              </p>
              <h1 className={current.names[locale].length > (zh ? 7 : 15) ? "long" : ""}>{current.names[locale]}</h1>
              <p className="hero-peak">
                <Glyph icon="calendar" size={17}/>{yearOf(current)} · {peakLabel(current, locale)} UTC
              </p>
              <div className="hero-facts">
                <div>
                  <span>{zh ? "理想流量" : "Ideal rate"}</span>
                  <b>{zhrText(current)} <small>ZHR</small></b>
                </div>
                <div>
                  <span>{zh ? "月面照明" : "Moonlight"}</span>
                  <b><Phase fraction={moon/100} waxing={MoonPhase(sampleInstant(current)) < 180}/>≈ {moon}%</b>
                </div>
                {countdown && <div>
                  <span>{zh ? "距极大" : "Time to peak"}</span>
                  <Countdown target={current.peakUTC}/>
                </div>}
              </div>
              <div className="atlas-actions">
                <button className="primary-sky" onClick={() => open()}>
                  <Glyph icon="telescope" size={21}/>{t("atlas.firstPerson")}
                </button>
                <button onClick={() => { setYear("2027"); jumpTo("annual"); }}>
                  <Glyph icon="calendar" size={18}/>2027 {t("atlas.calendar")}
                </button>
              </div>
              <div className="cover-notes">
                <button onClick={() => toRadiant(current)}>
                  <Glyph icon="path" size={18}/>{zh ? "预演辐射点轨迹" : "Trace radiant path"}
                </button>
                <SourceCredit year={yearOf(current)} page={current.sourcePage} compact/>
              </div>
            </div>
            <div className="hero-step" inert={cinema}>
              <button aria-label={t("atlas.previous")} onClick={() => step(-1)}><Glyph icon="before" size={16}/></button>
              <button aria-label={t("atlas.next")} onClick={() => step(1)}><Glyph icon="after" size={16}/></button>
              {chosen && chosen !== next && next ? (
                <button onClick={() => setChosen(null)}>{zh ? "回到下一场" : "Next peak"}</button>
              ) : (
                <button onClick={onPlan}>
                  {onLogin ? (zh ? "个人观测台" : "My observatory") : t("home.startObserving")}
                </button>
              )}
            </div>
            <div className="hero-tools" inert={cinema}>
              <span>{zh ? "拖动星空 · 场景为艺术模拟" : "Drag the sky · Illustrated scene"}</span>
              <button onClick={() => scene.current?.center()} aria-label={t("atlas.center")} title={t("atlas.center")}>
                <Glyph icon="focus"/>
              </button>
              <button onClick={() => setPause(!pause)} aria-label={buttonLabel} title={buttonLabel}>
                <Glyph icon={pause ? "play" : "pause"}/>
              </button>
              <button onClick={() => { coverHeight.current = top.current?.offsetHeight ?? 0; setCinema(true); }} aria-label={zh ? "纯享星空" : "Cinema view"} title={zh ? "纯享星空" : "Cinema view"}>
                <Glyph icon="frame" size={17}/>
              </button>
            </div>
            <span className="art-note">{zh ? "艺术模拟" : "Illustration"}</span>
            <div className="scene-switch" inert={cinema}>
              <button aria-pressed={alpine} onClick={() => setAlpine(true)}><Glyph icon="mountain" size={17}/>{zh ? "山野" : "Alpine"}</button>
              <button aria-pressed={!alpine} onClick={() => setAlpine(false)}><Glyph icon="orbit" size={17}/>{zh ? "轨道" : "Orbit"}</button>
            </div>
            {cinema && <button className="cinema-close" autoFocus aria-label={zh ? "退出纯享" : "Exit cinema"} onClick={() => setCinema(false)}>
              <Glyph icon="close"/>
            </button>}
          </>
        )}
      </section>
      <div className="atlas-body" inert={ground || cinema}>
        <div className="guide-intro">
          <div>
            <Glyph icon="arc" size={28}/>
            <div>
              <b>{zh ? "从一颗星，找到下一颗。" : "Let one star lead you to the next."}</b>
              <span>{zh ? "四条寻星路线，跟着星图辨认方向。" : "Learn to navigate with four guided star walks."}</span>
            </div>
          </div>
          <button onClick={() => jumpTo("phenomena")}><Glyph icon="book" size={17}/>{t("atlas.field")}</button>
        </div>
        <section className="atlas-section" id="annual">
          <p className="atlas-kicker">METEOR CALENDAR</p>
          <div className="section-heading">
            <h2>{t("atlas.calendar")}</h2>
            <div className="year-switch">
              {["2026", "2027"].map((y) => (
                <button key={y} aria-pressed={year === y} onClick={() => setYear(y)}>
                  {y}
                </button>
              ))}
            </div>
          </div>
          <p className="atlas-note">
            {t("atlas.zhrHint")} <SourceCredit year={year} />
          </p>
          <SeasonRail year={year} locale={locale} focus={current} onPick={event=>{
            const key = "event-" + eventKey(event);
            const el = document.getElementById(key) as HTMLDetailsElement | null;
            if (el) { el.open = true; el.querySelector("summary")?.focus({preventScroll:true}); scrollTo(el); }
          }}/>
          <div className="event-index">
            {editions
              .filter((s) => yearOf(s) === year)
              .map((event) => {
                const code = event.code ?? catalogue.find((s) => s.id === event.id)?.code;
                return (
                  <details key={eventKey(event)} id={"event-"+eventKey(event)}>
                    <summary>
                      <span className="stream-code">{code}</span>
                      <b>
                        {event.names[locale]}
                        {isActive(event, now) && <em>{t("home.activeNow")}</em>}
                      </b>
                      <time>{peakLabel(event, locale)} UTC</time>
                      <span className="stream-rate">
                        <i style={{ width: (event.zhr / 150) * 100 + "%" }} />
                        {zhrText(event)} ZHR
                      </span>
                      <Glyph icon="down" size={17} />
                    </summary>
                    <div className="stream-content">
                      <p>
                        {event.notes[locale]}
                        <br />
                        {event.activeStart} → {event.activeEnd} · {event.visibleFrom[locale]}
                      </p>
                      <div>
                        <button
                          onClick={() => {
                            setChosen(event);
                            setAlpine(false);
                            scrollTo(top.current);
                          }}
                        >
                          {t("atlas.preview")}
                        </button>
                        <button
                          onClick={() => toRadiant(event)}
                        >
                          {t("atlas.radiant")}
                        </button>
                        <button onClick={() => detail(event)}>
                          {t("home.action")}
                        </button>
                      </div>
                    </div>
                  </details>
                );
              })}
          </div>
        </section>
        <SkyGuide locale={locale} site={site} zone={zone} instant={guideTime} open={open} takeWalk={takeWalk} />
        <div className="sky-credits">
          <button className="back-sky" onClick={() => scrollTo(top.current)}><NocturneMark/>{zh ? "回到星空" : "Back to the sky"}</button>
          <a href="https://svs.gsfc.nasa.gov/4851/" target="_blank" rel="noreferrer">
            NASA / GSFC SVS · ESA/Gaia/DPAC
          </a>{" "}
          ·{" "}
          <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/" target="_blank" rel="noreferrer">
            NASA Black Marble
          </a>{" "}
          ·{" "}
          <a href="https://heasarc.gsfc.nasa.gov/W3Browse/star-catalog/bsc5p.html" target="_blank" rel="noreferrer">
            Yale BSC5 / HEASARC
          </a>{" "}
          · Astronomy Engine
        </div>
      </div>
    </div>
  );
}
