# バックエンド テスト仕様書

## テスト環境

| 項目 | 内容 |
|---|---|
| テストランナー | Jest |
| HTTP テスト | Supertest |
| TypeScript | ts-jest |
| 実行環境 | Node.js |

## テストファイル一覧

| ファイル | 対象 |
|---|---|
| `tests/routes/playlistRoutes.test.ts` | 全エンドポイント |
| `tests/middleware/auth.test.ts` | authMiddleware |
| `tests/services/geminiService.test.ts` | generatePlaylist |
| `tests/services/youtubeService.test.ts` | searchYouTubeUrl |

## モックポリシー

| 対象 | モック方法 |
|---|---|
| authMiddleware | `jest.mock` で userId を注入して通過させる |
| geminiService / youtubeService / playlistService | `jest.mock` で自動モック |
| @supabase/supabase-js | `jest.mock` で createClient をモック |
| @google/genai | `jest.mock` で GoogleGenAI をモック |
| fetch | `global.fetch = jest.fn()` |

> **Note:** ルートの 401 テストは `auth.test.ts` に集約。  
> `playlistRoutes.test.ts` では認証通過後のビジネスロジックを検証する。

---

## 1. authMiddleware（`src/middleware/auth.ts`）

| ID | 観点 | 確認項目 |
|---|------|---------|
| AM-01 | Authorization ヘッダー欠損 | 401 + `{ error: 'Unauthorized' }` を返す |
| AM-02 | Bearer 形式でない | 401 + `{ error: 'Unauthorized' }` を返す |
| AM-03 | トークン無効（Supabase エラー） | 401 + `{ error: 'Invalid token' }` を返す |
| AM-04 | トークン有効 | `req.userId` がセットされ next() が呼ばれる |

---

## 2. POST /api/playlists/generate

| ID | 観点 | 確認項目 |
|---|------|---------|
| GN-01 | バリデーション | destination 欠損 → 400 |
| GN-02 | バリデーション | mood 欠損 → 400 |
| GN-03 | 正常系 | `generatePlaylist` の戻り値が `{ tracks }` として返る |
| GN-04 | サービスエラー | `generatePlaylist` が throw → 500 |

---

## 3. POST /api/playlists/youtube/search

| ID | 観点 | 確認項目 |
|---|------|---------|
| YT-01 | バリデーション | title 欠損 → 400 |
| YT-02 | バリデーション | artist 欠損 → 400 |
| YT-03 | 正常系（URL あり） | `{ youtubeUrl: 'https://...' }` を返す |
| YT-04 | 正常系（URL なし） | `{ youtubeUrl: null }` を返す |
| YT-05 | サービスエラー | `searchYouTubeUrl` が throw → 500 |

---

## 4. POST /api/playlists（保存）

| ID | 観点 | 確認項目 |
|---|------|---------|
| SP-01 | バリデーション | destination 欠損 → 400 |
| SP-02 | バリデーション | mood 欠損 → 400 |
| SP-03 | バリデーション | tracks 欠損 → 400 |
| SP-04 | 正常系 | `savePlaylist` が id を返す → 201 + `{ id }` |
| SP-05 | サービスエラー | `savePlaylist` が throw → 500 |

---

## 5. GET /api/playlists（一覧取得）

| ID | 観点 | 確認項目 |
|---|------|---------|
| GL-01 | 正常系 | `getPlaylists` の戻り値が `{ playlists }` として返る |
| GL-02 | サービスエラー | `getPlaylists` が throw → 500 |

---

## 6. GET /api/playlists/:id（詳細取得）

| ID | 観点 | 確認項目 |
|---|------|---------|
| GD-01 | 正常系 | `getPlaylistById` の戻り値が `{ playlist }` として返る |
| GD-02 | サービスエラー | `getPlaylistById` が throw → 500 |

---

## 7. DELETE /api/playlists/:id（削除）

| ID | 観点 | 確認項目 |
|---|------|---------|
| DL-01 | 正常系 | `deletePlaylist` 成功 → 204 No Content |
| DL-02 | サービスエラー | `deletePlaylist` が throw → 500 |

---

## 8. geminiService（`src/services/geminiService.ts`）

| ID | 観点 | 確認項目 |
|---|------|---------|
| GS-01 | 正常系 | Gemini レスポンスから Track 配列を返す |
| GS-02 | 5 曲上限 | 6 曲以上のレスポンスでも最大 5 曲にスライスされる |
| GS-03 | JSON 抽出 | 説明文が混在していても JSON 部分を抽出できる |
| GS-04 | パースエラー | JSON が含まれないレスポンス → エラーをスロー |

---

## 9. youtubeService（`src/services/youtubeService.ts`）

| ID | 観点 | 確認項目 |
|---|------|---------|
| YS-01 | 正常系 | videoId が取得できたとき YouTube URL を返す |
| YS-02 | 動画なし | items が空のとき `null` を返す |
| YS-03 | API エラー | fetch が失敗（ok: false）のとき `null` を返す |
| YS-04 | クエリ構築 | title と artist が URL エンコードされてリクエストされる |
