// US1: ヒーロー領域 (FR-005 / FR-006)
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider } from '../../hooks/auth-context';
import type { GetMe } from '../../hooks/auth-context';
import { HeroSection } from '../HeroSection';

const unauth: GetMe = async () => ({ ok: true, value: null });
const authed: GetMe = async () => ({
  ok: true,
  value: { user: { id: 'u1', nickname: 'やまだ' } },
});

describe('HeroSection', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the brand wordmark "Kodawari · Hub"', async () => {
    render(
      <AuthProvider getMe={unauth}>
        <HeroSection />
      </AuthProvider>,
    );
    await waitFor(() => {
      expect(screen.getByText(/Kodawari/)).toBeInTheDocument();
      expect(screen.getByText(/Hub/)).toBeInTheDocument();
    });
  });

  it('renders slogan keywords "こだわり" and "カチ" with brand-color emphasis (FR-006)', async () => {
    render(
      <AuthProvider getMe={unauth}>
        <HeroSection />
      </AuthProvider>,
    );
    await waitFor(() => {
      // 「こだわり」「カチ」が data-emphasis="brand" 属性付きで描画される
      const emphasized = screen.getAllByTestId('slogan-emphasis');
      const texts = emphasized.map((el) => el.textContent ?? '');
      expect(texts).toContain('こだわり');
      expect(texts).toContain('カチ');
      // ブランド色クラス (text-primary) が適用されている
      emphasized.forEach((el) => {
        expect(el.className).toMatch(/text-primary/);
      });
    });
  });

  it('shows NicknameForm inside a GlassPanel when unauthenticated', async () => {
    render(
      <AuthProvider getMe={unauth}>
        <HeroSection />
      </AuthProvider>,
    );
    await waitFor(() => {
      // ラベル「ニックネーム」とボタン「はじめる」が存在
      expect(screen.getByLabelText('ニックネーム')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /はじめる/ }),
      ).toBeInTheDocument();
    });
    // GlassPanel ラッパー（data-testid="hero-form-panel"）に kh-glass 系クラス
    const panel = screen.getByTestId('hero-form-panel');
    expect(panel.className).toMatch(/kh-glass/);
  });

  it('shows WelcomeBox inside a GlassPanel when authenticated', async () => {
    render(
      <AuthProvider getMe={authed}>
        <HeroSection />
      </AuthProvider>,
    );
    await waitFor(() => {
      expect(screen.getByText('やまだ')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /自分のこだわり/ }),
      ).toBeInTheDocument();
    });
  });
});
