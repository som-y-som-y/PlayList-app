# 旅行プレイリスト生成アプリ

旅行先と気分を入力するとAIが楽曲リストを生成し、YouTubeプレイヤーで再生できるWebアプリケーション。

## 機能

- 旅行先・気分を入力してAIが5曲のプレイリストを生成
- YouTubeプレイヤー（iframe埋め込み）で各楽曲を再生
- ユーザー登録でプレイリストを保存・一覧表示・削除
- 未ログインでもプレイリスト生成は利用可能

## 技術構成

### フロントエンド
- React + TypeScript + Vite
- デプロイ：Vercel

### バックエンド
- Node.js + TypeScript + Express
- デプロイ：Render

### 外部サービス
- Gemini API（楽曲生成）
- YouTube Data API（動画検索）
- Supabase（認証・DB）

## 画面構成

| 画面 | 説明 |
|---|---|
| Home | 旅行先・気分入力 → プレイリスト生成・再生・保存 |
| マイプレイリスト | 保存済みプレイリスト一覧（カード形式） |
| プレイリスト詳細 | 楽曲一覧 + YouTubeプレイヤー |
| ログイン / 新規登録 | Supabase Auth |

## API エンドポイント

| メソッド | パス | 説明 | 認証 |
|---|---|---|---|
| POST | /api/playlist/generate | Gemini楽曲生成 | 不要 |
| POST | /api/youtube/search | YouTube動画URL取得 | 不要 |
| POST | /api/playlists | プレイリスト保存 | 必要 |
| GET | /api/playlists | 一覧取得 | 必要 |
| DELETE | /api/playlists/:id | 削除 | 必要 |

## DB スキーマ

### playlists
| カラム | 型 | 説明 |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | auth.uid() |
| name | text | 例: 沖縄×さわやか |
| destination | text | 旅行先 |
| mood | text | 気分 |
| created_at | timestamp | |

### tracks
| カラム | 型 | 説明 |
|---|---|---|
| id | uuid PK | |
| playlist_id | uuid FK | |
| title | text | 曲名 |
| artist | text | アーティスト名 |
| youtube_url | text | |
| order | int | 表示順 |

## 認証フロー

1. 未ログインでプレイリスト生成は利用可能
2. 保存ボタン押下時、未ログインならログイン画面へ遷移
3. ログイン後、プレイリスト保存・一覧・削除が利用可能
4. JWTをバックエンドへ送信しユーザー識別

## Git 運用

GitFlowを採用。`feature/xxx` ブランチで機能単位に開発。

## テスト

- フロントエンド：Vitest + React Testing Library
- バックエンド：Jest + Supertest

## 環境変数

### バックエンド（.env）
```
GEMINI_API_KEY=
YOUTUBE_API_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

### フロントエンド（.env）
```
VITE_API_BASE_URL=
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

## 非機能要件

- APIレスポンス3秒以内
- APIキーはバックエンドで管理（フロントに露出しない）
- エラーハンドリング実装済み
