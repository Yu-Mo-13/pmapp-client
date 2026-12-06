# pmapp-client

PMAPPのPC版フロントエンド

## Getting Started

First, run the development server:

```bash
npm run dev

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
```

## Playwright E2E

Node.js 24 で以下を実行します。

```sh
npm ci
npx playwright install --with-deps chromium
npm run test:e2e
```

Playwright が Next.js（127.0.0.1:3100）とテスト用の HTTP API（127.0.0.1:4100）を起動します。ブラウザと Server Actions の両方がこの API を使用します。テストデータは `e2e/mock` 以下に機能別に配置し、各テストの前に初期化します。モックの状態を共有するため、テストは 1 ワーカーで実行します。

ローカルの HTML レポートは `npx playwright show-report` で開けます。PR では GitHub Actions の「Playwright E2E」が同じテストを実行し、HTML レポート（失敗時のスクリーンショットとトレースを含む）を `playwright-report` アーティファクトとして保存します。

各テストの確認画面と撮影内容は、実行のたびに `test-results/evidence/README.md` にまとまります。CI では `e2e-evidence` をダウンロードし、展開して開いてください。記録をリポジトリに残す場合は、同じフォルダーの `images/` と Markdown を一緒に `docs/e2e/YYYY-MM-DD-実行名/` へコピーします。

[PR #151 のテスト実行記録](docs/e2e/2026-12-06-pr-151/README.md)
