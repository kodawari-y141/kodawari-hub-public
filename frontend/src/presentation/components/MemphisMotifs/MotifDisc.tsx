// 004-design-brushup: 塗り潰しの円ディスク (FR-003)。
import type { SVGProps } from 'react';

interface Props extends Omit<SVGProps<SVGSVGElement>, 'color'> {
  color?: string;
  size?: number;
}

export function MotifDisc({ color = '#A31E3A', size = 60, style, ...rest }: Props) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      aria-hidden="true"
      style={style}
      {...rest}
    >
      <circle cx="50" cy="50" r="50" fill={color} />
    </svg>
  );
}
