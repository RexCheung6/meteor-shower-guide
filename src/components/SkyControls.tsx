import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { CITIES } from "../data/cities";
import type { ObservationLocation } from "../types";
import { direction, normalize, skyStatus, type Sky, type Target } from "../lib/sky";
import { parseWallTime, wallTime } from "../lib/wallTime";
import type { Locale } from "../lib/locale";
import type { Camera } from "./StarfieldCanvas";
import type { Track } from "../lib/track";
import { TimeRibbon } from "./TimeRibbon";
import Glyph from "./Glyph";

interface Controls {
  site: ObservationLocation;
  zone: string;
  time: Date;
  locale: Locale;
  sky: Sky;
  target: Target;
  setTime: (date: Date) => void;
  select: (id: string) => void;
  changeSite: (loc: ObservationLocation) => void;
  exit: () => void;
  camera: RefObject<Camera | null>;
  toggleLines: () => void;
  lines: boolean;
  lapse: boolean;
  setLapse: (v: boolean) => void;
  paused: boolean;
  togglePause: () => void;
  night: () => void;
  heading: { az: number; alt: number };
  track?: Track;
  walk?: string[];
  closeWalk: () => void;
  toggleTrack: () => void;
  scrub: (time: Date) => void;
}

export default function SkyControls(props: Controls) {
  const { site, zone, time, locale, sky, target, camera, heading, setTime, select, exit } = props;
  const zh = locale === "zh";
  const { t } = useTranslation();
  const [dialog, setDialog] = useState<"place" | "search" | "time" | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);
  const request = useRef(0);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !modal.current?.open) exit();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      mounted.current = false;
      document.body.style.overflow = original;
      window.removeEventListener("keydown", onKey);
    };
  }, [exit]);
  useEffect(() => {
    setError("");
    setQuery("");
    setLocating(false);
    request.current++;
    if (dialog) props.setLapse(false);
    if (dialog) modal.current?.showModal();
    else modal.current?.close();
  }, [dialog]);
  const pick = (id: string) => {
    if (id === target.id) camera.current?.center();
    select(id);
    setDialog(null);
  };
  const chooseSite = (value: ObservationLocation) => {
    props.changeSite(value);
    setDialog(null);
  };
  const here = () => {
    const token = ++request.current;
    const fail = () => {
      if (token === request.current && mounted.current) {
        setLocating(false);
        setError(t("home.locationFailed"));
      }
    };
    if (!navigator.geolocation) {
      fail();
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        if (token === request.current && mounted.current)
          chooseSite({
            lat: p.coords.latitude,
            lng: p.coords.longitude,
            name: { zh: "我的位置", en: "My location" },
            bortleClass: 8
          });
      },
      fail,
      { timeout: 9000 }
    );
  };
  const q = query.trim().toLocaleLowerCase();
  const results = useMemo(
    () =>
      sky.targets
        .filter((o) => (q ? o.alias.toLowerCase().includes(q) : o.named))
        .sort((a, b) => Number(b.alt >= 0) - Number(a.alt >= 0))
        .slice(0, 60),
    [q, sky]
  );
  const cities = CITIES.filter((c) =>
    (c.names.zh + " " + c.names.en + " " + c.region.zh + " " + c.region.en).toLowerCase().includes(q)
  );
  const diff = normalize(target.az - heading.az + 180) - 180;
  const tilt = target.alt - heading.alt;
  const shift = (amount: number) => setTime(new Date(time.getTime() + amount * 3_600_000));
  const label = (n: number) => Number(n.toFixed(1)) + "°";
  const date = wallTime(time, zone);
  const route = props.walk?.map(id=>sky.targets.find(t=>t.id===id)!);
  const joint = !!route && route.every(o=>o.alt>0) && sky.sunAlt <= -12;
  const chartTitle = zh ? "星轨预演" : "Sky path";
  const relative =
    target.alt < 0
      ? ""
      : Math.abs(diff) < 3 && Math.abs(tilt) < 3
        ? zh
          ? "已对准"
          : "Centered"
        : `${Math.abs(diff) >= 3 ? (diff > 0 ? "→ " : "← ") + label(Math.abs(diff)) : ""} ${Math.abs(tilt) >= 3 ? (tilt > 0 ? "↑ " : "↓ ") + label(Math.abs(tilt)) : ""}`;
  const describe = (obj: Target) =>
    `${direction(obj.az, locale)} ${label(obj.az)} · ${zh ? "仰角" : "Alt"} ${label(obj.alt)}`;
  return (
    <>
      <div className="sky-toolbar">
        <button onClick={exit} aria-label={t("atlas.exit")}>
          <Glyph icon="before" />
          <span>{zh ? "返回" : "Back"}</span>
        </button>
        <button onClick={() => setDialog("place")}>
          <Glyph icon="pin" />
          <span>{site.name[locale]}</span>
        </button>
        <button onClick={() => setDialog("time")}>
          <Glyph icon="clock" />
          <time>{date.slice(5).replace("T", " ")}</time>
        </button>
        <button onClick={() => setDialog("search")} aria-label={t("atlas.search")}>
          <Glyph icon="search" />
          <span>{t("atlas.search")}</span>
        </button>
      </div>
      <div className="heading-display">
        <small>
          {zh ? "模拟视角" : "SIMULATED VIEW"} · {zone} · {date.slice(0, 4)}
          {props.lapse ? " · 600×" : ""}
        </small>
        <b>
          {direction(heading.az, locale)} {Math.round(heading.az) % 360}° <span> / </span> {Math.round(heading.alt)}°
        </b>
      </div>
      <div className="camera-buttons">
        <button aria-label={zh ? "放大" : "Zoom in"} onClick={() => camera.current?.zoom(1.28)}>
          <Glyph icon="plus" />
        </button>
        <button aria-label={zh ? "缩小" : "Zoom out"} onClick={() => camera.current?.zoom(1 / 1.28)}>
          <Glyph icon="minus" />
        </button>
        <button
          aria-label={zh ? "星座连线和名称" : "Lines and labels"}
          aria-pressed={props.lines}
          onClick={props.toggleLines}
        >
          <Glyph icon="arc" />
        </button>
        <button
          onClick={props.toggleTrack}
          aria-label={chartTitle}
          title={chartTitle}
          aria-pressed={!!props.track}
        >
          <Glyph icon="path" />
        </button>
        <button
          onClick={() => props.setLapse(!props.lapse)}
          aria-label={zh ? "时间流逝 · 600 倍速" : "Time lapse · 600×"}
          title={zh ? "时间流逝 · 600 倍速" : "Time lapse · 600×"}
          aria-pressed={props.lapse}
        >
          <Glyph icon="lapse" />
        </button>
        <button aria-label={props.paused ? t("atlas.animate") : t("atlas.pause")} onClick={props.togglePause}>
          <Glyph icon={props.paused ? "play" : "pause"} />
        </button>
      </div>
      <div className="sky-hud" data-tracking={props.lapse} data-mode={props.track ? "track" : route ? "walk" : "normal"}>
        {route && <div className="walk-strip">
          <div className="ribbon-head">
            <b>{zh ? "循星而行" : "Star walk"}</b>
            <button onClick={props.closeWalk} aria-label={zh ? "结束导览" : "End walk"}><Glyph icon="close" size={16}/></button>
          </div>
          <div className="walk-points">
            {route.map(o=><button key={o.id} title={describe(o)} onClick={()=>pick(o.id)}
              aria-pressed={o.id===target.id}>
              <Glyph icon="star" size={15}/>{o.name}
            </button>)}
          </div>
          <p>{joint
            ? zh ? "沿金色路径逐颗点选，认出这组星。" : "Follow the gold path. Select each star in turn."
            : zh ? "此刻整组星未同时处于夜空中，可换时间或地点。" : "Not all stars are up in darkness. Try another time or location."}</p>
        </div>}
        <div className="hud-head">
          <span>
            {t(`atlas.${target.kind}`)}{" "}
            {target.kind === "moon"
              ? `· ${Math.round((target.phase ?? 0) * 100)}%`
              : target.kind === "star"
                ? `· HR ${target.id}`
                : ""}
          </span>
          <span>{relative}</span>
        </div>
        <h2 key={target.id}>
          <button onClick={() => setDialog("search")}>
            {target.kind === "radiant" ? target.name.split(" · ")[0] : target.name}
            <Glyph icon="down" />
          </button>
          <button aria-label={t("atlas.center")} onClick={() => camera.current?.center()}>
            <Glyph icon="focus" />
          </button>
        </h2>
        <b>{describe(target)}</b>
        <p aria-live="polite">{t(`atlas.${skyStatus(target, sky.sunAlt)}`)}</p>
        {props.track && <TimeRibbon model={props.track} zone={zone} time={time} locale={locale} setTime={props.scrub} close={props.toggleTrack}/>}
        <div className="hud-actions">
          <button onClick={() => shift(-1)}>−1h</button>
          <button onClick={() => setTime(new Date())}>{zh ? "现在" : "Now"}</button>
          <button onClick={props.night}>{zh ? "入夜" : "Night"}</button>
          <button onClick={() => shift(1)}>+1h</button>
        </div>
        {!props.track && !route ? <button className="open-ribbon" onClick={props.toggleTrack}>
          <Glyph icon="path" size={17}/>{zh ? "查看 24 小时星轨" : "Trace 24-hour path"}
        </button> : null}
        <small>
          {props.track
            ? zh ? "每 15 分钟采样，夜间指太阳仰角 ≤ −12°。不计云层和地形。" : "15 min samples. Night: Sun ≤ −12°. Clouds and terrain excluded."
            : zh ? "拖动转向，轻点亮星锁定。方位从真北顺时针计。" : "Drag to turn, tap a bright star. Azimuth runs clockwise from true north."}
        </small>
      </div>
      <dialog ref={modal} className="atlas-dialog" onClose={() => setDialog(null)}>
        <div className="modal-head">
          <h2>
            {dialog === "place"
              ? t("home.locationTitle")
              : dialog === "time"
                ? zh
                  ? "模拟时间"
                  : "Simulation time"
                : t("atlas.search")}
          </h2>
          <button aria-label={zh ? "关闭" : "Close"} onClick={() => setDialog(null)}>
            <Glyph icon="close" />
          </button>
        </div>
        {dialog === "place" && (
          <>
            <p>
              {zh ? "只用于本次星图计算，坐标不会上传。" : "Coordinates are used only for this chart and are not uploaded."}
            </p>
            <form
              className="coords"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget),
                  lat = Number(form.get("latitude")),
                  lng = Number(form.get("longitude"));
                if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || !Number.isFinite(lat + lng)) return;
                chooseSite({ lat, lng, bortleClass: 5, name: { zh: "自定地点", en: "Custom site" } });
              }}
            >
              <label>
                {zh ? "纬度" : "Latitude"}
                <input name="latitude" type="number" min="-90" max="90" step="any" required defaultValue={site.lat} />
              </label>
              <label>
                {zh ? "经度" : "Longitude"}
                <input name="longitude" type="number" min="-180" max="180" step="any" required defaultValue={site.lng} />
              </label>
              <button>{zh ? "应用" : "Set"}</button>
            </form>
            <button type="button" disabled={locating} onClick={here}>
              {locating ? t("home.locationLocating") : t("home.locationUseCurrent")}
            </button>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search"
              placeholder={zh ? "搜索全球城市" : "Search cities"}
            />
            <div className="atlas-results">
              {!cities.length && t("home.locationNoMatch")}
              {cities.map((city) => (
                <button key={city.id} onClick={() => chooseSite({ ...city, name: city.names })}>
                  {city.names[locale]}
                  <small>{city.region[locale]}</small>
                </button>
              ))}
            </div>
          </>
        )}
        {dialog === "search" && (
          <>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search"
              placeholder={zh ? "天狼星、木星、HR 424…" : "Sirius, Jupiter, HR 424…"}
            />
            <p>
              {zh
                ? "优先列出地平线以上的目标。星图为几何位置模拟，不是天气或肉眼可见性预报。"
                : "Above-horizon targets appear first. Geometric simulation, not a weather or visibility forecast."}
            </p>
            <div className="atlas-results">
              {!results.length && (zh ? "没有匹配的天体" : "No matching objects")}
              {results.map((o) => (
                <button key={o.id} onClick={() => pick(o.id)}>
                  {o.name}
                  <small>{describe(o)}</small>
                </button>
              ))}
            </div>
          </>
        )}
        {dialog === "time" && (
          <>
            <p>
              {zone} · {zh ? "所选地点的当地时间" : "Observer’s local time"}
            </p>
            <form
              className="local-time"
              onSubmit={(e) => {
                e.preventDefault();
                const v = String(new FormData(e.currentTarget).get("time")),
                  instant = parseWallTime(v, zone);
                if (!instant) {
                  setError(
                    zh
                      ? "此当地时间不存在，请检查夏令时。"
                      : "This local time does not exist. Check the daylight saving transition."
                  );
                  return;
                }
                setTime(instant);
                setDialog(null);
              }}
            >
              <input
                aria-label={zone}
                required
                name="time"
                type="datetime-local"
                min="1900-01-01T00:00"
                max="2099-12-31T23:59"
                defaultValue={date}
              />
              <button>{zh ? "跳转至此时" : "Go to time"}</button>
            </form>
            <p>
              {zh
                ? "这是固定时刻的模拟。切换地点时，保持同一世界时刻。"
                : "This is a snapshot. Changing location preserves the same instant worldwide."}
            </p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </dialog>
    </>
  );
}
