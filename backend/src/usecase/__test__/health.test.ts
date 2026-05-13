import { describe, it, expect } from 'vitest';
import { getHealthStatus } from '../health';

describe('getHealthStatus', () => {
  it('returns status "ok"', () => {
    expect(getHealthStatus().status).toBe('ok');
  });

  it('returns a valid ISO 8601 checkedAt', () => {
    const { checkedAt } = getHealthStatus();
    expect(typeof checkedAt).toBe('string');
    expect(new Date(checkedAt).toISOString()).toBe(checkedAt);
  });
});
