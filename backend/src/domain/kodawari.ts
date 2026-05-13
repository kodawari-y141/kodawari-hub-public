// Kodawari entity 型。1 ユーザー 1 件 (user_id UNIQUE)。
export interface Kodawari {
  readonly id: string;
  readonly userId: string;
  readonly frontText: string;
  readonly backText: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}
