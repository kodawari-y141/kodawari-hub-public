// バックエンドから返される `{ error: { code, message } }` を frontend 全体で扱う共通形。
// ネットワーク失敗時は status = 0、code = 'NETWORK_ERROR' で表現する。
export interface ApiError {
  status: number;
  code: string;
  message: string;
}
