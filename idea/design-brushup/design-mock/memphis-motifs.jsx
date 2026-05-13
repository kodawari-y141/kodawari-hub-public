// Memphis-style decorative SVG motifs — reusable.
// All shapes accept color/size/style overrides.

const MotifSquiggle = ({ color = '#2a2522', width = 120, stroke = 4, style }) => (
  <svg viewBox="0 0 120 30" width={width} style={style} fill="none" preserveAspectRatio="none">
    <path
      d="M2 15 Q 12 2, 22 15 T 42 15 T 62 15 T 82 15 T 102 15 T 118 15"
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
    />
  </svg>
);

const MotifZigzag = ({ color = '#2a2522', width = 120, stroke = 4, style }) => (
  <svg viewBox="0 0 120 24" width={width} style={style} fill="none" preserveAspectRatio="none">
    <path
      d="M2 20 L 12 4 L 22 20 L 32 4 L 42 20 L 52 4 L 62 20 L 72 4 L 82 20 L 92 4 L 102 20 L 112 4 L 118 12"
      stroke={color}
      strokeWidth={stroke}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  </svg>
);

const MotifHalfCircle = ({ color = '#A31E3A', size = 80, style, rotate = 0 }) => (
  <svg viewBox="0 0 100 50" width={size} style={{ transform: `rotate(${rotate}deg)`, ...style }}>
    <path d="M0 50 A 50 50 0 0 1 100 50 Z" fill={color} />
  </svg>
);

const MotifRing = ({ color = '#A31E3A', size = 80, stroke = 6, style }) => (
  <svg viewBox="0 0 100 100" width={size} style={style}>
    <circle cx="50" cy="50" r={50 - stroke / 2} fill="none" stroke={color} strokeWidth={stroke} />
  </svg>
);

const MotifDisc = ({ color = '#A31E3A', size = 60, style }) => (
  <svg viewBox="0 0 100 100" width={size} style={style}>
    <circle cx="50" cy="50" r="50" fill={color} />
  </svg>
);

const MotifTriangle = ({ color = '#2a2522', size = 60, style, rotate = 0 }) => (
  <svg viewBox="0 0 100 100" width={size} style={{ transform: `rotate(${rotate}deg)`, ...style }}>
    <path d="M50 4 L 96 92 L 4 92 Z" fill={color} />
  </svg>
);

const MotifDiamond = ({ color = '#A31E3A', size = 24, style }) => (
  <svg viewBox="0 0 40 40" width={size} style={style}>
    <path d="M20 2 L 38 20 L 20 38 L 2 20 Z" fill={color} />
  </svg>
);

const MotifPlus = ({ color = '#A31E3A', size = 28, stroke = 5, style }) => (
  <svg viewBox="0 0 40 40" width={size} style={style}>
    <path
      d={`M20 ${stroke / 2} V ${40 - stroke / 2} M ${stroke / 2} 20 H ${40 - stroke / 2}`}
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
    />
  </svg>
);

const MotifDots = ({ color = '#2a2522', cols = 4, rows = 4, gap = 14, size = 4, style }) => (
  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${gap}px)`, gap: `${gap - size}px ${gap - size}px`, ...style }}>
    {Array.from({ length: cols * rows }).map((_, i) => (
      <span key={i} style={{ width: size, height: size, borderRadius: '50%', background: color }} />
    ))}
  </div>
);

const MotifStripes = ({ color = '#A31E3A', width = 80, height = 80, count = 5, angle = -20, style }) => (
  <svg viewBox="0 0 80 80" width={width} height={height} style={{ transform: `rotate(${angle}deg)`, ...style }}>
    {Array.from({ length: count }).map((_, i) => (
      <rect key={i} x={i * (80 / count) + 2} y="0" width={80 / count / 2.2} height="80" fill={color} />
    ))}
  </svg>
);

const MotifArc = ({ color = '#A31E3A', size = 100, stroke = 6, style, rotate = 0 }) => (
  <svg viewBox="0 0 100 100" width={size} style={{ transform: `rotate(${rotate}deg)`, ...style }} fill="none">
    <path d="M5 50 A 45 45 0 0 1 95 50" stroke={color} strokeWidth={stroke} strokeLinecap="round" />
  </svg>
);

const MotifGrid = ({ color = '#2a2522', cols = 5, rows = 4, gap = 16, size = 6, style }) => (
  <svg width={cols * gap} height={rows * gap} style={style}>
    {Array.from({ length: cols * rows }).map((_, i) => {
      const x = (i % cols) * gap + gap / 2;
      const y = Math.floor(i / cols) * gap + gap / 2;
      return <circle key={i} cx={x} cy={y} r={size / 2} fill={color} />;
    })}
  </svg>
);

Object.assign(window, {
  MotifSquiggle, MotifZigzag, MotifHalfCircle, MotifRing, MotifDisc,
  MotifTriangle, MotifDiamond, MotifPlus, MotifDots, MotifStripes,
  MotifArc, MotifGrid,
});
