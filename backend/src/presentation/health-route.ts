import { Hono } from 'hono';
import { getHealthStatus } from '../usecase/health';

// Presentation 層は Use Case を呼ぶ薄いラッパー。Clarification Q3 によりルート単体テストは
// 本スキャフォールドでは作成しない。
export const healthRoute = new Hono();

healthRoute.get('/health', (c) => {
  return c.json(getHealthStatus(), 200, {
    'Cache-Control': 'no-store',
  });
});
