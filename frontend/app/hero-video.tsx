"use client";

import { useEffect, useRef, useState } from "react";

/** Background footage. Starts by itself unless the visitor prefers less motion, and can always be paused. */
export function HeroVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) video.current?.play().catch(() => {});
  }, []);

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  return (
    <>
      <video
        ref={video}
        className="hero-video absolute inset-x-0 top-14 h-[calc(100%-3.5rem)] w-full object-cover object-[62%_50%]"
        src="/media/hero.mp4"
        poster="/media/hero.jpg"
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden
        tabIndex={-1}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <div className="hero-shade absolute inset-0" aria-hidden />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause background video" : "Play background video"}
        className="absolute top-20 right-4 z-[1] grid h-11 w-11 place-items-center rounded-full bg-page/60 text-ink transition-colors hover:bg-page sm:top-auto sm:right-8 sm:bottom-24"
      >
        <svg viewBox="0 0 12 12" className="h-3 w-3" fill="currentColor" aria-hidden>
          {playing ? <path d="M1.5 1h3v10h-3zM7.5 1h3v10h-3z" /> : <path d="M2.5 1l8 5-8 5z" />}
        </svg>
      </button>
    </>
  );
}
