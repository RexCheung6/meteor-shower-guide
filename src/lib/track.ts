import { Body, Equator, HorizonFromVector, MakeTime, Observer, RotateVector, Rotation_EQJ_HOR, Spherical, VectorFromSphere } from "astronomy-engine";
import stars from "../data/bright-stars.json";
import type { Site } from "./sky";

/** Offline ephemerides sampled at real elapsed times (not wall times, which can repeat at DST). */
export type Radiant = { ra: number; dec: number };
export const quarterHour = 900_000;
export const windowSteps = 96;
export type TrackPoint = { stamp: number; alt: number; az: number; sun: number };
export interface Track {
  points: TrackPoint[];
  high: TrackPoint | null;
}
const catalogue = new Map(stars.map(([id, ra, dec]) => [String(id), { ra, dec }]));
const bodies: Record<string, Body> = {
  Moon: Body.Moon, Mercury: Body.Mercury, Venus: Body.Venus, Mars: Body.Mars,
  Jupiter: Body.Jupiter, Saturn: Body.Saturn
};

/** Uses the same geometric, topocentric frame as the main star map; only a single
 * target is evaluated per timestep rather than projecting the entire catalogue. */
export function makeTrack(anchor: number, site: Site, id: string, radiant: Radiant): Track {
  const obs = new Observer(site.lat, site.lng, 0);
  const fixed = id === "radiant" ? radiant : catalogue.get(id);
  const body = bodies[id];
  if (!fixed && !body) throw new RangeError("Unknown target");
  const points: TrackPoint[] = [];
  let high: TrackPoint | null = null;
  for (let step = -windowSteps / 2; step <= windowSteps / 2; step++) {
    const stamp = anchor + step * quarterHour;
    const time = MakeTime(new Date(stamp));
    const frame = Rotation_EQJ_HOR(time, obs);
    const sun = HorizonFromVector(RotateVector(frame, Equator(Body.Sun, time, obs, false, true).vec), "").lat;
    const vector = fixed
      ? VectorFromSphere(new Spherical(fixed.dec, fixed.ra, 1), time)
      : Equator(body, time, obs, false, true).vec;
    const pos = HorizonFromVector(RotateVector(frame, vector), "");
    const sample = { stamp, alt: pos.lat, az: pos.lon, sun };
    points.push(sample);
    if (sun <= -12 && sample.alt > 0 && (!high || sample.alt > high.alt)) high = sample;
  }
  return { points, high };
}

export const routes: Record<string, string[]> = {
  "424": ["4295", "4301", "424"],
  "4730": ["4763", "4730"],
  "2491": ["1852", "1903", "1948", "2491"],
  "7001": ["7001", "7557", "7924"]
};

/** Find a shared night-time for a route, maximizing the lowest star's altitude.
 * Null means no joint above-horizon sample in this 24-hour window. */
export function findPathTime(anchor: number, site: Site, ids: string[]) {
  const tracks = ids.map(id => makeTrack(anchor, site, id, { ra: 0, dec: 0 }).points);
  let best = 0;
  let when: number | null = null;
  for (let i = 0; i < tracks[0].length; i++) {
    const p = tracks[0][i];
    if (p.sun > -12) continue;
    const threshold = Math.min(...tracks.map(series => series[i].alt));
    if (threshold > best) {
      best = threshold;
      when = p.stamp;
    }
  }
  return when;
}
