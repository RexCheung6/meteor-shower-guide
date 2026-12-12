import { project, type View } from "./orbit";
import catalogue from "../data/bright-stars.json";

// Decorative diffraction spikes are reserved for the illustrated cover.
const luminous = catalogue.filter(s => s[3] < 3.6).map(([hr,ra,dec,mag,bv]) =>
  ({ hr, ra: ra * Math.PI/180, dec: dec * Math.PI/180, mag, warm: bv > .8 }));

const TAU = Math.PI * 2;
const tracks = [
  // position angle, start distance, visible length, phase, warmth
  [2.77, 0.043, 0.32, 0.32, 1],
  [2.52, 0.067, 0.21, 0.34, 0],
  [1.2, 0.03, 0.24, 0.13, 0],
  [3.65, 0.07, 0.12, 0.59, 0],
  [2.96, 0.23, 0.18, 0.02, 0],
  [0.42, 0.07, 0.24, 0.63, 1],
  [2.55, 0.18, 0.19, 0.83, 0],
  [1.77, 0.12, 0.11, 0.25, 0],
  [4.05, 0.06, 0.14, 0.26, 1],
  [2.75, 0.18, 0.29, 0.89, 0],
  [5.74, 0.052, 0.20, 0.28, 0],
  [0.82, 0.03, 0.19, 0.96, 0],
  [2.89, 0.072, 0.36, 0.73, 1],
  [3.48, 0.058, 0.38, 0.46, 0],
  [3.97, 0.084, 0.25, 0.65, 0],
  [4.4, 0.04, 0.20, 0.1, 1],
  [0.14, 0.035, 0.26, 0.025, 0],
  [5.18, 0.074, 0.23, 0.62, 1]
];

function meteor(ctx: CanvasRenderingContext2D, length: number, warm: number, size: number) {
  const rgb = warm ? "255,191,115" : "158,211,255";
  const tail = ctx.createLinearGradient(-length, 0, 0, 0);
  tail.addColorStop(0, `rgba(${rgb},0)`);
  tail.addColorStop(0.72, `rgba(${rgb},.72)`);
  tail.addColorStop(1, "#fff");
  ctx.strokeStyle = tail;
  ctx.beginPath();
  ctx.moveTo(-length, 0);
  ctx.lineTo(0, 0);
  ctx.lineWidth = size * 5;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha *= 0.1;
  ctx.stroke();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = size;
  ctx.beginPath();
  ctx.moveTo(-length,0); ctx.lineTo(0,-size*.79); ctx.lineTo(0,size*.79); ctx.closePath();
  ctx.fillStyle = tail;
  ctx.fill();
  if(size>1.25) {
    // Persistent, thin ion trails with an irregular luminous edge.
    ctx.fillStyle = warm ? "#ffd09d" : "#c5e1ff";
    for (let i=0; i<32; i++) {
      ctx.globalAlpha = alpha*(1-i/32)*.8;
      const y = Math.cos(i*61.41) * (Math.sin(i*27.1)+1.7) * (i/32+1);
      ctx.fillRect(-length*(i*.019+.03),y,.9, .9);
    }
    ctx.globalAlpha = alpha;
  }
  const bloom = ctx.createRadialGradient(0, 0, 0, 0, 0, 13 * size);
  bloom.addColorStop(0, "white");
  bloom.addColorStop(0.09, `rgba(${rgb},.95)`);
  bloom.addColorStop(0.28, `rgba(${rgb},.38)`);
  bloom.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = bloom;
  ctx.fillRect(-13 * size, -13 * size, 26 * size, 26 * size);
}

/** Keep the selected shower's radiant fixed to the celestial sphere while orbiting. */
export function drawTrails(
  ctx: CanvasRenderingContext2D,
  view: View,
  width: number,
  height: number,
  ra: number,
  dec: number,
  elapsed: number,
  code: string
) {
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const s of luminous) {
    const p = project(s.ra,s.dec,view,width,height);
    if (!p || p.x<0 || p.x>width || p.y<0 || p.y>height*(view.alpine ? .46 : .59)) continue;
    const pulse = .5+.5*Math.cos(elapsed*(.8+s.hr%7*.23)+s.hr);
    const radius = Math.max(.45,(3.98-s.mag)*.54 + pulse*.4);
    ctx.fillStyle = s.warm ? "#ffe3c1" : "#d9ecff";
    ctx.globalAlpha = .43+.45*pulse;
    ctx.beginPath(); ctx.arc(p.x,p.y,radius,0,TAU); ctx.fill();
    if (s.mag<2.7) {
      const r = radius * 9;
      const flare = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      flare.addColorStop(0, s.warm ? "#ffcf9dce" : "#94c7ffcb");
      flare.addColorStop(.32, s.warm ? "#ffc78333" : "#a9cbff22");
      flare.addColorStop(1,"transparent");
      ctx.fillStyle = flare;
      ctx.fillRect(p.x-r,p.y-r,2*r,2*r);
      ctx.fillRect(p.x-r,p.y-.32,2*r,.64);
      ctx.fillRect(p.x-.32,p.y-r,.64,2*r);
    }
  }
  ctx.restore();
  const point = project(ra, dec, view, width, height);
  if (!point || point.x < -width || point.x > width * 2 || point.y < -height || point.y > height * 2) return;
  const mobile = width / height < 1;
  const scale = (Math.min(width * 1.45, height) * view.zoom) / 0.88;
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.globalCompositeOperation = "lighter";
  tracks.forEach(([angle, offset, length, phase, warm], i) => {
    const t = (elapsed / (3.7 + 0.35 * (i % 4)) + phase) % 1;
    if (t > 0.69) return;
    ctx.save();
    ctx.rotate(angle);
    ctx.translate((offset + t * length * 1.82) * scale, 0);
    ctx.globalAlpha = Math.pow(Math.sin((t / 0.69) * Math.PI), 1.45) * (i % 3 ? 0.72 : 1);
    meteor(ctx, length * scale * Math.min(1, t * 3.8), warm, (i === 0 || i === 9 ? 1.85 : 1) * (mobile ? 0.82 : 1));
    ctx.restore();
  });
  ctx.globalCompositeOperation = "source-over";
  if (!code) { ctx.restore(); return; }
  ctx.lineWidth = 1;
  const scaleRing = mobile ? .8 : 1;
  ctx.scale(scaleRing, scaleRing);
  ctx.save();
  ctx.rotate(elapsed*.075);
  for(let j=0;j<72;j++) {
    ctx.fillStyle = j%9 ? "#ffe6b747" : "#ffe4bfb0";
    ctx.fillRect(49, -.44, j%9 ? 2 : 6, .88);
    ctx.rotate(TAU/72);
  }
  ctx.restore();
  for (const radius of [8, 18, 37]) {
    ctx.beginPath();
    ctx.setLineDash(radius === 37 ? [1, 4] : []);
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.strokeStyle = radius === 8 ? "#ffda93" : "rgba(255,221,166,.47)";
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle = "#ffe0ad";
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, TAU);
  ctx.fill();
  for (let j = 0; j < 4; j++) {
    ctx.fillRect(13, -0.5, 9, 1);
    ctx.rotate(Math.PI / 2);
  }
  ctx.font = "500 14px ui-monospace, monospace";
  ctx.shadowColor = "#010817";
  ctx.shadowBlur = 3;
  ctx.fillText(code, 48, -36);
  ctx.restore();
}
