/**
 * ContourLines — the coral topographic weave behind the home hero.
 *
 * Lines flow like water, not parallel rulers: each line carries its
 * own phase drift and amplitude variation so neighbors weave through
 * each other. Lines exist only across the visible center band — the
 * path literally doesn't extend to the edges, so there's nothing to
 * fade with a mask.
 *
 * Math is identical to the design prototype (design/jsx-2.jsx). The
 * computation is deterministic, so the SVG can be rendered server-side
 * and shipped as static markup — no client hydration needed.
 */

const W = 1600;
const H = 520;
const COUNT = 24;
const GAP = 7;
const SEGMENTS = 220;
const T_START = 0.05;
const T_END = 0.92;
const STROKE = "#FF5A45";

function envelope(t: number): number {
  const center = 0.42;
  const width = 0.30;
  const u = (t - center) / width;
  return Math.exp(-u * u);
}

function wave(t: number, lineIdx: number): number {
  const ph = lineIdx * 0.22;
  const aShift = 1 + Math.sin(lineIdx * 0.41) * 0.18;
  return (
    aShift *
    (0.50 * Math.sin(t * Math.PI * 2.6 - 0.3 + ph) +
      0.30 * Math.sin(t * Math.PI * 4.4 + 1.0 + ph * 1.3) +
      0.14 * Math.sin(t * Math.PI * 7.1 + 2.6 + ph * 0.7))
  );
}

function segAlpha(t: number): number {
  if (t < T_START || t > T_END) return 0;
  const into = (t - T_START) / 0.28;
  const outOf = (T_END - t) / 0.22;
  const a = Math.min(1, Math.max(0, Math.min(into, outOf)));
  return a * a * (3 - 2 * a);
}

type Point = { x: number; y: number; a: number };

function buildSegments(lineIdx: number, verticalOffset: number): Point[] {
  const points: Point[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const t = T_START + (T_END - T_START) * (i / SEGMENTS);
    const env = envelope(t);
    const elevation = env * (110 + wave(t, lineIdx) * 90);
    const x = t * W;
    const y = H * 0.92 - elevation + verticalOffset;
    points.push({ x, y, a: segAlpha(t) });
  }
  return points;
}

export function ContourLines() {
  const lines: Point[][] = [];
  for (let i = 0; i < COUNT; i++) {
    lines.push(buildSegments(i, -i * GAP));
  }

  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        left: "-4%",
        right: "0%",
        top: "24%",
        height: "62%",
        pointerEvents: "none",
        overflow: "hidden",
        zIndex: 1,
      }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMax slice"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          display: "block",
        }}
      >
        <g stroke={STROKE} fill="none" strokeLinecap="round" strokeWidth="0.85">
          {lines.map((pts, lineIdx) =>
            pts.slice(0, -1).map((p, idx) => {
              const next = pts[idx + 1];
              const a = (p.a + next.a) * 0.5;
              if (a <= 0.01) return null;
              return (
                <line
                  key={`${lineIdx}-${idx}`}
                  x1={p.x.toFixed(1)}
                  y1={p.y.toFixed(1)}
                  x2={next.x.toFixed(1)}
                  y2={next.y.toFixed(1)}
                  opacity={(a * 0.55).toFixed(3)}
                />
              );
            }),
          )}
        </g>
      </svg>
    </div>
  );
}
