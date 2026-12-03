# 約 15 分で、自分の DSH で動かす

[English](QUICKSTART_DSH.md) · [简体中文](QUICKSTART_DSH.zh-CN.md) · [日本語](QUICKSTART_DSH.ja.md)

このページを終えると、自分のマシンに次のものがそろう：

- **DSH**（DeepSeek Harness）が Biz AI のプラグインを載せて、専用のフォルダで動く（個人の `~/.dsh` には一切触れない）；
- いちばん小さな業務システム：**table-bridge の例**——SQLite の表 1 つと YAML ファイル 1 つ；
- **Telegram のボット 1 つ**：表の行が自分に割り当てられると、その知らせが自分の Telegram に届く；
- モデルのキーがあれば、**そのチャットで AI が本人の権限の範囲だけで答える**。

公開 URL は要らない（Telegram はロングポーリングで読む）。手順に別の指示がない限り、コマンドは **clone したフォルダ（リポジトリの直下）**で
実行する。コマンドは 2 種類：**bash**（macOS・Linux・WSL・Git Bash）と **PowerShell**（Windows）。*斜体*の語は[用語集](#用語集)で説明する。

## 0. 前提

| | |
|---|---|
| OS | macOS・Linux・Windows 10 / 11。Windows はすべて PowerShell でそのまま動く（WSL は不要）。`cmd.exe` は対象外（下の 1 行コマンドは単引用符を使う） |
| Node.js | **22.19 以上**（`node --version`。リポジトリは 24 でも確認済み）。Telegram にプロキシ経由でつなぐ場合は 22.21 以上（手順 7） |
| pnpm | **10**（`pnpm --version`。リポジトリは `pnpm@10.11.0` に固定）。入れ方：`corepack enable pnpm`、または [pnpm.io/installation](https://pnpm.io/installation) |
| ディスク | ローカルの DSH CLI に約 1 GB（手順 2） |
| チャット | Telegram のアカウント（スマートフォンかデスクトップのアプリ） |
| モデルのキー | **手順 9（AI の回答）だけ**に必要。固定した版の DSH の既定モデルは DeepSeek（provider `deepseek-official`、モデル `deepseek-flash`）、キーの名前は `DEEPSEEK_API_KEY`（[platform.deepseek.com](https://platform.deepseek.com/)）。Azure OpenAI や OpenAI 互換サーバーは [MODELS.md](MODELS.md)。通知と承認カードはモデルを呼ばない |

## 1. コードを取得する

```sh
git clone https://github.com/ITC-cloud-soft/biz-ai.git
cd biz-ai
pnpm install
```

## 2. DSH を入れる（固定した版を、ローカルのコピーとして）

フレームワークは 1 つの版の DSH CLI で検証している：`profile/template/package.json` の `dshBridge.expectedDsh`——**0.2.2-rc.1**。
`pnpm demo` と `pnpm e2e` はこの版を `.dsh-cli/<version>/` に置く（git の対象外。`packages/testing/src/dsh-cli.mjs`）。同じ方法で入れる
（約 2 分・約 900 MB。グローバルに入っている DSH には触れない）：

```sh
npm install --prefix .dsh-cli/0.2.2-rc.1 --no-audit --no-fund @deepseek-ai/dsh@0.2.2-rc.1
```

もう `pnpm demo:ja`（または `en` / `zh`、`pnpm e2e`）を動かした？ それならこのコピーはもうある：上の `npm install` は飛ばし、下の `DSH_BIN` だけ設定する。

新しい npm は、実行しなかったインストールスクリプトを一覧にする（`allow-scripts`）。このページの手順はそれらなしで動く。

profile のインストーラーに CLI の場所を教える（`DSH_BIN`。`profile/scripts/install.mjs` は `PATH` の `dsh` よりこちらを使う）。以下で使う
**すべての端末**で設定する：

```sh
# bash
export DSH_BIN="$PWD/.dsh-cli/0.2.2-rc.1/node_modules/@deepseek-ai/dsh/lib/bin.js"
node "$DSH_BIN" --version        # 0.2.2-rc.1
```

```powershell
# PowerShell
$env:DSH_BIN = "$PWD\.dsh-cli\0.2.2-rc.1\node_modules\@deepseek-ai\dsh\lib\bin.js"
node $env:DSH_BIN --version      # 0.2.2-rc.1
```

## 3. 見本の業務システムを起動する（端末 A）

```sh
node packages/table-bridge/demo/run.mjs --keep
```

`requests` 表（架空のデータ）を持つ SQLite ファイルを作り、`packages/table-bridge/examples/requests.table-bridge.yaml` で *Bridge v1* の
システムとして `http://127.0.0.1:8787` に公開し、承認を 1 回演じてから**動いたままになる**。最後はこう出る：

```
Still running on http://127.0.0.1:8787. The service token for a DSH / curl: <service token>
  ...
Change rows in <folder>/requests.db with any SQLite client and watch the events. Ctrl+C to stop.
Saved for demo/try.mjs (terminal C: env, link, add, pending): <repository>/packages/table-bridge/demo/.work/keep.json
```

この端末は開いたままにする。**ここから写すものはない：** URL・service token・`requests.db` のパスは
`packages/table-bridge/demo/.work/keep.json`（git の対象外、Ctrl+C で消える）に保存され、手順 6・8・10 で
`packages/table-bridge/demo/try.mjs` が読む。デモの人は `alex`（admin）、`morgan`（manager）、
`amy` と `sam`（staff）で、パスワードはすべて `demo-password`（デモ専用）。実行のたびにファイルと token は新しくなり、Ctrl+C でファイルは消える。

## 4. profile を隔離した DSH home に入れる（端末 B）

*profile* は、DSH が読み込むプラグインとその設定（`cordis.patch.yml`）のこと。この例用のものがリポジトリにある：
[`packages/table-bridge/dsh-profile/`](../packages/table-bridge/dsh-profile)——`profile/template/` に例のアプリケーションを書き込んだもの。

```sh
node profile/scripts/install.mjs --source packages/table-bridge/dsh-profile --home .dsh-home-quickstart
```

- profile を `.dsh-home-quickstart/profiles/bridge/` に写し、そこで `dsh plugin --profile bridge install`（pnpm）を実行する。
  `.dsh-home*` は git の対象外。インストーラーは `~/.dsh` を拒否する。
- pnpm が `@care/dsh-proactive` の peer 依存の警告を出すことがある。こちらの実行では問題はなかった。
- 最後に表示される起動コマンドは `PATH` 上の `dsh` を使います。手順 2 の手元のコピーを使うときは、手順 6 のコマンドを使ってください。
- 任意：`node profile/scripts/check.mjs packages/table-bridge/dsh-profile/cordis.patch.yml` で `ok`（閉じた製品値）を確認できる。

## 5. モデルのキーの置き場所（手順 9 だけに必要）

キーを `cordis.patch.yml` や git に書かない。DSH は `DEEPSEEK_API_KEY` を次の順に探す：`<home>/.credentials.yaml`（設定画面が保存する場所）
→ DSH のプロセスの環境変数 → DSH を起動したフォルダの `.env` → `<home>/.env`。**どれか 1 つ**を選ぶ：

- **設定画面**（手順 6 のあと）：左下のメニュー **その他 → 設定 → モデル → DeepSeek → API キー**、**適用**。
  `.dsh-home-quickstart/.credentials.yaml` に保存される。
- **環境変数**（手順 6 の前に端末 B で）：`export DEEPSEEK_API_KEY=<キー>`（bash）または `$env:DEEPSEEK_API_KEY = "<キー>"`（PowerShell）。

ほかのプロバイダーは [MODELS.md](MODELS.md) に従い、インストール済みの patch `.dsh-home-quickstart/profiles/bridge/cordis.patch.yml` を編集する。

## 6. DSH を起動する（端末 B）

2 行目が、動いているデモ（手順 3）の service token を `try.mjs env` で取り出す。貼り付けるものはない。作業ディレクトリは home に
する（DSH は作業ディレクトリの `.env` も読むので、リポジトリの直下では起動しない）。

```sh
# bash
cd .dsh-home-quickstart
eval "$(node ../packages/table-bridge/demo/try.mjs env)"
DSH_HOME="$PWD" DSH_AGENTS_HOME="$PWD/agents" BRIDGE_DSH_WORKSPACE="$PWD/workspace" \
node "$DSH_BIN" --profile bridge --no-open --host 127.0.0.1 --port 3280 --public-url http://127.0.0.1:3280/
```

```powershell
# PowerShell
cd .dsh-home-quickstart
node ..\packages\table-bridge\demo\try.mjs env --ps | Invoke-Expression
$env:DSH_HOME = "$PWD"; $env:DSH_AGENTS_HOME = "$PWD\agents"; $env:BRIDGE_DSH_WORKSPACE = "$PWD\workspace"
node $env:DSH_BIN --profile bridge --no-open --host 127.0.0.1 --port 3280 --public-url http://127.0.0.1:3280/
```

デモ（手順 3）を起動し直すと token が変わる。そのときは DSH を止めて、上の行をもう一度実行する。

初回の起動は 1〜2 分かかる。そのあと DSH は 1 行だけ表示する：`dsh web: http://127.0.0.1:3280/?token=…`。

- この token は **DSH の owner の資格情報**（起動のたびに変わる）。このローカルの試用では自分が owner なので、このマシンの自分の
  ブラウザで URL を開いて設定画面に入る。誰にも渡さない。本番では業務 Web が `@dsh-bridge/gateway` 経由でだけ DSH を開き、この token を
  ブラウザに渡さない（[GUIDELINE a.4](GUIDELINE.md#a4-dsh-を隔離した-home-で動かす)）。
- この時点で DSH は表のイベントを読んでいる：`.dsh-home-quickstart/storages/bridge_events.json` の `cursor` が行の変化とともに増える。
- 画面の言語はブラウザに従う。変えるときは **設定 → 一般 → 言語**。

## 7. Telegram のボットを 1 つ作ってつなぐ

最初の 1 回に Telegram を選ぶ理由：dsh-im が必要とするのは bot token だけで、Telegram をロングポーリングで読む——公開 URL も webhook も
アプリの審査も要らない。

1. Telegram で **@BotFather** に話しかける：`/newbot` を送り、名前と、末尾が `bot` のユーザー名を決める。BotFather が **bot token** を返す。
   （Telegram 側の画面はこのリポジトリからは説明できない。Telegram の説明：
   [core.telegram.org/bots/features#botfather](https://core.telegram.org/bots/features#botfather)。）
2. 手順 6 で開いた DSH の画面で：左のサイドバー **IM bots** → **Telegram** → **Enter Bot Token** → token を貼り付けて確定する。
   token はローカルの DSH ホストにだけ送られ、二度と表示されない。
3. **botId。** dsh-im はこのボットを `telegram_<16 進 24 文字>` と名付ける。`.dsh-home-quickstart/integrations/dsh-telegram/config.json`
   の `"botId"` にある。この profile のアプリケーションは 1 つで `bots: []`。bots を書かない唯一のアプリケーションはすべてのボットを受け取る
   ので、いまは botId をどこにも書かなくてよい。アプリケーションが複数あるときは `bridge-apps` のそのアプリケーションに
   `bots: [{ platform: telegram, botId: telegram_… }]` と書き、`strict: true` にする（[GUIDELINE b.5](GUIDELINE.md)）。

このマシンから Telegram Bot API に直接つながらない場合：DSH を `NODE_USE_ENV_PROXY=1` と `HTTPS_PROXY` / `HTTP_PROXY` /
`NO_PROXY=localhost,127.0.0.1` を付けて起動する（Node 22.21 以上。[vendor/dsh-im/README.en.md](../vendor/dsh-im/README.en.md) の「Installation」）。

**ほかのプラットフォーム。** dsh-im は同じ **IM bots** の画面でどれも扱え、それぞれ表の資格情報を求める。各プラットフォームの管理画面での
操作は公式の説明に従う。

| プラットフォーム | IM bots の画面が求めるもの | 公開 URL | 公式ページ |
|---|---|---|---|
| Slack | 同梱の App Manifest から作ったアプリ、Bot Token（`xoxb-`）と App Token（`xapp-`）。Socket Mode | 不要 | [api.slack.com/apps](https://api.slack.com/apps) |
| 飛書 / Lark | QR コードで作成、または App ID + App Secret | 不要 | [open.feishu.cn](https://open.feishu.cn/) · [open.larksuite.com](https://open.larksuite.com/) |
| Discord | Developer Portal の Bot Token。Message Content Intent をオン | 不要 | [discord.com/developers](https://discord.com/developers/applications) |
| DingTalk | QR コードで作成、または Client ID + Client Secret | 不要 | [open.dingtalk.com](https://open.dingtalk.com/) |
| LINE | channel secret + channel access token。webhook `/dsh-hooks/line` | **必要**（HTTPS、`@dsh-bridge/gateway` 経由） | [developers.line.biz](https://developers.line.biz/ja/docs/messaging-api/) |
| Microsoft Teams | Bot Framework のボットの App ID + app password（シングルテナントのボットは tenant ID も）。webhook `/dsh-hooks/teams` | **必要** | [learn.microsoft.com](https://learn.microsoft.com/ja-jp/microsoftteams/platform/bots/what-are-bots) |
| 企業微信（WeCom）自建アプリ | Corp ID・AgentId・Secret・Token・EncodingAESKey。コールバック URL | **必要** | [vendor/dsh-im/docs/企业微信自建应用接入.md](../vendor/dsh-im/docs/企业微信自建应用接入.md) |

WeChat・企業微信のボット・QQ・WhatsApp・Matrix も同じ画面にある（[vendor/dsh-im/README.en.md](../vendor/dsh-im/README.en.md) の「Built-in channels」）。

## 8. チャットのアカウントを連携し、最初の通知を受け取る（端末 C）

誰に何を知らせるかは業務システムが決める。業務システムが自分の Telegram アカウントを知るのは、本人のログインで発行した一度きりのコードで
連携したあとだけ。table-bridge には Web の画面がないので、`try.mjs` が **amy**（staff）として API にサインインし、コードを発行する
（リポジトリの直下で。bash でも PowerShell でも同じ 1 行）：

```sh
node packages/table-bridge/demo/try.mjs link amy
```

6 桁のコードが出る。10 分間、1 回だけ有効。

1. Telegram で自分のボットを開き、**Start** を押して `link 123456`（自分のコード。`連携 123456` でもよい）を送る。ボットは
   「Your account is linked…」と返す（見本のシステムの言語は英語）。それまでは、何を送っても連携の案内だけが返る。1 つのチャットの
   アカウントは 1 人にだけ連携できる。
2. ここで、自分のアプリがふだん行うことをする：amy に新しい依頼を割り当てる（`try.mjs` がデモの表に普通の SQL で 1 行書く）：

   ```sh
   node packages/table-bridge/demo/try.mjs add amy
   ```

3. 10 秒ほどで（table-bridge は 2 秒ごとに表を比べ、DSH は 5 秒ごとにイベントを読む）、規則 `when: { status: open }, notify: assignee`
   のメッセージが Telegram に届く：「Request #… is waiting for you.」に、お願いの行と署名「— Requests AI assistant」が付く。
   リンクは `BRIDGE_WEB_PUBLIC_URL`（既定 `http://127.0.0.1:3010`）を指すが、この試用にはその Web アプリがないので開かない。

イベントが運ぶのは ID と状態の値だけで、行のタイトルは運ばない。

## 9. AI に聞く（手順 5 のモデルのキーが必要）

同じチャットで、たとえば「Which requests are mine?」と聞く。AI は amy の*委託*で `request_list` を呼ぶ：見えるのは規則
`staff: ["assignee = :userId", "requester = :userId"]` が許す行と、`read.columns` の列だけ。ほかの人の行は「見つからない」。AI が承認する
ことは決してない。

次に変更を頼んでみる。たとえば「Propose marking request 4 as done」。AI は `request_propose_status` を呼ぶが、作られるのは*提案*だけで、
行は変わらない。決めるのはレビュー役（table-bridge には Web 画面がないので、今回は端末 C から）：
`node packages/table-bridge/demo/try.mjs proposals` のあと `node packages/table-bridge/demo/try.mjs accept <id>`（または `reject <id>`）。
採択された提案だけが行に書き込まれる。

## 10. 任意：承認カード

承認カードは承認者（`admin`・`manager`）に届き、申請者には届かない。**別の** Telegram アカウントを `morgan` として連携し
（`node packages/table-bridge/demo/try.mjs link morgan` のあと、そのアカウントから `link <コード>`）、依頼 1 を承認待ちにする：

```sh
node packages/table-bridge/demo/try.mjs pending 1
```

morgan のチャットにボタン付きの承認カードが届き、判断はその行に書き戻される（`approved` / `rejected`）。

**止める：** 端末 A と B で Ctrl+C。最初からやり直すときは `.dsh-home-quickstart` を消して手順 4 から。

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
| `install.mjs` が `dsh --version is "" …` と警告する | この端末で `DSH_BIN` を設定していない（手順 2） |
| `refusing to install into the personal DSH home` | `--home .dsh-home-quickstart` を付ける |
| 数分たっても `dsh web:` の行が出ない | ポート 3280 をほかのプログラムが使っている：別の `--port` にし、`--public-url` も同じポートにする |
| ボットが連携の案内しか返さない | まだ連携していないか、コードが切れた（10 分）：発行し直す（手順 8） |
| 通知が来ない | `TABLE_BRIDGE_SERVICE_TOKEN` は**いま動いている**デモの token でなければならない（実行のたびに変わる）：その値で DSH を起動し直す。次に `.dsh-home-quickstart/storages/bridge_events.json` の `cursor` を見る |
| AI が答えない | モデルのキーがない（手順 5）、またはキーのプロバイダーが選択中のモデルと違う（設定 → モデル） |

## 次に

- デモの代わりに自分の表で：[packages/table-bridge/README.md](../packages/table-bridge/README.md) の「Your own table」。
- 自分の業務システムをつなぐ：[GUIDELINE.md](GUIDELINE.md) の b 章と、自分の製品 profile を作る [profile/README.md](../profile/README.md)。
- コーディング agent に接続を任せる：[docs/skill/biz-assistant-integration](skill/biz-assistant-integration/SKILL.md)。
