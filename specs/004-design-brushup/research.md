# Phase 0 Research: フロントエンドデザインブラッシュアップ

**Branch**: `004-design-brushup` | **Date**: 2026-05-13

spec.md / Clarifications で確定済みの選択肢を補強し、Technical Context に残る曖昧点を解消するための調査メモ。

---

## R1. オフセット + リミットページネーション時の listing 並び順

**Decision**: `GET /api/kodawari` の並び順を `ORDER BY created_at DESC, id DESC` の決定的順序へ切替える。`RANDOM()` ベースの既存実装は廃止。

**Rationale**:
- オフセット型ページネーションは「呼出間で順序が安定している」前提が崩れると、重複行 / 欠落行が容易に発生する。`RANDOM()` をオフセットと併用すると毎回シャッフルされ事実上機能しない。
- spec.md Clarifications で `?offset=N&limit=M` 方式が確定。安定した順序が必要。
- `created_at DESC` は「最近投稿されたカードから順に見られる」自然なソートで、訪問者にとっても直感的（既存 spec 003 の SC-003「reload で順序変動」は新仕様で廃止される）。
- `id DESC` を tie-breaker に置くことで、`created_at` が同一秒の場合の順序を決定的にする（KSUID 等を使えば不要だが、現状の ID 生成方式が同秒衝突を許すため安全側）。

**Alternatives considered**:
- seeded random（`ORDER BY hash(id, seed)`）: 同セッション内で安定するが、SQLite に hash 関数を加える複雑度に対する利益が小さい。
- カーソル方式: 安定性は高いが、UI 側に「次のカーソル」を持ち回す状態管理が増える。今回の要件には過剰。

---

## R2. ページネーションレスポンス形状

**Decision**: `{ items: KodawariListItem[], total: number }` を返す。フロントは `loadedCount = items.length（累積）`、`hasMore = loadedCount < total` を導出。

**Rationale**:
- データ規模が数百件のオーダで `SELECT COUNT(*) FROM kodawari` のコストは無視可能。
- `total` を返すことで「もっと見る」表示判定、進捗表示（X/Y 件）など UI 側の選択肢が広がる。
- 仕様 FR-008c「すべて取得し終えたら『もっと見る』を出さない、または終端表示」を簡潔に実装できる。

**Alternatives considered**:
- `{ items, hasMore }`: total を毎回計算しない分わずかに軽いが、ユーザーに見える「総数」を伝えづらい。
- `{ items, nextOffset }`: クライアント側で計算可能なので冗長。

---

## R3. Repository インターフェースの形

**Decision**: `KodawariRepository` に
```ts
list(input: { offset: number; limit: number }): Promise<{ items: ReadonlyArray<KodawariListItem>; total: number }>
```
を追加し、`listRandom` を削除する。in-memory 実装と D1 実装の両方を更新する。

**Rationale**:
- 単一メソッドに集約することで Use Case 側の分岐がなくなる。
- ランダム順序のユースケースは UI 仕様上消滅するため、`listRandom` を残すと dead code になる。Constitution IV（YAGNI）。

**Alternatives considered**:
- `list` と `listRandom` を併存させる: 既存テストの維持コストはあるが、本フィーチャー以降で `listRandom` を呼ぶ箇所が無くなるため不要。

---

## R4. UseCase `listKodawari` の入出力契約

**Decision**:

```ts
interface ListKodawariInput {
  readonly offset: unknown;
  readonly limit: unknown;
}

type ListKodawariResult =
  | { ok: true; items: ReadonlyArray<KodawariListItem>; total: number }
  | { ok: false; code: 'VALIDATION_ERROR'; message: string };
```

- `offset`: 未指定 → 0、数値であること、整数（floor）、0 以上の有限値であること。不正は VALIDATION_ERROR。
- `limit`: 既存ルールを踏襲（未指定→ 50、1〜50 にクランプ、不正は VALIDATION_ERROR）。
- 公開フィールドは引き続き `id / nickname / frontText / backText` の 4 件のみ。

**Rationale**:
- 既存 `limit` の検証パターン（unknown → 数値検証 → clamp）と対称な形で `offset` を追加することで、コード差分を最小化しテストも追加しやすい。

**Alternatives considered**:
- `offset` を未指定 = `null` 扱い: Hono 側で `c.req.query` は undefined を返すので `undefined` 一本に統一した方が型が薄い。

---

## R5. Noto Sans JP のセルフホスト方式

**Decision**: `@fontsource/noto-sans-jp`（または `@fontsource-variable/noto-sans-jp`）を `frontend/` に依存追加し、必要ウェイト（暫定: 400 / 700 / 900）のみを `index.css` から `@import` してバンドル。Vite が自動的にビルド出力 `dist/assets/` 配下へ woff2 を吐き、Workers Static Assets で配信。`font-display: swap` を設定。

**Rationale**:
- `@fontsource` パッケージは Google が公開しているフォントを npm 経由で消費するための標準的手段。サブセット済の woff2 が同梱されており、ビルド時のチェイン追加が不要。
- variable 版は 1 ファイルで全ウェイト可変。サイズが乏しい場合は固定ウェイト版を 3 つ入れた方が小さい場合もあるため、最初は固定 3 ウェイトで開始し、サイズ実測後に variable へ切替可。
- `font-display: swap` で FOIT を避け、フォントロード中はシステムフォントで代替表示。

**Alternatives considered**:
- Google Fonts CDN 直リンク: 実装は最速だが、IP ログ取得・第三者依存・追加 DNS 往復のデメリット。
- 手動サブセット（fonttools `pyftsubset`）: ビルド工程が膨らむ。`@fontsource` のサブセット粒度で十分。
- `next/font` 等のフレームワーク機能: 本プロジェクトは Vite 採用のため直接利用不可。

---

## R6. backdrop-filter (Liquid Glass) のブラウザ対応

**Decision**: `backdrop-filter: blur(20px) saturate(1.4)` を主軸とし、Safari 用に `-webkit-backdrop-filter` も併記。非対応環境向けには CSS フォールバックとして「半透明 + 単色背景」を `@supports not (backdrop-filter: blur(20px))` で提供する。

**Rationale**:
- 主要モダンブラウザ（Chrome 76+, Safari 9+, Firefox 103+, Edge 79+）でサポート済み。
- FR-019「ガラス調が描画できない／重い環境でも可読性とフォーム操作性は維持」を `@supports` で型崩れ無く実現。
- Tailwind の `backdrop-blur-*` ユーティリティでも実装可能だが、`saturate` と組み合わせる場合は `index.css` でカスタムクラスを定義する方が読みやすい。

**Alternatives considered**:
- backdrop-filter 不使用（半透明のみ）: 視覚的インパクトが大きく落ちるため、対応率を取って backdrop-filter を採用。
- ブラウザ判定 JS で出し分け: SSR/CSS のみで完結する `@supports` のほうが軽量・堅牢。

---

## R7. レスポンシブグリッドの列数決定

**Decision**: Tailwind ブレークポイントで `grid-cols-1`（< 640px）/ `sm:grid-cols-2`（≥ 640px）/ `lg:grid-cols-3`（≥ 1024px）の 3 段。`xl` 以上で 4 列にするかは初期実装後の見た目で判断する余地として残す（YAGNI のため初期は 3 列上限）。

**Rationale**:
- spec FR-007「広い画面で 3 列、中程度で 2 列、狭い画面で 1 列を目安」と一致。
- 既存 `KodawariColumns` の sm: 2 / lg: 3 と同じブレークポイントを使うことで、既存 CSS の知見を活かしつつテスト基準も維持可能。

**Alternatives considered**:
- 4 列上限: 1280px 想定のヒーロー左右マージンを考えると、3 列でカード幅が読みやすいサイズ（≈ 300px）に収まる。

**装飾的縦オフセット (FR-007 SHOULD)**: `&:nth-child(even) { transform: translateY(12px); }` 程度の控えめなオフセットを 2 列以上のときのみ適用（`@media (min-width: 640px)`）。1 列レイアウトでは無効化（左右ずらしの意味が無いため）。

---

## R8. ページネーション初期件数 / 追加件数 / 差し替えモデル / ループ挙動

**Decision**:
- 1 ページサイズ = 12 件（初期も追加も同一）。サーバ側 `MAX_LIMIT = 50` は維持。
- 「もっと見る」押下時の表示更新方式は **append ではなく replace**（現在表示中のカードを破棄して取得した次の 12 件で差し替える）。
- ページ末尾（次の offset ≥ total）で押下した場合は **offset = 0 へループ**（先頭ページに戻る）。ボタンは消さない。
- 総件数 ≤ 12 のときは「もっと見る」ボタンと件数インジケータを非表示。
- 状態管理: useKodawariList が `currentOffset: number` を保持。`loadMore()` 内で `nextOffset = currentOffset + limit; if (nextOffset >= total) nextOffset = 0;` とし、API 呼び出し成功後に `items` を返却値で **置換**する。

**Rationale**:
- 仕様確定 (Clarifications Session 2026-05-14): UI 上スクロールを発生させない SPA 設計を維持するため、画面内のカード枚数を常にページサイズ以下に固定する必要がある。append だと総件数に比例して縦方向に伸びてしまう。
- replace 方式ならカード行数は常に一定（3 列 × 4 行 = 12 枚相当）で、ヒーロー + グリッド + sticky な「もっと見る」が 1 画面に収まる（SC-002a 達成）。
- ループ挙動は「終わりまで見たら最初に戻って眺める」という回遊体験を提供。終端でボタンを無効化/非表示にするより、ユーザーが「次へ」を押し続けるだけで巡回できる方が UX として滑らか。

**Alternatives considered**:
- append + 「次の 12 件のみ表示する」ためのバーチャルスクロール: 実装複雑、SPA レイアウトと衝突する。
- 終端でボタン無効化: ループ方式に比べ閲覧体験が途切れる。
- ループせず終端でボタン非表示: 同上。1 周見た後の継続閲覧が不可能になる。

---

## R8a. 件数インジケータ表示形式

**Decision**: `a–b 件 / 全 c 件` 形式で表示（例: `13–24件 / 全50件`）。
- `a = currentOffset + 1`（1 始まり）
- `b = min(currentOffset + items.length, total)`
- `c = total`
- `total === 0` または `total <= limit`（1 画面に収まる場合）は非表示。
- 配置は「もっと見る」ボタンと同じ sticky フッタ内（左に件数、右にボタン）。

**Rationale**:
- replace モデルでは「今が全体のどこか」が一見して分からない。インジケータでループ周期と進捗を可視化する。
- 「a–b / 全c」は数値ベースで明確、ページ番号より「何件目を見ているか」が直感的。

**Alternatives considered**:
- ページ番号表示（`2 / 5 ページ`）: 件数表示より抽象度が高い。
- インジケータなし: 現在位置が不明でループ動作の起点が分からない。

---

## R8b. 「もっと見る」と件数インジケータの sticky 配置

**Decision**: TopPage 直下に `position: sticky; bottom: 0;` のフッタバーを配置し、ガラス調背景（`kh-glass`）の中に件数インジケータ（左）と「もっと見る」ボタン（右）を横並びで配置する。
- 1280×800 想定でヒーロー + グリッド + sticky フッタが画面内に収まるよう、ヒーローの縦余白とグリッドの行高を調整する。
- 360×640 モバイル幅では sticky で画面下端に固定。グリッドはスクロール可能だがボタンは常時画面内。

**Rationale**:
- `fixed` ではなくドキュメントフローを尊重する `sticky` を選択することで、ページ短いとき（empty / 1 ページ完結時）はフッタが「ページ末尾」に居続け、無理に画面下端に張り付かない自然な振る舞いが得られる。
- ガラス調背景でメインコンテンツに被っても可読性を維持。

**Alternatives considered**:
- 通常 flow（sticky なし）: モバイルでスクロールしてボタンに到達する必要があり、SC-002a を満たさない。
- `position: fixed; bottom: 0`: 短いページでもフッタが浮いて見え、レイアウトの自然さが落ちる。

---

## R9. `prefers-reduced-motion` 実装上の集約点

**Decision**: `frontend/src/index.css` の最下部に `@media (prefers-reduced-motion: reduce)` ブロックを置き、本フィーチャーで増える全てのモーション関連クラス（フリップ・装飾オフセット・将来のフェード等）を一括停止する。新規アニメーションを書く際は対応クラスを必ず同ブロックに追加することをチームルールとして `index.css` の冒頭コメントに明記する。

**Rationale**:
- 既存 `index.css` で既に `prefers-reduced-motion` 対応が始まっている。同じ場所に集約することで、見落としを減らす。
- FR-019a「フリップは瞬時切替、自動モーションは停止」を 1 箇所で監査できる。

**Alternatives considered**:
- 各コンポーネントの inline スタイルで個別対応: 散逸して監査困難。

---

## R10. 既存 E2E テストへの影響

**Decision**: `browse.spec.ts` を本フィーチャーで以下の通り改修する。

- 削除: 「reload changes order at least once across 5 reloads (SC-003)」のシナリオ（並び順が決定的になるため成立しない）。
- 維持: `aria-pressed` フリップ、Enter / Space で発火、`prefers-reduced-motion` で `card-3d-inner` の transition が 0s、レスポンシブ（モバイル幅 / デスクトップ幅で main の overflow なし）。
- 追加: 初回表示件数（12 件相当）/ 「もっと見る」押下で表示が **次の 12 件に差し替わる**（append しないこと） / 件数インジケータが `a–b 件 / 全 c 件` 形式で更新される / 最終ページ後の押下で先頭ページに **ループ** する / 総件数 ≤ 12 のときはボタンと件数インジケータが非表示。
- 追加: 装飾モチーフが `aria-hidden` 等で支援技術から無視される旨のアサーション（任意：snapshot 等で代替可）。

`auth.spec.ts` / `my-kodawari.spec.ts` はセレクタ依存度が低いため、ラベル・ボタンテキスト変更がない限り修正不要。変更があった場合のみ最小修正。

**Rationale**:
- E2E は UI 仕様の生きたドキュメント。spec 改訂に合わせて即時更新する（Constitution III）。
- replace + loop の特性上、絶対件数で「カード数 12」を期待することで append との混入を確実に検出できる（append だと 24 になる）。

---

## R11. 装飾モチーフの SVG 実装方針

**Decision**: モック (`idea/design-brushup/design-mock/memphis-motifs.jsx`) を参考に、9 種の Motif*.tsx を `frontend/src/presentation/components/MemphisMotifs/` 配下に React コンポーネントとして実装する。共通 Props は `{ color?: string; size?: number; rotate?: number; style?: React.CSSProperties; }`。Vitest で「描画される SVG 要素が存在する」「`aria-hidden` 属性が付与される」を 1 件ずつテスト。

**Rationale**:
- SVG コンポーネント化することで Tailwind トークン（色）と統合しやすく、再利用・テストも容易。
- 装飾は全て `aria-hidden` を持つため、支援技術への影響なし（FR-017）。

**Alternatives considered**:
- 単一の SVG スプライト + `<use>` 参照: 装飾あたりの可変パラメータ（色・サイズ・角度・透過度）が多く、CSS だけでは制御しきれない。
- 画像ファイル化: SVG のテキスト編集容易性とサイズ最適化の利点を失う。

---

## R11a. モチーフ配置をページ全体へ拡張 (FR-003a)

**Decision**: `AtelierBackground` を従来の `HeroSection` 内ではなく **`TopPage` 直下の `<main>` を覆う絶対配置レイヤ**として配置する。これにより装飾モチーフがヒーロー + カード一覧領域 + sticky フッタを含む `<main>` の全範囲を背景として覆い、領域境界での「途切れ」を解消する。
- 配置先: `TopPage.tsx` の `<main className="relative isolate overflow-hidden">` 直下に `<AtelierBackground />` を絶対配置で挿入する。
- `HeroSection` 内の `<AtelierBackground />` 呼び出しは削除する（責務をページレイアウト側へ移譲）。
- モチーフ座標は `top` だけでなく `bottom` / `inset` も使用してページ全高に分散させる（既存座標の一部はヒーロー前提だったため、下半分に追加モチーフを散らす）。

**Rationale**:
- ユーザー目視確認（2026-05-14）で「ヒーローのみ装飾、グリッド領域が無装飾」となり境界線で世界観が途切れて見えるフィードバックを受けた。
- `<main>` 全体を覆うことで「ページ = 1 つの装飾された誌面」という Memphis × Editorial の意図に揃う。
- `pointer-events: none` で操作・スクロールを妨げない。`aria-hidden` で支援技術への影響なし（FR-017）。

**Alternatives considered**:
- 境界に装飾ライン（squiggle）を 1 本入れて区切る: 「区切る」は今回の意図と逆。
- カードグリッドの脇に少数モチーフを点在: 装飾レイヤが 2 系統になり保守コストが上がる。

---

## R12. 既存 `frontend/src/index.css` の自動スクロールクラス削除

**Decision**: `.scroll-col` / `.scroll-col-reverse` / `@keyframes scroll-col-up` / `@keyframes scroll-col-down` を削除する。`prefers-reduced-motion` ブロックからも該当行を削除。

**Rationale**:
- `KodawariColumns` を廃止すれば参照されなくなり dead code となる。Constitution IV（YAGNI）。
- 残しておくと将来「これは何用？」と混乱の元になる。

---

## R13. 主要カラー組合せのコントラスト実測 (FR-018 / SC-004 / T053c)

新パレットの主要組合せについて、WCAG 2.1 の相対輝度式（sRGB → linear → 0.2126R+0.7152G+0.0722B）で
コントラスト比を実測し、AA 基準（通常テキスト 4.5:1、大型テキスト 3:1）を満たすことを記録する。

| 用途 | 前景 | 背景 | コントラスト | 評価 |
|---|---|---|---|---|
| 本文 (通常テキスト) | `textPrimary #231e1c` | `background #f1e8d8` | **14.6 : 1** | AAA ✅ |
| サブテキスト | `textSecondary #6b5e57` | `background #f1e8d8` | **5.2 : 1** | AA ✅ |
| プライマリボタン | `textOnDark #fdf3ec` | `primary #A31E3A` | **6.8 : 1** | AAA ✅ |
| カード裏面本文 | `textOnDark #f6ecdf` | atelier 黒系 `#1c1816` | **15.6 : 1** | AAA ✅ |

すべて 4.5:1 を上回るため FR-018 / SC-004 を満たす。
（ガラス背景上のコントラストは半透明により可変だが、`@supports not (backdrop-filter)` で
クリーム単色フォールバックに落ちる際は背景 × 本文の組合せ（14.6:1）に収束するため安全側。）

T053a の axe-core 自動アサート（`new AxeBuilder({ page }).withTags(['wcag2aa']).analyze()`）でも
コントラスト違反 0 件を確認する運用とする。

## まとめ

NEEDS CLARIFICATION マーカーは Technical Context に残っていない。spec.md の Assumptions に列挙されていた「実装フェーズで判断」項目（初期件数・カード variant 単一・順序方針・E2E 改修方針）はすべて本ドキュメントで決定済み。Phase 1 へ進む。
