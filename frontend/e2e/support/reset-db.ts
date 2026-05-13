// Playwright globalSetup:
//   (1) ローカル D1 に migrations を冪等に適用してテーブルを保証する (CI で初回必須)
//   (2) users / kodawari を DELETE してテストごとに同じ初期状態にする
//
// 004-design-brushup: 引数経由の SQL 渡しはシェルパースで壊れる
// (Windows cmd.exe / PowerShell でセミコロン分割、wrangler 3.114+ では
// "Unknown arguments: FROM, kodawari;, ..." として顕在化)。
// また Node 20.12+ のセキュリティ修正 (CVE-2024-27980) により .cmd を
// shell: false で spawn すると EINVAL になるため、最も堅牢な方式として
// 一時 SQL ファイルを書き出して `wrangler d1 execute --file=...` を使う。
// 一時ファイルは OS の tmpdir に置き、終了時に削除する。

import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function runWrangler(args: string[], step: string): void {
  const result = spawnSync(
    'corepack',
    ['yarn', 'workspace', '@kodawari-hub/backend', 'exec', 'wrangler', ...args],
    {
      stdio: 'inherit',
      shell: process.platform === 'win32',
    },
  );
  if (result.status !== 0) {
    throw new Error(
      `[e2e/reset-db] ${step} が失敗しました (exit ${result.status}). \n` +
        `corepack / wrangler のセットアップと backend/wrangler.toml の D1 設定を確認してください。`,
    );
  }
}

async function globalSetup(): Promise<void> {
  // (1) migrations を適用 (テーブル未作成の CI 環境でも動くよう冪等に)。
  //     既に当たっていれば wrangler が 'No migrations to apply' と表示して exit 0。
  runWrangler(
    ['d1', 'migrations', 'apply', 'kodawari-hub-db', '--local'],
    'D1 migrations apply',
  );

  // (2) 既存データをクリアして E2E ごとの初期状態を揃える。
  //     一時 SQL ファイルに DELETE 文をまとめて書き、--file で渡すことで
  //     OS シェルの引数パースを通さない (Windows でも安全)。
  const tmp = mkdtempSync(join(tmpdir(), 'kdwr-e2e-reset-'));
  const sqlPath = join(tmp, 'reset.sql');
  try {
    writeFileSync(
      sqlPath,
      // 外部キー制約に備え kodawari → users の順で削除。
      'DELETE FROM kodawari;\nDELETE FROM users;\n',
      'utf8',
    );
    runWrangler(
      ['d1', 'execute', 'kodawari-hub-db', '--local', `--file=${sqlPath}`],
      'D1 データクリア',
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

export default globalSetup;
