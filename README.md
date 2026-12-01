# 麻雀の支払い点計算

`dist/` を一つのディレクトリにコピーして静的配信するだけで使用できます。ビルド、外部ライブラリ、アカウント、API は使いません。画面内の出典リンクを明示的に開かない限り外部リクエストは発生しません。

## 収録範囲
- 四人打ち・1人の和了のロンとツモ。親／子、1〜13翻以上、20・25・30〜110符、役満1〜4倍。本場と供託は0〜99本（画面入力の範囲）。
- 本場込みの支払いを人別に示し、供託は和了者の受取りにだけ加算。関連する1〜4翻の早見表は本場・供託を含まない。
- 役・符を判定しない。13翻以上時の数え役満は単一役満。通常役と実役満は別入力。包やダブロン・三麻・収支・順位点は対象外。
- 基本点1,920のケースだけ切り上げ満貫を選択可能。初期値は採用、数え役満は不採用。団体全体の公式ルールの完全再現を名乗らない。
- 毎回の起動は既定値。入力の保存・送信や順位・金銭の計算はしない。

## 検証
`node --test tests/score.test.mjs`。固定点のベクトル、切り上げ、中間値、供託、20符・25符・110符の不成立条件、正当な110符1翻ロン、上限処理、役満を含む22テスト。
`CHROME_BIN=/path/to/chromium PLAYWRIGHT_PATH=/path/to/playwright node tests/browser.cjs`。localhostのみのテストサーバーを起動・停止し、320/390/1200pxで計算、入力復帰、早見表、キーボード、同一画面での数値入力による配置ずれなし、ホスト色の継承、無外部通信を確認。物理端末のSafariは未検証。

## 根拠
[日本プロ麻雀協会 競技規定](https://npm2001.com/about/regulations/) 第18・32・42–45条。[同協会公式ルール](https://npm2001.com/about/rule/)は切り上げの例。[雀龍門点数早見表](https://st.ncjapan.co.jp/ncjapan/ncsoft/jannyumon/v_haipai/pdf/score.pdf)は13翻以上を役満にする例。規定の場ゾロ2はUIの入力翻数に含めない。

## 次の候補
- 符の内訳を手で選べる版は実装済み。ソース・別配布物・検証は `candidates/fu-entry/`。
- スマホで点数を宣言する練習。点数を先に隠し、親/子の自己回答の後、今回の支払い根拠を表示する。

## 構成と再ビルド
- `src/`: 正本のHTML・CSS・計算・画面操作。 `tests/`: モデルと実ブラウザ。
- `docs/adr/`: 判断理由、対象と制約。 `skills/design-score-calculators/`: 他の計算ツールに転用する判断基準。
- `dist/`: 配布する静的ファイルのみ。 `node scripts/build.mjs` で再生成。 `node scripts/build.mjs --check` で計算器4ファイルと早見表3ファイルの一致と余計なファイルがないことを検証。

## ダウンロードして使う
`offline/mahjong-score.html`（符と翻から支払い点を計算）または `offline/mahjong-fu.html`（面子・待ちなどから符を積算）をブラウザで開く。画像・ログイン・通信は不要。手役・和了形の自動判定は対象外。iOS「ファイル」のクイックルックは未検証。

`node scripts/offline.mjs` で単一ファイルを生成。`CHROME_BIN=/path/to/chromium PLAYWRIGHT_PATH=/path/to/playwright node tests/offline.cjs` で、ネットワークを切ったChromiumでローカルファイルから再計算できることを検証する。サーバー版の `dist/` は変更しない。

## 印刷用早見表
計算器の「点数早見表（A4印刷用）」から開きます。切り上げ満貫と数え役満を個別に選び、「印刷」でA4縦・倍率100%にします。ブラウザがページ番号やURLを付け足す場合は、ヘッダーとフッターをオフにしてください。紙面に選択ルールが残り、本場・供託は含みません。既存の計算器や単一HTML版の設定は変わりません。

`node scripts/build.mjs` 後、Playwright・Chromium・Poppler（`pdfinfo` と `pdftotext`）のある環境で `CHROME_BIN=/path/to/chromium PLAYWRIGHT_PATH=/path/to/playwright node tests/quick-table-browser.cjs`。自動生成PDFは試験用で、配布ソースには含めません。
