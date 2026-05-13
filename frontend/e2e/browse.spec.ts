// 004-design-brushup US2 (Phase 7.5):
// - replace モデル: 「もっと見る」は append しない (画面内のカード枚数は常に <= pageSize=12)
// - loop: 末尾ページの次は offset=0 にループ
// - 件数インジケータ「a–b件 / 全c件」
// - 総件数 <= 12 のときは sticky フッタ非表示
// - reduced-motion / レスポンシブ / カードのキーボード操作は維持

import { test, expect } from './support/fixtures';

const PAGE_SIZE = 12;

test.describe('browse + flip (US2)', () => {
  test.beforeEach(async ({ browser }) => {
    // 各テスト前に複数アカウントで投稿しておく
    const ctxA = await browser.newContext();
    const a = await ctxA.newPage();
    await a.goto('/');
    await a.getByLabel('ニックネーム').fill('閲覧A');
    await a.getByRole('button', { name: 'はじめる' }).click();
    await a.getByRole('button', { name: '自分のこだわりを編集する' }).click();
    await a.getByLabel('表のこだわり (1〜100 文字)').fill('表A');
    await a.getByLabel('裏のこだわり (1〜100 文字)').fill('裏A');
    await a.getByRole('button', { name: '保存する' }).click();
    await expect(a.getByRole('status').filter({ hasText: /登録|更新/ })).toBeVisible({ timeout: 10_000 });
    await ctxA.close();

    const ctxB = await browser.newContext();
    const b = await ctxB.newPage();
    await b.goto('/');
    await b.getByLabel('ニックネーム').fill('閲覧B');
    await b.getByRole('button', { name: 'はじめる' }).click();
    await b.getByRole('button', { name: '自分のこだわりを編集する' }).click();
    await b.getByLabel('表のこだわり (1〜100 文字)').fill('表B');
    await b.getByLabel('裏のこだわり (1〜100 文字)').fill('裏B');
    await b.getByRole('button', { name: '保存する' }).click();
    await expect(b.getByRole('status').filter({ hasText: /登録|更新/ })).toBeVisible({ timeout: 10_000 });
    await ctxB.close();
  });

  test('renders cards as buttons with aria-pressed=false initially', async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto('/');
    const cards = page.locator('button[aria-pressed]');
    await expect(cards.first()).toBeVisible({ timeout: 10_000 });
    expect(await cards.count()).toBeGreaterThan(0);
    await ctx.close();
  });

  test('Enter and Space both flip the card', async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto('/');
    const card = page.locator('button[aria-pressed]').first();
    await expect(card).toBeVisible({ timeout: 10_000 });
    await card.focus();
    await page.keyboard.press('Enter');
    await expect(card).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Enter');
    await expect(card).toHaveAttribute('aria-pressed', 'false');
    const second = page.locator('button[aria-pressed]').nth(1);
    if (await second.count() > 0) {
      await second.focus();
      await page.keyboard.press(' ');
      await expect(second).toHaveAttribute('aria-pressed', 'true');
    }
    await ctx.close();
  });

  test('prefers-reduced-motion: reduce disables card transition (FR-019a)', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/');
    const card = page.locator('button[aria-pressed]').first();
    await expect(card).toBeVisible({ timeout: 10_000 });
    const transition = await card.locator('.card-3d-inner').first().evaluate((el) =>
      window.getComputedStyle(el).transitionDuration,
    );
    expect(transition).toBe('0s');
    await ctx.close();
  });

  test('responsive: mobile 360x640 and desktop 1280x800 fit within viewport (FR-016 / SC-006)', async ({ browser }) => {
    for (const viewport of [
      { width: 360, height: 640 },
      { width: 1280, height: 800 },
    ]) {
      const ctx = await browser.newContext({ viewport });
      const page = await ctx.newPage();
      await page.goto('/');
      await expect(page.locator('main')).toBeVisible({ timeout: 10_000 });
      const mainBox = await page.locator('main').boundingBox();
      expect(mainBox?.width ?? 0).toBeLessThanOrEqual(viewport.width + 1);
      await ctx.close();
    }
  });

  test('sticky pagination footer is hidden when total <= pageSize (FR-008c/d)', async ({ browser }) => {
    // beforeEach 直後の総件数は 2 件のみ → pageSize(=12) 以下なので sticky フッタは出ない
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('button[aria-pressed]').first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('pagination-footer')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /もっと見る/ })).toHaveCount(0);
    await expect(page.getByTestId('pagination-status')).toHaveCount(0);
    await ctx.close();
  });

  test('「もっと見る」 replaces cards (not append) and loops at end (FR-008a / FR-008c / FR-008d)', async ({ browser, request }) => {
    // 13 件追加で total >= 15 を保証 (replace モデルでは 1 ページ常に 12 件)
    for (let i = 0; i < 13; i += 1) {
      const c = await browser.newContext();
      const p = await c.newPage();
      await p.goto('/');
      await p.getByLabel('ニックネーム').fill(`load${i}`);
      await p.getByRole('button', { name: 'はじめる' }).click();
      await p.getByRole('button', { name: '自分のこだわりを編集する' }).click();
      await p.getByLabel('表のこだわり (1〜100 文字)').fill(`表L${i}`);
      await p.getByLabel('裏のこだわり (1〜100 文字)').fill(`裏L${i}`);
      await p.getByRole('button', { name: '保存する' }).click();
      await expect(p.getByRole('status').filter({ hasText: /登録|更新/ })).toBeVisible({ timeout: 10_000 });
      await c.close();
    }

    // API の total を真値として使う (テスト間の累積を吸収)
    const meta = await request.get('/api/kodawari?limit=1');
    expect(meta.ok()).toBeTruthy();
    const { total } = (await meta.json()) as { items: unknown[]; total: number };
    expect(total).toBeGreaterThanOrEqual(13);

    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto('/');
    const cards = page.locator('button[aria-pressed]');
    await expect(cards.first()).toBeVisible({ timeout: 10_000 });

    // 初期: min(total, pageSize) 件のカードと「1–N件 / 全total件」
    const initialCount = Math.min(total, PAGE_SIZE);
    await expect(cards).toHaveCount(initialCount);

    const status = page.getByTestId('pagination-status');
    await expect(status).toBeVisible();
    await expect(status).toContainText(`1`);
    await expect(status).toContainText(`${initialCount}`);
    await expect(status).toContainText(`${total}`);

    const loadMore = page.getByRole('button', { name: /もっと見る/ });
    await expect(loadMore).toBeVisible();

    // 1 回押下: replace モデルなので **依然として 12 件**（append なら 24 になる）
    await loadMore.click();
    // 完了待ち (ボタンラベルが「もっと見る」に戻る)
    await expect(loadMore).toHaveText(/もっと見る/);
    // 12 件以下（最終ページなら端数）
    const afterFirst = Math.min(total - PAGE_SIZE, PAGE_SIZE);
    await expect(cards).toHaveCount(afterFirst > 0 ? afterFirst : PAGE_SIZE);
    // インジケータが進んでいる (13– 始まり)
    await expect(status).toContainText('13');

    // ループ確認: ボタンを十分回数押す（安全上限）と最後に offset=0 に戻る = 「1」始まりが再び現れる
    let looped = false;
    for (let i = 0; i < 20; i += 1) {
      await loadMore.click();
      await expect(loadMore).toHaveText(/もっと見る/);
      const text = (await status.textContent()) ?? '';
      if (/^[^0-9]*1[^0-9]/.test(text.replace(/\s/g, ''))) {
        // 「1–...件 / 全 ...件」の先頭 1 へ戻った
        looped = true;
        break;
      }
    }
    expect(looped).toBe(true);
    await ctx.close();
  });
});
