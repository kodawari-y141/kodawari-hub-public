// 004-design-brushup Phase 7 / T053a (FR-018 / SC-004):
// axe-core を使った自動 a11y アサート。
// 公開ページ `/` と認証後の `/me` を巡回し、violations.length === 0 を要求する。
// WCAG 2.1 AA レベルの違反を検出する標準ルールセットを使用。

import { test, expect } from './support/fixtures';
import AxeBuilder from '@axe-core/playwright';

test.describe('accessibility (US1-US4 / FR-018 / SC-004)', () => {
  test('top page (/) has zero axe violations (WCAG 2.1 AA)', async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto('/');
    // ヒーローのカードが出るまで待つ（フォントロード等のレイアウトシフト沈静化）
    await expect(page.getByLabel('ニックネーム')).toBeVisible({ timeout: 10_000 });

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      results.violations,
      `Found ${results.violations.length} a11y violations:\n${results.violations
        .map((v) => `- [${v.id}] ${v.help} (${v.nodes.length} node(s))`)
        .join('\n')}`,
    ).toEqual([]);
    await ctx.close();
  });

  test('my-kodawari page (/me) has zero axe violations (WCAG 2.1 AA)', async ({
    registerNickname,
  }) => {
    const page = await registerNickname('a11yテスト');
    await page.getByRole('button', { name: '自分のこだわりを編集する' }).click();
    await expect(page).toHaveURL(/\/me$/);
    await expect(page.getByLabel(/表のこだわり/)).toBeVisible({ timeout: 10_000 });

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      results.violations,
      `Found ${results.violations.length} a11y violations:\n${results.violations
        .map((v) => `- [${v.id}] ${v.help} (${v.nodes.length} node(s))`)
        .join('\n')}`,
    ).toEqual([]);
  });
});
