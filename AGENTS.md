# AGENTS.md

AIエージェントがこのリポジトリで作業する際のガイドラインです。

## プロジェクト概要

旅行先と気分を入力するとGemini APIが楽曲を提案し、YouTube iframeで再生できるWebアプリ。
フロント（React/Vite/Vercel）とバックエンド（Express/Render）の分離構成。

## ディレクトリ構成（予定）

```
/
├── frontend/          # React + TypeScript + Vite
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── types/
│   │   └── lib/       # supabase client等
│   └── ...
├── backend/           # Node.js + TypeScript + Express
│   ├── src/
│   │   ├── routes/
│   │   ├── services/
│   │   └── middleware/
│   └── ...
├── README.md
├── AGENTS.md
└── CLAUDE.md
```

## 技術スタック

| レイヤー | 技術 |
|---|---|
| フロントエンド | React, TypeScript, Vite |
| バックエンド | Node.js, TypeScript, Express |
| 認証・DB | Supabase (Auth + PostgreSQL) |
| AI | Gemini API |
| 動画 | YouTube Data API v3 + iframe埋め込み |
| デプロイ | Vercel（フロント）/ Render（バック） |

## 開発ルール

### 全般
- シンプルな実装を優先し、過度な抽象化を避ける
- コメントは「なぜそうするか」が非自明な場合のみ記述する
- 環境変数は `.env` で管理し、コードにハードコードしない
- APIキーは必ずバックエンドで管理する（フロントに露出禁止）

### フロントエンド
- 状態管理は `useState` のみ使用（Redux・Zustand等は導入しない）
- コンポーネントは `pages/` と `components/` に分離する
- Supabaseクライアントは `lib/supabase.ts` に集約する
- 型定義は `types/` に集約する

### バックエンド
- ルーティングは `routes/`、ビジネスロジックは `services/` に分離する
- 認証が必要なエンドポイントは JWT ミドルウェアで保護する
- Gemini・YouTube の外部API呼び出しは各 `service` ファイルに集約する

### Git
- GitFlow を採用（`main` / `develop` / `feature/xxx`）
- 機能単位で `feature/xxx` ブランチを切って開発する
- コミットメッセージは日本語または英語で内容を明確に記述する

## API 設計

| メソッド | パス | 認証 | 説明 |
|---|---|---|---|
| POST | /api/playlist/generate | 不要 | Gemini楽曲生成 |
| POST | /api/youtube/search | 不要 | YouTube動画URL取得 |
| POST | /api/playlists | 必要 | プレイリスト保存 |
| GET | /api/playlists | 必要 | 一覧取得 |
| DELETE | /api/playlists/:id | 必要 | 削除 |

## テスト方針

- フロントエンド：Vitest + React Testing Library でコンポーネントテスト
- バックエンド：Jest + Supertest でAPIテスト・サービステスト
- テストファイルは対象ファイルと同階層に `*.test.ts` で配置する

## 禁止事項

- フロントエンドコードへのAPIキー・シークレットの埋め込み
- `any` 型の濫用（型安全を維持する）
- 不要なライブラリの追加（スコープ外の機能は実装しない）
- RLSを無効にしたままのSupabaseテーブル操作
