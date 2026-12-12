import type { Shower } from "../types";

// IMO Meteor Shower Calendar 2027, Table 5 and the notes on each sourcePage.
// https://www.imo.net/files/data/calendar/cal2027.pdf
export const events2027 = [
  {
    id: "quadrantids",
    code: "QUA",
    activeStart: "2026-12-28",
    activeEnd: "2027-01-12",
    peakUTC: "2027-01-04T03:25:00Z",
    precision: "timed",
    radiant: { ra: 230, dec: 49 },
    zhr: 80,
    zhrPlus: true,
    sourcePage: 4,
    notes: {
      zh: "极大持续时间短。新月将至，可在黎明前寻找北方高悬的辐射点。",
      en: "The maximum is brief. With new Moon approaching, look before dawn as the radiant climbs in the north."
    }
  },
  {
    id: "lyrids",
    code: "LYR",
    activeStart: "2027-04-14",
    activeEnd: "2027-04-30",
    peakUTC: "2027-04-23T01:40:00Z",
    precision: "timed",
    radiant: { ra: 271, dec: 34 },
    zhr: 18,
    sourcePage: 6,
    notes: {
      zh: "刚过满月，较暗的流星容易被月光淹没。让建筑物或树木挡住月亮，留意亮流星。",
      en: "Just past full Moon, faint meteors will be hard to see. Shield the Moon behind a building or tree and watch for bright streaks."
    }
  },
  {
    id: "eta-aquariids",
    code: "ETA",
    activeStart: "2027-04-19",
    activeEnd: "2027-05-28",
    peakUTC: "2027-05-06T09:00:00Z",
    precision: "timed",
    radiant: { ra: 338, dec: -1 },
    zhr: 50,
    sourcePage: 7,
    notes: {
      zh: "极大接近新月，南半球与低纬度地区条件较好。黎明前留意低空掠过的长轨迹。",
      en: "A near-new Moon favors southern and tropical observers. Watch for long, low trails before dawn."
    }
  },
  {
    id: "alpha-capricornids",
    code: "CAP",
    activeStart: "2027-07-03",
    activeEnd: "2027-08-15",
    peakUTC: "2027-07-31",
    precision: "date",
    radiant: { ra: 307, dec: -10 },
    zhr: 5,
    sourcePage: 10,
    notes: {
      zh: "与南宝瓶座 δ 同期。数量不多，速度较慢，偶尔会出现明亮的火流星。",
      en: "Active alongside the Southern δ Aquariids. Rates are modest, but look for slow trails and occasional fireballs."
    }
  },
  {
    id: "s-delta-aquariids",
    code: "SDA",
    activeStart: "2027-07-12",
    activeEnd: "2027-08-23",
    peakUTC: "2027-07-31",
    precision: "date",
    radiant: { ra: 340, dec: -16 },
    zhr: 25,
    sourcePage: 10,
    notes: {
      zh: "极大接近新月。低纬和南半球观测者可选择午夜后的暗空，注意区分摩羯座 α 流星。",
      en: "Near new Moon, try a dark site after midnight at low or southern latitudes. Watch for overlapping α Capricornids."
    }
  },
  {
    id: "perseids",
    code: "PER",
    activeStart: "2027-07-17",
    activeEnd: "2027-08-24",
    peakUTC: "2027-08-13T08:00:00Z",
    peakEndUTC: "2027-08-13T10:00:00Z",
    precision: "range",
    radiant: { ra: 48, dec: 58 },
    zhr: 110,
    zhrPlus: true,
    sourcePage: 11,
    notes: {
      zh: "08:00–10:00 UTC 为预计过交点时段，传统极大可能落在 03:00–16:00 UTC。可优先考虑月落后至黎明前。",
      en: "08:00–10:00 UTC is the predicted nodal crossing; the traditional maximum may fall within 03:00–16:00 UTC. Try after moonset and before dawn."
    }
  },
  {
    id: "orionids",
    code: "ORI",
    activeStart: "2027-10-02",
    activeEnd: "2027-11-07",
    peakUTC: "2027-10-22",
    precision: "date",
    radiant: { ra: 95, dec: 16 },
    zhr: 20,
    sourcePage: 25,
    notes: {
      zh: "哈雷彗星留下的快速流星。下半夜辐射点升高，但亏月会影响观测，可在极大前后多试几晚。",
      en: "These fast meteors come from Halley’s comet. The radiant rises after midnight, with interference from the waning Moon. Try several nights."
    }
  },
  {
    id: "leonids",
    code: "LEO",
    activeStart: "2027-11-06",
    activeEnd: "2027-11-30",
    peakUTC: "2027-11-18T06:00:00Z",
    precision: "timed",
    radiant: { ra: 152, dec: 22 },
    zhr: 15,
    zhrPlus: true,
    sourcePage: 17,
    notes: {
      zh: "所示为常规交点极大。月光不利，尘埃带可能带来额外活动，强度与时刻存在不确定性。",
      en: "The listed time is the normal nodal maximum. Moonlight will interfere. Other dust trails could bring additional, uncertain activity."
    }
  },
  {
    id: "geminids",
    code: "GEM",
    activeStart: "2027-12-04",
    activeEnd: "2027-12-20",
    peakUTC: "2027-12-14T20:00:00Z",
    precision: "approximate",
    radiant: { ra: 112, dec: 33 },
    zhr: 150,
    sourcePage: 14,
    notes: {
      zh: "极大约在满月前后，实际可见数量将远低于理想值。背向月亮，寻找明亮、速度中等的流星。",
      en: "The approximate peak falls close to full Moon. Actual rates will be well below ideal. Face away from the Moon and look for bright, medium-speed meteors."
    }
  },
  {
    id: "ursids",
    code: "URS",
    activeStart: "2027-12-17",
    activeEnd: "2027-12-26",
    peakUTC: "2027-12-23T04:00:00Z",
    precision: "timed",
    radiant: { ra: 217, dec: 76 },
    zhr: 10,
    sourcePage: 20,
    notes: {
      zh: "辐射点靠近天北极，适合北半球观测。留意当地夜深后辐射点的位置和月出时间。",
      en: "The radiant lies near the north celestial pole. Northern observers should check the late-night radiant altitude and local moonrise."
    }
  }
] satisfies Array<Omit<Shower, "names" | "parent" | "visibleFrom">>;
