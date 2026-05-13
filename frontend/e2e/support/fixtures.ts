// 認証済みコンテキストの fixture。
// `registerNickname` は新しい browser context で POST /api/users を実行し、Cookie を保持した Page を返す。
import { test as base, expect, type Page } from '@playwright/test';

interface Fixtures {
  registerNickname: (nickname: string) => Promise<Page>;
}

export const test = base.extend<Fixtures>({
  registerNickname: async ({ browser }, use) => {
    const created: Page[] = [];
    await use(async (nickname: string) => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.goto('/');
      // ヒーローのニックネーム入力で登録 (UI 経由)
      await page.getByLabel('ニックネーム').fill(nickname);
      await page.getByRole('button', { name: 'はじめる' }).click();
      // 認証成立後の状態を待つ (WelcomeBox 出現)。
      // バナーにも同じ文言が出るため、testid=hero でスコープを絞らないと strict mode 違反になる。
      await expect(
        page.getByTestId('hero').getByText(`ようこそ、${nickname}さん`),
      ).toBeVisible({ timeout: 10_000 });
      created.push(page);
      return page;
    });
    // クリーンアップ
    for (const p of created) {
      await p.context().close();
    }
  },
});

export { expect } from '@playwright/test';
