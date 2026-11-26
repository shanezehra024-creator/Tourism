import { useReveal } from "../../hooks/useReveal";

export default function SectionHeading({ eyebrow, title, subtitle, align = "start" }) {
  const ref = useReveal();
  return (
    <div ref={ref} className={`section-heading reveal ${align === "center" ? "is-center" : ""}`}>
      {eyebrow && <p className="section-heading-eyebrow">{eyebrow}</p>}
      <h2>{title}</h2>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}
