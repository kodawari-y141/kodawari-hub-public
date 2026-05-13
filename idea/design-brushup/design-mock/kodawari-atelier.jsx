// Kodawari Hub — Atelier variant.
// Editorial layout: upper half = big slogan typography (Memphis-framed),
// lower half = glass form + card grid. Strictly mirrors the original
// screen's feature set — brand wordmark, nickname form, card grid.

const { useState, useEffect } = React;

function AtelierBackground({ density = 'medium' }) {
  // Motifs are placed AROUND the slogan zone (header + clamp(56,7.2vw,104)px×2 lines)
  // so the typography stays legible. The right edge is anchored by a big red
  // half-disc, the lower band carries the squiggle/grid/zigzag/triangle.
  const d = density;
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        background: '#f1e8d8',
      }}
    >
      {/* Top-right big half-disc — main anchor, sits behind the headline's right side */}
      <div style={{ position: 'absolute', top: -260, right: -200 }}>
        <MotifDisc color="#A31E3A" size={620} style={{ opacity: 0.96 }} />
      </div>
      {/* Small ornament tucked just below the disc */}
      <div style={{ position: 'absolute', top: 320, right: 90 }}>
        <MotifRing color="#231e1c" size={70} stroke={3} />
      </div>
      {/* Tiny accents inside the upper-right red field */}
      {d !== 'low' && (
        <>
          <div style={{ position: 'absolute', top: 80, right: 130 }}>
            <MotifPlus color="#fdf3ec" size={20} stroke={3.5} style={{ opacity: 0.85 }} />
          </div>
          <div style={{ position: 'absolute', top: 200, right: 200 }}>
            <MotifDiamond color="#fdf3ec" size={11} style={{ opacity: 0.7 }} />
          </div>
        </>
      )}

      {/* Top-left tiny accents (well above the slogan baseline area) */}
      {d !== 'low' && (
        <>
          <div style={{ position: 'absolute', top: 90, left: '38%' }}>
            <MotifDiamond color="#A31E3A" size={12} />
          </div>
          <div style={{ position: 'absolute', top: 72, left: '14%' }}>
            <MotifPlus color="#231e1c" size={14} stroke={2.5} />
          </div>
        </>
      )}

      {/* Mid-band squiggle — sits between slogan and form */}
      <div
        style={{
          position: 'absolute',
          top: 'calc(48% + 0px)',
          left: '6%',
          transform: 'rotate(-6deg)',
          opacity: 0.45,
        }}
      >
        <MotifSquiggle color="#231e1c" width={300} stroke={3} />
      </div>

      {/* Lower zone (cards area background) */}
      {(d === 'medium' || d === 'high') && (
        <div style={{ position: 'absolute', bottom: 280, left: 56, opacity: 0.55 }}>
          <MotifGrid color="#231e1c" cols={5} rows={4} gap={14} size={3} />
        </div>
      )}
      {d !== 'low' && (
        <>
          <div style={{ position: 'absolute', bottom: 200, right: 100 }}>
            <MotifZigzag color="#A31E3A" width={130} stroke={3} style={{ opacity: 0.9 }} />
          </div>
          <div style={{ position: 'absolute', bottom: 340, right: 320 }}>
            <MotifTriangle color="#231e1c" size={32} rotate={18} style={{ opacity: 0.7 }} />
          </div>
          <div style={{ position: 'absolute', bottom: 120, left: '46%' }}>
            <MotifDiamond color="#A31E3A" size={12} />
          </div>
        </>
      )}

      {d === 'high' && (
        <>
          <div style={{ position: 'absolute', bottom: 420, left: '38%' }}>
            <MotifArc color="#A31E3A" size={64} stroke={4} rotate={140} style={{ opacity: 0.7 }} />
          </div>
          <div style={{ position: 'absolute', bottom: 80, right: 280 }}>
            <MotifPlus color="#231e1c" size={16} stroke={3} />
          </div>
          <div style={{ position: 'absolute', bottom: 380, right: 60 }}>
            <MotifDiamond color="#231e1c" size={9} />
          </div>
        </>
      )}

      {/* Bottom-left anchor */}
      <div style={{ position: 'absolute', bottom: -70, left: -60 }}>
        <MotifHalfCircle color="#231e1c" size={200} rotate={-28} style={{ opacity: 0.92 }} />
      </div>
    </div>
  );
}

function KodawariAtelier({ density = 'medium' }) {
  const [nick, setNick] = useState('');

  const primary = '#A31E3A';

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        minHeight: '100%',
        overflow: 'hidden',
        background: '#f1e8d8',
        fontFamily: '"Noto Sans JP", system-ui, sans-serif',
        color: '#231e1c',
      }}
    >
      <AtelierBackground density={density} />

      {/* Header — brand wordmark only */}
      <header style={{ position: 'relative', padding: '28px 64px 0', zIndex: 2 }}>
        <span
          style={{
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: '-0.005em',
            color: '#231e1c',
          }}
        >
          Kodawari
          <span style={{ color: primary }}>·</span>
          Hub
        </span>
      </header>

      {/* Hero — slogan (left) + glass form (right), side-by-side */}
      <section
        style={{
          position: 'relative',
          padding: '48px 64px 0',
          zIndex: 2,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.35fr 1fr',
            gap: 48,
            alignItems: 'center',
          }}
        >
          {/* Slogan */}
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 'clamp(44px, 5.4vw, 80px)',
                fontWeight: 900,
                lineHeight: 1.04,
                letterSpacing: '-0.02em',
                color: '#231e1c',
                textWrap: 'balance',
              }}
            >
              <span style={{ color: primary, position: 'relative' }}>
                こだわり
                <span
                  aria-hidden
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: '-0.06em',
                    height: '0.10em',
                    background: primary,
                    opacity: 0.18,
                    borderRadius: 6,
                  }}
                />
              </span>
              を知って
              <br />
              <span style={{ color: primary, position: 'relative' }}>
                カチ
                <span
                  aria-hidden
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: '-0.06em',
                    height: '0.10em',
                    background: primary,
                    opacity: 0.18,
                    borderRadius: 6,
                  }}
                />
              </span>
              の共有<span style={{ color: primary }}>.</span>
            </h1>

            {/* Tiny ornament strip below slogan */}
            <div
              style={{
                marginTop: 22,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                opacity: 0.85,
              }}
            >
              <MotifSquiggle color={primary} width={52} stroke={2.5} />
              <MotifDiamond color="#231e1c" size={8} />
              <MotifPlus color={primary} size={14} stroke={2.5} />
              <MotifDiamond color="#231e1c" size={6} />
            </div>
          </div>

          {/* Glass form */}
          <GlassSurface theme="light" radius={22} style={{ padding: '24px 26px' }}>
            <label
              style={{
                display: 'block',
                fontSize: 11,
                letterSpacing: '0.18em',
                color: 'rgba(35,30,28,0.65)',
                marginBottom: 8,
                fontWeight: 700,
              }}
            >
              ニックネーム
            </label>
            <div
              style={{
                background: 'rgba(255,255,255,0.82)',
                borderRadius: 12,
                border: '1px solid rgba(163,30,58,0.22)',
                boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.04)',
                marginBottom: 14,
              }}
            >
              <input
                value={nick}
                onChange={(e) => setNick(e.target.value)}
                style={{
                  width: '100%',
                  padding: '13px 16px',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: 15,
                  fontFamily: 'inherit',
                  color: '#231e1c',
                }}
              />
            </div>
            <button
              style={{
                width: '100%',
                padding: '14px 28px',
                background:
                  'linear-gradient(135deg, #B82647 0%, #A31E3A 55%, #831028 100%)',
                color: '#fdf3ec',
                border: '1px solid rgba(255,255,255,0.22)',
                borderRadius: 12,
                fontSize: 14.5,
                fontWeight: 700,
                letterSpacing: '0.06em',
                cursor: 'pointer',
                boxShadow:
                  '0 1px 0 rgba(255,255,255,0.25) inset, 0 12px 26px -10px rgba(163,30,58,0.55)',
                fontFamily: 'inherit',
              }}
            >
              はじめる
            </button>
          </GlassSurface>
        </div>
      </section>

      {/* Cards grid — no section heading */}
      <section style={{ position: 'relative', padding: '40px 64px 56px', zIndex: 2 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 22,
          }}
        >
          {SAMPLE_CARDS.map((c, i) => (
            <div
              key={i}
              style={{
                transform: `translateY(${i % 2 === 1 ? 12 : 0}px)`,
                transformStyle: 'preserve-3d',
              }}
            >
              <FlipCard card={c} variant="atelier" size={{ w: 'auto', h: 178 }} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

Object.assign(window, { KodawariAtelier });
