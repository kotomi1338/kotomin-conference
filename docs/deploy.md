# デプロイ手順（Cloudflare Workers）

このサイトはビルドなしの静的サイトです。`public/` フォルダの中身を、Cloudflare Workers の静的アセットとしてそのまま公開しています。

- リポジトリ: https://github.com/kotomi1338/kotomin-conference
- Cloudflare 側のプロジェクト名: `kotomin-conference`
- 設定ファイル: リポジトリ直下の [wrangler.jsonc](../wrangler.jsonc)

GitHub と連携しているので、**`main` ブランチに push すると自動で公開されます。**

---

## ふだんの更新

ファイルを直して `main` に push するだけです。

```sh
git add .
git commit -m "Q&Aを追加"
git push
```

デプロイの進み具合は、Cloudflare のダッシュボードで **Workers & Pages** → `kotomin-conference` → **デプロイ** を開くと見られます。

`main` 以外のブランチに push すると、本番とは別のプレビュー用URLでデプロイされます。公開前に確認したいときに使えます。

---

## 最初の設定（済み・作り直すとき用）

1. Cloudflare のダッシュボードで **Workers & Pages** → **作成** を開く
2. **Git リポジトリをインポート** を選び、GitHub を連携して `kotomi1338/kotomin-conference` を選ぶ
3. 設定を次のようにする

   | 項目 | 設定する値 |
   |---|---|
   | プロジェクト名 | `kotomin-conference`（`wrangler.jsonc` の `name` と同じにする） |
   | ビルドコマンド | 空のまま |
   | デプロイコマンド | `npx wrangler deploy`（最初から入っているもの） |

4. **Deploy** を押す

プロジェクト名と `wrangler.jsonc` の `name` が違うと、デプロイが失敗します。名前を変えるときは両方そろえてください。

### wrangler.jsonc の中身

```jsonc
{
  "name": "kotomin-conference",        // Cloudflare 側のプロジェクト名
  "compatibility_date": "2025-09-01",
  "assets": {
    "directory": "./public"            // 公開するフォルダ
  }
}
```

`public/` の外にあるファイル（`CLAUDE.md` や `docs/` など）は公開されません。

---

## 手元から直接デプロイする（予備）

GitHub 連携が動かないときなどは、手元からもデプロイできます。

```sh
npx wrangler login     # 初回だけ。ブラウザで Cloudflare のアカウントを許可する
npx wrangler deploy
```

---

## 独自ドメインを使う場合

1. ダッシュボードで `kotomin-conference` を開き、**設定** → **ドメインとルート** → **追加** → **カスタムドメイン**
2. 使いたいドメイン（例: `conf.example.com`）を入力する
   （ドメインを Cloudflare で管理している必要があります）

独自ドメインに変えたら、各回のページの `og:image` / `twitter:image` / `og:url` / `canonical` を新しいドメインに書き換えてください。
今は `https://kotomin-conference.kotomin-m.workers.dev` で書いています。直さないと、X にURLを貼ったときにカードに画像が出なくなります。

---

## 公開したら確認すること

- [ ] `https://<ドメイン>/2026-happybirthday/` でページが開く
- [ ] `https://<ドメイン>/` を開くと `/2026-happybirthday/` に転送される（`public/_redirects` の設定）
- [ ] ロゴ・写真・ファビコンが表示される
- [ ] スマホで開いても横にスクロールしない
- [ ] 「メッセージをコピー」ボタンでコピーできる
- [ ] X・Facebook のリンクが正しいページを開く
- [ ] X にURLを貼るとカードに画像が出る

---

## 公開前に手元で確認する

```sh
npx wrangler dev
```

本番と同じように動くので、`_redirects` による転送も確認できます。
転送の確認がいらなければ、次のコマンドでも見られます。

```sh
python3 -m http.server -d public 8000
# → http://localhost:8000/2026-happybirthday/
```

---

## うまくいかないとき

- **デプロイが失敗する**
  Cloudflare のプロジェクト名と `wrangler.jsonc` の `name` が同じか確認してください。
  ダッシュボードのデプロイのログにエラーの内容が出ます。
- **画像が表示されない**
  画像は `../image/...` のように書く決まりです。`/image/...` だとローカルで表示されないことがあります。
- **トップ `/` が転送されない**
  `public/_redirects` が `public/` の直下にあるか確認してください。
- **ページが「404」になる**
  `wrangler.jsonc` の `assets.directory` が `./public` になっているか確認してください。
