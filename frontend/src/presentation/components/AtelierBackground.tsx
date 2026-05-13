// 004-design-brushup US1 + Phase 7.5 (FR-003a):
// ページ全体 (TopPage の <main>) を覆う Memphis 装飾レイヤー。
// 装飾自体は支援技術から無視 (aria-hidden)、内部の SVG もすべて aria-hidden を持つ。
// Phase 7.5 で配置を「ヒーロー前提の局所」から「main 全高に分散」へ変更:
//   - 上段: 大ディスク / リング / アクセントモチーフ
//   - 中段: グリッド領域に重なる squiggle / zigzag / 小モチーフ
//   - 下段: アンカーの半円ディスク / 三角形 / ドット
// density で配置するモチーフ数を 3 段で切り替え (low / medium / high)。

import type { HTMLAttributes } from 'react';
import {
  MotifDisc,
  MotifHalfCircle,
  MotifRing,
  MotifPlus,
  MotifDiamond,
  MotifSquiggle,
  MotifZigzag,
  MotifTriangle,
  MotifGrid,
} from './MemphisMotifs';

type Density = 'low' | 'medium' | 'high';

interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'aria-hidden'> {
  density?: Density;
}

export function AtelierBackground({
  density = 'medium',
  className,
  style,
  ...rest
}: Props) {
  const showMedium = density !== 'low';
  const showHigh = density === 'high';

  return (
    <div
      aria-hidden="true"
      className={['pointer-events-none absolute inset-0 overflow-hidden', className ?? '']
        .filter(Boolean)
        .join(' ')}
      style={style}
      {...rest}
    >
      {/* ===== 上段 (Hero 帯 ~ 0–35%) ===== */}
      {/* 右上の大きな半月ディスク (常時) */}
      <div className="absolute -right-[200px] -top-[260px] opacity-95">
        <MotifDisc color="#A31E3A" size={620} />
      </div>
      {/* ディスク下のリング (常時) */}
      <div className="absolute right-[90px] top-[320px]">
        <MotifRing color="#231e1c" size={70} stroke={3} />
      </div>
      {/* 左上の小モチーフ (常時) */}
      <div className="absolute left-[6%] top-[80px]" style={{ transform: 'rotate(-2deg)' }}>
        <MotifSquiggle color="#231e1c" width={140} stroke={3} />
      </div>

      {/* ===== 中段 (グリッド領域 ~ 35–75%) ===== */}
      {/* グリッド左脇 squiggle (常時) */}
      <div
        className="absolute left-[3%] top-[55%] opacity-40"
        style={{ transform: 'rotate(-6deg)' }}
      >
        <MotifSquiggle color="#231e1c" width={260} stroke={3} />
      </div>
      {/* グリッド右脇 zigzag (常時) */}
      <div className="absolute right-[3%] top-[60%] opacity-80">
        <MotifZigzag color="#A31E3A" width={150} stroke={3} />
      </div>
      {/* グリッド右上のドットグリッド (常時) */}
      <div className="absolute right-[60%] top-[44%] opacity-50">
        <MotifGrid color="#231e1c" cols={6} rows={3} gap={14} size={3} />
      </div>

      {/* ===== 下段 (フッタ帯 ~ 75–100%) ===== */}
      {/* 左下のアンカー半円 (常時) */}
      <div className="absolute -bottom-[70px] -left-[60px] opacity-90">
        <MotifHalfCircle color="#231e1c" size={200} rotate={-28} />
      </div>
      {/* 中央下のリングと三角 (常時) */}
      <div className="absolute bottom-[20%] left-[42%] opacity-70">
        <MotifTriangle color="#231e1c" size={28} rotate={18} />
      </div>
      <div className="absolute bottom-[12%] right-[24%] opacity-80">
        <MotifRing color="#A31E3A" size={48} stroke={3} />
      </div>

      {/* medium 以上で出すアクセント類 */}
      {showMedium && (
        <>
          <div className="absolute right-[130px] top-[80px] opacity-85">
            <MotifPlus color="#fdf3ec" size={20} stroke={3.5} />
          </div>
          <div className="absolute right-[200px] top-[200px] opacity-70">
            <MotifDiamond color="#fdf3ec" size={11} />
          </div>
          <div className="absolute left-[14%] top-[72px]">
            <MotifPlus color="#231e1c" size={14} stroke={2.5} />
          </div>
          <div className="absolute left-[38%] top-[90px]">
            <MotifDiamond color="#A31E3A" size={12} />
          </div>
          {/* グリッド帯の小アクセント */}
          <div className="absolute left-[8%] top-[42%]">
            <MotifPlus color="#231e1c" size={12} stroke={2.5} />
          </div>
          <div className="absolute right-[14%] top-[50%]">
            <MotifDiamond color="#A31E3A" size={10} />
          </div>
          <div className="absolute left-[50%] top-[68%] opacity-70">
            <MotifPlus color="#A31E3A" size={14} stroke={3} />
          </div>
          {/* 下段の小アクセント */}
          <div className="absolute bottom-[28%] left-[18%]">
            <MotifDiamond color="#231e1c" size={9} />
          </div>
          <div className="absolute bottom-[34%] right-[8%]">
            <MotifPlus color="#231e1c" size={14} stroke={3} />
          </div>
        </>
      )}

      {/* high のみで出す賑やかしのアクセント */}
      {showHigh && (
        <>
          <div className="absolute bottom-[80px] right-[280px]">
            <MotifPlus color="#231e1c" size={16} stroke={3} />
          </div>
          <div className="absolute bottom-[380px] right-[60px]">
            <MotifDiamond color="#231e1c" size={9} />
          </div>
          <div className="absolute left-[60%] top-[40%]">
            <MotifRing color="#A31E3A" size={44} stroke={3} />
          </div>
          <div className="absolute right-[40%] bottom-[60px] opacity-70">
            <MotifSquiggle color="#A31E3A" width={120} stroke={3} />
          </div>
        </>
      )}
    </div>
  );
}
