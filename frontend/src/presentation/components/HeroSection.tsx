// 004-design-brushup US1: トップページのヒーロー領域 (FR-005 / FR-006)。
// 構成: ブランドワードマーク（左上） / 大型スローガン（左） / フロストガラスのフォーム（右）。
// 認証状態に応じてフォーム位置に NicknameForm or WelcomeBox を差し替える（既存挙動踏襲）。
// Phase 7.5 (FR-003a): 装飾レイヤ AtelierBackground の責務は親の TopPage に移譲した。

import { useAuth } from '../hooks/auth-context';
import { NicknameForm } from './NicknameForm';
import { WelcomeBox } from './WelcomeBox';
import { LoadingIndicator } from './LoadingIndicator';
import { GlassPanel } from './GlassPanel';
import { MotifSquiggle, MotifDiamond, MotifPlus } from './MemphisMotifs';

export function HeroSection() {
  const { status } = useAuth();

  return (
    <section
      data-testid="hero"
      aria-label="ヒーロー"
      className="relative pb-8 pt-8 sm:pb-10 sm:pt-10"
    >
      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10">
        {/* Brand wordmark */}
        <p className="font-sans text-base font-extrabold tracking-tight text-textPrimary sm:text-lg">
          <span>Kodawari</span>
          <span className="mx-1 text-primary">·</span>
          <span>Hub</span>
        </p>

        {/* Hero grid: slogan + glass form */}
        <div className="mt-8 grid grid-cols-1 items-center gap-10 md:mt-12 md:grid-cols-[1.35fr_1fr] md:gap-12">
          {/* Slogan */}
          <div>
            <h1 className="m-0 text-balance font-sans text-4xl font-black leading-[1.04] tracking-tight text-textPrimary sm:text-5xl md:text-6xl lg:text-7xl">
              <span
                data-testid="slogan-emphasis"
                className="relative inline-block text-primary"
              >
                こだわり
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-1 h-[0.10em] rounded-md bg-primary opacity-20"
                />
              </span>
              <span>を知って</span>
              <br />
              <span
                data-testid="slogan-emphasis"
                className="relative inline-block text-primary"
              >
                カチ
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-1 h-[0.10em] rounded-md bg-primary opacity-20"
                />
              </span>
              <span>の共有</span>
              <span className="text-primary">.</span>
            </h1>

            {/* Ornament strip below slogan */}
            <div className="mt-6 flex items-center gap-3 opacity-85" aria-hidden="true">
              <MotifSquiggle color="#A31E3A" width={52} stroke={2.5} />
              <MotifDiamond color="#231e1c" size={8} />
              <MotifPlus color="#A31E3A" size={14} stroke={2.5} />
              <MotifDiamond color="#231e1c" size={6} />
            </div>
          </div>

          {/* Glass form panel */}
          <GlassPanel data-testid="hero-form-panel" className="p-6 sm:p-7">
            {status === 'loading' && <LoadingIndicator />}
            {status === 'unauthenticated' && <NicknameForm />}
            {status === 'authenticated' && <WelcomeBox />}
          </GlassPanel>
        </div>
      </div>
    </section>
  );
}
