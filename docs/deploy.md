# デプロイ手順（Cloudflare Pages）

このサイトはビルドなしの静的サイトです。`public/` フォルダの中身をそのまま Cloudflare Pages に置けば公開されます。

デプロイのやり方は2通りあります。**最初にどちらかを選んでください。**
Cloudflare Pages では、片方で作ったプロジェクトをあとからもう片方に切り替えることはできません。

| | A. Git 連携（おすすめ） | B. 手元から直接アップロード |
|---|---|---|
| 公開のしかた | GitHub に push すると自動で公開 | コマンドを1回打つと公開 |
| 必要なもの | GitHub のリポジトリ | Node.js（`npx` が使えること） |
| 向いている場合 | 変更履歴を残したい、何回も更新する | とりあえずすぐ公開したい |

---

## A. Git 連携でデプロイする

### 1. GitHub にリポジトリを作って push する（初回だけ）

```sh
cd ~/develop/kotomin-conf
git init
git add .
git commit -m "ことみんカンファレンスのサイトを作成"
git branch -M main
git remote add origin git@github.com:kotomi1338/kotomin-conference.git
git push -u origin main
```

GitHub 側のリポジトリは、先にブラウザで空のものを作っておきます。

### 2. Cloudflare Pages のプロジェクトを作る（初回だけ）

1. Cloudflare のダッシュボードで **Workers & Pages** を開く
2. **作成** → **Pages** → **Git に接続** を選ぶ
3. GitHub を連携し、`kotomi1338/kotomin-conference` リポジトリを選ぶ
4. ビルドの設定を次のようにする

   | 項目 | 設定する値 |
   |---|---|
   | 本番ブランチ | `main` |
   | フレームワーク プリセット | なし（None） |
   | ビルドコマンド | 空のまま |
   | ビルド出力ディレクトリ | `public` |

5. **保存してデプロイ** を押す

数十秒で `https://<プロジェクト名>.pages.dev` が発行されます。

### 3. 更新するとき

ファイルを直して `main` に push するだけです。自動でデプロイされます。

```sh
git add .
git commit -m "Q&Aを追加"
git push
```

`main` 以外のブランチに push すると、本番とは別のプレビュー用URLが発行されます。公開前に確認したいときに使えます。

---

## B. 手元から直接アップロードする

### 1. Cloudflare にログインする（初回だけ）

```sh
npx wrangler login
```

ブラウザが開くので、Cloudflare のアカウントで許可します。

### 2. デプロイする

```sh
cd ~/develop/kotomin-conf
npx wrangler pages deploy public --project-name kotomin-conf
```

- 初回はプロジェクトがまだないので、作るかどうか聞かれます。そのまま作成してOKです。
- `kotomin-conf` の部分がプロジェクト名で、URL の `https://kotomin-conf.pages.dev` になります（すでに使われている名前だと、後ろに文字が付きます）。

### 3. 更新するとき

同じコマンドをもう一度打つだけです。

```sh
npx wrangler pages deploy public --project-name kotomin-conf
```

---

## 独自ドメインを使う場合

1. Cloudflare Pages のプロジェクトを開き、**カスタムドメイン** → **カスタムドメインを設定** を押す
2. 使いたいドメイン（例: `conf.example.com`）を入力する
3. 画面の案内どおりに DNS を設定する（ドメインを Cloudflare で管理していれば自動で設定されます）

ドメインが決まったら、各回のページの `og:image` を絶対URLに直し、`og:url` を追加してください。
直さないと、X にURLを貼ったときにカードに画像が出ません（[CLAUDE.md](../CLAUDE.md) の TODO にも書いてあります）。

---

## 公開したら確認すること

- [ ] `https://<ドメイン>/2026-happybirthday/` でページが開く
- [ ] `https://<ドメイン>/` を開くと `/2026-happybirthday/` に転送される（`public/_redirects` の設定）
- [ ] ロゴ・写真・ファビコンが表示される
- [ ] スマホで開いても横にスクロールしない
- [ ] 「メッセージをコピー」ボタンでコピーできる
- [ ] X・Facebook のリンクが正しいページを開く
- [ ] （ドメイン設定後）X にURLを貼るとカードに画像が出る

---

## 公開前に手元で確認する

```sh
npx wrangler pages dev public
```

Cloudflare Pages と同じように動くので、`_redirects` による転送も確認できます。
転送の確認がいらなければ、次のコマンドでも見られます。

```sh
python3 -m http.server -d public 8000
# → http://localhost:8000/2026-happybirthday/
```

---

## うまくいかないとき

- **画像が表示されない**
  画像は `../image/...` のように書く決まりです。`/image/...` だとローカルで表示されないことがあります。
- **トップ `/` が転送されない**
  `public/_redirects` が `public/` の直下にあるか確認してください。
- **ページが「404」になる**
  ビルド出力ディレクトリが `public` になっているか、プロジェクトの設定を確認してください。
