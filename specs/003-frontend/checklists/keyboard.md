# Keyboard Operability Checklist: 003-frontend

**Purpose**: SC-005 (キーボード操作のみで全機能を完了) を手動 / E2E 双方で検証可能にする
**Created**: 2026-05-13
**Feature**: [../spec.md](../spec.md) FR-021 / FR-021a / SC-005

すべての項目を「マウス・タップを使わず、Tab / Shift+Tab / Enter / Space / Esc のみ」で完遂できることを確認する。

## TopPage (`/`) — 未認証

- [ ] Tab で「Kodawari Hub」(トップへ) ロゴ → 「ニックネーム」input → 「はじめる」ボタンの順に focus が移る
- [ ] focus 時に視認可能な focus ring が出る (Tailwind `focus-visible:ring-2 focus-visible:ring-primary`)
- [ ] ニックネーム input に文字を入力できる
- [ ] 「はじめる」ボタンに focus した状態で Enter を押すと送信される
- [ ] 送信成功後、ページ上部の MessageBanner (`role="status"`) に成功メッセージが出る
- [ ] バナーの「閉じる」ボタンへ Tab で到達でき、Enter / Space で閉じられる

## TopPage (`/`) — 認証済み

- [ ] Tab で「Kodawari Hub」 → トップバー右の「自分のこだわり」 → WelcomeBox の「自分のこだわりを編集する」ボタン → カード群へと focus が移る
- [ ] トップバーの「自分のこだわり」を Enter で活性化すると `/me` に遷移する
- [ ] WelcomeBox の「自分のこだわりを編集する」を Enter で `/me` に遷移する

## TopPage カード一覧 (`/` 共通)

- [ ] カード `<button>` に Tab で順番に focus が移る
- [ ] Enter で `aria-pressed` が true に切替り、裏面 (backText + nickname) が見える
- [ ] Space でも同じ挙動が再現される (HTML button のネイティブ挙動 / Clarifications Q2)
- [ ] 再度 Enter / Space を押すと表面に戻る
- [ ] EmptyState 時 (`items.length === 0`) は「自分のこだわりを登録する」ボタンに到達でき、Enter で `/me` に遷移する (認証済み時)

## MePage (`/me`) — 認証済み

- [ ] Tab で「表のこだわり」textarea → 「裏のこだわり」textarea → 「保存する」 → (登録済みなら) 「削除する」 の順に focus が移る
- [ ] textarea に入力できる (改行も挿入可能)
- [ ] 「保存する」に focus した状態で Enter を押すと送信される
- [ ] 「削除する」に focus した状態で Space を押すと confirm ダイアログが出て、Enter で確定 (Esc でキャンセル) できる
- [ ] 成功時に MessageBanner (`role="status"`) に「登録しました / 更新しました / 削除しました」が出る
- [ ] バリデーション失敗時、フィールド近傍のエラー文言が screen reader に通知される (`aria-invalid` / `aria-describedby`)

## MePage (`/me`) — 未認証で直接アクセス

- [ ] `/me` を直接開くと自動で `/` にリダイレクトされ、ヒーローのニックネーム入力にフォーカス可能

## MessageBanner

- [ ] success 時は `role="status"`、error 時は `role="alert"` を screen reader に通知する
- [ ] 自動消去なし。「閉じる」ボタンを Enter / Space で活性化すると消える

## prefers-reduced-motion: reduce (Clarifications Q4)

- [ ] OS 設定で reduced-motion を有効にしてリロード → カード裏返しが瞬時 (transition なし) / 自動スクロール停止
- [ ] それでも Enter / Space で裏返し操作は可能 (機能は保持)

## NotFoundPage (`/unknown`)

- [ ] `/unknown` 等の未知の URL でも「ページが見つかりません」が出て、Tab で「トップへ戻る」ボタンに到達し、Enter で `/` に戻れる
