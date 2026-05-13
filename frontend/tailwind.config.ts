import type { Config } from 'tailwindcss';

// 004-design-brushup: Memphis × Liquid Glass パレットへ刷新。
// ブランド色 `#A31E3A` は踏襲、背景はクリーム `#f1e8d8`、本文は黒系の墨色 `#231e1c` を中心に置く。
// UI コンポーネントライブラリは引き続き使わず、Tailwind ユーティリティのみで配色を統一する (Constitution IV / FR-019)。
const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ブランド系（既存踏襲）
        primary: '#A31E3A',
        primaryHover: '#8A1931',
        primaryDeep: '#7A1029',
        primaryLight: '#F9E8EB',

        // 背景・サーフェス（新規）
        background: '#f1e8d8', // 全画面共通のクリーム背景
        surface: '#fdf3ec', // カード・ガラス表面の明色
        surfaceMuted: '#ede4d3', // 控えめなクリーム諧調

        // 文字色
        textPrimary: '#231e1c', // 墨に近い濃色
        textSecondary: '#6b5e57',
        textOnDark: '#f6ecdf', // 黒系背景の上に乗る明色

        // 既存 UI でも参照されているニュートラル系を温存
        border: '#E5E7EB',
      },
      fontFamily: {
        // 和文ゴシックを既定。Noto Sans JP をセルフホストし、未ロード時はシステムにフォールバック (FR-002)
        sans: ['"Noto Sans JP"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        // 既存カード影は踏襲
        card: '0 4px 12px rgba(0, 0, 0, 0.08)',
        // ガラス / atelier カード用の合成シャドウ (FR-004 / FR-011)
        glass:
          '0 1px 0 rgba(255,255,255,0.9) inset, 0 -1px 0 rgba(163,30,58,0.06) inset, 0 30px 60px -20px rgba(163,30,58,0.18), 0 8px 24px -8px rgba(60,30,30,0.12)',
        atelierFront:
          '0 1px 0 rgba(255,255,255,0.95) inset, 0 14px 32px -10px rgba(163,30,58,0.20)',
        atelierBack:
          '0 1px 0 rgba(255,255,255,0.10) inset, 0 14px 32px -10px rgba(0,0,0,0.35)',
        // FR-012: hover 時にカードの影が深まる
        cardHover:
          '0 1px 0 rgba(255,255,255,0.95) inset, 0 22px 44px -12px rgba(163,30,58,0.28)',
      },
    },
  },
  plugins: [],
};

export default config;
