import { useCountUp } from "../../hooks/useCountUp";

export default function StatCounter({ value, suffix = "", label }) {
  const { ref, value: shown } = useCountUp(Number(value) || 0);
  return (
    <div ref={ref} className="stat">
      <div className="stat-value">{shown.toLocaleString("en-US")}{suffix}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
