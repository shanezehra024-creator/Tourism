import { useEffect, useRef, useState } from "react";
import { useLang } from "../../../hooks/useLang";
import { resolveImageUrl } from "../../../services/uploadApi";
import "../trips.css";

function Thumb({ image, onOpen }) {
  const { t } = useLang();
  const [failed, setFailed] = useState(false);
  return (
    <button type="button" className="gallery-item" onClick={onOpen} aria-label={image.caption || t("gallery.open")}>
      {!failed && <img src={resolveImageUrl(image.url)} alt={image.caption || ""} loading="lazy" onError={() => setFailed(true)} />}
    </button>
  );
}

// props: images ([{ url, caption, region }]). Click a photo to open the lightbox (arrows, Esc and swipe-free buttons).
export default function GalleryGrid({ images }) {
  const { t } = useLang();
  const [open, setOpen] = useState(-1);
  const closeRef = useRef(null);
  const count = images?.length || 0;
  const isOpen = open >= 0;

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(-1);
      if (e.key === "ArrowRight") setOpen((i) => (i + 1) % count);
      if (e.key === "ArrowLeft") setOpen((i) => (i - 1 + count) % count);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [isOpen, count]);

  if (!count) return null;
  const current = isOpen ? images[open] : null;
  const step = (e, delta) => { e.stopPropagation(); setOpen((i) => (i + delta + count) % count); };

  return (
    <>
      <div className="gallery-grid">
        {images.map((img, i) => <Thumb key={img._id || img.url} image={img} onOpen={() => setOpen(i)} />)}
      </div>
      {current && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={t("gallery.viewer")} onClick={() => setOpen(-1)}>
          <button ref={closeRef} type="button" className="lightbox-btn lightbox-close" aria-label={t("gallery.close")} onClick={(e) => { e.stopPropagation(); setOpen(-1); }}>✕</button>
          {count > 1 && <button type="button" className="lightbox-btn lightbox-prev" aria-label={t("gallery.prev")} onClick={(e) => step(e, -1)}>‹</button>}
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={resolveImageUrl(current.url)} alt={current.caption || ""} />
            {current.caption && <figcaption>{current.caption}</figcaption>}
          </figure>
          {count > 1 && <button type="button" className="lightbox-btn lightbox-next" aria-label={t("gallery.next")} onClick={(e) => step(e, 1)}>›</button>}
        </div>
      )}
    </>
  );
}
