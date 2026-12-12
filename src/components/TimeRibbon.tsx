import { useId } from "react";
import type { Locale } from "../lib/locale";
import { quarterHour, windowSteps, type Track } from "../lib/track";
import { wallTime } from "../lib/wallTime";
import Glyph from "./Glyph";

interface Props {
  model: Track;
  locale: Locale;
  zone: string;
  time: Date;
  setTime: (date: Date) => void;
  close: () => void;
}

/** One slider drives the plotted track, target label, camera and terminator together. */
export function TimeRibbon({ model, locale, zone, time, setTime, close }: Props) {
  const uid = useId();
  const zh = locale === "zh";
  const { points, high } = model;
  const cursor = Math.max(0, Math.min(96, Math.round((time.getTime() - points[0].stamp) / quarterHour)));
  const x = (i: number) => 100 * i / windowSteps;
  const y = (alt: number) => 15 - (alt / 90) * 13;
  const clock = (ms: number) => wallTime(new Date(ms), zone).slice(11);
  const stamp = (ms: number) => wallTime(new Date(ms), zone).slice(5).replace("T"," ");
  const line = points.map((p, i) => x(i) + "," + y(p.alt)).join(" ");
  return <section className="time-ribbon" aria-label={zh ? "天体高度曲线" : "Altitude plot"}>
    <div className="ribbon-head">
      <b>{zh ? "星轨预演 · 24 小时" : "Sky path · 24 hours"}</b>
      <button onClick={close} aria-label={zh ? "收起星轨" : "Close path"}><Glyph icon="close" size={16}/></button>
    </div>
    <div className="ribbon-plot">
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={uid} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#fbd7a0" stopOpacity=".35" /><stop offset=".95" stopColor="#fbd7a0" stopOpacity=".04"/>
          </linearGradient>
          <clipPath id={uid+"night"}><rect width="100" height="15"/></clipPath>
        </defs>
        {points.slice(0,-1).map((p,i) => <rect key={i} x={x(i)} y="0" width={100/windowSteps+.1} height="30"
          fill={p.sun <= -12 ? "#111c35" : p.sun < 0 ? "#2a3856" : "#394863"}/>)}
        <polyline points={line} fill="none" vectorEffect="non-scaling-stroke" stroke="#a4b8da" strokeWidth={1.3} strokeDasharray="2 3"/>
        <g clipPath={"url(#"+uid+"night)"}>
          <polygon points={"0,15 "+line+" 100,15"} fill={"url(#"+uid+")"}/>
          <polyline points={line} fill="none" vectorEffect="non-scaling-stroke" stroke="#ffdb9c" strokeWidth="2"/>
        </g>
        <path d="M0 15H100" stroke="#e4edf983" vectorEffect="non-scaling-stroke"/>
        <path d={"M"+x(cursor)+" 0V30"} stroke="#fff9e6" vectorEffect="non-scaling-stroke"/>
      </svg>
      <span className="plot-datum" style={{ left:x(cursor)+"%",top:y(points[cursor].alt)*100/30+"%" }} />
      <input aria-label={zh ? "拖动预演时刻" : "Scrub simulation time"}
        aria-valuetext={stamp(points[cursor].stamp)} type="range" min="0" max={windowSteps} step="1" value={cursor}
        onChange={(e) => setTime(new Date(points[Number(e.target.value)].stamp))}/>
    </div>
    <div className="ribbon-times">
      <time>{clock(points[0].stamp)}</time><time>{stamp(points[cursor].stamp)}</time><time>{clock(points[windowSteps].stamp)}</time>
    </div>
    <div className="ribbon-footer">
      <span>{zh ? "深色为夜，横线为地平线" : "Dark = night · line = horizon"}</span>
      {high
        ? <button onClick={() => setTime(new Date(high.stamp))}>{zh ? "夜间最高" : "Night high"} {clock(high.stamp)}</button>
        : <span>{zh ? "夜间无地平线上采样" : "No night sample above horizon"}</span>}
    </div>
  </section>;
}
