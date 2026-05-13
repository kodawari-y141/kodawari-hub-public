// 自分のこだわり (MePage で編集対象になる形)。
export interface MyKodawari {
  id: string;
  frontText: string;
  backText: string;
}

// 公開ランダム一覧で表示するカード単位 (GET /api/kodawari のレスポンス要素)。
export interface KodawariCard {
  id: string;
  nickname: string;
  frontText: string;
  backText: string;
}
