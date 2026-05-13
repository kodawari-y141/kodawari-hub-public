# Kodawari Hub Constitution

## Core Principles

### I. Clean Architecture

バックエンドは Domain / Use Case / Infrastructure / Presentation の4層に分離する。各層の依存方向は内側（Domain）に向かう一方向のみとし、外側の層が内側の層に依存する。Domain層は他の層やフレームワークに一切依存しない。フロントエンドとバックエンドは物理的に分離し、APIを介して通信する。

### II. Test-First

全ての機能実装はテストを先に書き、失敗を確認してから実装する（Red-Green-Refactor）。テストファイルは対象モジュール直下の `__test__/` ディレクトリに配置する。Domain層・Use Case層は単体テスト、Infrastructure層・Presentation層は統合テストを中心とする。テストが通らないコードはマージしない。

### III. Harness Engineering

ESLint によるリンティングと Vitest によるテストを自動実行し、開発中に継続的なフィードバックを得る。GitHub Actions で lint → test → deploy のパイプラインを構築し、品質ゲートとして機能させる。手動確認に頼らず、自動化されたフィードバックループで品質を担保する。テスト・リンターのエラーメッセージは内容を一行に要約してフィードバックする。

### IV. Simplicity

必要最小限の実装に留める。過剰な抽象化、投機的な設計、使わない機能を作らない（YAGNI）。UIコンポーネントライブラリは使用せず、必要なものだけを自前実装する。フレームワークの機能を活用し、車輪の再発明を避ける。

### V. Cloudflare-Native

Cloudflare のエコシステムに最適化した構成を選択する。Workers / Pages / D1 のプラットフォーム特性を活かし、他プラットフォーム向けのアダプタや互換レイヤーを持ち込まない。Edge Runtime の制約を前提として設計する。

## 詳細仕様

技術スタック、ディレクトリ構成、デザイン方針、デプロイプロセス等の詳細仕様は `idea/` ディレクトリ内の各検討資料を参照すること。`idea/` は要件構想フェーズの検討資料群であり、ファイル一覧は [idea/CLAUDE.md](CLAUDE.md) に記載されている。

## Governance

- この Constitution は全ての仕様・計画・実装に優先する
- 原則の変更には理由の文書化と影響範囲の評価を必要とする
- 全てのPR・コードレビューはこの Constitution への準拠を確認する

**Version**: 1.1.0 | **Ratified**: 2026-04-07
