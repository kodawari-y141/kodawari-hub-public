// ルートから 1 コマンド (`yarn test` = `vitest run`) で両 workspace のテストを集約実行する。
import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
  './frontend/vitest.config.ts',
  './backend/vitest.config.ts',
]);
