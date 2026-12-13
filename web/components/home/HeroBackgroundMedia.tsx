"use client";

import { useEffect, useRef, useState } from "react";

const HERO_POSTER = "/assets/home-motion/hero-court-poster.webp";
const HERO_VIDEO = "/assets/home-motion/hero-court-ping-pong.mp4";

export function HeroBackgroundMedia() {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    function sync() {
      if (!video) return;
      if (reduced.matches || paused || !visible || document.hidden) {
        video.pause();
        return;
      }
      if (!video.hasAttribute("src")) video.src = HERO_VIDEO;
      void video.play().catch(() => setPlaying(false));
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [paused]);

  return (
    <>
      <div className="pointer-events-none absolute inset-0 bg-slate-950" aria-hidden="true">
        <img src={HERO_POSTER} alt="" fetchPriority="high" decoding="sync" className="absolute inset-0 h-full w-full object-cover object-[center_55%]" />
        <video ref={ref} muted playsInline loop preload="none" poster={HERO_POSTER}
          onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
          className={`absolute inset-0 h-full w-full object-cover object-[center_55%] transition-opacity duration-700 motion-reduce:hidden ${playing || paused ? "opacity-100" : "opacity-0"}`} />
      </div>
      {(playing || paused) && (
        <button type="button" className="absolute bottom-5 right-5 z-20 min-h-11 rounded-full border border-white/30 bg-slate-950/75 px-4 text-xs font-medium text-white motion-reduce:hidden"
          onClick={() => setPaused(!paused)}>{paused ? "Play video" : "Pause video"}</button>
      )}
    </>
  );
}
