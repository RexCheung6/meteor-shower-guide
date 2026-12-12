import archive from "../data/showers.json";
import { events2027 } from "../data/showers-2027";
import type { Shower } from "../types";
import type { Locale } from "./locale";

export const DAY = 86_400_000;
export const catalogue: Shower[] = events2027.map((event) => {
  const identity = archive.find((item) => item.id === event.id);
  if (!identity) throw new Error(`Unknown shower: ${event.id}`);
  return { names: identity.names, parent: identity.parent, visibleFrom: identity.visibleFrom, ...event };
});
export const editions: Shower[] = [...archive, ...catalogue].sort((a, b) => a.peakUTC.localeCompare(b.peakUTC));
export const yearOf = (s: Shower) => s.peakUTC.slice(0, 4);
export const eventKey = (s: Shower) => `${s.id}:${yearOf(s)}`;
export const detailPath = (s: Shower, locale: Locale) => `/${locale}/showers/${s.id}?year=${yearOf(s)}`;
export const zhrText = (s: Shower) => `${s.zhr}${s.zhrPlus ? "+" : ""}`;
export const isActive = (s: Shower, now: number) => now >= Date.parse(s.activeStart) && now < Date.parse(s.activeEnd) + DAY;

// Civil dates stay dates. The day boundary and midpoint below serve only
// sorting, visibility estimates and the map, never user-facing peak times.
export const peakEnd = (s: Shower) =>
  s.precision === "date" ? Date.parse(s.peakUTC) + DAY : Date.parse(s.peakEndUTC ?? s.peakUTC);
export const sampleInstant = (s: Shower) => new Date((Date.parse(s.peakUTC) + peakEnd(s)) / 2);
export const nextShower = (now: number) => editions.find((event) => peakEnd(event) > now);
export function observingTarget(now: number) {
  const active = editions.filter((s) => isActive(s, now));
  return active.find((s) => peakEnd(s) > now) ?? active.at(-1) ?? nextShower(now) ?? catalogue[catalogue.length - 1];
}

// Bare legacy links / favourites refer to a shower, not a particular year.
// Retain the current edition until its active period (including the tail) ends.
export function resolveShower(id: string | null | undefined, year?: string | null, now = Date.now()) {
  const matching = editions.filter((s) => s.id === id);
  return (
    matching.find((s) => yearOf(s) === year) ?? matching.find((s) => now < Date.parse(s.activeEnd) + DAY) ?? matching.at(-1)
  );
}

export function peakLabel(shower: Shower, locale: Locale, zone = "UTC") {
  const lang = locale === "zh" ? "zh-CN" : "en-GB";
  if (shower.precision === "date") {
    const day = new Intl.DateTimeFormat(lang, { month: "short", day: "numeric", timeZone: "UTC" }).format(
      new Date(shower.peakUTC)
    );
    return `${day} · ${locale === "zh" ? "仅日期" : "date only"}`;
  }
  const formatter = new Intl.DateTimeFormat(lang, {
    timeZone: zone,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });
  const start = new Date(shower.peakUTC);
  if (shower.peakEndUTC) return formatter.formatRange(start, new Date(shower.peakEndUTC));
  return (shower.precision === "approximate" ? "≈ " : "") + formatter.format(start);
}
