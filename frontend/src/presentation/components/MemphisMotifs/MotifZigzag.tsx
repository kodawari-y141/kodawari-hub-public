// 004-design-brushup: ジグザグ（折れ線） (FR-003)。
import type { SVGProps } from 'react';

interface Props extends Omit<SVGProps<SVGSVGElement>, 'color' | 'width' | 'stroke'> {
  color?: string;
  width?: number;
  stroke?: number;
}

export function MotifZigzag({
  color = '#231e1c',
  width = 120,
  stroke = 4,
  style,
  ...rest
}: Props) {
  return (
    <svg
      viewBox="0 0 120 24"
      width={width}
      aria-hidden="true"
      fill="none"
      preserveAspectRatio="none"
      style={style}
      {...rest}
    >
      <path
        d="M2 20 L 12 4 L 22 20 L 32 4 L 42 20 L 52 4 L 62 20 L 72 4 L 82 20 L 92 4 L 102 20 L 112 4 L 118 12"
        stroke={color}
        strokeWidth={stroke}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
