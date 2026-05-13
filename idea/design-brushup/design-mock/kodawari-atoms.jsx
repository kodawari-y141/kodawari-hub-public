// Shared Kodawari Hub atoms: liquid-glass form, flippable card.
// Variants live in kodawari-variants.jsx.

const { useState, useEffect, useRef } = React;

// Sample こだわり cards — 表 (short rule) / 裏 (story or detail) / author optional
const SAMPLE_CARDS = [
  {
    front: '入浴後の保湿はバスタオル前に',
    back: '水気を残したまま 30 秒以内に塗ると、肌の上で乳化してしっとり感が全然違う。',
    author: 'みお',
  },
  {
    front: '名刺はもらった日のうちにメモを書く',
    back: '記憶の鮮度は 24 時間で半減する。会話内容を裏に三行、これだけで次の打ち合わせが変わる。',
    author: 'ケンタ',
  },
  {
    front: '帰り道に10分の散歩を組み込む',
    back: '意志ではなく動線で運動を確保する。最寄りの一つ手前で降りるルールを 3 年継続中。',
    author: 'つばさ',
  },
  {
    front: '熱すぎると渋み、低すぎると香りが立たない',
    back: '温度計をキッチンに常設。煎茶は 70℃、紅茶は 95℃。淹れ分けが習慣になった。',
    author: 'あかり',
  },
  {
    front: 'スニーカーは雨の日に履かない',
    back: '濡れて乾くを繰り返すと素材の寿命が一気に縮む。雨用の一足を別に持つだけで長持ち。',
    author: 'りく',
  },
  {
    front: 'タオルは一年で総入れ替え',
    back: 'ふんわり感は使い始め半年がピーク。誕生月に全交換、古いものは雑巾に降格させている。',
    author: 'えま',
  },
];

// ────────────────────────────────────────────────────────────────────
// Liquid Glass surface — uses backdrop-filter for the frosted effect.
// theme: 'light' | 'tinted' | 'deep'
function GlassSurface({ children, style, className = '', theme = 'light', radius = 24 }) {
  const themes = {
    light: {
      background:
        'linear-gradient(135deg, rgba(255,251,243,0.88) 0%, rgba(252,243,230,0.82) 100%)',
      border: '1px solid rgba(255,255,255,0.75)',
      shadow: [
        '0 1px 0 rgba(255,255,255,0.9) inset',
        '0 -1px 0 rgba(163,30,58,0.06) inset',
        '0 30px 60px -20px rgba(163,30,58,0.18)',
        '0 8px 24px -8px rgba(60,30,30,0.12)',
      ].join(','),
    },
    tinted: {
      background:
        'linear-gradient(135deg, rgba(255,238,232,0.55) 0%, rgba(248,225,220,0.35) 100%)',
      border: '1px solid rgba(255,255,255,0.55)',
      shadow: [
        '0 1px 0 rgba(255,255,255,0.7) inset',
        '0 -1px 0 rgba(163,30,58,0.10) inset',
        '0 24px 48px -16px rgba(163,30,58,0.22)',
      ].join(','),
    },
    deep: {
      background:
        'linear-gradient(135deg, rgba(163,30,58,0.85) 0%, rgba(122,16,41,0.92) 100%)',
      border: '1px solid rgba(255,255,255,0.18)',
      shadow: [
        '0 1px 0 rgba(255,255,255,0.20) inset',
        '0 -1px 0 rgba(0,0,0,0.18) inset',
        '0 24px 48px -16px rgba(122,16,41,0.45)',
      ].join(','),
    },
  };
  const t = themes[theme];
  return (
    <div
      className={className}
      style={{
        position: 'relative',
        borderRadius: radius,
        background: t.background,
        backdropFilter: 'blur(20px) saturate(1.4)',
        WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
        border: t.border,
        boxShadow: t.shadow,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────
// Card — flips on click. Front = short rule. Back = detail + author.
// variant controls the visual flavor (salon | atelier | stage)
function FlipCard({ card, variant = 'salon', size = { w: 280, h: 170 }, motif }) {
  const [flipped, setFlipped] = useState(false);

  const faceBase = {
    position: 'absolute',
    inset: 0,
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
    borderRadius: 18,
    padding: '20px 22px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    overflow: 'hidden',
  };

  const fronts = {
    salon: {
      background:
        'linear-gradient(135deg, rgba(255,252,246,0.78) 0%, rgba(252,244,232,0.62) 100%)',
      border: '1px solid rgba(255,255,255,0.8)',
      boxShadow:
        '0 1px 0 rgba(255,255,255,0.95) inset, 0 12px 28px -10px rgba(163,30,58,0.15), 0 4px 12px -4px rgba(60,30,30,0.08)',
      color: '#2a2522',
    },
    atelier: {
      background:
        'linear-gradient(140deg, rgba(255,250,242,0.94) 0%, rgba(253,241,229,0.88) 100%)',
      border: '1px solid rgba(255,255,255,0.78)',
      boxShadow:
        '0 1px 0 rgba(255,255,255,0.95) inset, 0 14px 32px -10px rgba(163,30,58,0.20)',
      color: '#231e1c',
    },
    stage: {
      background:
        'linear-gradient(150deg, rgba(255,245,232,0.70) 0%, rgba(255,255,255,0.30) 100%)',
      border: '1px solid rgba(255,255,255,0.55)',
      boxShadow:
        '0 1px 0 rgba(255,255,255,0.85) inset, 0 20px 40px -16px rgba(122,16,41,0.25)',
      color: '#241f1c',
    },
  };

  const backs = {
    salon: {
      background:
        'linear-gradient(135deg, rgba(163,30,58,0.92) 0%, rgba(122,16,41,0.96) 100%)',
      border: '1px solid rgba(255,255,255,0.18)',
      boxShadow: '0 1px 0 rgba(255,255,255,0.18) inset, 0 12px 28px -10px rgba(122,16,41,0.45)',
      color: '#fdf3ec',
    },
    atelier: {
      background:
        'linear-gradient(140deg, rgba(42,37,34,0.96) 0%, rgba(28,24,22,0.98) 100%)',
      border: '1px solid rgba(255,255,255,0.10)',
      boxShadow: '0 1px 0 rgba(255,255,255,0.10) inset, 0 14px 32px -10px rgba(0,0,0,0.35)',
      color: '#f6ecdf',
    },
    stage: {
      background:
        'linear-gradient(150deg, rgba(163,30,58,0.94) 0%, rgba(91,12,30,0.98) 100%)',
      border: '1px solid rgba(255,255,255,0.18)',
      boxShadow: '0 1px 0 rgba(255,255,255,0.20) inset, 0 20px 40px -16px rgba(91,12,30,0.50)',
      color: '#fbf2e8',
    },
  };

  return (
    <div
      onClick={() => setFlipped(!flipped)}
      style={{
        width: size.w,
        height: size.h,
        perspective: 1200,
        transformStyle: 'preserve-3d',
        cursor: 'pointer',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transformStyle: 'preserve-3d',
          transition: 'transform 0.7s cubic-bezier(0.2, 0.7, 0.2, 1)',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* Front */}
        <div style={{ ...faceBase, ...fronts[variant] }}>
          {motif && (
            <div style={{ position: 'absolute', pointerEvents: 'none', ...motif.style }}>
              {motif.el}
            </div>
          )}
          <div
            style={{
              fontSize: 16,
              fontWeight: 600,
              lineHeight: 1.65,
              letterSpacing: '0.01em',
              textWrap: 'pretty',
              position: 'relative',
            }}
          >
            {card.front}
          </div>
        </div>
        {/* Back */}
        <div
          style={{
            ...faceBase,
            ...backs[variant],
            transform: 'rotateY(180deg)',
          }}
        >
          <div
            style={{
              fontSize: 13.5,
              lineHeight: 1.7,
              fontWeight: 500,
              letterSpacing: '0.005em',
              textWrap: 'pretty',
            }}
          >
            {card.back}
          </div>
          <div
            style={{
              position: 'absolute',
              bottom: 14,
              left: 22,
              right: 22,
              fontSize: 11.5,
              opacity: 0.75,
              letterSpacing: '0.08em',
            }}
          >
            — {card.author}
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { GlassSurface, FlipCard, SAMPLE_CARDS });
