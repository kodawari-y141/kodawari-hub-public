# Data Model: モノレポ環境構築と最低限の動作確認

## Status: Not Applicable

本仕様は「スキャフォールド + ヘルスチェック疎通」までを範囲とし、永続化エンティティを扱わない
（spec.md `Key Entities` で明示済み）。

ヘルスチェック応答 (`{ status: 'ok', checkedAt: string }`) は永続化されない値オブジェクトであり、
HTTP contract として `contracts/api-health.md` で定義する。

User / Kodawari エンティティおよび Cloudflare D1 スキーマは後続仕様で `data-model.md` を
本格的に記述する。
