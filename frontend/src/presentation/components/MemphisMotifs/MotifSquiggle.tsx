// 004-design-brushup: スクイッグル（波線） (FR-003)。
import type { SVGProps } from 'react';

interface Props extends Omit<SVGProps<SVGSVGElement>, 'color' | 'width' | 'stroke'> {
  color?: string;
  width?: number;
  stroke?: number;
}

export function MotifSquiggle({
  color = '#231e1c',
  width = 120,
  stroke = 4,
  style,
  ...rest
}: Props) {
  return (
    <svg
      viewBox="0 0 120 30"
      width={width}
      aria-hidden="true"
      fill="none"
      preserveAspectRatio="none"
      style={style}
      {...rest}
    >
      <path
        d="M2 15 Q 12 2, 22 15 T 42 15 T 62 15 T 82 15 T 102 15 T 118 15"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
      />
    </svg>
  );
}
