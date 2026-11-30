# ことみんカンファレンス サイト

ことみん（X: @kotomin_m）が個人で開くイベント「ことみんカンファレンス」の公式サイト。
1つのリポジトリで、毎回の開催ページを積み上げていく。

## サイト全体の決まり

- **全ページ公開**。招待制の情報（Googleフォームのリンクなど）は載せない。
- **申込フォームへのリンクは載せない**。参加希望は X の @kotomin_m 宛、または
  Facebook Messenger（https://www.facebook.com/mukohira.kotomi）に
  「ことみんカンファレンス参加希望です！」とDMしてもらう。
- **開催ごとに1ページ（ペライチ）**。各回は `/<開催スラッグ>/` で開く。トップ `/` には置かない。
- **デプロイは Cloudflare Workers（静的アセット）**。公開するフォルダは `public/`。
  GitHub（kotomi1338/kotomin-conference）の `main` に push すると自動でデプロイされる。
- ビルドは不要。プレーンな HTML/CSS/JS だけ（フレームワークを入れない）。

## ディレクトリ構成

```
wrangler.jsonc              ← Cloudflare Workers の設定（公開フォルダ = public/）
docs/deploy.md              ← デプロイ手順
assets/                     ← サイトには出さない元素材の保管場所（public/ の外なので公開されない）
  2026-happybirthday/audio/bgm.wav ← ゲームBGMの元ファイル（サイトでは軽くした bgm.m4a を使う）
                              wav は .gitignore で git に入れていない（手元にだけある）
public/                     ← 公開フォルダ（この中だけがサイトに出る）
  _redirects                ← トップ / から最新回へ 302 で転送
  image/                    ← 各回で使い回すロゴ・アイコン
    kotomin-conference.png  ← ロゴ（1920x1080、OGP にも使う）
    kotomin-color.png       ← ことみんの顔（カラー、421x420）
    kotomin-monotone.png    ← ことみんの顔（ピンク単色、421x420）
    kotomin-monotone.svg    ← 同じ顔の SVG（favicon に使う）
    icon.jpg                ← ことみんの写真（2183x2183、「ことみんカンファレンスとは」で使う）
  2026-happybirthday/
    index.html              ← 第1回: ことみん生誕祭2026スペシャル
    image/ogp.png           ← 第1回の OGP 画像（1200x630）
    image/ogp-game.png      ← ことみんゲームの OGP 画像（1200x630）
    game.html / game.css / game.js ← ことみんゲーム（イベントページ右下の🎮ボタンから開く）
    audio/                  ← ゲームの音（countdown / bgm / tap1 / tap2 / miss / goal1）
                              BGM は bgm.wav を軽くした bgm.m4a を使う
```

- 画像のファイル名は**ローマ字か英語の小文字とハイフン**にする（日本語は使わない）。
- その回だけで使う画像は `public/<開催スラッグ>/image/` に置く。
- 画像は**相対パス**（各回のページからは `../image/...`）で書く。`/image/...` のような絶対パスだと、
  ファイルを直接開いたときや Live Server でリポジトリのルートから開いたときに画像が表示されない。
  ただし `og:image` だけは例外で、本番ドメインつきの絶対URLにする。

## 新しい回を追加するとき

1. `public/<開催スラッグ>/index.html` を作る（スラッグは `YYYY-内容` の形。例: `2027-xxx`）。
   前回のページをコピーして中身を書き換えるのが早い。
2. 最新回にしたい場合は `public/_redirects` の転送先を新しいスラッグに変える。
3. 過去回のページは消さずに残す。

## デザイン

- メインカラーはロゴのピンク `#f26383`（濃いピンク `#d9466b`）。
- 星のアクセントカラーはロゴから: 黄 `#f9cf4a` / 紫 `#b18cf2` / 緑 `#6fd35a` / 水色 `#4cc3e6`。
- フォントは Google Fonts の M PLUS Rounded 1c。
- スマホの幅でもちゃんと見えるようにする（横にスクロールしないこと）。

## ローカルで確認する

```sh
npx wrangler dev
# または
python3 -m http.server -d public 8000   # → http://localhost:8000/2026-happybirthday/
```

## デプロイ

詳しい手順は [docs/deploy.md](docs/deploy.md)。

- `main` に push すると Cloudflare Workers の Git 連携で自動デプロイ（デプロイコマンドは `npx wrangler deploy`）。
- Cloudflare 側のプロジェクト名と `wrangler.jsonc` の `name`（`kotomin-conference`）は同じにしておく。違うとデプロイが失敗する。
- 手動: `npx wrangler deploy`
- `docs/` や `CLAUDE.md` は公開フォルダ（`public/`）の外にあるので、サイトには出ない。

## 本番URL・OGP

- 本番URL: https://kotomin-conference.kotomin-m.workers.dev/ （トップは最新回へ転送）
- 各回の OGP 画像は `public/<開催スラッグ>/image/ogp.png`（1200x630）。
- `og:image` / `twitter:image` / `og:url` / `canonical` は本番URLつきの絶対URLで書く
  （相対パスだと X のカードに画像が出ない）。独自ドメインに変えたらここも全部書き換える。

## 第1回の情報（2026-happybirthday）

- 名前: ことみんカンファレンス〜ことみん生誕祭2026スペシャル〜（ことみんのお誕生日会。誕生日は12/16）
- 日時: 2026-12-14(月) 18:30 受付 / 19:00 開始 / 22:00 完全撤収
- 会場: ファインディ株式会社 イベントスペース（品川区大崎1-2-2 アートヴィレッジ大崎セントラルタワー5F、大崎駅直結）
- 参加費: 2,000〜3,000円の予定、前払い（振込か PayPay）。金額は開催1週間前を目処に案内する
- ハッシュタグ: #ことみんカンファレンス
- 会場への直接の問い合わせはNG（ページにもそう書いている）
