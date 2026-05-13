// 004-design-brushup US1+US2 (Phase 7.5 で書き直し):
// - Memphis 装飾モチーフは TopPage 直下 (= main 全体) を覆う背景レイヤとして配置 (FR-003a)
// - 「もっと見る」+ 件数インジケータは sticky フッタへ昇格 (FR-008e)
// - 「もっと見る」押下は append ではなく replace。末尾後は loop。(FR-008a / FR-008c)

import { useMemo } from 'react';
import { LoadingIndicator } from '../components/LoadingIndicator';
import { KodawariGrid } from '../components/KodawariGrid';
import { LoadMoreButton } from '../components/LoadMoreButton';
import { PaginationStatus } from '../components/PaginationStatus';
import { HeroSection } from '../components/HeroSection';
import { AtelierBackground } from '../components/AtelierBackground';
import { createApiClient } from '../../infrastructure/api-client';
import {
  useKodawariList,
  KODAWARI_PAGE_SIZE,
} from '../hooks/use-kodawari-list';

export function TopPage() {
  const api = useMemo(() => createApiClient(), []);
  const {
    items,
    total,
    status,
    error,
    pageStart,
    pageEnd,
    hasPagination,
    loadInitial,
    loadMore,
  } = useKodawariList(api);

  const showInitialLoading = status === 'loading' && items.length === 0 && error === null;
  const showInitialError = status === 'error' && items.length === 0;
  const trailingError = items.length > 0 && status === 'error' ? error ?? undefined : undefined;

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-background">
      {/* ページ全体を覆う Memphis 装飾レイヤ (FR-003a) */}
      <AtelierBackground density="medium" />

      <div className="relative z-10">
        <HeroSection />
        <section
          data-testid="kodawari-list"
          aria-label="こだわり一覧"
          className="mx-auto max-w-6xl px-6 pb-8 pt-6 sm:px-10"
        >
          {showInitialLoading && <LoadingIndicator label="こだわりを読み込み中…" />}
          {showInitialError && (
            <div
              role="alert"
              className="rounded-2xl bg-primaryLight p-6 text-center text-textPrimary shadow-glass"
            >
              <p>{error}</p>
              <button
                type="button"
                onClick={() => void loadInitial()}
                className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-textOnDark shadow-glass hover:bg-primaryHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                再読込
              </button>
            </div>
          )}
          {!showInitialLoading && !showInitialError && <KodawariGrid items={[...items]} />}
        </section>
      </div>

      {/* sticky フッタ: 件数 + もっと見る (FR-008d / FR-008e) */}
      {hasPagination && !showInitialError && (
        <div
          data-testid="pagination-footer"
          className="sticky bottom-0 z-20 mt-4 border-t border-textSecondary/10 kh-glass-tinted"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3 sm:px-10">
            <PaginationStatus
              pageStart={pageStart}
              pageEnd={pageEnd}
              total={total}
              pageSize={KODAWARI_PAGE_SIZE}
            />
            <LoadMoreButton
              loading={status === 'loading'}
              error={trailingError}
              onClick={() => void loadMore()}
            />
          </div>
        </div>
      )}
    </main>
  );
}
