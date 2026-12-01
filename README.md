# 合同会社Sol Home — 見積・請求・入金管理 Web アプリ

合同会社Sol Home 専用の見積書・請求書・領収書・入金消込・月次税理士提出管理 Web アプリケーションです。

## 起動方法

```bash
npm install
npm run dev
```

ブラウザで `http://localhost:3000` を開いて確認できます。

## コマンド一覧

| コマンド | 内容 |
| :--- | :--- |
| `npm run dev` | ローカル開発サーバーを起動（ポート 3000） |
| `npm test` | 金額・粗利計算＆月次CSV出力の単体テストを実行 |
| `npm run build` | 本番用ビルドを実行 |
| `npm run export:ai` | 他の AI に共有するための1ファイルまとめ（`AI_SHARE_BUNDLE.md`）を最新コードから自動生成 |

## 他の AI に見せる方法

1. `npm run export:ai` を実行すると、設計概要と主要ソースコードを 1 つにまとめた **`AI_SHARE_BUNDLE.md`** が生成されます（`node_modules` や秘密情報は除外）。
2. **`AI_SHARE_BUNDLE.md`**（または概要だけ見せたい場合は **`AI_HANDOFF.md`**）を ChatGPT / Claude / Gemini などに添付し、必要に応じて画面スクリーンショットも添えて共有してください。
