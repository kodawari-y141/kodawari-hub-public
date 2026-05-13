// 004-design-brushup: プラス記号（十字） (FR-003)。
import type { SVGProps } from 'react';

interface Props extends Omit<SVGProps<SVGSVGElement>, 'color' | 'stroke'> {
  color?: string;
  size?: number;
  stroke?: number;
}

export function MotifPlus({
  color = '#A31E3A',
  size = 28,
  stroke = 5,
  style,
  ...rest
}: Props) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      aria-hidden="true"
      style={style}
      {...rest}
    >
      <path
        d={`M20 ${stroke / 2} V ${40 - stroke / 2} M ${stroke / 2} 20 H ${40 - stroke / 2}`}
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
      />
    </svg>
  );
}
