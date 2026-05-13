// 004-design-brushup: 共通の Liquid Glass コンテナ (FR-004)。
// theme で 3 種 (light / tinted / deep) を切り替え、内容にはアクセシビリティ属性を付与しない純粋なスタイラー。
// 装飾要素にロールを与えないことで、フォーム等を内側に配置したとき支援技術が二重に読み上げないようにする。

import type { ComponentPropsWithoutRef, ReactNode } from 'react';

type GlassTheme = 'light' | 'tinted' | 'deep';

interface Props extends ComponentPropsWithoutRef<'div'> {
  children: ReactNode;
  theme?: GlassTheme;
}

const THEME_CLASS: Record<GlassTheme, string> = {
  light: 'kh-glass',
  tinted: 'kh-glass-tinted',
  deep: 'kh-glass-deep',
};

export function GlassPanel({ children, theme = 'light', className, ...rest }: Props) {
  const cls = [
    THEME_CLASS[theme],
    'rounded-2xl shadow-glass',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={cls} {...rest}>
      {children}
    </div>
  );
}
