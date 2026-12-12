import {
  Body,
  Equator,
  HorizonFromVector,
  Illumination,
  InverseRotation,
  MakeTime,
  Observer,
  Rotation_EQJ_HOR,
  RotateVector,
  SearchAltitude,
  Spherical,
  VectorFromSphere
} from "astronomy-engine";
import stars from "../data/bright-stars.json";
import { starNames } from "../data/starNames";
import type { Locale } from "./locale";

export const RAD = Math.PI / 180;
export const normalize = (angle: number) => ((angle % 360) + 360) % 360;
export function direction(az: number, locale: Locale) {
  const compass =
    locale === "zh"
      ? ["北", "东北", "东", "东南", "南", "西南", "西", "西北"]
      : ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return compass[Math.round(normalize(az) / 45) % 8];
}

export interface Target {
  id: string;
  name: string;
  alias: string;
  az: number;
  alt: number;
  mag: number;
  color: number;
  kind: "star" | "planet" | "moon" | "radiant";
  named: boolean;
  phase?: number;
}

const bodies = [
  [Body.Moon, "月球"],
  [Body.Mercury, "水星"],
  [Body.Venus, "金星"],
  [Body.Mars, "火星"],
  [Body.Jupiter, "木星"],
  [Body.Saturn, "土星"]
] as const;
export type Site = { lat: number; lng: number };
export type Sky = ReturnType<typeof calculateSky>;

export function calculateSky(date: Date, site: Site, locale: Locale, radiant?: { ra: number; dec: number; name: string }) {
  const observer = new Observer(site.lat, site.lng, 0);
  const time = MakeTime(date);
  const toHorizontal = Rotation_EQJ_HOR(time, observer);
  // Use geometric (unrefracted) altitude throughout, including the texture.
  const topocentric = (body: Body) =>
    HorizonFromVector(RotateVector(toHorizontal, Equator(body, time, observer, false, true).vec), "");
  const fixed = (ra: number, dec: number) =>
    HorizonFromVector(RotateVector(toHorizontal, VectorFromSphere(new Spherical(dec, ra, 1), time)), "");
  const sun = topocentric(Body.Sun);
  const targets: Target[] = bodies.map(([body, zh]) => {
    const position = topocentric(body);
    const light = Illumination(body, time);
    return {
      id: body,
      name: locale === "zh" ? zh : body,
      alias: zh + " " + body,
      mag: light.mag,
      color: body === Body.Mars ? 1.6 : 0.32,
      kind: body === Body.Moon ? "moon" : "planet",
      named: true,
      az: position.lon,
      alt: position.lat,
      phase: light.phase_fraction
    };
  });
  if (radiant) {
    const p = fixed(radiant.ra, radiant.dec);
    targets.push({
      id: "radiant",
      name: radiant.name,
      alias: "辐射点 radiant",
      mag: 0,
      color: 0,
      kind: "radiant",
      named: true,
      az: p.lon,
      alt: p.lat
    });
  }
  // HR, J2000 RA/Dec in degrees, visual magnitude, B−V. Fixed catalogue
  // directions: precession/nutation included by EQJ→HOR; no proper-motion model.
  for (const [hr, ra, dec, mag, color] of stars) {
    const p = fixed(ra, dec);
    const names = starNames[hr];
    targets.push({
      id: String(hr),
      name: names?.[locale === "zh" ? 0 : 1] ?? `HR ${hr}`,
      alias: `HR ${hr} HR${hr} ${names?.join(" ") ?? ""}`,
      az: p.lon,
      alt: p.lat,
      mag,
      color,
      kind: "star",
      named: !!names
    });
  }
  return { targets, sunAlt: sun.lat, sunAz: sun.lon, toEquatorial: InverseRotation(toHorizontal).rot.flat() };
}

export function nightPreview(start: Date, site: Site) {
  const obs = new Observer(site.lat, site.lng, 0);
  const dusk = SearchAltitude(Body.Sun, obs, -1, start, 1, -12);
  return dusk ? new Date(dusk.date.getTime() + 3_600_000) : null;
}

export function defaultTarget(sky: Sky, lat: number) {
  const pole = sky.targets.find((t) => t.id === (lat >= 0 ? "424" : "4730") && t.alt > 12);
  return (
    pole ??
    sky.targets.find((t) => t.kind === "star" && t.named && t.alt > 15 && t.alt < 65) ??
    sky.targets.find((t) => t.alt > 0)!
  );
}

export function skyStatus(target: Target, sunAlt: number) {
  if (target.alt < 0) return "below";
  if (sunAlt > -0.833) return "day";
  if (sunAlt > -12) return "twilight";
  if (target.alt < 10) return "low";
  return "above";
}
