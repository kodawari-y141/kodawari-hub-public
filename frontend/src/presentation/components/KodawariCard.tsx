// 004-design-brushup US2 (FR-009 / FR-010 / FR-011 / FR-012):
// atelier 意匠（クリーム表 × 黒系裏）の 3D フリップカード。
// 連打ガードは持たない（research 003 R6: transitionend 不発火事故の対策として愚直にトグル）。
//
// FR-012: hover で影が深まる (shadow-cardHover)、focus-visible でリング表示。
// reduced-motion 環境では index.css の @media ブロックでフリップが瞬時化される (FR-019a)。

import { useState } from 'react';
import type { KodawariCard as Card } from '../../domain/kodawari';

interface Props {
  card: Card;
}

export function KodawariCard({ card }: Props) {
  const [flipped, setFlipped] = useState(false);

  const toggle = () => setFlipped((f) => !f);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={flipped}
      className="card-3d-perspective group relative block w-full text-left shadow-atelierFront rounded-2xl transition-shadow duration-300 hover:shadow-cardHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <div
        className={`card-3d-inner relative h-44 w-full rounded-2xl ${
          flipped ? 'card-3d-flipped' : ''
        }`}
      >
        {/* 表面: クリーム × 墨色テキスト */}
        <div className="card-3d-face absolute inset-0 flex items-center justify-center overflow-hidden rounded-2xl border border-white/70 bg-gradient-to-br from-surface to-[#fdf1e5] p-6 text-textPrimary">
          <p className="text-center text-base font-medium leading-relaxed tracking-wide">
            {card.frontText}
          </p>
        </div>
        {/* 裏面: 墨色 × クリーム文字 */}
        <div className="card-3d-face card-3d-back absolute inset-0 flex flex-col justify-center overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#2a2522] to-[#1c1816] p-6 text-textOnDark shadow-atelierBack">
          <p className="text-[13.5px] font-medium leading-relaxed tracking-wide">
            {card.backText}
          </p>
          <p className="absolute bottom-3 left-6 right-6 text-xs uppercase tracking-[0.08em] opacity-75">
            — {card.nickname}
          </p>
        </div>
      </div>
    </button>
  );
}
