import { useMemo } from "react";
import { Body, Observer, SearchLocalSolarEclipse, SearchMaxElongation, SearchMoonQuarter } from "astronomy-engine";
import { useTranslation } from "react-i18next";
import type { Locale } from "../lib/locale";
import { formatDateTime } from "../lib/astro";
import { wallTime } from "../lib/wallTime";
import type { ObservationLocation } from "../types";
import Glyph from "./Glyph";

export function SkyGuide({
  locale,
  site,
  zone,
  instant,
  takeWalk,
  open
}: {
  locale: Locale;
  site: ObservationLocation;
  zone: string;
  instant: Date;
  takeWalk: (id: string) => void;
  open: (id: string, date?: Date) => void;
}) {
  const { t } = useTranslation();
  const zh = locale === "zh";
  const [quarter, venus, eclipse] = useMemo(
    () =>
      [
        SearchMoonQuarter(instant),
        SearchMaxElongation(Body.Venus, instant),
        SearchLocalSolarEclipse(instant, new Observer(site.lat, site.lng, 0))
      ] as const,
    [instant, site]
  );
  const when = (date: Date) => wallTime(date, zone).slice(0, 4) + " · " + formatDateTime(date.toISOString(), locale, zone);
  const guide = [
    [
      "424",
      zh ? "用北斗找北极星" : "Find north",
      zh
        ? "从天璇指向天枢，再沿同一方向延伸约五倍。北极星离北方地平线的高度接近你的北纬度。"
        : "Follow Merak through Dubhe and extend that line about five times. Polaris stands roughly as high above north as your northern latitude."
    ],
    [
      "4730",
      zh ? "南十字座指向南方" : "Find south",
      zh
        ? "从十字架一经过十字架二，沿长轴再延伸约四个半轴长，接近天南极。垂直投向地平线即正南。"
        : "Trace Gacrux through Acrux, then continue about 4½ times that distance to the southern celestial pole. Drop straight down to find south."
    ],
    [
      "2491",
      zh ? "沿猎户腰带找天狼星" : "Orion to Sirius",
      zh
        ? "找三颗排成短直线的腰带星。从参宿三经参宿二指向参宿一，继续延伸到全天最亮的恒星天狼星。"
        : "Find Orion’s belt. Follow Mintaka through Alnilam and Alnitak to Sirius, the brightest star in the night sky."
    ],
    [
      "7001",
      zh ? "拼出夏季大三角" : "Summer Triangle",
      zh
        ? "先找明亮的织女星，再找牛郎星与天津四。三颗星分属三个星座，适合在暗空下练习辨认银河。"
        : "Join Vega, Altair and Deneb across three constellations. A dark site will reveal the Milky Way running through the triangle."
    ]
  ];
  return (
    <section className="atlas-section" id="phenomena">
      <p className="atlas-kicker">FIELD GUIDE</p>
      <h2>{t("atlas.field")}</h2>
      <p className="atlas-note">{zh ? "选一条路线，逐颗点亮真实星位。星图会在入夜预览前后 12 小时内寻找整条路线都在地平线以上的夜间时刻。" : "Pick a walk to follow the stars one by one. We look for a time within 12 hours of the night preview when all its stars are above the horizon in darkness."}</p>
      <div className="guide-grid">
        {guide.map(([id, title, body], i) => (
          <button key={id} onClick={() => takeWalk(id)} className="guide-item">
            <svg viewBox="0 0 160 65" aria-hidden="true">
              <polyline points={patterns[i]} stroke="#91bdf178" strokeWidth="1" fill="none" />
              {patterns[i].split(" ").map((pair, n) => (
                <circle
                  key={n}
                  cx={pair.split(",")[0]}
                  cy={pair.split(",")[1]}
                  r={n === 0 ? 3 : 1.7}
                  fill={n === 0 ? "#ffdfa6" : "#d9eaff"}
                />
              ))}
            </svg>
            <b>
              {title}
              <Glyph icon="focus" size={17}/>
            </b>
            <span>{body}</span>
          </button>
        ))}
      </div>
      <div className="section-heading">
        <h3>{zh ? "接下来的天象" : "Upcoming events"}</h3>
        <span>
          {site.name[locale]} · {zone}
        </span>
      </div>
      <div className="event-list">
        <button onClick={() => open("Moon", quarter.time.date)}>
          <Glyph icon="moon" />
          <span>
            <b>
              {
                (zh ? ["新月", "上弦月", "满月", "下弦月"] : ["New Moon", "First quarter", "Full Moon", "Last quarter"])[
                  quarter.quarter
                ]
              }
            </b>
            {zh
              ? "月相时刻并不等于月出。上、下弦月可沿明暗交界寻找环形山；新月适合观星。"
              : "Phase time is not moonrise. Look for craters along the terminator at quarter phases; new Moon favors dark skies."}
          </span>
          <time>{when(quarter.time.date)}</time>
          <Glyph icon="focus" size={17}/>
        </button>
        <button onClick={() => open("Venus", venus.time.date)}>
          <Glyph icon="star" />
          <span>
            <b>{zh ? "金星大距" : "Venus at greatest elongation"}</b>
            {venus.visibility === "morning"
              ? zh
                ? "在日出前找东方明亮的金星。"
                : "Look east for bright Venus before sunrise."
              : zh
                ? "日落后在西方低空寻找金星。"
                : "Look west for Venus just after sunset."}{" "}
            {zh
              ? "大距是角距离最大，并非最佳观测时刻。"
              : "Greatest angular separation is not necessarily the best local viewing time."}
          </span>
          <time>{when(venus.time.date)}</time>
          <Glyph icon="focus" size={17}/>
        </button>
        <a href="https://science.nasa.gov/moon/eclipses/" target="_blank" rel="noreferrer">
          <Glyph icon="orbit" />
          <span>
            <b>
              {zh ? "下一次本地日食" : "Next local solar eclipse"} · {t(`atlas.${eclipse.kind}`)}
            </b>
            {eclipse.peak.altitude > 0
              ? zh
                ? "本地食甚的估算时刻。"
                : "Estimated time of local maximum."
              : zh
                ? "食甚时太阳在地平线下，仅部分过程可能可见。"
                : "The maximum is below the horizon; only part may be visible."}{" "}
            {t("atlas.solar")}
          </span>
          <time>{when(eclipse.peak.time.date)}</time>
          <Glyph icon="focus" size={17}/>
        </a>
      </div>
      <p className="atlas-note">
        {zh
          ? "以上为本站按所选时刻与地点计算的星历，不含云层、地形与大气折射。"
          : "Site-computed ephemerides for the selected place and time, excluding clouds, terrain and atmospheric refraction."}{" "}
        <a target="_blank" rel="noreferrer" href="https://science.nasa.gov/skywatching/">
          NASA Skywatching ↗
        </a>
      </p>
    </section>
  );
}

// Editorial wayfinding diagrams, not chart coordinates.
const patterns = [
  "23,13 42,16 62,27 85,24 97,49 125,43 124,20 85,24",
  "76,7 87,53 81,32 54,39 108,26",
  "28,43 71,27 82,24 94,21",
  "39,13 70,54 118,22 39,13"
];
