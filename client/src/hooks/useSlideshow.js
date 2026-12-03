import { useCallback, useEffect, useState } from "react";

// Usage: const { index, goTo } = useSlideshow(slides.length, 5000, paused);
// Moves to the next slide every `interval` ms, unless `paused`. Clicking a dot (goTo) restarts the timer.
// The slideshow keeps playing even if the device has "reduce motion" on (the CSS then switches photos instantly
// instead of fading), and the visitor can always pause it with the hero's pause button.
export function useSlideshow(count, interval = 5000, paused = false) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (count < 2 || paused) return undefined;
    const id = setTimeout(() => setIndex((i) => (i + 1) % count), interval);
    return () => clearTimeout(id);
  }, [count, interval, index, paused]);

  const goTo = useCallback((i) => setIndex(i), []);
  return { index: count ? index % count : 0, goTo };
}
