import type { Track } from "./track";
import { asterisms } from "../data/starNames";
import type { Locale } from "./locale";
import { project, type View } from "./orbit";
import { direction, RAD, type Sky, type Target } from "./sky";

type Point = { x: number; y: number };
const circle = (ctx: CanvasRenderingContext2D, p: Point, r: number) => {
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
};
const glow = (ctx: CanvasRenderingContext2D, p: Point, r: number, color: string) => {
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  ctx.fillStyle = g;
  ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
};

/** Project only catalogue objects above the geometric horizon. No decorative
 * shooting stars or synthetic star positions in first-person mode. */
export function drawSky(
  ctx: CanvasRenderingContext2D,
  view: View,
  width: number,
  height: number,
  sky: Sky,
  focus: Target,
  locale: Locale,
  lines: boolean,
  elapsed: number,
  fallback: boolean,
  track?: Track,
  route?: string[]
) {
  ctx.clearRect(0, 0, width, height);
  const xy = (az: number, alt: number) => project(-az * RAD, alt * RAD, view, width, height);
  const inFrame = (p: Point | null): p is Point => !!p && p.x >= -30 && p.y >= -20 && p.x < width + 30 && p.y < height + 20;
  const points = new Map<string, Point>();
  const taps: Array<Point & { id: string }> = [];
  const horizon = height * (view.axisY + Math.tan(view.pitch) * view.zoom);
  if (fallback) {
    const bg = ctx.createLinearGradient(0, 0, 0, Math.max(1, horizon));
    const day = sky.sunAlt >= -0.83;
    bg.addColorStop(0, day ? "#357cc0" : "#020817");
    bg.addColorStop(1, day ? "#a1cbdf" : "#174679");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, horizon);
    ctx.fillStyle = "#050b18";
    ctx.fillRect(0, horizon, width, height - horizon);
  }
  if (horizon < height) {
    ctx.fillStyle = "rgba(183,214,255,.36)";
    ctx.fillRect(0, horizon, width, 1);
    ctx.font = "12px ui-monospace, monospace";
    ctx.textAlign = "center";
    for (let az = 0; az < 360; az += 5) {
      const p = xy(az, 0);
      if (!inFrame(p)) continue;
      ctx.fillStyle = az % 45 === 0 ? "#b9d6fa" : "#6585a3";
      ctx.fillRect(p.x, p.y, 1, az % 45 === 0 ? 9 : 4);
      if (az % 45 === 0) ctx.fillText(`${direction(az, locale)} ${az}°`, p.x, p.y + 25);
    }
  }
  for (const target of sky.targets) {
    if (target.alt < 0) continue;
    const p = xy(target.az, target.alt);
    if (inFrame(p)) points.set(target.id, p);
  }
  if (lines) {
    ctx.strokeStyle = "rgba(116,190,246,.40)";
    ctx.lineWidth = 1;
    for (const pattern of asterisms) {
      ctx.beginPath();
      for (let i = 1; i < pattern.length; i++) {
        const a = points.get(String(pattern[i - 1])),
          b = points.get(String(pattern[i]));
        if (a && b) {
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
      }
      ctx.stroke();
    }
  }
  // Project the path in three dimensions, breaking at the horizon and the
  // camera near plane; never join opposite edges across the azimuth seam.
  if (track) {
    ctx.save();
    ctx.lineWidth = 1.65;
    for (let i = 1; i < track.points.length; i++) {
      const pa = track.points[i - 1], pb = track.points[i];
      if (Math.min(pa.alt, pb.alt) < 0) continue;
      const a = xy(pa.az, pa.alt), b = xy(pb.az, pb.alt);
      if (!a || !b || (!inFrame(a) && !inFrame(b))) continue;
      ctx.strokeStyle = pb.sun <= -12 ? "#ffdb99ad" : "#b3d6ff85";
      ctx.setLineDash(pb.sun <= -12 ? [] : [3, 5]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      if (i % 4 === 0 && inFrame(b)) {
        circle(ctx,b,2);
        ctx.fillStyle = pb.sun <= -12 ? "#fedfae" : "#cad6e7";
        ctx.fill();
      }
    }
    ctx.restore();
  }
  if (route) {
    ctx.save();
    ctx.strokeStyle = "#ffdb97";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5,6]);
    ctx.lineDashOffset = -elapsed * 9;
    for (let i=1; i<route.length; i++) {
      const a = points.get(route[i-1]), b = points.get(route[i]);
      if (a && b) {
        ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
      }
    }
    ctx.restore();
  }
  const labels: Point[] = [];
  const selected = points.get(focus.id);
  if (selected) labels.push(selected);
  ctx.textAlign = "center";
  ctx.font = "500 12px system-ui, sans-serif";
  ctx.lineWidth = 3;
  for (const target of sky.targets) {
    const p = points.get(target.id);
    if (!p) continue;
    const moon = target.kind === "moon";
    const picked = target.id === focus.id;
    const altFade = Math.min(1, 0.3 + target.alt / 12);
    const daylight = Math.min(1, Math.max(0.12, -sky.sunAlt / 12));
    ctx.globalAlpha = picked ? 1 : moon ? 0.96 : daylight * altFade;
    if (target.kind !== "radiant") {
      const size = moon ? 6 : Math.max(0.55, 2.45 - 0.43 * Math.max(-1.3, target.mag));
      const tint = target.color > 1 ? "#ffca86" : target.color < 0.2 ? "#c8e0ff" : "#fff8e5";
      if (target.mag < 2.4) glow(ctx, p, size * 5, tint + "80");
      circle(ctx, p, size);
      ctx.fillStyle = tint;
      ctx.fill();
      if (moon) {
        // A marker, not a lunar phase diagram; illumination is shown in the HUD.
        circle(ctx, p, size + 3);
        ctx.lineWidth = 1;
        ctx.strokeStyle = "#fff9";
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    if (!target.named && !picked) continue;
    taps.push({ ...p, id: target.id });
    if (picked || (!lines && !route?.includes(target.id)) || labels.some((q) => Math.abs(p.x - q.x) < 85 && Math.abs(p.y - q.y) < 35)) continue;
    // Reserve the instrument bands for touch controls and avoid clipped names.
    const margin = ctx.measureText(target.name).width/2 + 5;
    if (p.x < margin || p.x > width-margin || p.y < (width <= 970 ? 132 : 90)
        || (p.x + margin > width - 57 && p.y < height*.70)) continue;
    labels.push(p);
    ctx.fillStyle = "#daedff";
    ctx.strokeStyle = "rgba(1,11,26,.77)";
    ctx.lineWidth = 3;
    ctx.strokeText(target.name, p.x, p.y - 13);
    ctx.fillText(target.name, p.x, p.y - 13);
  }
  if (selected) {
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2);
    circle(ctx, selected, 15 + 5 * pulse);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#ffd390";
    ctx.stroke();
    ctx.setLineDash([2, 5]);
    ctx.lineDashOffset = -elapsed * 6;
    circle(ctx, selected, 29);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.save();
    ctx.translate(selected.x,selected.y);
    ctx.strokeStyle = "#ffe9bcce";
    for(let i=0;i<4;i++) {
      ctx.beginPath();
      ctx.arc(0,0,24, -.25,.25);
      ctx.stroke();
      ctx.rotate(Math.PI/2);
    }
    ctx.restore();
    ctx.fillStyle = "#ffe5ba";
    ctx.strokeStyle = "#030b18";
    ctx.lineWidth = 4;
    ctx.font = "600 14px system-ui, sans-serif";
    ctx.strokeText(focus.name, selected.x, selected.y - 37);
    ctx.fillText(focus.name, selected.x, selected.y - 37);
  }
  return taps;
}
