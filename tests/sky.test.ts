import { describe, expect, it } from "vitest";
import { Body, Equator, Horizon, Observer } from "astronomy-engine";
import { catalogue } from "../src/lib/showers";
import { bestObservingWindow, nightTwilight } from "../src/lib/astro";
import { project } from "../src/lib/orbit";
import { calculateSky, defaultTarget, direction, RAD, skyStatus } from "../src/lib/sky";
import { siteZone } from "../src/lib/zone";
import { parseWallTime, wallTime } from "../src/lib/wallTime";
import { asterisms, starNames } from "../src/data/starNames";

const beijing = { lat: 39.9042, lng: 116.4074 },
  sydney = { lat: -33.8688, lng: 151.2093 };
const night = new Date("2027-01-04T14:00:00Z");
const sky = calculateSky(night, beijing, "en");
const at = (s: typeof sky, id: string) => s.targets.find((t) => t.id === id)!;

describe("topocentric sky", () => {
  it("maps named HR stars and every wireframe to a real catalogue entry", () => {
    const stars = sky.targets.filter((t) => t.kind === "star");
    expect(stars).toHaveLength(1630);
    expect(new Set(stars.map((t) => t.id)).size).toBe(stars.length);
    for (const hr of [...asterisms.flat(), ...Object.keys(starNames)]) expect(at(sky, String(hr))?.named).toBe(true);
    expect(at(sky, "2491").name).toBe("Sirius");
    expect(direction(358, "zh")).toBe("北");
    expect(direction(90, "en")).toBe("E");
  });
  it("moves the pole and the Southern Cross correctly across the equator", () => {
    const south = calculateSky(night, sydney, "zh");
    expect(at(sky, "424").alt).toBeCloseTo(40, 0);
    expect(defaultTarget(sky, beijing.lat).name).toBe("Polaris");
    expect(at(south, "424").alt).toBeLessThan(-32);
    expect(at(south, "4730").alt).toBeGreaterThan(0);
    expect(at(sky, "4730").alt).toBeLessThan(0);
    expect(skyStatus(at(sky, "4730"), sky.sunAlt)).toBe("below");
  });
  it("agrees with of-date topocentric Moon and planet coordinates and changes with time and location", () => {
    const obs = new Observer(beijing.lat, beijing.lng, 0);
    const later = calculateSky(new Date(+night + 6 * 3600000), beijing, "en");
    const australia = calculateSky(night, sydney, "en");
    for (const body of [Body.Moon, Body.Mercury, Body.Venus, Body.Mars, Body.Jupiter, Body.Saturn]) {
      const eq = Equator(body, night, obs, true, true);
      const expected = Horizon(night, obs, eq.ra, eq.dec);
      expect(at(sky, body).alt).toBeCloseTo(expected.altitude, 5);
      expect(at(sky, body).az).toBeCloseTo(expected.azimuth, 5);
      expect(at(sky, body).alt).not.toBeCloseTo(at(later, body).alt, 1);
      expect(at(sky, body).az).not.toBeCloseTo(at(australia, body).az, 1);
    }
    const noon = calculateSky(new Date("2027-01-04T04:00:00Z"), beijing, "en");
    expect(skyStatus(at(noon, "424"), noon.sunAlt)).toBe("day");
  });
  it("projects clockwise azimuth to the right and culls points behind the viewer", () => {
    const view = { yaw: 0, pitch: 0, axisX: 0.5, axisY: 0.5, zoom: 1 };
    expect(project(-12 * RAD, 0, view, 600, 400)?.x).toBeGreaterThan(300);
    expect(project(0, 10 * RAD, view, 600, 400)?.y).toBeLessThan(200);
    expect(project(Math.PI, 0, view, 600, 400)).toBeNull();
  });
});

describe("observatory time rather than the device clock", () => {
  it("handles daylight saving and rejects nonexistent spring-forward wall times", () => {
    expect(siteZone(beijing)).toBe("Asia/Shanghai");
    expect(wallTime(night, siteZone(sydney))).toBe("2027-01-05T01:00");
    expect(parseWallTime("2027-01-04T22:00", siteZone(beijing))).toEqual(night);
    expect(parseWallTime("2027-03-14T02:30", "America/New_York")).toBeNull();
    expect(parseWallTime("2027-08-13T03:00", "America/New_York")?.toISOString()).toBe("2027-08-13T07:00:00.000Z");
  });
  it("pairs the same Beijing dusk and following dawn regardless of the host time zone", () => {
    const times = nightTwilight(new Date(2027, 0, 3), beijing.lat, beijing.lng);
    expect(times.darkStart?.toISOString()).toMatch(/^2027-01-03T10:/);
    expect(times.darkEnd?.toISOString()).toMatch(/^2027-01-03T22:/);
    const result = bestObservingWindow(catalogue[0], beijing.lat, beijing.lng, { bortle: 3 });
    expect(result.windows).toHaveLength(4);
    expect(result.windows.map((w) => w.nightLabel)).toContain("2027-01-03");
    for (const w of result.windows) expect(w.darkStart < w.bestTime && w.bestTime < w.darkEnd).toBe(true);
  });
});
