# フロントエンド テスト仕様書

## テスト環境

| 項目 | 内容 |
|---|---|
| テストランナー | Vitest |
| レンダリング | React Testing Library |
| ユーザー操作 | @testing-library/user-event v14 |
| 実行環境 | jsdom |

## テストファイル一覧

| ファイル | 対象コンポーネント |
|---|---|
| `tests/components/Header.test.tsx` | Header |
| `tests/pages/HomePage.test.tsx` | HomePage |
| `tests/pages/LoginPage.test.tsx` | LoginPage |
| `tests/pages/SignUpPage.test.tsx` | SignUpPage |
| `tests/pages/MyPlaylistsPage.test.tsx` | MyPlaylistsPage |
| `tests/pages/PlaylistDetailPage.test.tsx` | PlaylistDetailPage |

---

## 1. Header

| ID | 観点 | 確認項目 |
|---|------|---------|
| H-01 | 未ログイン表示 | ログイン・新規登録リンクが表示される |
| H-02 | ログイン済み表示 | マイプレイリスト・ログアウトボタンが表示される |
| H-03 | ログアウト処理 | ボタン押下で `supabase.auth.signOut()` が呼ばれる |
| H-04 | ログアウト後遷移 | ホーム（`/`）へ遷移する |
| H-05 | ロゴリンク | `PlayList` リンクの href が `/` である |

---

## 2. HomePage（最優先）

### 2-1 フォーム

| ID | 確認項目 |
|---|---------|
| HP-01 | 旅行先・気分の入力フィールドと生成ボタンが表示される |

### 2-2 プレイリスト生成

| ID | 確認項目 |
|---|---------|
| HP-02 | 生成成功でトラックリストが表示される |
| HP-03 | 生成中はボタンが無効化され「生成中...」と表示される |
| HP-04 | 生成 API エラー時にエラーメッセージが表示される |
| HP-05 | YouTube URL がないトラックは再生ボタンが表示されない |

### 2-3 YouTube 再生

| ID | 確認項目 |
|---|---------|
| HP-06 | 再生ボタン押下で対象トラックの iframe が表示される |
| HP-07 | 別トラックを再生すると前の iframe が消える |
| HP-08 | 同じ再生ボタンを再押下すると iframe が閉じる |

### 2-4 保存

| ID | 確認項目 |
|---|---------|
| HP-09 | 未ログイン時に保存ボタン押下で `/login` へリダイレクト |
| HP-10 | 保存成功で `/my-playlists` へ遷移する |
| HP-11 | 保存 API エラー時にエラーメッセージが表示される |

---

## 3. LoginPage

| ID | 確認項目 |
|---|---------|
| LP-01 | メールアドレス・パスワードの入力フィールドとログインボタンが表示される |
| LP-02 | ログイン成功でホーム（`/`）へ遷移する |
| LP-03 | ログイン失敗でエラーメッセージが表示される |
| LP-04 | 送信中はボタンが無効化され「認証中...」と表示される |
| LP-05 | 新規登録リンク（`/signup`）が存在する |

---

## 4. SignUpPage

| ID | 確認項目 |
|---|---------|
| SU-01 | メールアドレス・パスワードの入力フィールドと登録ボタンが表示される |
| SU-02 | 登録成功でホーム（`/`）へ遷移する |
| SU-03 | 登録失敗でエラーメッセージが表示される |
| SU-04 | 送信中はボタンが無効化され「登録中...」と表示される |
| SU-05 | ログインリンク（`/login`）が存在する |

---

## 5. MyPlaylistsPage

| ID | 確認項目 |
|---|---------|
| MP-01 | 未ログイン時に `/login` へリダイレクトされる |
| MP-02 | 取得したプレイリストが一覧表示される |
| MP-03 | プレイリスト件数が正しく表示される |
| MP-04 | 0 件時に「最初のプレイリストを作成」リンクが表示される |
| MP-05 | 削除ボタン押下 → 確認 OK → 削除 API が呼ばれ一覧から消える |
| MP-06 | 削除ボタン押下 → 確認キャンセル → 削除されない |
| MP-07 | 6 件以上で「前へ」disabled・「次へ」enabled |
| MP-08 | 次ページへ遷移後、「前へ」enabled・「次へ」disabled |
| MP-09 | フェッチ失敗時にエラーメッセージが表示される |

---

## 6. PlaylistDetailPage

| ID | 確認項目 |
|---|---------|
| PD-01 | 未ログイン時に `/login` へリダイレクトされる |
| PD-02 | プレイリスト名・旅行先・気分・作成日が表示される |
| PD-03 | トラックが `order` 昇順にソートされて表示される |
| PD-04 | 再生ボタン押下で対象トラックの iframe が表示される |
| PD-05 | `youtube_url` がないトラックは再生ボタンが非表示 |
| PD-06 | 「← マイプレイリストへ」リンクの href が `/my-playlists` である |
| PD-07 | フェッチ失敗時にエラーメッセージが表示される |

---

## モックポリシー

| 対象 | モック方法 |
|---|---|
| fetch API | `globalThis.fetch = vi.fn()` で各テスト内に制御 |
| Supabase | `vi.mock('../../lib/supabase', ...)` でモジュール全体をモック |
| useNavigate | `vi.mock('react-router-dom', ...)` で部分モック |
| window.confirm | `vi.spyOn(window, 'confirm')` |
