// US1: ニックネーム登録 + Hero インライン (Clarifications Q1)。
import { test, expect } from '@playwright/test';

test.describe('auth flow (US1)', () => {
  test('register inline on / and persist after reload', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByLabel('ニックネーム')).toBeVisible();
    await page.getByLabel('ニックネーム').fill('e2eテスト');
    await page.getByRole('button', { name: 'はじめる' }).click();
    // Banner success（一時表示）と WelcomeBox（常駐表示）の両方に同じ「ようこそ」が出るため、
    // それぞれを別セレクタで検証する (004-design-brushup: strict mode 違反回避)。
    await expect(page.getByRole('status').filter({ hasText: 'ようこそ' })).toBeVisible({ timeout: 10_000 });
    await expect(
      page.getByTestId('hero-form-panel').getByText('ようこそ、e2eテストさん'),
    ).toBeVisible();
    // リロードで状態が再現される (banner は消えるが WelcomeBox は残る)
    await page.reload();
    await expect(
      page.getByTestId('hero-form-panel').getByText('ようこそ、e2eテストさん'),
    ).toBeVisible();
  });

  test('empty input shows inline error and does not call API', async ({ page }) => {
    let postCount = 0;
    page.on('request', (req) => {
      if (req.url().endsWith('/api/users') && req.method() === 'POST') postCount++;
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'はじめる' }).click();
    await expect(page.getByText(/ニックネームは必須です/)).toBeVisible();
    expect(postCount).toBe(0);
  });

  test('keyboard-only flow can register a user (FR-021 / SC-005)', async ({ page }) => {
    await page.goto('/');
    // Tab で ニックネーム input にフォーカス
    await page.getByLabel('ニックネーム').focus();
    await page.keyboard.type('キーボード太郎');
    // Tab で送信ボタンへ
    await page.keyboard.press('Tab');
    // フォーカス中の要素のテキストを取得 (= 「はじめる」)
    await expect(page.locator(':focus')).toHaveText(/はじめる/);
    // フォーカスリングが出ること (outline / box-shadow が non-none)
    const ring = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return '';
      const cs = window.getComputedStyle(el);
      return `${cs.outline} | ${cs.boxShadow}`;
    });
    expect(ring).not.toMatch(/^none\s*\|\s*none$/);
    await page.keyboard.press('Enter');
    // strict mode 違反回避: banner（一時表示）と WelcomeBox（hero 内）に同じテキストが出るので
    // WelcomeBox 側を hero-form-panel スコープで検証する。
    await expect(
      page.getByTestId('hero-form-panel').getByText('ようこそ、キーボード太郎さん'),
    ).toBeVisible({ timeout: 10_000 });
  });
});
