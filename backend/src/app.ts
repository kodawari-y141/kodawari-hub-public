// createApp ファクトリ (research R11 確定): テスト・本番共通の合成点。
// テストは fake repository を直接渡し、本番は d1Deps(env) で D1 リポジトリを組み立てる。
// Hono Context の c.set / c.get による middleware DI は使わない (型推論が弱く、テスト時の差し込みが
// 複雑化するため)。

import { Hono } from 'hono';
import type { KodawariRepository, UserRepository } from './domain/repositories';
import { healthRoute } from './presentation/health-route';
import { kodawariRoute } from './presentation/kodawari-route';
import { usersRoute } from './presentation/users-route';

export interface Deps {
  readonly userRepo: UserRepository;
  readonly kodawariRepo: KodawariRepository;
}

export function createApp(deps: Deps): Hono {
  const app = new Hono();

  // FR-012: 全 API レスポンスに Cache-Control: no-store を付与。
  app.use('*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });

  // 各ルートを /api 配下にマウント (analysis I2: 全 route を /api マウントで対称化)。
  app.route('/api', healthRoute);
  app.route('/api', usersRoute({ userRepo: deps.userRepo }));
  app.route('/api', kodawariRoute(deps));

  return app;
}
