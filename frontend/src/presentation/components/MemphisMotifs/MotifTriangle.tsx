// 004-design-brushup: 三角形（塗り潰し） (FR-003)。
import type { SVGProps } from 'react';

interface Props extends Omit<SVGProps<SVGSVGElement>, 'color'> {
  color?: string;
  size?: number;
  rotate?: number;
}

export function MotifTriangle({
  color = '#231e1c',
  size = 60,
  rotate = 0,
  style,
  ...rest
}: Props) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      aria-hidden="true"
      style={{ transform: `rotate(${rotate}deg)`, ...style }}
      {...rest}
    >
      <path d="M50 4 L 96 92 L 4 92 Z" fill={color} />
    </svg>
  );
}
