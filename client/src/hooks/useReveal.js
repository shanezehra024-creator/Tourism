import { useEffect, useRef } from "react";

// Usage: const ref = useReveal();  <div ref={ref} className="reveal">...</div>
// Adds "is-visible" once the element scrolls into view. Use on section headings and card grids only.
// threshold 0 + a small bottom margin: even a very tall grid (a phone, stacked cards) starts as soon as its top appears.
export function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!("IntersectionObserver" in window)) {
      el.classList.add("is-visible");
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        el.classList.add("is-visible");
        observer.disconnect();
      }
    }, { threshold: 0, rootMargin: "0px 0px -10% 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return ref;
}
