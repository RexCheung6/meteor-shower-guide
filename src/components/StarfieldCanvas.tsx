import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { createOrbit, type View } from "../lib/orbit";
import { drawTrails } from "../lib/trails";
import { drawSky } from "../lib/chart";
import { normalize, RAD, type Sky, type Target } from "../lib/sky";
import type { Track } from "../lib/track";
import type { Locale } from "../lib/locale";

export interface Camera {
  aim: (az: number, alt: number) => void;
  zoom: (factor: number) => void;
  center: () => void;
}

type Props = {
  ref?: Ref<Camera>;
  radiant?: { ra: number; dec: number };
  code?: string;
  alpine?: boolean;
  track?: Track;
  route?: string[];
  clean?: boolean;
  paused?: boolean;
  sky?: Sky;
  focus?: Target;
  locale?: Locale;
  lines?: boolean;
  onPick?: (id: string) => void;
  onView?: (az: number, alt: number) => void;
};

const limit = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const shortAngle = (rad: number) => Math.atan2(Math.sin(rad), Math.cos(rad));

export default function StarfieldCanvas(props: Props) {
  const webgl = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLCanvasElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const latest = useRef(props);
  const schedule = useRef<(retarget: boolean) => void>(() => {});
  const control = useRef<Camera>({ aim: () => {}, zoom: () => {}, center: () => {} });
  useImperativeHandle(
    props.ref,
    () => ({
      aim: (az, alt) => control.current.aim(az, alt),
      zoom: (factor) => control.current.zoom(factor),
      center: () => control.current.center()
    }),
    []
  );
  useEffect(() => {
    const panel = surface.current!,
      glCanvas = webgl.current!,
      overlay = hud.current!;
    const ctx = overlay.getContext("2d");
    if (!ctx) return;
    let width = 1,
      height = 1,
      frame = 0,
      last = 0,
      elapsed = 0,
      drawnAt = 0,
      drags = 0,
      initialized = false;
    let intersecting = true,
      dirty = true,
      available = false,
      disposed = false,
      pressed = false;
    let startX = 0,
      startY = 0,
      startYaw = 0,
      startPitch = 0;
    let taps: ReturnType<typeof drawSky> = [];
    const view: View = { yaw: 0, pitch: 0, zoom: 0.88, axisX: 0.73, axisY: 0.28 };
    const goal = { ...view };
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const isPaused = () => latest.current.paused ?? reduce?.matches ?? false;
    const queue = () => {
      if (intersecting && !document.hidden && !disposed && !frame) frame = requestAnimationFrame(render);
    };
    const changed = () => {
      dirty = true;
      queue();
    };
    const ready = () => {
      available = true;
      setLoaded(true);
      changed();
    };
    const failed = () => {
      available = false;
      setLoaded(false);
      changed();
    };
    let orbit = createOrbit(glCanvas, ready, failed);
    const lost = (e: Event) => {
      e.preventDefault();
      failed();
    };
    const restore = () => {
      orbit?.dispose();
      orbit = createOrbit(glCanvas, ready, failed);
      changed();
    };
    glCanvas.addEventListener("webglcontextlost", lost);
    glCanvas.addEventListener("webglcontextrestored", restore);
    function aim(az: number, alt: number) {
      goal.yaw = -az * RAD;
      goal.pitch = limit(alt, 0, 89.9) * RAD;
      changed();
    }
    function center() {
      const { focus, radiant } = latest.current;
      drags = 0;
      goal.yaw = (focus ? -focus.az : (radiant?.ra ?? 112)) * RAD;
      goal.pitch = (focus ? Math.max(5, focus.alt) : (radiant?.dec ?? 33)) * RAD;
      goal.zoom = focus ? (width > 850 ? 0.68 : 0.56) : 0.88;
      if (!initialized) {
        initialized = true;
        Object.assign(view, goal);
        if (!isPaused()) {
          view.zoom *= 0.65;
          view.yaw -= 0.38;
          view.pitch -= 0.08;
        }
      }
      changed();
    }
    control.current = {
      aim,
      center,
      zoom: (factor) => {
        goal.zoom = limit(goal.zoom * factor, 0.4, 2.5);
        changed();
      }
    };
    schedule.current = (retarget) => {
      if (retarget) center();
      else changed();
    };
    function render(time: number) {
      frame = 0;
      const p = latest.current,
        still = isPaused(),
        dt = Math.min(60, time - last);
      const dy = shortAngle(goal.yaw - view.yaw),
        dp = goal.pitch - view.pitch,
        dz = goal.zoom - view.zoom;
      const moving = Math.abs(dy) + Math.abs(dp) + Math.abs(dz) > 0.0001;
      if (!dirty && !moving && time - last < (p.sky ? 55 : 30)) {
        queue();
        return;
      }
      last = time;
      if (!still) elapsed += dt / 1000;
      const speed = still || pressed ? 1 : 1 - Math.exp(-dt / 170);
      view.yaw += dy * speed;
      view.pitch += dp * speed;
      view.zoom += dz * speed;
      const portrait = width / height < 1;
      view.alpine = !p.sky && p.alpine;
      view.axisX = p.sky ? (width > 850 ? 0.61 : 0.5) : portrait ? 0.59 : 0.706;
      view.axisY = p.sky ? (width > 850 ? 0.47 : 0.35) : portrait ? 0.195 : 0.258;
      view.sky = p.sky;
      if (dirty || moving) {
        orbit?.draw(view);
        if (view.alpine && p.radiant) {
          const dx = shortAngle(view.yaw - p.radiant.ra * RAD);
          panel.style.setProperty("--pano-x", (still ? 0 : Math.sin(dx * 2.5) * 1.35) + "%");
          panel.style.setProperty("--pano-y", (still ? 0 : Math.sin(view.pitch - p.radiant.dec * RAD) * 1.4) + "%");
        }
        if (!available && !p.sky) panel.style.setProperty("--sky-shift", `${normalize(view.yaw / RAD) / 3}%`);
        p.onView?.(normalize(-view.yaw / RAD), view.pitch / RAD);
      }
      if (p.sky && p.focus) {
        if (dirty || moving || time - drawnAt > 60) {
          taps = drawSky(ctx!, view, width, height, p.sky, p.focus, p.locale ?? "zh", p.lines ?? true, elapsed, !available, p.track, p.route);
          drawnAt = time;
        }
      } else {
        drawTrails(
          ctx!,
          view,
          width,
          height,
          (p.radiant?.ra ?? 112) * RAD,
          (p.radiant?.dec ?? 33) * RAD,
          elapsed,
          p.clean ? "" : p.code ?? "GEM"
        );
      }
      dirty = false;
      if (!still || (moving && speed < 1)) queue();
    }
    const resize = () => {
      width = panel.clientWidth || 1;
      height = panel.clientHeight || 1;
      const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3_200_000 / (width * height)));
      for (const canvas of [glCanvas, overlay]) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      changed();
    };
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      startX = e.clientX;
      startY = e.clientY;
      startYaw = view.yaw;
      startPitch = view.pitch;
      pressed = true;
      drags = 0;
      panel.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!pressed && !latest.current.sky && !isPaused() && e.pointerType === "mouse" && e.isPrimary && drags === 0) {
        const bounds = panel.getBoundingClientRect(),
          origin = latest.current.radiant;
        goal.yaw = (origin?.ra ?? 112) * RAD + ((e.clientX - bounds.left - width / 2) / width) * 0.09;
        goal.pitch = (origin?.dec ?? 33) * RAD + ((e.clientY - bounds.top - height / 2) / height) * 0.05;
        changed();
        return;
      }
      if (!pressed || !e.isPrimary) return;
      const dx = e.clientX - startX,
        dy = e.clientY - startY;
      drags = Math.max(drags, Math.abs(dx) + Math.abs(dy));
      if (drags < 4) return;
      goal.yaw = startYaw + dx / (height * view.zoom);
      goal.pitch = limit(startPitch + dy / (height * view.zoom), latest.current.sky ? 0 : -1.55, 1.568);
      changed();
    };
    const up = (e: PointerEvent) => {
      if (!pressed || !e.isPrimary) return;
      pressed = false;
      if (e.type !== "pointerup" || drags >= 4) return;
      const rect = panel.getBoundingClientRect();
      const hit = taps
        .map((t) => ({ id: t.id, d: Math.hypot(e.clientX - rect.x - t.x, e.clientY - rect.y - t.y) }))
        .sort((a, b) => a.d - b.d)[0];
      if (hit && hit.d < 19) latest.current.onPick?.(hit.id);
    };
    const key = (e: KeyboardEvent) => {
      const step = 0.15 / view.zoom;
      drags = 5;
      if (e.key === "ArrowRight") goal.yaw -= step;
      else if (e.key === "ArrowLeft") goal.yaw += step;
      else if (e.key === "ArrowUp" || e.key === "ArrowDown")
        goal.pitch = limit(goal.pitch + (e.key === "ArrowUp" ? step : -step), latest.current.sky ? 0 : -1.55, 1.568);
      else if (e.key === "+" || e.key === "=") control.current.zoom(1.25);
      else if (e.key === "-") control.current.zoom(0.8);
      else if (e.key === "Home") center();
      else return;
      e.preventDefault();
      changed();
    };
    panel.addEventListener("pointerdown", down);
    panel.addEventListener("pointermove", move);
    panel.addEventListener("pointerup", up);
    panel.addEventListener("pointercancel", up);
    panel.addEventListener("keydown", key);
    const ro = new ResizeObserver(resize);
    ro.observe(panel);
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            intersecting = entry.isIntersecting;
            changed();
          });
    io?.observe(panel);
    document.addEventListener("visibilitychange", changed);
    reduce?.addEventListener("change", changed);
    resize();
    center();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      orbit?.dispose();
      ro.disconnect();
      io?.disconnect();
      panel.removeEventListener("pointerdown", down);
      panel.removeEventListener("pointermove", move);
      panel.removeEventListener("pointerup", up);
      panel.removeEventListener("pointercancel", up);
      panel.removeEventListener("keydown", key);
      glCanvas.removeEventListener("webglcontextlost", lost);
      glCanvas.removeEventListener("webglcontextrestored", restore);
      document.removeEventListener("visibilitychange", changed);
      reduce?.removeEventListener("change", changed);
    };
  }, []);
  useEffect(() => {
    latest.current = props;
  });
  useEffect(() => {
    schedule.current(true);
  }, [props.focus, props.radiant]);
  useEffect(() => {
    schedule.current(false);
  }, [props.paused, props.lines, props.locale, props.alpine, props.track, props.route, props.clean]);
  return (
    <div
      ref={surface}
      className={`sky-scene ${loaded ? "ready" : "fallback"} ${props.sky ? "ground" : props.alpine ? "alpine" : "orbital"}`}
      tabIndex={0}
      role="group"
      aria-label={
        props.locale === "en"
          ? "3D sky. Drag or use arrow keys, + and − to zoom, Home to recenter."
          : "3D 天空。拖动或用方向键转动，加减键缩放，Home 键归位。"
      }
    >
      {props.alpine && !props.sky && (
        <div className="pano" aria-hidden="true">
          <img src="/atlas/nocturne.webp" alt="" fetchPriority="high" draggable={false} />
          <i/>
        </div>
      )}
      <canvas ref={webgl} className="orbit-sphere" aria-hidden="true" />
      <canvas ref={hud} aria-hidden="true" />
    </div>
  );
}
