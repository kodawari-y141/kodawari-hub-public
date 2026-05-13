# データモデル

## エンティティ

### User

| フィールド | 型 | 制約 | 説明 |
|---|---|---|---|
| id | string (UUID) | PK | 主キー |
| nickname | string | 必須, 最大20文字（全角基準） | ニックネーム |
| sessionToken | string (UUID) | 必須, UNIQUE | Cookie に保存するセッショントークン |
| createdAt | string (ISO 8601) | 必須 | 作成日時 |

### Kodawari

| フィールド | 型 | 制約 | 説明 |
|---|---|---|---|
| id | string (UUID) | PK | 主キー |
| userId | string (UUID) | FK → User.id, UNIQUE | 外部キー（1ユーザー1件を保証） |
| frontText | string | 必須, 最大100文字 | 表のこだわり |
| backText | string | 必須, 最大100文字 | 裏のこだわり |
| createdAt | string (ISO 8601) | 必須 | 作成日時 |
| updatedAt | string (ISO 8601) | 必須 | 更新日時 |

## ドメインルール

- 1ユーザーにつき Kodawari は最大1件（userId に UNIQUE 制約）
- nickname は必須、空文字不可、最大20文字（全角文字基準）
- frontText / backText はそれぞれ必須、空文字不可、最大100文字
