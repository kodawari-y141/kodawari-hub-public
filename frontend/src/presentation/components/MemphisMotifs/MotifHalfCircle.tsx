// 004-design-brushup: 半円 (FR-003)。底辺を基準とした上向き半円を任意角度で回転可能。
import type { SVGProps } from 'react';

interface Props extends Omit<SVGProps<SVGSVGElement>, 'color'> {
  color?: string;
  size?: number;
  rotate?: number;
}

export function MotifHalfCircle({
  color = '#A31E3A',
  size = 80,
  rotate = 0,
  style,
  ...rest
}: Props) {
  return (
    <svg
      viewBox="0 0 100 50"
      width={size}
      aria-hidden="true"
      style={{ transform: `rotate(${rotate}deg)`, ...style }}
      {...rest}
    >
      <path d="M0 50 A 50 50 0 0 1 100 50 Z" fill={color} />
    </svg>
  );
}
