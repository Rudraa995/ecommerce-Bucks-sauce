"use client";

import { useEffect, useState } from "react";

/**
 * Whether scroll-reveal animations should run. Starts `false` during SSR and
 * hydration so content is always visible first, then enables motion only for
 * visitors who have not asked for reduced motion.
 */
export function useMotionPlay() {
  const [play, setPlay] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPlay(!query.matches);

    update();
    query.addEventListener("change", update);

    return () => query.removeEventListener("change", update);
  }, []);

  return play;
}
