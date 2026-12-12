# Bilingual Static Site

日本語と英語のHTML断片を共通レイアウトに組み込んで配信する、Node.jsとCloudflare Workers Static Assetsのサンプルです。トップと概要の2組、共通の404ページを生成します。

A small Japanese–English site starter. Node.js builds HTML from fragments, and Cloudflare Workers serves the static files. The example includes translated home and about pages plus a custom 404 page.

## 公開デモ / Live demo

[日本語](https://bilingual-static-site.quartzwizard.workers.dev/) · [English](https://bilingual-static-site.quartzwizard.workers.dev/en/)

## ローカルで試す / Run locally

Node.js 22.12.0 以上と npm が必要です。 / Requires Node.js 22.12.0 or later and npm.

```sh
npm ci
npm run check
npm run dev
```

開発サーバーの既定のURLは [日本語トップ](http://localhost:8787/) と [英語トップ](http://localhost:8787/en/) です。別ターミナルで `npm run check:serve` を実行すると、両言語のページ、404のステータス、配信ヘッダーを確認できます。ポートが異なる場合は `npm run check:serve -- http://localhost:8788` のように実際のURLを指定します。

The default dev server serves Japanese at `/` and English at `/en/`. Run `npm run check:serve` from another terminal to check both languages, the 404 status and response headers. Pass the preview URL after `--` when using a different port.

## ページ編集 / Edit pages

| パス / Path | 用途 / Purpose |
| --- | --- |
| `content/` | HTML断片とページ情報 / HTML fragments with page metadata |
| `tools/pages/` | 共通レイアウト、CSS、配信ヘッダー / Layout, CSS, and response headers |
| `scripts/` | 生成結果と配信の検査 / Build-output and HTTP checks |
| `wrangler.jsonc` | 静的配信の設定例 / Static Assets configuration |
| `dist/` | 生成先。ビルドごとに再作成 / Recreated on every build |

先頭の `---` で囲んだ部分に、1行ずつ `url`、`title`、`description` を書きます。英語ページには `lang: en` を指定します。ページを追加するときは、日本語の `/guide/` と英語の `/en/guide/` のように対になるURLを作り、既存ページからリンクします。固定ナビゲーションは `tools/pages/build.mjs` の `nav` で設定します。

Set `url`, `title`, and `description` inside the opening `---` block, one field per line. Set `lang: en` on English pages. For each new page, add a matching pair such as `/guide/` and `/en/guide/` and link to it from an existing page. Edit `nav` in `tools/pages/build.mjs` to update the shared navigation.

## Cloudflare Workers

`npm run deploy:dry-run` はローカルで生成・検査し、アップロードせずにWranglerの設定を確認します。公開する場合は `wrangler.jsonc` の `name` を自分のWorker名に変更し、Cloudflareにログインしてからデプロイします。初期設定の公開先はアカウントの `workers.dev` サブドメインです。独自ドメインを使う場合は、自分のCloudflareゾーンのホスト名を `routes` に設定します。

`npm run deploy:dry-run` builds and checks the example, then validates the Wrangler deployment without uploading. To deploy, set your Worker name in `wrangler.jsonc` and run the commands below. The example uses your account’s `workers.dev` subdomain. To use a custom domain, configure `routes` with a hostname from your own Cloudflare zone.

```sh
npx wrangler login
npm run deploy
```

[Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) · [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/)

## License

This repository’s code and sample content are available under the [MIT License](LICENSE). Dependencies retain their own licenses.
