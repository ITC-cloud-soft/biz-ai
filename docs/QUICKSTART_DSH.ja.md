# 約 15 分で、自分の DSH で動かす

[English](QUICKSTART_DSH.md) · [简体中文](QUICKSTART_DSH.zh-CN.md) · [日本語](QUICKSTART_DSH.ja.md)

このページを終えると、自分のマシンに次のものがそろう：

- **DSH**（DeepSeek Harness）が Biz AI のプラグインを載せて、専用のフォルダで動く（個人の `~/.dsh` には一切触れない）；
- いちばん小さな業務システム：**table-bridge の例**——SQLite の表 1 つと YAML ファイル 1 つ；
- **自分の Slack**（Telegram・飛書・Discord・DingTalk なども可）：表の行が自分に割り当てられると、その知らせが届く；
- モデルのキーがあれば、**そのチャットで AI が本人の権限の範囲だけで答える**。

見本の業務システムと DSH は 1 つのコマンドでまとめて起動する（手順 2）。公開 URL は要らない（Slack は Socket Mode でつなぐ）。
コマンドはすべて **clone したフォルダ（リポジトリの直下）**で実行する。*斜体*の語は[用語集](#用語集)で説明する。

## 0. 前提

| | |
|---|---|
| OS | macOS・Linux・Windows 10 / 11。Windows はすべて PowerShell でそのまま動く（WSL は不要） |
| Node.js | **22.19 以上**（`node --version`。リポジトリは 24 でも確認済み）。チャットにプロキシ経由でつなぐ場合は 22.21 以上 |
| pnpm | **10**（`pnpm --version`。リポジトリは `pnpm@10.11.0` に固定）。入れ方：`corepack enable pnpm`、または [pnpm.io/installation](https://pnpm.io/installation) |
| ディスク | ローカルの DSH CLI に約 1 GB（手順 2 でダウンロード） |
| チャット | **アプリを追加できる Slack のワークスペース**。会社のワークスペースで追加できない場合は [slack.com/get-started](https://slack.com/get-started#/createnew) で無料のワークスペースを作る。Telegram などほかのプラットフォームも使える（手順 4） |
| モデルのキー | **手順 6（AI の回答）だけ**に必要。固定した版の DSH の既定モデルは DeepSeek（provider `deepseek-official`、モデル `deepseek-flash`）、キーの名前は `DEEPSEEK_API_KEY`（[platform.deepseek.com](https://platform.deepseek.com/)）。Azure OpenAI や OpenAI 互換サーバーは [MODELS.md](MODELS.md)。通知と承認カードはモデルを呼ばない |

## 1. コードを取得する

```sh
git clone https://github.com/ITC-cloud-soft/biz-ai.git
cd biz-ai
pnpm install
```

## 2. 見本のシステムと DSH を起動する（端末 A）

```sh
pnpm try:chat
```

4 つのことをして、そのまま動き続ける：

```
1/4 DSH CLI
    local copy: DSH 0.2.2-rc.1 (.dsh-cli/0.2.2-rc.1/…)
2/4 the example's DSH profile in .dsh-home-quickstart (isolated; ~/.dsh is not touched)
    installing (first run only, about a minute) …
3/4 the demo business system (table-bridge) on http://127.0.0.1:8787
    running: people alex (admin), morgan (approver), amy and sam (staff); password demo-password (demo only)
4/4 DSH on http://127.0.0.1:3280 (the first start takes a minute or two)

DSH is ready. Open this in your browser (the token is the owner key of this DSH: do not share it):
  http://127.0.0.1:3280/?token=…
```

1. **DSH CLI。** フレームワークが試験している版（0.2.2-rc.1）を、手元のコピーとして `.dsh-cli/`（git の対象外）に置く。初回だけ
   ダウンロードする（約 900 MB、数分。15 秒ごとに進み具合を表示）。`pnpm demo:ja`（`en` / `zh`）を実行済みなら、もうある。
   グローバルに入れた DSH があっても触れない。`DSH_BIN=<bin.js のパス>` で別のコピーを使える。
2. **この例の *profile***（DSH が読み込むプラグインとその設定）[`packages/table-bridge/dsh-profile/`](../packages/table-bridge/dsh-profile)
   を `.dsh-home-quickstart`（git の対象外）に入れる。初回だけ。`--reinstall` で入れ直す。
3. **見本の業務システム：** `requests` 表（架空のデータ）を持つ SQLite ファイルを新しく作り、table-bridge が
   [`requests.table-bridge.yaml`](../packages/table-bridge/examples/requests.table-bridge.yaml) で *Bridge v1* のシステムとして公開する。
4. **DSH** を、そのシステムの service token 付きで起動する。表示される URL は、このローカルの DSH の owner である自分が設定画面に
   入るためのもの。本番では業務 Web が `@dsh-bridge/gateway` 経由でだけ DSH を開き、この token をブラウザに渡さない
   （[GUIDELINE a.4](GUIDELINE.md#a4-dsh-を隔離した-home-で動かす)）。

端末 A は開いたままにする。2 回目からの起動は約 1 分。**Ctrl+C** で両方が止まり、デモの SQLite ファイルも消える。
2 つのプログラムの出力は `.dsh-home-quickstart/dsh.log` と `.dsh-home-quickstart/table-bridge.log` に入る。
ポート 3280 が使われているときは `pnpm try:chat --port 3281`。1 つずつ手で起動して中身を見たいときは[手で起動する](#手で起動する)。

## 3. モデルのキーの置き場所（手順 6 だけに必要）

キーを `cordis.patch.yml` や git に書かない。DSH は `DEEPSEEK_API_KEY` を次の順に探す：`<home>/.credentials.yaml`（設定画面が保存する場所）
→ DSH のプロセスの環境変数 → DSH を起動したフォルダの `.env` → `<home>/.env`。**どれか 1 つ**を選ぶ：

- **設定画面**（手順 2 のあと）：左下のメニュー **その他 → 設定 → モデル → DeepSeek → API キー**、**適用**。
  `.dsh-home-quickstart/.credentials.yaml` に保存される。
- **環境変数**（手順 2 の前に端末 A で）：`export DEEPSEEK_API_KEY=<キー>`（bash）または `$env:DEEPSEEK_API_KEY = "<キー>"`（PowerShell）。

ほかのプロバイダーは [MODELS.md](MODELS.md) に従い、インストール済みの patch `.dsh-home-quickstart/profiles/bridge/cordis.patch.yml` を編集する。

## 4. Slack のアプリを作ってつなぐ

dsh-im は Slack に Socket Mode でつなぐ：公開 URL も webhook もアプリの審査も要らない。アプリは DSH が渡す manifest から作るので、
権限を手で選ぶ必要はない。DSH の IM bots の画面は英語（または中国語）で表示される。

1. 手順 2 で開いた DSH の画面で：左のサイドバー **IM bots** → **Slack** → **Start setup** → **Copy manifest**、続けて
   **Open Slack app creation**（[api.slack.com/apps](https://api.slack.com/apps?new_app=1) が開く）。
2. Slack で：**Create New App** → **Paste a manifest**（*From scratch* の下）→ **Continue** → **YAML** タブで見本を manifest に置き換える
   → 自分のワークスペースを選ぶ → **Next** → **Create**。先に「ワークスペースにサインインする」の画面が出たら、このブラウザでその
   ワークスペースにサインインし、[api.slack.com/apps](https://api.slack.com/apps?new_app=1) を開き直す（そこの「開く」は Slack アプリを起動するだけで、この画面には戻らない）。
3. **Install App**（左のメニュー）→ **Install to *ワークスペース名*** → **Allow**。続けて **OAuth & Permissions** で
   **Bot User OAuth Token**（`xoxb-…`）をコピーする。
4. **Basic Information** → **App-Level Tokens** → **Generate Token and Scopes** → 名前は任意、**Add Scope** で `connections:write` →
   **Generate** → token（`xapp-…`）をコピーする。
5. DSH に戻り、2 つの token を **Bot Token** と **App Token** に貼り付けて **Verify and connect**。token はローカルの DSH ホストに
   だけ送られ、二度と表示されない。

アプリは Slack に **DeepSeek Harness** という名前で現れる（別の名前にするときは、貼り付ける前に manifest の
`display_information.name` を変える）。Slack 側の画面は Slack のもので、ときどき変わる：
[Creating apps using manifests](https://api.slack.com/reference/manifests#creating_apps) を参照。

**botId。** dsh-im はこのボットを `slack_<…>` と名付ける。この profile のアプリケーションは 1 つで `bots: []`。bots を書かない唯一の
アプリケーションはすべてのボットを受け取るので、いまは botId をどこにも書かなくてよい。アプリケーションが複数あるときは
`bridge-apps` のそのアプリケーションに `bots: [{ platform: slack, botId: slack_… }]` と書き、`strict: true` にする（[GUIDELINE b.5](GUIDELINE.md)）。

**Telegram を使う場合**（token は 1 つだけ。ただしネットワークによってはつながらない）：Telegram で **@BotFather** に `/newbot` を送り、
名前と末尾が `bot` のユーザー名を決め、返ってきた **bot token** を **IM bots** → **Telegram** → **Enter Bot Token** に貼り付ける
（[core.telegram.org/bots/features#botfather](https://core.telegram.org/bots/features#botfather)）。このマシンから Telegram Bot API に
直接つながらない場合は、`NODE_USE_ENV_PROXY=1` と `HTTPS_PROXY` / `HTTP_PROXY` / `NO_PROXY=localhost,127.0.0.1` を設定してから
起動する（Node 22.21 以上。[vendor/dsh-im/README.en.md](../vendor/dsh-im/README.en.md) の「Installation」）。

**ほかのプラットフォーム。** dsh-im は同じ **IM bots** の画面でどれも扱え、それぞれ表の資格情報を求める。各プラットフォームの管理画面での
操作は公式の説明に従う。

| プラットフォーム | IM bots の画面が求めるもの | 公開 URL | 公式ページ |
|---|---|---|---|
| Telegram | @BotFather の Bot Token。ロングポーリング | 不要 | [core.telegram.org/bots](https://core.telegram.org/bots/features#botfather) |
| 飛書 / Lark | QR コードで作成、または App ID + App Secret | 不要 | [open.feishu.cn](https://open.feishu.cn/) · [open.larksuite.com](https://open.larksuite.com/) |
| Discord | Developer Portal の Bot Token。Message Content Intent をオン | 不要 | [discord.com/developers](https://discord.com/developers/applications) |
| DingTalk | QR コードで作成、または Client ID + Client Secret | 不要 | [open.dingtalk.com](https://open.dingtalk.com/) |
| LINE | channel secret + channel access token。webhook `/dsh-hooks/line` | **必要**（HTTPS、`@dsh-bridge/gateway` 経由） | [developers.line.biz](https://developers.line.biz/ja/docs/messaging-api/) |
| Microsoft Teams | Bot Framework のボットの App ID + app password（シングルテナントのボットは tenant ID も）。webhook `/dsh-hooks/teams` | **必要** | [learn.microsoft.com](https://learn.microsoft.com/ja-jp/microsoftteams/platform/bots/what-are-bots) |
| 企業微信（WeCom）自建アプリ | Corp ID・AgentId・Secret・Token・EncodingAESKey。コールバック URL | **必要** | [vendor/dsh-im/docs/企业微信自建应用接入.md](../vendor/dsh-im/docs/企业微信自建应用接入.md) |

WeChat・企業微信のボット・QQ・WhatsApp・Matrix も同じ画面にある（[vendor/dsh-im/README.en.md](../vendor/dsh-im/README.en.md) の「Built-in channels」）。

## 5. チャットのアカウントを連携し、最初の通知を受け取る（端末 B）

誰に何を知らせるかは業務システムが決める。業務システムが自分の Slack アカウントを知るのは、本人のログインで発行した一度きりのコードで
連携したあとだけ。table-bridge には Web の画面がないので、`try.mjs` が **amy**（staff）として API にサインインし、コードを発行する。
同じフォルダでもう 1 つ端末を開く（bash でも PowerShell でも同じ 1 行）：

```sh
node packages/table-bridge/demo/try.mjs link amy
```

6 桁のコードが出る。10 分間、1 回だけ有効。

1. Slack でアプリを開き（サイドバーの **Apps** → **DeepSeek Harness**、または名前で検索）→ **Messages** で `link 123456`
   （自分のコード。`連携 123456` でもよい）を送る。ボットは同じ会話で「Your account is linked…」と返す（見本のシステムの言語は英語）。
   それまでは、何を送っても連携の案内だけが返る。1 つのチャットのアカウントは 1 人にだけ連携できる。
2. ここで、自分のアプリがふだん行うことをする：amy に新しい依頼を割り当てる（`try.mjs` がデモの表に普通の SQL で 1 行書く）：

   ```sh
   node packages/table-bridge/demo/try.mjs add amy
   ```

3. 10 秒ほどで（table-bridge は 2 秒ごとに表を比べ、DSH は 5 秒ごとにイベントを読む）、規則 `when: { status: open }, notify: assignee`
   のメッセージが Slack に届く：「Request #… is waiting for you.」に、お願いの行と署名「— Requests AI assistant」が付く。
   リンクは `BRIDGE_WEB_PUBLIC_URL`（既定 `http://127.0.0.1:3010`）を指すが、この試用にはその Web アプリがないので開かない。

イベントが運ぶのは ID と状態の値だけで、行のタイトルは運ばない。

## 6. AI に聞く（手順 3 のモデルのキーが必要）

同じチャットで、たとえば「Which requests are mine?」と聞く。AI は amy の*委託*で `request_list` を呼ぶ：見えるのは規則
`staff: ["assignee = :userId", "requester = :userId"]` が許す行と、`read.columns` の列だけ。ほかの人の行は「見つからない」。AI が承認する
ことは決してない。

次に変更を頼んでみる。たとえば「Propose marking request 4 as done」。AI は `request_propose_status` を呼ぶが、作られるのは*提案*だけで、
行は変わらない。決めるのはレビュー役（table-bridge には Web 画面がないので、今回は端末 B から）：
`node packages/table-bridge/demo/try.mjs proposals` のあと `node packages/table-bridge/demo/try.mjs accept <id>`（または `reject <id>`）。
採択された提案だけが行に書き込まれる。

## 7. 任意：承認カード

承認カードは承認者（`admin`・`manager`）に届き、申請者には届かない。**別の**チャットのアカウント（同じ Slack ワークスペースの別の
メンバー、または Telegram のアカウント）を `morgan` として連携し（`node packages/table-bridge/demo/try.mjs link morgan` のあと、
そのアカウントから `link <コード>`）、依頼 1 を承認待ちにする：

```sh
node packages/table-bridge/demo/try.mjs pending 1
```

morgan のチャットにボタン付きの承認カードが届き、判断はその行に書き戻される（`approved` / `rejected`）。

**止める：** 端末 A で Ctrl+C。きれいな DSH からやり直すときは `.dsh-home-quickstart` を消して手順 2 から。

## 手で起動する

`pnpm try:chat` がしていることを、端末ごとに 1 つずつ。中身を 1 つずつ見たいとき、DSH を自分のやり方で起動したいときに使う。
コマンドは 2 種類：**bash**（macOS・Linux・WSL・Git Bash）と **PowerShell**（Windows）。

**DSH CLI**（固定した版の手元のコピー。`.dsh-cli/0.2.2-rc.1` がすでにあれば `npm install` の行は飛ばす）。下の**どの**端末でも
`DSH_BIN` を設定する：

```sh
npm install --prefix .dsh-cli/0.2.2-rc.1 --no-audit --no-fund @deepseek-ai/dsh@0.2.2-rc.1
export DSH_BIN="$PWD/.dsh-cli/0.2.2-rc.1/node_modules/@deepseek-ai/dsh/lib/bin.js"     # bash
$env:DSH_BIN = "$PWD\.dsh-cli\0.2.2-rc.1\node_modules\@deepseek-ai\dsh\lib\bin.js"     # PowerShell
```

**端末 A——見本のシステム。** URL・service token・SQLite のパスを `packages/table-bridge/demo/.work/keep.json`（git の対象外、Ctrl+C で消える）
に保存し、`try.mjs` がそれを読む：

```sh
node packages/table-bridge/demo/run.mjs --keep
```

**端末 B——profile を入れてから DSH を起動。** `try.mjs env` が、動いているデモの service token を実行できる 1 行として出す。DSH は
home で起動する（DSH は作業ディレクトリの `.env` も読むので、リポジトリの直下では起動しない）：

```sh
# bash
node profile/scripts/install.mjs --source packages/table-bridge/dsh-profile --home .dsh-home-quickstart
cd .dsh-home-quickstart
eval "$(node ../packages/table-bridge/demo/try.mjs env)"
DSH_HOME="$PWD" DSH_AGENTS_HOME="$PWD/agents" BRIDGE_DSH_WORKSPACE="$PWD/workspace" \
node "$DSH_BIN" --profile bridge --no-open --host 127.0.0.1 --port 3280 --public-url http://127.0.0.1:3280/
```

```powershell
# PowerShell
node profile/scripts/install.mjs --source packages/table-bridge/dsh-profile --home .dsh-home-quickstart
cd .dsh-home-quickstart
node ..\packages\table-bridge\demo\try.mjs env --ps | Invoke-Expression
$env:DSH_HOME = "$PWD"; $env:DSH_AGENTS_HOME = "$PWD\agents"; $env:BRIDGE_DSH_WORKSPACE = "$PWD\workspace"
node $env:DSH_BIN --profile bridge --no-open --host 127.0.0.1 --port 3280 --public-url http://127.0.0.1:3280/
```

デモの token は実行のたびに変わる：端末 A を起動し直したら、DSH を止めて最後の 3 行をもう一度実行する。インストーラーが最後に表示する
起動コマンドは `PATH` 上の `dsh` を使うので、手元のコピーを使うときは上の行を使う。任意：
`node profile/scripts/check.mjs packages/table-bridge/dsh-profile/cordis.patch.yml` で `ok`（閉じた製品値）を確認できる。

## 最小のプラグイン構成

profile はフレームワークの bundle をすべて入れる（`profile/template/package.json`）。この表は、それぞれの機能がどれに依存するかを示す。
どの構成にも DSH 本体（`@deepseek-ai/dsh-base`・`@deepseek-ai/dsh-web-app`）と、Bridge v1 を提供する業務システムが要る。

| 機能 | プラグイン（DSH の項目 id — パッケージ） | モデルのキー |
|---|---|---|
| **通知だけ** | `xmanrui-dsh-im` — `@care/dsh-im`（*dsh-im の fork*、`vendor/dsh-im`：各チャット）· `bridge-apps` — `@dsh-bridge/dsh-core`（どの業務システムか、その URL・token・ボット）· `bridge-identity` — `@dsh-bridge/plugin-identity`（連携コード。連携済みの人だけ通す）· `bridge-events` — `@dsh-bridge/plugin-events`（`GET /bridge/v1/events` を読む）· `bridge-notify` — `@dsh-bridge/plugin-notify`（宛先を業務システムに聞いて送る） | 不要 |
| **+ チャットで承認** | 上記 + `bridge-approvals` — `@dsh-bridge/plugin-approvals`（ボタン付きの承認カード。判断を業務システムに返す） | 不要 |
| **+ 本人の権限で AI が答える** | 上記 + `bridge-tools` — `@dsh-bridge/plugin-tools`（*委託*の関門、手書きのツールと提案のツール）+ `bridge-apps` の `generateTools: true`（*manifest* から読み取りツールを生成）+ AI 社員のプリセット（`cordis.patch.yml` の `business-assistant`） | 必要 |

**見慣れない 2 つの名前について。** `xmanrui-dsh-im` は元の dsh-im プラグインの項目 id（先頭は原作者の名前）です。fork はこれを
そのまま使い、DSH の IM 設定画面と設定済みのボットがそのまま動くようにしています。`@care/…` は `vendor/` にある 3 つの fork の
パッケージ名の接頭辞にすぎません。npm には公開しておらず、`install.mjs` がこのリポジトリから入れます。どちらも別に入れたり
設定したりするものではありません。

同じ profile の任意の bundle：`bridge-assistant`（業務 Web の中の AI パネル）、`bridge-memory`（長期記憶）、`bridge-persona`（AI 社員の
プロフィール）、`bridge-reader`（スキャン文書の読み取り）、`dsh-proactive`（定時報告）、`dsh-auto-tasks`（自動タスク）。
[profile/README.md](../profile/README.md) を参照。

## 用語集

| 用語 | 意味 |
|---|---|
| **DSH** | DeepSeek Harness。このフレームワークが動く agent のホスト：CLI `@deepseek-ai/dsh` が、home フォルダ（`DSH_HOME`）の下でプラグインの *profile* を起動する。このリポジトリは 0.2.2-rc.1 に固定 |
| **プラグイン** | DSH が読み込むパッケージ。`cordis.patch.yml` で項目 id ごとに設定する。フレームワークのものは `@dsh-bridge/plugin-*`（項目 id `bridge-*`） |
| **profile / `cordis.patch.yml`** | フォルダ `$DSH_HOME/profiles/<name>/`：`package.json`（許可リストに載った、版を固定した bundle）と `cordis.patch.yml`（各項目の設定：閉じた外向きの値、アプリケーションの登録、AI 社員のプリセット）。製品は `profile/template/` を写して埋める |
| **Bridge v1** | 業務システムが `/bridge/v1` で提供する HTTP のプロトコル（`packages/protocol/openapi/bridge-v1.yaml`）：manifest、ID と連携コード、委託、イベント、通知、承認、提案。`@dsh-bridge/server-kit` が実装し、table-bridge は表 1 つをこれとして提供する |
| **manifest** | `GET /bridge/v1/manifest`：システムの自己紹介——id・名前・言語・役割・イベントと通知先・読み取りと提案のツール・レポート。DSH はここから AI の読み取りツールを作る |
| **conformance** | `@dsh-bridge/protocol` のテストスイート。Bridge v1 の実装を外から確かめる（table-bridge は 52 項目すべて合格） |
| **委託（delegation）** | 業務システムが、連携済みの 1 人のために発行する短命の token。AI のツール呼び出しはこれを持つので、AI はその人が読めるものしか読めない |
| **dsh-im（fork）** | チャット（Telegram・Slack・LINE・Teams・飛書・企業微信など）を DSH につなぐプラグイン。フレームワークは `vendor/dsh-im` の fork を使う。fork はカード、ボタン、ユーザー ID での宛先指定、bridge のプラグインが使うフックを加えている |
| **提案（proposal）** | AI が「書く」唯一の方法：AI は提案し（`POST /bridge/v1/proposals`）、業務システムの人が採択または却下する |
| **承認（approval）** | 業務システムが人に求める判断（`approval.requested`）。`bridge-approvals` が承認者のチャットにボタン付きのカードを置き、判断は業務システムが確かめて記録する。AI は承認しない |

## うまく動かないとき

| 症状 | 確認すること |
|---|---|
| `pnpm try:chat` が `port 8787 … is in use` / `port 3280 … is in use` と言う | 別の端末で `try:chat` が動いている（先に止める）か、ほかのプログラムがそのポートを使っている：DSH は `pnpm try:chat --port 3281` |
| `pnpm try:chat` が `the profile install failed` で止まる | その下にインストールの最後の行が出る。原因（多くはネットワーク）を直してから `--reinstall` を付けてもう一度 |
| 数分たっても `DSH is ready` が出ない | `.dsh-home-quickstart/dsh.log` を見る |
| Slack：アプリに **Messages** タブがない、またはメッセージを送れないと出る | DSH の manifest から作っていない（manifest は Messages タブをオンにする）：**Copy manifest** から作り直すか、**App Home → Messages Tab** をオンにしてアプリを入れ直す |
| Slack：**Verify and connect** に失敗する | Bot Token は `xoxb-` のもの（OAuth & Permissions）、App Token は `connections:write` 付きの `xapp-`（Basic Information）。アプリをワークスペースに入れたかも確認する |
| ボットが連携の案内しか返さない | まだ連携していないか、コードが切れた（10 分）：発行し直す（手順 5） |
| 通知が来ない | `.dsh-home-quickstart/storages/bridge_events.json` の `cursor` を見る（行が変わると増える）。手で起動した場合：`TABLE_BRIDGE_SERVICE_TOKEN` は**いま動いている**デモの token でなければならない（実行のたびに変わる）——その値で DSH を起動し直す |
| 手で起動：`install.mjs` が `dsh --version is "" …` と警告する | この端末で `DSH_BIN` を設定していない |
| 手で起動：`refusing to install into the personal DSH home` | `--home .dsh-home-quickstart` を付ける |
| AI が答えない | モデルのキーがない（手順 3）、またはキーのプロバイダーが選択中のモデルと違う（設定 → モデル） |

## 次に

- デモの代わりに自分の表で：[packages/table-bridge/README.md](../packages/table-bridge/README.md) の「Your own table」。
- 自分の業務システムをつなぐ：[GUIDELINE.md](GUIDELINE.md) の b 章と、自分の製品 profile を作る [profile/README.md](../profile/README.md)。
- コーディング agent に接続を任せる：[docs/skill/biz-assistant-integration](skill/biz-assistant-integration/SKILL.md)。
- 社員は自分でチャットのアカウントを連携する：ここでは `try.mjs link` が業務 Web の画面の代わりだった。自分のシステムでは、サインインした
  本人がボタン（`POST /bridge/v1/me/link-codes` を呼ぶ）でコードを受け取り、ボットに送る。`@dsh-bridge/web-kit` にその画面がある
  （`SnsLinkPage`・`LinkCode`：ボタン、3 つの手順、本人の連携一覧）。まだ連携していない人がボットに話しかけると、ボットも連携の方法を返す。
