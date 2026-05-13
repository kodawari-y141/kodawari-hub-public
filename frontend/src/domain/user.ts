// User: GET /api/users/me / POST /api/users のレスポンス `{ user: { id, nickname } }` を表す。
// sessionToken / createdAt はフロントには渡らない (backend が出力しない)。
export interface User {
  id: string;
  nickname: string;
}
