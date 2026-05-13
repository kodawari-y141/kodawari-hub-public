// D1 環境からアプリの依存を組み立てるヘルパ。Workers の `env.DB` を受け取り、本番用リポジトリを返す。
// Phase 4 (US2) 完了: User / Kodawari ともに D1 実装に切替済み。
// listRandom (Phase 5 / US3) はまだ未実装のため、呼び出すと throw する。

import type { Deps } from '../app';
import { D1KodawariRepository } from './d1-kodawari-repository';
import { D1UserRepository } from './d1-user-repository';

interface Env {
  readonly DB: D1Database;
}

export function d1Deps(env: Env): Deps {
  return {
    userRepo: new D1UserRepository(env.DB),
    kodawariRepo: new D1KodawariRepository(env.DB),
  };
}
