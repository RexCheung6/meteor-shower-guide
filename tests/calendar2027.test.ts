import { describe, expect, it } from "vitest";
import { buildICS } from "../src/lib/calendar";
import {
  catalogue,
  editions,
  eventKey,
  isActive,
  nextShower,
  observingTarget,
  peakLabel,
  resolveShower,
  sampleInstant,
  yearOf,
  zhrText
} from "../src/lib/showers";

const event = (id: string) => catalogue.find((s) => s.id === id)!;
const calendar = (id: string) =>
  buildICS({ shower: event(id), title: "流星雨极大时刻", description: "Global peak forecast; not a local window." });

describe("2027 IMO catalogue", () => {
  it("preserves stable identity and source precision", () => {
    expect(catalogue).toHaveLength(10);
    expect(new Set(editions.map(eventKey)).size).toBe(20);
    expect(catalogue.map((s) => s.id).sort()).toEqual(
      editions
        .filter((s) => yearOf(s) === "2026")
        .map((s) => s.id)
        .sort()
    );
    expect(catalogue.map((s) => [s.code, s.peakUTC, zhrText(s)])).toEqual([
      ["QUA", "2027-01-04T03:25:00Z", "80+"],
      ["LYR", "2027-04-23T01:40:00Z", "18"],
      ["ETA", "2027-05-06T09:00:00Z", "50"],
      ["CAP", "2027-07-31", "5"],
      ["SDA", "2027-07-31", "25"],
      ["PER", "2027-08-13T08:00:00Z", "110+"],
      ["ORI", "2027-10-22", "20"],
      ["LEO", "2027-11-18T06:00:00Z", "15+"],
      ["GEM", "2027-12-14T20:00:00Z", "150"],
      ["URS", "2027-12-23T04:00:00Z", "10"]
    ]);
    for (const s of catalogue) {
      expect(s.activeStart <= s.peakUTC.slice(0, 10)).toBe(true);
      expect(s.activeEnd >= s.peakUTC.slice(0, 10)).toBe(true);
      expect(s.notes.zh + s.notes.en).not.toMatch(/2026/);
      expect(s.sourcePage).toBeGreaterThan(0);
    }
  });
  it("retains December peaks and the active tail across the new year", () => {
    const before = Date.parse("2026-12-14T13:59:59Z"),
      rollover = Date.parse("2026-12-22T22:00:00Z");
    expect(eventKey(nextShower(before)!)).toBe("geminids:2026");
    expect(eventKey(nextShower(rollover - 1)!)).toBe("ursids:2026");
    expect(eventKey(nextShower(rollover)!)).toBe("quadrantids:2027");
    expect(eventKey(observingTarget(rollover))).toBe("ursids:2026");
    expect(resolveShower("ursids", null, rollover)?.peakUTC).toBe("2026-12-22T22:00:00Z");
    expect(resolveShower("ursids", "2027", rollover)).toBe(event("ursids"));
    const qua = event("quadrantids");
    expect(isActive(qua, Date.parse("2026-12-27T23:59:59Z"))).toBe(false);
    expect(isActive(qua, Date.parse("2026-12-28T00:00:00Z"))).toBe(true);
    expect(peakLabel(qua, "zh", "Asia/Shanghai")).toContain("11:25");
    expect(nextShower(Date.parse("2027-12-27"))).toBeUndefined();
  });
  it("keeps date-only peaks on the UTC date without inventing a time", () => {
    for (const id of ["s-delta-aquariids", "alpha-capricornids", "orionids"]) {
      const shower = event(id);
      expect(peakLabel(shower, "en", "America/Los_Angeles")).not.toMatch(/\d\d:\d\d/);
      expect(peakLabel(shower, "zh", "Asia/Tokyo")).toContain("仅日期");
      expect(calendar(id)).toContain("DTSTART;VALUE=DATE");
      expect(calendar(id)).not.toContain("DTSTART:");
    }
    expect(calendar("alpha-capricornids")).toContain("DTEND;VALUE=DATE:20270801");
    expect(nextShower(Date.parse("2027-07-31T23:59:59Z"))?.precision).toBe("date");
  });
  it("uses the actual range, preserves approximate labels and does not add fictitious two-hour durations", () => {
    expect(sampleInstant(event("perseids")).toISOString()).toBe("2027-08-13T09:00:00.000Z");
    expect(nextShower(Date.parse("2027-08-13T09:30:00Z"))).toBe(event("perseids"));
    expect(peakLabel(event("geminids"), "en")).toContain("≈");
    expect(calendar("perseids")).toContain("DTSTART:20270813T080000Z\r\nDTEND:20270813T100000Z");
    expect(calendar("quadrantids")).toContain("DTSTART:20270104T032500Z");
    expect(calendar("quadrantids")).not.toContain("DTEND");
    const text = buildICS({ shower: event("geminids"), title: "全球极大".repeat(20), description: "a,b;c\nd" });
    expect(text.split("\r\n").every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
    expect(text).toContain("DESCRIPTION:a\\,b\\;c\\nd");
  });
});
