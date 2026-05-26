/**
 * Abstract technical-drawing diagrams for the home tutorial.
 * Pure line-art in ink-secondary on the base ground; one coral tick
 * per diagram acts as the printer's mark.
 *
 * Translated as-is from design/jsx-1.jsx.
 */

const STROKE = "#5C5C56";
const FAINT = "#C9C7C0";
const CORAL = "#FF5A45";

export function DiagramAdd() {
  return (
    <svg
      viewBox="0 0 240 140"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      stroke={STROKE}
      strokeWidth="1"
    >
      <g>
        <rect x="20" y="32" width="44" height="56" rx="3" />
        <line x1="28" y1="44" x2="56" y2="44" stroke={FAINT} />
        <line x1="28" y1="52" x2="56" y2="52" stroke={FAINT} />
        <line x1="28" y1="60" x2="50" y2="60" stroke={FAINT} />
        <line x1="28" y1="68" x2="56" y2="68" stroke={FAINT} />
        <line x1="28" y1="76" x2="44" y2="76" stroke={FAINT} />
      </g>
      <g transform="translate(54 -10) rotate(8)">
        <rect x="20" y="32" width="44" height="56" rx="3" />
        <circle cx="42" cy="58" r="6" stroke={FAINT} />
      </g>
      <g transform="translate(108 18) rotate(-4)">
        <rect x="20" y="32" width="44" height="56" rx="3" />
        <line x1="28" y1="50" x2="56" y2="50" stroke={FAINT} />
        <line x1="28" y1="60" x2="48" y2="60" stroke={FAINT} />
      </g>
      <rect x="186" y="46" width="36" height="36" rx="2" />
      <line x1="186" y1="64" x2="222" y2="64" stroke={FAINT} />
      <line x1="204" y1="46" x2="204" y2="82" stroke={FAINT} />
      <line x1="170" y1="64" x2="182" y2="64" />
      <polyline points="178,60 182,64 178,68" />
      <line x1="200" y1="38" x2="208" y2="38" stroke={CORAL} strokeWidth="1.2" />
    </svg>
  );
}

export function DiagramRead() {
  const cols = 11;
  const rows = 6;
  const dots: React.ReactElement[] = [];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const cx = 40 + c * 16;
      const cy = 36 + r * 14;
      const past = c < 6;
      dots.push(
        <circle
          key={`${c}-${r}`}
          cx={cx}
          cy={cy}
          r={past ? 1.4 : 1}
          opacity={past ? 1 : 0.4}
        />,
      );
    }
  }
  return (
    <svg
      viewBox="0 0 240 140"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      stroke={STROKE}
      strokeWidth="1"
    >
      <rect x="28" y="24" width="184" height="92" rx="3" />
      <g fill={STROKE} stroke="none">
        {dots}
      </g>
      <line x1="132" y1="20" x2="132" y2="120" stroke={CORAL} strokeWidth="1.2" />
      <line x1="28" y1="124" x2="42" y2="124" stroke={FAINT} />
      <line x1="198" y1="124" x2="212" y2="124" stroke={FAINT} />
      <text
        x="28"
        y="134"
        fontFamily="Geist Mono, monospace"
        fontSize="7"
        fill={FAINT}
        letterSpacing="0.1em"
      >
        00:00
      </text>
      <text
        x="194"
        y="134"
        fontFamily="Geist Mono, monospace"
        fontSize="7"
        fill={FAINT}
        letterSpacing="0.1em"
      >
        04:12
      </text>
    </svg>
  );
}

export function DiagramCodex() {
  return (
    <svg
      viewBox="0 0 240 140"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      stroke={STROKE}
      strokeWidth="1"
    >
      <rect x="60" y="16" width="120" height="112" rx="3" />
      <line x1="72" y1="32" x2="120" y2="32" strokeWidth="2" />
      <line x1="72" y1="44" x2="168" y2="44" stroke={FAINT} />
      <line x1="72" y1="52" x2="160" y2="52" stroke={FAINT} />
      <line x1="72" y1="60" x2="150" y2="60" stroke={FAINT} />

      <line x1="72" y1="76" x2="100" y2="76" strokeWidth="2" stroke={CORAL} />
      <line x1="72" y1="86" x2="168" y2="86" stroke={FAINT} />
      <line x1="72" y1="94" x2="164" y2="94" stroke={FAINT} />
      <line x1="72" y1="102" x2="140" y2="102" stroke={FAINT} />

      <line x1="72" y1="116" x2="112" y2="116" strokeWidth="2" />

      <line x1="60" y1="40" x2="56" y2="40" stroke={FAINT} />
      <line x1="60" y1="80" x2="56" y2="80" stroke={FAINT} />
      <line x1="60" y1="120" x2="56" y2="120" stroke={FAINT} />
    </svg>
  );
}

export function DiagramOutput() {
  return (
    <svg
      viewBox="0 0 240 140"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      stroke={STROKE}
      strokeWidth="1"
    >
      <circle cx="44" cy="70" r="6" />
      <circle cx="44" cy="70" r="2" fill={STROKE} stroke="none" />

      <path d="M 50 70 C 90 70, 90 36, 130 36" />
      <path d="M 50 70 C 90 70, 90 104, 130 104" />

      <rect x="130" y="20" width="92" height="34" rx="3" />
      <line x1="142" y1="32" x2="186" y2="32" stroke={FAINT} />
      <line x1="142" y1="40" x2="200" y2="40" stroke={FAINT} />
      <line x1="142" y1="46" x2="174" y2="46" stroke={FAINT} />
      <text
        x="142"
        y="28"
        fontFamily="Geist Mono, monospace"
        fontSize="6"
        fill={FAINT}
        letterSpacing="0.12em"
      >
        PLAN
      </text>

      <rect x="130" y="88" width="92" height="34" rx="3" />
      <text
        x="142"
        y="103"
        fontFamily="Geist, sans-serif"
        fontSize="9"
        fill={STROKE}
        letterSpacing="-0.01em"
      >
        &ldquo;Slow is the point.&rdquo;
      </text>
      <line x1="142" y1="112" x2="180" y2="112" stroke={FAINT} />

      <line x1="214" y1="14" x2="222" y2="14" stroke={CORAL} strokeWidth="1.2" />
    </svg>
  );
}
