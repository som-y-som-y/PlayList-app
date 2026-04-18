# CLAUDE.md

Claude Codeがこのリポジトリで作業する際の指示書です。

## プロジェクト概要

旅行先と気分を入力するとGemini APIが楽曲を提案し、YouTube iframeで再生できるWebアプリ。
転職用ポートフォリオとして開発中。

## 重要な方針

- **シンプルさを最優先**：過度な抽象化・余分な機能追加は行わない
- **スコープを守る**：仕様外の機能は提案にとどめ、勝手に実装しない
- **コメントは最小限**：自明なコードにコメントを付けない

## 技術スタック

| レイヤー | 技術 |
|---|---|
| フロントエンド | React 18, TypeScript, Vite |
| バックエンド | Node.js, TypeScript, Express |
| 認証・DB | Supabase |
| AI | Gemini API |
| 動画 | YouTube Data API v3 + iframe |
| デプロイ | Vercel / Render |

## ディレクトリ構成

```
frontend/src/
├── components/   # 再利用可能なUIコンポーネント
├── pages/        # 画面単位のコンポーネント
├── hooks/        # カスタムフック
├── types/        # 型定義
└── lib/          # supabase.ts など外部クライアント

backend/src/
├── routes/       # エンドポイント定義
├── services/     # ビジネスロジック（Gemini・YouTube・Supabase）
└── middleware/   # JWT認証ミドルウェア
```

## コーディング規約

### TypeScript
- `any` 型は使用しない
- 型定義は `types/` に集約する

### フロントエンド
- 状態管理は `useState` のみ（外部ライブラリ不使用）
- Supabaseクライアントは `lib/supabase.ts` に集約する
- YouTube動画は `<iframe>` で埋め込む

### バックエンド
- APIキーは環境変数から取得する（ハードコード禁止）
- 認証必須エンドポイントは JWT ミドルウェアを通す
- 外部API呼び出しは `services/` に集約する

### セキュリティ
- フロントエンドにAPIキー・シークレットを含めない
- SupabaseのRLSは必ず有効にする
- ユーザーは自分のデータのみ操作可能にする

## Git 運用

- ブランチ戦略：GitFlow（`main` / `develop` / `feature/xxx`）
- 機能単位で `feature/xxx` を切る
- PR前に `develop` へマージ、リリース時に `main` へマージ

## テスト

- フロントエンド：Vitest + React Testing Library
- バックエンド：Jest + Supertest
- テストファイル：対象ファイルと同階層に `*.test.ts`

## 環境変数

### backend/.env
```
GEMINI_API_KEY=
YOUTUBE_API_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
PORT=3000
```

### frontend/.env
```
VITE_API_BASE_URL=http://localhost:3000
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

## 認証フロー

1. 未ログインでもプレイリスト生成は利用可能
2. 保存ボタン押下 → 未ログインならログイン画面へ遷移
3. ログイン後はJWTをバックエンドの `Authorization: Bearer` ヘッダーで送信

## 非機能要件

- APIレスポンスは3秒以内を目標とする
- エラー時はユーザーに分かりやすいメッセージを表示する
