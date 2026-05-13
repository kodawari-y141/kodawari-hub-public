# Implementation Plan: フロントエンドデザインブラッシュアップ

**Branch**: `004-design-brushup` | **Date**: 2026-05-13 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-design-brushup/spec.md`

## Summary

既存 MVP の 3 画面（トップ / 自分のこだわり / ナビ）を「Memphis × Liquid Glass」路線（クリーム背景 `#f1e8d8` + ボルドー `#A31E3A` + メンフィス装飾モチーフ + フロストガラス表現 + Noto Sans JP）で再デザインする。具体的には:

1. **デザイントークン基盤**: Tailwind の `theme.extend` に新カラー／タイポを集約し、`index.css` にガラス＆フリップ＆装飾の合成ユーティリティを定義する。Noto Sans JP は `@fontsource/noto-sans-jp`（必要ウェイト 400/700/900）でセルフホスト配信し、`font-display: swap` でレンダリングブロックを避ける。
2. **トップページ刷新**: `KodawariColumns`（自動スクロール 3 列）を廃止し、画面幅で列数が変動する静的レスポンシブグリッド（mobile 1 / tablet 2 / desktop 3 列）+「もっと見る」ページネーションへ置き換える。スローガン + フロストガラスのニックネームフォーム + 装飾モチーフのヒーロー領域を新設する。
3. **API ページネーション拡張**: `GET /api/kodawari` に `offset` クエリを追加し、安定した順序で取得できるよう listing の `ORDER BY` を `created_at DESC, id DESC` の決定的順序へ切替。レスポンスに `total` を含める。
4. **カード意匠刷新（atelier 1 種）**: `KodawariCard` をクリーム表 × 黒系裏の `atelier` バリエーションへ置換。フリップ動作と `aria-pressed` ロジックは維持。
5. **`/me` ページ & トップバー刷新**: 同じデザイントークンとガラス調コンテナで `/me` / `TopBar` を整える（機能挙動は不変）。
6. **モーション軽減対応強化**: `prefers-reduced-motion: reduce` でフリップを瞬時化、自動モーション（装飾の動き等）を停止。新規モーションは導入時に同設定を確認するルールを `index.css` の `@media` ブロックで一元管理。

スコープは UI/UX レイヤと、それを支える API のページネーション拡張に限定。データモデル本体は不変、Domain は変更なし、UseCase は `listKodawari` 入力の `offset` 追加と返却に `total` を加える最小拡張のみ。

## Technical Context

**Language/Version**: TypeScript 5.5 (Frontend / Backend 共通)
**Primary Dependencies**:
- Frontend: React 19、Vite 5、Tailwind CSS 3、@fontsource/noto-sans-jp (新規追加)
- Backend: Hono on Cloudflare Workers、Zod (既存)
**Storage**: Cloudflare D1 (SQLite)。テーブル定義変更なし
**Testing**: Vitest（Domain / UseCase / 一部 Presentation）、Playwright（E2E）
**Target Platform**: Web (Cloudflare Pages 配信 / Workers Static Assets 経由)
**Project Type**: Web application（既存の Yarn workspaces モノレポ: `frontend/` + `backend/`）
**Performance Goals**:
- ファーストビュー LCP < 2.5s（ローカル `yarn workspace @kodawari-hub/frontend preview` で計測）
- カードフリップ完了 ≤ 1.0s（SC-003）
- `font-display: swap` で FOIT 回避
**Constraints**:
- Cloudflare Workers Static Assets の単一アセット上限 25 MiB（フォントサブセットで余裕クリア）
- backdrop-filter 非対応ブラウザで可読性を担保（プログレッシブエンハンスメント）
- WCAG 2.1 AA 相当のコントラスト比（SC-004）
**Scale/Scope**:
- UI 改修対象: 3 画面（Top / Me / NotFound）+ 共通 TopBar
- 新規コンポーネント想定: `HeroSection` / `KodawariGrid`（旧 `KodawariColumns` 置換）/ `LoadMoreButton` / `MemphisMotifs.*`（複数）/ `GlassPanel` / `AtelierBackground`
- API 拡張: `GET /api/kodawari` のみ
- データ規模: 個人プロジェクト想定。総件数 数百件オーダ。COUNT(*) のコスト懸念なし

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 適合性 | 根拠 |
|---|---|---|
| **I. Clean Architecture** | ✅ | Backend は UseCase 入力に `offset` 追加 + Repository に `list(offset, limit)` 追加（既存 `listRandom` は順序固定版 `list` へ置換）。Domain は変更なし。Frontend も `presentation/` 配下のみ改修し、`domain/` `usecase/` への依存方向を維持 |
| **II. Test-First (NON-NEGOTIABLE)** | ✅ | `listKodawari` UseCase に offset / total / VALIDATION_ERROR を追加するテストを先に Red、その後実装。Frontend 新コンポーネント (`KodawariGrid` / `LoadMoreButton` / `HeroSection` / `GlassPanel`) も Vitest（@testing-library/react）でテストファースト。E2E (Playwright) は最後に新フローへ更新 |
| **III. Harness Engineering (ESLint / Vitest)** | ✅ | 新規 `eslint-disable` 不使用。reduced-motion 検証など重要な振る舞いは E2E でアサート（既存 `browse.spec.ts` のテスト構造を新フローへ移植） |
| **IV. YAGNI** | ✅ | `tweaks-panel.jsx` のランタイム可変要素は実装しない。カード variant は `atelier` 1 種のみ。装飾モチーフは spec で要求された 8 種前後に限定。フォントウェイトは必要分（暫定 400/700/900）のみ同梱 |
| **V. Cloudflare-Aligned Stack** | ✅ | Frontend は React + Vite のまま、Backend は Hono + D1 のまま。Workers 非対応ライブラリは追加しない。Noto Sans JP はビルド時にサブセット woff2 を静的アセットへ同梱（Workers Static Assets で配信） |

**結論**: 違反なし。Complexity Tracking 不要。

### Post-Phase 1 再評価

Phase 1 成果物（`data-model.md` / `contracts/list-kodawari.openapi.yaml` / `quickstart.md`）作成後に再点検。

- 新規導入の `@fontsource/noto-sans-jp` は Cloudflare Workers 非対応 API（Node `fs` 等）を含まない静的アセット同梱パッケージのため V を満たす。
- API 契約（`offset` + `total`）は Domain に染み出さず Use Case 入力 / Repository 出力 / Presentation シリアライズの 3 点のみで完結し、I を満たす。
- ページネーション分の追加テストはすべて UseCase / Repository / Presentation の各 `__test__/` 内に閉じ、II を満たす。
- スコープ拡張（装飾モチーフ 9 種、フォント 3 ウェイト、グリッド・ヒーロー新設）は spec 要件と Clarifications の範囲内で IV に違反しない。

違反なし。Phase 2（/speckit.tasks）へ進めて良い。

## Project Structure

### Documentation (this feature)

```text
specs/004-design-brushup/
├── plan.md                       # This file
├── research.md                   # Phase 0 output
├── data-model.md                 # Phase 1 output（既存からの差分のみ）
├── quickstart.md                 # Phase 1 output（開発ローカル起動 + 視覚確認手順）
├── contracts/
│   └── list-kodawari.openapi.yaml  # ページネーション拡張後のスキーマ
├── checklists/
│   └── requirements.md           # (specify 時に作成済)
└── tasks.md                      # /speckit.tasks で生成
```

### Source Code (repository root)

```text
frontend/
├── src/
│   ├── domain/                          # 変更なし（型のみ拡張: KodawariListPage）
│   ├── infrastructure/api-client.ts     # 変更なし
│   ├── usecase/
│   │   ├── list-kodawari.ts             # 修正: { offset?, limit? } 受け取り、{ items, total } を返す
│   │   └── __test__/list-kodawari.test.ts
│   └── presentation/
│       ├── components/
│       │   ├── HeroSection.tsx          # 新規: スローガン + フロストガラスフォーム
│       │   ├── GlassPanel.tsx           # 新規: 共通 Liquid Glass コンテナ
│       │   ├── MemphisMotifs/           # 新規: 装飾モチーフ群 (SVG コンポーネント)
│       │   │   ├── index.ts
│       │   │   ├── MotifDisc.tsx
│       │   │   ├── MotifHalfCircle.tsx
│       │   │   ├── MotifRing.tsx
│       │   │   ├── MotifPlus.tsx
│       │   │   ├── MotifDiamond.tsx
│       │   │   ├── MotifSquiggle.tsx
│       │   │   ├── MotifZigzag.tsx
│       │   │   ├── MotifTriangle.tsx
│       │   │   └── MotifGrid.tsx
│       │   ├── AtelierBackground.tsx    # 新規: ヒーロー周辺の装飾配置
│       │   ├── KodawariGrid.tsx         # 新規: KodawariColumns の置換（静的レスポンシブグリッド）
│       │   ├── LoadMoreButton.tsx       # 新規: "もっと見る" + ローディング/エラー状態
│       │   ├── KodawariCard.tsx         # 修正: atelier 意匠へ刷新（aria-pressed と toggle は維持）
│       │   ├── TopBar.tsx               # 修正: 新ワードマーク + タイポ
│       │   ├── NicknameForm.tsx         # 修正: GlassPanel 内ラベル + 新ボタン意匠
│       │   ├── MyKodawariForm.tsx       # 修正: GlassPanel 内化（機能不変）
│       │   ├── WelcomeBox.tsx           # 修正: 新タイポ
│       │   ├── EmptyState.tsx           # 修正: 新意匠
│       │   ├── MessageBanner.tsx        # 修正: 新カラートークン適用
│       │   └── __test__/                # 新規コンポーネントごとに Vitest テスト
│       ├── hooks/
│       │   └── use-kodawari-list.ts     # 新規（任意）: ページネーション状態管理を pages から切り出す場合
│       └── pages/
│           ├── TopPage.tsx              # 修正: Hero + KodawariGrid + LoadMore
│           ├── MePage.tsx               # 修正: 新意匠（機能不変）
│           └── NotFoundPage.tsx         # 修正: 新意匠（軽微）
├── src/index.css                        # 修正: ガラス/フリップ/モチーフ用ユーティリティ + reduced-motion 集約
├── tailwind.config.ts                   # 修正: 新カラーパレット + fontFamily + boxShadow
├── e2e/
│   ├── browse.spec.ts                   # 修正: 自動スクロール検証を除去、ページネーション検証を追加
│   ├── auth.spec.ts                     # 修正（必要に応じて）: セレクタ調整
│   └── my-kodawari.spec.ts              # 修正（必要に応じて）: セレクタ調整
└── package.json                         # 修正: @fontsource/noto-sans-jp 追加

backend/
├── src/
│   ├── domain/
│   │   └── repositories.ts              # 修正: KodawariRepository.list({ offset, limit }) を追加、listRandom を削除/置換
│   ├── usecase/
│   │   ├── list-kodawari.ts             # 修正: { offset?, limit? } 受け取り、{ items, total } を返却
│   │   └── __test__/list-kodawari.test.ts # 修正: offset / total / VALIDATION_ERROR 系テストを追加
│   ├── infrastructure/
│   │   ├── d1-kodawari-repository.ts    # 修正: ORDER BY created_at DESC, id DESC + LIMIT/OFFSET + COUNT(*)
│   │   └── in-memory-repositories.ts    # 修正: 同期した実装（テスト用）
│   └── presentation/
│       ├── kodawari-route.ts            # 修正: offset クエリ抽出と { items, total } レスポンス
│       └── __test__/kodawari-route.test.ts # 修正: offset / total / 400 ケース追加
```

**Structure Decision**: 既存の Yarn workspaces モノレポ（`frontend/` + `backend/`）構造をそのまま踏襲する。Constitution I（Clean Architecture）に従い、変更は presentation 層（FE/BE 両方）と、UseCase / Repository の最小拡張のみに留め、Domain は変更しない。新規追加コンポーネントは `frontend/src/presentation/components/` 配下に集約し、装飾モチーフは `MemphisMotifs/` サブディレクトリにまとめる。

## Complexity Tracking

> Constitution Check に違反なし。本セクションは空。

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |
