"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { VoiceField } from "@/components/landing/voice-field";

/*
 * Progressive enhancement for the landing. The server renders every section in
 * its finished, readable state; this module only adds motion on top:
 *
 * - `[data-scroll]` elements receive `--p`, their scroll progress (0 → 1).
 *   `data-scroll="pin"` measures a tall section with a sticky stage; anything
 *   else measures its passage through the viewport. `data-scenes="n"` also
 *   sets `data-scene` to the current chapter.
 * - `[data-reveal]` elements get `data-visible` once they enter the viewport.
 * - The hero's voice field (raw WebGL) starts on the first gesture.
 * - `[data-tilt]` cards get `--tx`/`--ty` (pointer, -1 → 1) and
 *   `[data-magnet]` buttons `--mgx`/`--mgy`, for a mouse only.
 *
 * With prefers-reduced-motion none of this runs: no scroll scrubbing, no
 * parallax, no WebGL. The root's `data-motion` attribute drives the CSS.
 */

const listeners = new Set<() => void>();
let paused = false;
const pauseStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: () => paused,
  set(value: boolean) {
    paused = value;
    document.querySelector<HTMLElement>(".site-immersive")?.toggleAttribute("data-paused", value);
    listeners.forEach((listener) => listener());
  },
};

const reducedQuery = "(prefers-reduced-motion: reduce)";
const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function LandingMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".site-immersive");
    if (!root) return;
    const reduced = window.matchMedia(reducedQuery);
    let cleanup: (() => void) | undefined;
    const start = () => {
      cleanup?.();
      cleanup = undefined;
      if (reduced.matches) {
        root.dataset.motion = "reduced";
        return;
      }
      root.dataset.motion = "on";
      cleanup = animate(root);
    };
    start();
    reduced.addEventListener("change", start);
    return () => {
      reduced.removeEventListener("change", start);
      cleanup?.();
    };
  }, []);
  return null;
}

function animate(root: HTMLElement) {
  const tracked = Array.from(root.querySelectorAll<HTMLElement>("[data-scroll]"));
  const hero = root.querySelector<HTMLElement>(".hero");
  let field: VoiceField | null = null;
  let heroProgress = 0;
  let heroVisible = true;
  let frame = 0;

  const update = () => {
    frame = 0;
    const viewport = window.innerHeight;
    for (const element of tracked) {
      const rect = element.getBoundingClientRect();
      if (rect.bottom < -viewport || rect.top > viewport * 2) continue;
      const progress = element.dataset.scroll === "pin"
        ? clamp(-rect.top / Math.max(1, rect.height - viewport))
        : clamp((viewport - rect.top) / (viewport + rect.height));
      element.style.setProperty("--p", progress.toFixed(4));
      const scenes = Number(element.dataset.scenes);
      if (scenes) element.dataset.scene = String(Math.min(scenes - 1, Math.floor(progress * scenes)));
      if (element === hero) {
        heroProgress = progress;
        heroVisible = rect.bottom > 0;
      }
    }
    field?.setProgress(heroProgress);
    field?.setRunning(heroVisible && !paused && document.visibilityState === "visible");
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      (entry.target as HTMLElement).dataset.visible = "true";
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.15, rootMargin: "0px 0px -6%" });
  root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((element) => observer.observe(element));

  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const x = (event.clientX / window.innerWidth) * 2 - 1;
    const y = (event.clientY / window.innerHeight) * 2 - 1;
    if (heroVisible) {
      hero?.style.setProperty("--mx", x.toFixed(3));
      hero?.style.setProperty("--my", y.toFixed(3));
    }
    field?.setPointer(heroVisible ? { x, y } : null);
    if (!tiltFrame) tiltFrame = requestAnimationFrame(() => tilt(event.clientX, event.clientY));
  };
  const onLeave = () => field?.setPointer(null);

  // Cards marked [data-tilt] lean toward the pointer (only while on screen);
  // [data-magnet] buttons are drawn a few pixels toward it.
  const tilted = Array.from(root.querySelectorAll<HTMLElement>("[data-tilt]"));
  const magnets = Array.from(root.querySelectorAll<HTMLElement>("[data-magnet]"));
  let tiltFrame = 0;
  const tilt = (clientX: number, clientY: number) => {
    tiltFrame = 0;
    for (const element of tilted) {
      const rect = element.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
      const tx = clamp(((clientX - rect.left) / rect.width) * 1.2 - 0.1) * 2 - 1;
      const ty = clamp(((clientY - rect.top) / rect.height) * 1.2 - 0.1) * 2 - 1;
      element.style.setProperty("--tx", tx.toFixed(3));
      element.style.setProperty("--ty", ty.toFixed(3));
    }
    for (const element of magnets) {
      const rect = element.getBoundingClientRect();
      const dx = clientX - (rect.left + rect.width / 2);
      const dy = clientY - (rect.top + rect.height / 2);
      const near = Math.hypot(dx, dy) < Math.max(rect.width, rect.height);
      element.style.setProperty("--mgx", near ? `${(dx * 0.18).toFixed(1)}px` : "0px");
      element.style.setProperty("--mgy", near ? `${(dy * 0.28).toFixed(1)}px` : "0px");
    }
  };
  const onPause = () => schedule();

  // The voice field wakes up with the visitor's first gesture (pointer,
  // touch, wheel, key or scroll), on an idle moment: it never competes with
  // the first paint or the main thread during load. The CSS waveform stands
  // in until then.
  let disposed = false;
  let idle = 0;
  const canvas = root.querySelector<HTMLCanvasElement>("canvas.voice-field");
  const wakeEvents = ["pointermove", "pointerdown", "touchstart", "wheel", "keydown", "scroll"] as const;
  const startField = () => {
    wakeEvents.forEach((name) => window.removeEventListener(name, startField));
    if (!canvas || disposed) return;
    const run = () => import("@/components/landing/voice-field").then(({ createVoiceField }) => {
      if (disposed) return;
      const heading = root.querySelector("h1");
      field = createVoiceField(canvas, {
        dense: window.matchMedia("(min-width: 900px)").matches,
        mantra: (canvas.dataset.mantra ?? "Pressay").split("|"),
        font: heading ? getComputedStyle(heading).fontFamily : "sans-serif",
      });
      if (field) root.dataset.field = "on";
      update();
    });
    const requestIdle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 200));
    idle = requestIdle(run, { timeout: 800 }) as number;
  };
  wakeEvents.forEach((name) => window.addEventListener(name, startField, { passive: true, once: true }));

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", schedule);
  const unsubscribe = pauseStore.subscribe(onPause);
  update();

  return () => {
    disposed = true;
    window.cancelIdleCallback?.(idle);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(tiltFrame);
    observer.disconnect();
    wakeEvents.forEach((name) => window.removeEventListener(name, startField));
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    window.removeEventListener("pointermove", onPointer);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    document.removeEventListener("visibilitychange", schedule);
    unsubscribe();
    field?.destroy();
    delete root.dataset.field;
  };
}

/**
 * Pause control for the looping motion (voice field, waveforms, app wall),
 * as WCAG 2.2.2 asks for anything that moves for more than five seconds.
 * Hidden with reduced motion, where nothing loops.
 */
export function MotionToggle({ pauseLabel, playLabel }: { pauseLabel: string; playLabel: string }) {
  const isPaused = useSyncExternalStore(pauseStore.subscribe, pauseStore.get, () => false);
  return (
    <button type="button" className="motion-toggle" onClick={() => pauseStore.set(!isPaused)}>
      {isPaused ? (
        <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5 3.5v9l7-4.5z" /></svg>
      ) : (
        <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M4.5 3.5h2.5v9H4.5zM9 3.5h2.5v9H9z" /></svg>
      )}
      <span>{isPaused ? playLabel : pauseLabel}</span>
    </button>
  );
}
