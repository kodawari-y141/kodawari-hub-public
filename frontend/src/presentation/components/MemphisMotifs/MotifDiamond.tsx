// 004-design-brushup: ダイヤモンド形（45° 回転正方形） (FR-003)。
import type { SVGProps } from 'react';

interface Props extends Omit<SVGProps<SVGSVGElement>, 'color'> {
  color?: string;
  size?: number;
}

export function MotifDiamond({
  color = '#A31E3A',
  size = 24,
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
      <path d="M20 2 L 38 20 L 20 38 L 2 20 Z" fill={color} />
    </svg>
  );
}
