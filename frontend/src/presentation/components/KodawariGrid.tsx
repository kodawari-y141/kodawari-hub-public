// 004-design-brushup US2 (FR-007 / FR-008 / FR-016):
// 公開こだわり一覧の静的レスポンシブグリッド。旧 KodawariColumns の置換。
// - 列数: モバイル 1 / sm 2 / lg 3
// - 装飾的縦オフセット: 2 列以上 (sm:) のとき偶数番目のカードを 12px 下げる
// - 空のとき EmptyState（既存）を表示

import type { KodawariCard as Card } from '../../domain/kodawari';
import { KodawariCard } from './KodawariCard';
import { EmptyState } from './EmptyState';

interface Props {
  items: Card[];
}

export function KodawariGrid({ items }: Props) {
  if (items.length === 0) return <EmptyState />;

  return (
    <div
      data-testid="kodawari-grid"
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7 lg:grid-cols-3 lg:gap-8"
    >
      {items.map((card, i) => (
        <div
          key={card.id}
          className={i % 2 === 1 ? 'sm:translate-y-3' : ''}
        >
          <KodawariCard card={card} />
        </div>
      ))}
    </div>
  );
}
