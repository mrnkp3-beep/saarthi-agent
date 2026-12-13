import { useEffect, useState } from "react";

/** Cycles through `length` items; never starts for people who prefer reduced motion, and can be paused. */
export function useRotation(length: number, interval: number) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setIndex((value) => (value + 1) % length), interval);
    return () => clearInterval(id);
  }, [playing, length, interval]);
  return { index, playing, toggle: () => setPlaying((value) => !value) };
}
