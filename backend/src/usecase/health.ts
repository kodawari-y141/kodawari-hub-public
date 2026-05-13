// Clarification Q3 / Constitution II: ヘルスチェックは Use Case 層の純関数として実装する。
// Workers / Hono / D1 への依存を持たないため、Vitest で副作用なくテスト可能。
export interface HealthStatus {
  readonly status: 'ok';
  readonly checkedAt: string;
}

export function getHealthStatus(): HealthStatus {
  return {
    status: 'ok',
    checkedAt: new Date().toISOString(),
  };
}
