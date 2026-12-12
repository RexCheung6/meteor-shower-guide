import { MoonPhase } from "astronomy-engine";
import { useMemo } from "react";
import type { Shower } from "../types";
import { moonIlluminatedFraction } from "../lib/astro";
import type { Locale } from "../lib/locale";
import { catalogue, editions, eventKey, sampleInstant, yearOf, zhrText } from "../lib/showers";

export function NocturneMark() {
  return <svg className="nocturne-mark" width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1.3">
      <path d="M28 6a18.5 18.5 0 1 0 14 15"/>
      <path d="M12 35C18 26 28 18 41 13M7 33C17 20 30 12 43 9" strokeLinecap="round"/>
      <circle cx="28" cy="34" r="1.1"/>
    </g>
    <path d="M36 0c.9 7 1.2 7.3 8 8-6.8 1.1-7.1 1.4-8 8-1-6.6-1.3-6.9-8-8 6.7-.7 7-1 8-8ZM15 26c.6 5 .9 5.5 6 6-4.9.7-5.2 1-6 6-.6-5-1.1-5.3-6-6 4.9-.5 5.4-1 6-6Z" fill="currentColor"/>
  </svg>;
}

/** Diagram of illuminated area, not sky orientation. Screen-right is waxing. */
export function Phase({fraction,waxing}: {fraction: number; waxing: boolean}) {
  const x = Math.abs(1-2*fraction)*9;
  const path = "M10 1 A9 9 0 0 1 10 19 A"+x+" 9 0 0 "+(fraction>.5?1:0)+" 10 1";
  return <svg viewBox="0 0 20 20" width="19" height="19" aria-hidden="true" className="phase">
    <circle cx="10" cy="10" r="9" fill="#29364e" stroke="#b9b4aa" strokeWidth=".6"/>
    <path d={path} fill="currentColor" transform={waxing?"":"translate(20 0) scale(-1 1)"}/>
  </svg>;
}

export function SeasonRail({year,locale,focus,onPick}: {
  year:string; locale:Locale; focus:Shower; onPick:(shower:Shower)=>void;
}) {
  const zh=locale==="zh";
  const data=useMemo(()=>editions.filter(e=>yearOf(e)===year).map(event=>{
    const date=sampleInstant(event);
    return {event,code:event.code ?? catalogue.find(e=>e.id===event.id)?.code,
      fraction:moonIlluminatedFraction(date),waxing:MoonPhase(date)<180};
  }),[year]);
  return <div className="season-rail">
    <div className="rail-legend">
      <b>{zh?"极大期的月光与流量":"Moonlight and peak rates"}</b>
      <span>{zh?"月面照亮比例估算 · 柱高为 ZHR":"Estimated illumination · bar height = ZHR"}</span>
    </div>
    <div className="rail-series">
      {data.map(({event,code,fraction,waxing})=>{
        const description = event.names[locale]+" · "+Math.round(fraction*100)+"% · "+zhrText(event)+" ZHR";
        return <button key={eventKey(event)} title={description} aria-label={description}
          data-highlight={focus === event} onClick={()=>onPick(event)}>
          <Phase fraction={fraction} waxing={waxing}/>
          <span>{Math.round(fraction*100)}%</span>
          <i style={{height:Math.max(3,event.zhr/150*75)+"px"}}/>
          <b>{code}</b>
        </button>;
      })}
    </div>
  </div>;
}
