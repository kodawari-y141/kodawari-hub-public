// US2: 自分のこだわり登録 / 更新 / 削除 + 401 → / リダイレクト。
import { test, expect } from './support/fixtures';

test.describe('my-kodawari flow (US2)', () => {
  test('register → update → delete', async ({ registerNickname }) => {
    const page = await registerNickname('やまだ');
    // /me に遷移
    await page.getByRole('button', { name: '自分のこだわりを編集する' }).click();
    await expect(page).toHaveURL(/\/me$/);
    // 未登録フォーム
    await expect(page.getByLabel('表のこだわり (1〜100 文字)')).toBeVisible();
    // 登録
    await page.getByLabel('表のこだわり (1〜100 文字)').fill('コーヒーは深煎り');
    await page.getByLabel('裏のこだわり (1〜100 文字)').fill('豆は産地で選ぶ');
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.getByRole('status').filter({ hasText: '登録しました' })).toBeVisible({ timeout: 10_000 });
    // リロードで再現 (getByDisplayValue は Playwright 1.60 未対応のため toHaveValue で確認)
    await page.reload();
    await expect(page.getByLabel('表のこだわり (1〜100 文字)')).toHaveValue('コーヒーは深煎り');
    await expect(page.getByLabel('裏のこだわり (1〜100 文字)')).toHaveValue('豆は産地で選ぶ');
    // 更新
    await page.getByLabel('表のこだわり (1〜100 文字)').fill('紅茶も好き');
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.getByRole('status').filter({ hasText: '更新しました' })).toBeVisible({ timeout: 10_000 });
    // 削除
    page.once('dialog', (d) => void d.accept());
    await page.getByRole('button', { name: '削除する' }).click();
    await expect(page.getByRole('status').filter({ hasText: '削除しました' })).toBeVisible({ timeout: 10_000 });
    // 未登録モードに戻る (削除ボタン消失)
    await expect(page.getByRole('button', { name: '削除する' })).toHaveCount(0);
  });

  test('unauthenticated visit to /me redirects to /', async ({ page }) => {
    await page.context().clearCookies();
    await page.goto('/me');
    await expect(page).toHaveURL(/\/$/, { timeout: 10_000 });
    await expect(page.getByLabel('ニックネーム')).toBeVisible();
  });

  test('keyboard-only CRUD: save and delete (FR-021 / SC-005)', async ({ registerNickname }) => {
    const page = await registerNickname('キーボード花子');
    // Tab でリンク → Enter で /me
    await page.getByRole('button', { name: '自分のこだわりを編集する' }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/me$/);
    // textarea にフォーカスして入力
    await page.getByLabel('表のこだわり (1〜100 文字)').focus();
    await page.keyboard.type('表テキスト');
    await page.keyboard.press('Tab');
    await page.keyboard.type('裏テキスト');
    // Tab で「保存する」へ → Enter
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveText(/保存する/);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status').filter({ hasText: '登録しました' })).toBeVisible({ timeout: 10_000 });
    // 削除ボタンへ Tab → Space で activate
    page.once('dialog', (d) => void d.accept());
    await page.getByRole('button', { name: '削除する' }).focus();
    await page.keyboard.press(' ');
    await expect(page.getByRole('status').filter({ hasText: '削除しました' })).toBeVisible({ timeout: 10_000 });
  });
});
