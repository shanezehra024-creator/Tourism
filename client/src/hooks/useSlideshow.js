import { useCallback, useEffect, useState } from "react";

// Usage: const { index, goTo } = useSlideshow(slides.length, 5000);
// Moves to the next slide every `interval` ms. Clicking a dot (goTo) restarts the timer.
// With "reduce motion" turned on in the device settings it stays on the first slide.
export function useSlideshow(count, interval = 5000) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (count < 2) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const id = setTimeout(() => setIndex((i) => (i + 1) % count), interval);
    return () => clearTimeout(id);
  }, [count, interval, index]);

  const goTo = useCallback((i) => setIndex(i), []);
  return { index: count ? index % count : 0, goTo };
}
