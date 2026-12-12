import tzLookup from "@photostructure/tz-lookup";
import { parseWallTime } from "./wallTime";

/** Resolve the observing site offline, including DST. No location is sent to a time-zone API. */
export function siteZone({ lat, lng }: { lat: number; lng: number }) {
  try {
    const timeZone = tzLookup(lat, lng);
    return new Intl.DateTimeFormat("en", { timeZone }).resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

/** Date carrier with the observing site's civil fields, never used as an instant. */
export function siteDate(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    hourCycle: "h23"
  }).formatToParts(instant);
  const field = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return new Date(field("year"), field("month") - 1, field("day"), field("hour"));
}

/** Anchor a search to the site's noon, regardless of the device's offset or DST. */
export function siteNoon(day: Date, timeZone: string) {
  const ymd = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((v) => String(v).padStart(2, "0")).join("-");
  return parseWallTime(ymd + "T12:00", timeZone) ?? new Date(ymd + "T12:00Z");
}
