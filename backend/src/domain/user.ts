// User entity 型。Constitution I に従い Domain 純粋。
// 永続化形は backend/migrations/0001_initial.sql の users テーブル参照。
export interface User {
  readonly id: string;
  readonly nickname: string;
  readonly sessionToken: string;
  readonly createdAt: string; // ISO 8601 UTC
}
