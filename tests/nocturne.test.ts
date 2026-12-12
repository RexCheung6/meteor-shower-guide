import { describe, expect, it } from "vitest";
import { makeTrack, findPathTime, routes, quarterHour } from "../src/lib/track";
import { calculateSky } from "../src/lib/sky";
import { catalogue } from "../src/lib/showers";
import { wallTime } from "../src/lib/wallTime";

const site = { lat: 23.1291, lng:113.2644 };
const syd = { lat:-33.8688, lng:151.2093 };
const event = catalogue.find(s=>s.id==="quadrantids")!;
const start = Date.parse(event.peakUTC);
const radiant = { ...event.radiant, name:"QUA" };

describe("Nocturne diurnal motion",()=>{
  it.each(["424", "2491", "Moon", "Jupiter", "Venus", "radiant"])("matches the live sky in both axes for %s", (id)=>{
    const track = makeTrack(start,site,id,radiant);
    expect(track.points).toHaveLength(97);
    expect(track.points[48].stamp).toBe(start);
    for (const sample of [track.points[0],track.points[48],track.points[96]]) {
      const sky = calculateSky(new Date(sample.stamp),site,"en",radiant);
      const target = sky.targets.find(o=>o.id===id)!;
      expect(sample.az).toBeCloseTo(target.az,7);
      expect(sample.alt).toBeCloseTo(target.alt,7);
      expect(sample.sun).toBeCloseTo(sky.sunAlt,7);
    }
  });
  it("keeps a complete physical day across the spring clock change",()=>{
    const ny = { lat:40.713,lng:-74.005 };
    const {points}=makeTrack(Date.parse("2027-03-14T07:00:00Z"),ny,"2491",radiant);
    expect(points[96].stamp - points[0].stamp).toBe(86400000);
    expect(points[48].stamp - points[47].stamp).toBe(quarterHour);
    expect(wallTime(new Date(points[47].stamp),"America/New_York")).toContain("01:45");
    expect(wallTime(new Date(points[48].stamp),"America/New_York")).toContain("03:00");
  });
  it("only chooses an above-horizon maximum after nautical dusk",()=>{
    const t=makeTrack(start,site,"radiant",radiant);
    const eligible=t.points.filter(p=>p.alt>0 && p.sun<=-12);
    expect(t.high?.alt).toBe(Math.max(...eligible.map(p=>p.alt)));
    expect(t.high?.alt).toBeGreaterThan(25);
    expect(makeTrack(start,syd,"424",radiant).high).toBeNull();
    expect(makeTrack(start,{lat:-89,lng:0},"Moon", radiant).high).toBeNull();
  });
  it("finds a common dark instant for Orion and Sirius, not Polaris in Sydney",()=>{
    const when=findPathTime(start,site,routes["2491"]);
    expect(when).not.toBeNull();
    const sky=calculateSky(new Date(when!),site,"en");
    expect(sky.sunAlt).toBeLessThanOrEqual(-12);
    for(const id of routes["2491"]) expect(sky.targets.find(t=>t.id===id)!.alt).toBeGreaterThan(0);
    expect(findPathTime(start,syd,routes["424"])).toBeNull();
  });
});
