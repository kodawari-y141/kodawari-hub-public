// 004-design-brushup: リング（線のみの円） (FR-003)。
import type { SVGProps } from 'react';

interface Props extends Omit<SVGProps<SVGSVGElement>, 'color' | 'stroke'> {
  color?: string;
  size?: number;
  stroke?: number;
}

export function MotifRing({
  color = '#A31E3A',
  size = 80,
  stroke = 6,
  style,
  ...rest
}: Props) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      aria-hidden="true"
      style={style}
      {...rest}
    >
      <circle
        cx="50"
        cy="50"
        r={50 - stroke / 2}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
      />
    </svg>
  );
}
