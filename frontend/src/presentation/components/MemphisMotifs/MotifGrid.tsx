// 004-design-brushup: ドットグリッド (FR-003)。
import type { SVGProps } from 'react';

interface Props extends Omit<SVGProps<SVGSVGElement>, 'color'> {
  color?: string;
  cols?: number;
  rows?: number;
  gap?: number;
  size?: number;
}

export function MotifGrid({
  color = '#231e1c',
  cols = 5,
  rows = 4,
  gap = 16,
  size = 6,
  style,
  ...rest
}: Props) {
  const total = cols * rows;
  return (
    <svg
      width={cols * gap}
      height={rows * gap}
      aria-hidden="true"
      style={style}
      {...rest}
    >
      {Array.from({ length: total }).map((_, i) => {
        const x = (i % cols) * gap + gap / 2;
        const y = Math.floor(i / cols) * gap + gap / 2;
        return <circle key={i} cx={x} cy={y} r={size / 2} fill={color} />;
      })}
    </svg>
  );
}
