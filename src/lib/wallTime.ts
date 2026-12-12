/** Observatory civil time for the UI. Never let the host browser parse a remote local time. */
export function wallTime(date: Date, zone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/** Reject skipped DST times instead of silently simulating a different hour. */
export function parseWallTime(value: string, zone: string) {
  const requested = Date.parse(value + ":00Z");
  if (!Number.isFinite(requested)) return null;
  let guess = requested;
  for (let i = 0; i < 3; i++) {
    const actual = wallTime(new Date(guess), zone);
    if (actual === value) return new Date(guess);
    guess += requested - Date.parse(actual + ":00Z");
  }
  return null;
}
