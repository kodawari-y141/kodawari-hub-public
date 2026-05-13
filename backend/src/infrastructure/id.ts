// FR-014: 暗号論的乱数源 (crypto.randomUUID は Web Crypto 標準で Workers ランタイムでも利用可能)。
// UUID v4 を返す関数を 3 用途分けて export することで、呼び出し側の意図が読み取りやすくなる。

export function generateUserId(): string {
  return crypto.randomUUID();
}

export function generateKodawariId(): string {
  return crypto.randomUUID();
}

export function generateSessionToken(): string {
  return crypto.randomUUID();
}
