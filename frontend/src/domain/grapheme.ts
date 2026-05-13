// 拡張グラフェムクラスタによる文字数計測。backend `backend/src/domain/grapheme.ts` と同一実装。
// Intl.Segmenter のインスタンス生成コストを避けるためモジュールスコープで一度だけ作って使い回す。

const segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' });

export function graphemeLength(s: string): number {
  return Array.from(segmenter.segment(s)).length;
}
