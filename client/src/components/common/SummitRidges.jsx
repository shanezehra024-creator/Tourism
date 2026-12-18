// Summit Night: drifting mountain ridges and stars laid over the hero photos. Decoration only.
export default function SummitRidges() {
  return (
    <svg className="summit-ridges" viewBox="0 0 1440 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <g className="summit-stars">
        <circle cx="200" cy="60" r="2" /><circle cx="420" cy="110" r="1.5" /><circle cx="760" cy="40" r="2" />
        <circle cx="1060" cy="80" r="1.5" /><circle cx="1260" cy="90" r="1.5" /><circle cx="1360" cy="200" r="2" />
      </g>
      <g className="summit-ridge-far">
        <path d="M-100 380 L120 250 L260 330 L430 170 L600 300 L760 210 L940 320 L1120 150 L1300 290 L1560 200 L1560 520 L-100 520Z" />
      </g>
      <g className="summit-ridge-near">
        <path d="M-100 430 L90 330 L280 410 L480 300 L700 420 L880 330 L1080 430 L1280 340 L1560 420 L1560 520 L-100 520Z" />
      </g>
      <path className="summit-ridge-base" d="M0 480 L240 440 L480 470 L760 430 L1040 475 L1300 445 L1440 470 L1440 520 L0 520Z" />
    </svg>
  );
}
