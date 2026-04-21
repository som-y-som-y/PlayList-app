// このファイルは `types` フォルダの「入口」です（barrel file）。
// フォルダ内で外部に公開したい型をここにまとめます。
//
// 例:
//   import type { Track, Playlist } from '../types';
// のように、利用側はファイル名まで書かずにフォルダ名だけでimportできます。
//
// メリット:
// - import文を短く保てる
// - 型定義の配置を変えても、ここでexportを維持すれば利用側への影響を減らせる
// - このフォルダが提供する型を1か所で把握できる
//
// 補足:
// - これは「アプリ起動の入口」ではなく「typesフォルダの公開入口」です。
export type Track = {
  title: string;
  artist: string;
  youtubeUrl?: string | null;
};

export type Playlist = {
  id: string;
  name: string;
  destination: string;
  mood: string;
  created_at: string;
  tracks: Track[];
};
