// Use Case 層の戻り値を統一する Result 型。
// 例外を投げずに pass/fail を型で表すことで、Presentation 層からの分岐が型安全になる。
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
