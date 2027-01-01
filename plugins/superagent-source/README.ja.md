# @dsh-bridge/plugin-superagent-source（DSH プラグイン `superagent-bridge-source`）

[English](README.md) · **日本語** · [简体中文](README.zh-CN.md)

**業務システムが先に知らせ、人が判断する。** DeepSeek の [dsh-superagent](https://github.com/deepseek-ai/dsh-superagent-prototype) は、
DeepSeek Harness（DSH）上で自ら動き出すエージェントだ。標準で対応するイベントの受信元（Source）は GitHub と Feishu の二つ。
このプラグインで、三つ目の Source の種別 `bridge` を追加できる。本フレームワークのプロトコル **Bridge v1** に対応した
業務システムなら、GitHub の Issue や Feishu のメッセージと同じように superagent を起動できる。
三日間処理を待っている購買申請、期限を過ぎた点検、担当者が記録した判断。こうした業務イベントがそれぞれ superagent の
Trigger になり、エージェントの返信は人が確認する「提案」として業務システムに届く。

superagent 本体に変更は加えない。superagent が用意している拡張ポイント `ctx.orchestrator.sources.register` で種別を登録する
（superagent の `docs/008-cookbook.md` の「Add a Source」を参照）。

## 必要なもの

| 項目 | 要件 |
|---|---|
| dsh-superagent | 同じ DSH プロファイルにインストールし、superagent のセットアップ（デプロイチェック）を済ませておく。チェックに通るまで superagent は Source に読み取りを許可せず、この Source には `Waiting for the deployment check` と表示される。使う Source にかかわらず、セットアップには GitHub リポジトリとエージェント用の GitHub アカウントが必要。superagent が未インストールなら、プラグインは `dsh-superagent is not installed …` を一度だけログに残し、何も読み取らない |
| POSIX 環境 | superagent は Linux または macOS で動く（`stateDir` は POSIX の絶対パスで、コマンドのラッパーは `sh` スクリプト）。Windows では WSL かコンテナを使う |
| Bridge v1 対応の業務システム | サービストークンで `GET /bridge/v1/events` を呼び出せること。`@dsh-bridge/server-kit` を使ったシステムか、独自に実装して `packages/protocol` の適合性テストに通ったシステムを使う |
| エージェントのメモ用の提案種別 | 返信するときだけ必要。業務システム側で提案種別（既定は `agent_note`）を宣言し、`{ subjectType, subjectId, eventId, messageId, messageKind, text }` を受け取り、重複する `messageId` には **409** を返す。`examples/purchase-requests` に実装例がある。使わない場合は **Replies** で **No replies** を選ぶ |
| `@dsh-bridge/dsh-core` | アプリケーションレジストリ（`bridge-apps`、`ctx.bridgeApps`）に各システムの URL とサービストークンを登録する。レジストリがなければ、このプラグインの `applications` に設定する |
| dsh-im のフォーク（`vendor/dsh-im`） | **このプラグインでは使わない。** 人とのチャット（通知・承認カード・質問）は引き続きフレームワークの他のプラグインが dsh-im のフォークを通じて扱う。この Source からチャットにメッセージを送ることはない |

## 業務システムと superagent の対応関係

| superagent | Bridge v1 | 詳細 |
|---|---|---|
| Source の種別 | `bridge` | 種別は共通。業務システムごとに一行ずつ設定する（レジストリのアプリケーション ID で識別） |
| Trigger | `GET /bridge/v1/events` で取得した個々のイベント | `['bridge', system, event id]` の sha256 から ID を生成する。同じイベントなら同じ ID になり、再送は `duplicate` と判定される |
| Thread | 業務上の対象（申請など） | `<system>:<aggregateType>:<aggregateId>`。例は `purchase-requests:purchase_request:7f3a…` |
| Actor | イベントに操作の実行者として記録された業務ユーザー | `<system>:<user id>`。設定行で指定したペイロードのキー（既定は `actorUserId`）からユーザー ID を取得する。定期スキャンなど、操作した人がいないイベントには Actor がなく、`human: false` となる。superagent は CI と同様に受け付け条件の表で判断する |
| addressed | 設定行でエージェント宛てと指定したイベントの種類 | 例えば「エージェントに聞く」を押すと業務システムが記録する `assistant.requested`。宛先は `direct` |
| 受信範囲 / 受け付け条件の表の各行 | 業務システム | `listen: all` ならすべてのイベントを監視し、`addressed` なら指定した種類だけを受信する |
| Channel | 対象の申請などに添える提案 | `POST /bridge/v1/proposals`（サービストークンのみ）。種別は `agent_note` |
| リンク | 対象の詳細画面 | マニフェストの `entities.<type>.link` から取得する（レジストリの登録項目に `manifestUrl` がある場合） |

**Channel からの返信を提案として残す理由。** superagent の Channel は Thread に返信する。ここでの Thread は申請などの業務データだ。
Bridge v1 では、業務システムだけが記録の正本を持ち（不変条件 6）、AI は提案にとどめ、判断は人に委ねる（不変条件 3）。
申請そのものに確認待ちのメモを残せば、この両方を守れる。判断する人はいつもの業務画面でメモを読めて、監査記録もそこに残る。
エージェントが自由に書いた文章が誰かのチャットに届くこともない。個人のチャットに通知を送るときは、業務システム自身が宛先を決め、
`bridge-notify` が dsh-im のフォークを通じて届ける。

## このプラグインが守ること

- **エージェントが提案し、人が決める。** 書き込みは `POST /bridge/v1/proposals` だけ。プラグインは accept、reject、approve、
  decide、pay を呼び出さない。業務システムで人が処理するまで、提案は `pending_review` のままになる。
- **イベントに個人情報を含めない。** Trigger が運ぶのはイベントの種類、対象の ID、マニフェストで許可したペイロード
  （ID・日付・件数・状態値、Bridge の不変条件 4）だけ。Actor には名前を使わず、不透明なユーザー ID を使う。
- **認証情報は DSH 側で管理する。** サービストークンは DSH のアプリケーションレジストリか、そこで指定した環境変数に置く。
  superagent の設定、Trigger、Executor の環境には含めない。Executor に渡すのは `DSH_SUPERAGENT_BRIDGE_SYSTEM`、
  `_EVENT_ID`、`_EVENT_TYPE`、`_SUBJECT` だけ。
- **依頼者本人の委任を受けて動く。** 本人に代わって業務データを読むには委任トークンを使う。Bridge v1 のイベント単位の委任
  （`POST /bridge/v1/delegations { event: { id } }`）では、業務システム自身がイベントに記録した人に限ってトークンを発行する。
  権限は読み取りと提案に限り、有効期間は最長 5 分。このためにプラグインはイベント ID を Executor に渡す。
  **このプラグインは superagent の Executor に業務ツールを提供しない。** 後述の「対象外の機能」を参照。

## インストール

1. dsh-superagent をインストールし、セットアップを済ませる（superagent の `docs/006-deployment.md` を参照）。
   DSH、`superagent` プロファイル、エージェント用の GitHub アカウントを用意する。
2. このリポジトリをチェックアウトしたディレクトリで `pnpm install` を実行し、同じプロファイルにプラグインを追加する
   （依存先の `@dsh-bridge/dsh-core` はチェックアウトしたディレクトリから読み込まれる）。

   ```sh
   dsh plugin --profile superagent add "link:$PWD/plugins/superagent-source"
   ```

3. 業務システムの接続先を設定する。プロファイルに `bridge-apps` レジストリがすでにあれば、そこに業務システムを登録する。
   なければ `~/.dsh/profiles/superagent/cordis.patch.yml` に次の設定を追加する。

   ```yaml
   - id: superagent-bridge-source
     config:
       applications:
         - id: purchase-requests
           apiUrl: http://127.0.0.1:19760
           serviceTokenEnv: PURCHASE_SERVICE_TOKEN   # the environment variable that holds the token
           manifestUrl: /bridge/v1/manifest          # labels and links (optional)
   ```

4. superagent を起動し（superagent のチェックアウト先で `scripts/dsh-superagent start` を実行）、設定パネルを開く。
   - **Sources → Business system (Bridge v1)** で `purchase-requests` の行を追加する。Receive には **All events** を選ぶか、
     **Events addressed to the agent** を選んでイベントの種類を指定する。Replies には **Into the business system as a proposal** を選ぶ。
   - **Eval → On each Source → Business system** で仕事を依頼できるユーザー（`purchase-requests:<user id>`）と、
     このシステムの受け付け条件を設定する。`purchase.unanswered` などのシステムイベントも評価するには、
     *unlisted, unaddressed* を **inferred** にする。
5. 業務イベントを受け取ったら何をすべきかをエージェントに伝える。superagent の既定のプロンプトはコードリポジトリを想定している。
   この手順を省くと、メインの Session は明示的な依頼であっても「このプロジェクトのコードや UI の変更を求めていない」と判断し、
   業務イベントを無視してしまう。**Settings → Prompts** のチーム用の **scope** に、例えば次の段落を追加する。

   ```text
   Business-system events (the bridge Source; Threads named <system>:<type>:<id>) are in scope although they change no code.
   An event of a type marked as addressed to the agent, acted by a listed business user, is a request: accept it as a Ticket.
   The worker reads the event (type, status, ids) from its Trigger and replies once in the original Thread with a short note for
   the record's reviewers: what changed and what a reviewer should check next. That reply becomes a note on the record that a
   manager marks read or dismisses. Never approve, reject or change the record, never invent facts the event does not contain,
   and write no personal data. No GitHub, no pull request, no code.
   ```

   明示的な依頼には、superagent がまず受け付けたことを知らせる（`On it: …`）。この受け付け通知は独立した `agent_note`
   （`messageKind: acknowledgement`）として、ワーカーの返信（`messageKind: reply`）より先に届く。確認する人は通知を却下できる。

superagent のワーカーは、起動した OS ユーザーの権限をすべて使える（superagent の `docs/006-deployment.md` を参照）。
後述の検証では、ワーカーの環境にサービストークンはなかったが、ワーカーはプロファイルの `cordis.patch.yml`、superagent 自身の
ストレージ、このプラグインのソースコードを読み、トークンなしで業務システムを呼び出した。トークンは DSH プロセスの環境変数だけに置き、
このユーザーが読めるファイルには書き込まないこと。superagent は専用の OS アカウントで実行する。

### 設定

superagent の設定パネル（`source:bridge`）で指定する項目は次のとおり。

| 項目 | 既定値 | 説明 |
|---|---|---|
| `systems[]` | なし | `id`（レジストリのアプリケーション ID）、`listen`（`addressed` / `all`）、`addressed`（イベントの種類をカンマ区切りで指定）、`actor`（ペイロードのキーをカンマ区切りで指定、既定は `actorUserId`） |
| `reply` | `proposal` | `proposal` / `off` |
| `replyKind` | `agent_note` | 業務システムでメモに使う提案種別 |
| `pollSeconds` | 30 | ポーリング間隔（秒）。5〜3600 |
| `batchSize` | 100 | 一度に読み取るイベントの件数。1〜500 |
| `failuresBeforeError` | 3 | ヘルス状態が `error` に変わるまでのポーリングの連続失敗回数 |

プラグインの設定（`cordis.patch.yml`）には `applications`（bridge-apps の登録項目。`ctx.bridgeApps` がないか空のときだけ使用）と
`notice`（superagent を待つ秒数。既定は 30 秒で、時間を過ぎると未インストールとログに記録する）がある。

マニフェストで `internal` と指定したイベント（承認カードやチャット連携など）はフレームワークの他のプラグインが扱う。
この Source では除外したイベント（`internal_event`）として受け付け、パネルで理由を確認できるようにする。

### ヘルス状態（`bridge`）

| 状態 | 表示される条件 |
|---|---|
| `starting` | 登録済みで、初回のポーリングがまだ終わっていない |
| `paused` · `Waiting for the deployment check` | superagent のセットアップのチェックにまだ通っていない |
| `paused` · `Off` / `No business system is listed` | Source がオフになっている / 業務システムが一つも登録されていない |
| `ready` · `N events from M systems` | 直近のポーリングですべての登録済みシステムから読み取れた |
| `error` · `N consecutive failed polls; last: …` | ポーリングが `failuresBeforeError` 回連続で失敗した（接続できない、401、レジストリにシステムがない、応答がイベントのページになっていないなど）。一度失敗しただけでは報告しない |

読み取りカーソルはシステムごとに superagent のストレージに保存する（`bridge-cursor:<system>`）。
ページ内のすべての Trigger を superagent が受け取って初めてカーソルを進める。後戻りはせず、ポーリングが途中で止まっても位置は変わらない。

## 実行例

`examples/purchase-requests`（架空のデータをメモリ上に保持する実際の Bridge v1 対応システム）でこの Source を起動する。
リポジトリのルートで次のコマンドを実行する。

```sh
pnpm install
pnpm --filter @dsh-bridge/plugin-superagent-source example
```

この例では purchase-requests を起動し、申請を三日間待たせた状態で定期スキャンを実行する。Source は
`purchase.unanswered`（保存され、受け付け条件の表で *inferred* と判定）と `approval.requested`（内部イベントのため除外）を読み取る。
Outbox の再試行で同じ返信を Channel に二度送っても、承認者に届くのは `agent_note` の提案（`pending_review`）一件だけだ。
ここでは superagent の代わりに、呼び出しを記録するテスト用のホスト（`test/fakes.mjs`）を使う。

superagent 本体のコードでこの Source の種別を検証する場合は、次のコマンドを実行する。superagent 自身のテストと同じ構成で
`SourceRegistry`、`Engine`、`Store` と Policy ゲートを使う。

```sh
git clone https://github.com/deepseek-ai/dsh-superagent-prototype ../dsh-superagent-prototype
(cd ../dsh-superagent-prototype && pnpm install --ignore-scripts)
node --experimental-transform-types plugins/superagent-source/scripts/verify-with-superagent.mts ../dsh-superagent-prototype
```

## 検証したことと未検証の項目

### DSH を実際に起動しての検証（2026-12-02）

検証用に使い捨ての Linux コンテナ（Docker、`node:24-bookworm-slim`）を用意し、DeepSeek Harness `0.2.1-rc.3` を使用した。
dsh-superagent `8c32a9d` とこのプラグインを `dsh plugin --profile superagent add "link:…"` で新規の `superagent` プロファイルに
インストールした。業務システムには `packages/table-bridge`（`demo/run.mjs --keep`、SQLite、架空のレコードと利用者）を使った。
モデルはプロファイルの既定の DeepSeek `deepseek-flash`。superagent の GitHub Source は**オフのまま**にし、
セットアップ時の確認（エージェントのアカウントとプッシュ権限）には、固定のログイン名を出力するローカルの代替コマンドを
エージェントの `gh` の代わりに使った。実際の GitHub アカウントもリポジトリも使っていない。

| 手順 | 動作 | 結果 |
|---|---|---|
| DSH を起動 | プラグインから `orchestrator` サービスを利用でき、`bridge` が種別の一覧に表示された。ヘルス状態は `Waiting for the deployment check` → セットアップ後に `No business system is listed` → システムの行を追加すると `ready`（`0 events from 1 systems`、現在は `1 system` に修正済み） | 合格 |
| パネルを確認 | Settings → Sources に `bridge` の入力欄（システムごとの受信範囲・宛先指定の種類・操作した人を示すキー、返信、提案種別）が保存済みの値で表示された。Settings → Eval には許可ユーザーと受け付け条件の行が、Sources には受信件数と除外件数が表示された | 合格 |
| カーソル 0 から過去のイベントを取得 | `approval.requested` と `approval.decided` は `internal_event` として除外。許可リストにある申請者の `request.pending_approval` は explicit（人からの依頼、宛先は `direct`） | 合格 |
| 行を更新し、申請者は許可リスト外 | `update requests set status = 'pending_approval'` → イベント → Trigger → Decision は `ignore`、理由は `not_a_member`。モデルは呼び出されなかった | 合格 |
| エージェント宛てに指定していない種類のイベントを発生させる | 新しい行（`request.open`）→ Decision は `ignore`、理由は `no_mention` | 合格 |
| 手順 5（プロンプトの設定）を省略 | モデルは明示的な依頼を二件とも `ignore` と判定した。理由は *Business-record status notification … with no requested change to this project's code or UI* | この結果を受けてインストール手順 5 を追加 |
| 許可リストにある申請者の行を更新 | 行 4 の `request.pending_approval` → Decision は `accept`（`explicitRouted`）→ Ticket *Pending-approval event on Request 4 in requests* → Executor が一ターン実行（41 ステップ） | 合格 |
| 返信を確認 | `agent_note` の提案が二件とも `pending_review` で届いた。先に受け付け通知、次に返信 *Request 4 moved from open to pending_approval. Reviewer: check the pending approval on Request 4 and take the approval decision there. The agent made no change to the record.* が届き、どちらも Outbox は `sent` | 合格 |
| 人が判断 | 管理者が返信を受け入れ、受け付け通知を却下（`accepted` / `rejected`）。一般職員が受け入れを試みると **403**。行 4 は `pending_approval` のままで、承認も `pending` のまま | 合格 |
| 再起動 | DSH を停止して再起動しても、カーソル `bridge-cursor:requests` は 11 のまま。新しい Trigger は発生せず、提案も重複しなかった | 合格 |
| トークンを確認 | ワーカーの環境には `TABLE_BRIDGE_SERVICE_TOKEN` がなく、業務システムを呼び出した際にもトークンを送らなかった | 合格（「インストール」の注意事項を参照） |

実際に起動した DSH では、エージェント用の本物の GitHub アカウント（セットアップには代替コマンドを使用）、
`listen: all` で *inferred* と判定したシステムイベントを `auto` モードでモデルに渡す処理、
`failuresBeforeError` に達した場合の動作、二つ目の業務システム、他のモデルは未検証。

### これまでの検証

- テスト用の `orchestrator` と Bridge v1 サーバーを使った単体テストで、対応付け、カーソルの永続化、重複排除、
  受け付け条件と Policy、ヘルス状態、返信処理とその失敗時の動作、superagent の有無によるプラグインの動作を確認（`pnpm test`）。
- 実際の purchase-requests を使った実行例で一連の動作を確認。
- `scripts/verify-with-superagent.mts` で superagent 本体のレジストリ、エンジン、ストレージ、ゲートを検証（`8c32a9d`）。

## 対象外の機能

- superagent の Executor 用の業務ツール（対象の読み取りや、本人からイベントごとに委任を受けて変更を提案する機能）。
  このためにイベント ID はすでに環境変数に渡している。ツールは今後実装する。
- Thread のコンテキスト（`threadContext`）。Bridge v1 には対象の履歴を取得する API がないため、評価時に読むのは Trigger 自身のテキストだけ。

## テスト

`node --test --test-isolation=none test/*.test.mjs`（リポジトリのルートでは `pnpm test:plugins`）を実行する。
`kind.test.mjs`（設定、対応付け、受信範囲、Policy、受け付け条件、環境変数、find）、
`source.test.mjs`（ポーリング、カーソル、重複排除、ページ処理、失敗時の動作、ヘルス状態、返信処理、プラグインのエントリーポイント）、
`example.test.mjs`（purchase-requests を使った一連の動作）が対象。

ライセンスは Apache-2.0。dsh-superagent はその作者が MIT ライセンスで公開しており、このパッケージにはそのコードを含まない。
