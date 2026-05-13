// 拡張グラフェムクラスタによる文字数計測 (Clarifications Q1 / FR-002 / FR-007 の唯一の根拠)。
// Intl.Segmenter インスタンスは生成コストがあるためモジュールスコープで一度だけ作って使い回す。
// locale 'ja' は UAX-29 のグラフェムクラスタ規則に locale 依存箇所が稀にあるため明示しているだけで、
// 動作は日本語以外でも問題ない。

const segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' });

export function graphemeLength(s: string): number {
  return Array.from(segmenter.segment(s)).length;
}
