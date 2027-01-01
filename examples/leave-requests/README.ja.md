# leave-requests — AI 社員が働くいちばん小さな業務システム

[English](README.md) · **日本語** · [简体中文](README.zh-CN.md)

業務システムに AI 社員を迎えるには、最低限どれだけのコードが必要でしょうか。
この休暇申請の例で用意するのは、**ソースファイル一つ（`src/app.mjs`、約 300 行）と manifest 一枚**です。
[`@dsh-bridge/server-kit`](../../packages/server-kit) のメモリストアを使うので、**データベースは不要**です。
Bridge v1 の適合性テストは **52 / 52 項目に合格、スキップ 0 件、既知の未対応項目 0 件**です。

| | |
|---|---|
| 業務の流れ | 職員が休暇を申請し、マネージャーが Web 画面か自分のチャットに届く承認カードで承認します |
| 役割 | `admin`、`manager`、`staff`（一般職員が見られるのは自分の申請だけです） |
| 業務イベント | `leave.unanswered` — 承認待ちのまま 2 日経つと、申請者とすべてのマネージャー・管理者に、申請ごとに一度だけ通知します |
| 承認対象 | `leave_request`（マネージャーまたは管理者が判断します。申請者本人は承認できません。誰かが承認または却下すると、その申請のカードはすべて閉じます） |
| AI の提案 | `leave_new_dates`（どの役割でも利用可。一般職員は自分の申請のみ）、`leave_cancel`（マネージャーと管理者のみ）。採用するかどうかは人が決めます |
| レポート | `daily_leave`（`pending` と `approved_upcoming` の二部構成。一般職員に表示されるのは自分の `pending` だけです） |
| 保存先 | メモリを使うのでインストールは不要です。**再起動するとデータはすべて消えます** |
| データ | 架空のデータのみ |

## 動かしてみる

```sh
pnpm install                                               # at the framework root
pnpm --filter @dsh-bridge/example-leave-requests start     # http://127.0.0.1:19750
pnpm --filter @dsh-bridge/example-leave-requests test      # the business rules + the conformance suite (52 / 52)
```

起動時に、架空の職員四人（`admin`、`manager`、`staff1`、`staff2`）と、すでに 3 日間承認を待っている申請が一件用意されます。
職員のパスワードは既定で `leave-dev` です。`LEAVE_SEED_PASSWORD` で変更できます。curl で試してみましょう。

```sh
curl -c jar -H 'content-type: application/json' -d '{"loginId":"manager","password":"leave-dev"}' http://127.0.0.1:19750/api/auth/login
curl -b jar -H 'content-type: application/json' -d '{}' http://127.0.0.1:19750/api/admin/unanswered-scan     # emits leave.unanswered
curl -H 'x-service-token: leave-dev-service-token-000000000000' 'http://127.0.0.1:19750/bridge/v1/events?after=0'
```

## この例をもとに自分のシステムを作る

このフォルダーをリポジトリの外にコピーして、npm からパッケージをインストールすれば、単独で動かせます。

```sh
cp -r examples/leave-requests ../my-system && cd ../my-system
npm pkg set dependencies.@dsh-bridge/protocol=^0.1.1 dependencies.@dsh-bridge/server-kit=^0.1.1
npm install
npm test            # 52 / 52 conformance + the business rules
npm start           # http://127.0.0.1:19750
```

2026-11-14 に、このフォルダーをワークスペースの外にコピーし、配布用に固めたパッケージをインストールして動作を確認しました。
テストは 57 件すべてに合格し、適合性テストも 52 / 52 項目に合格しました。`npm run validate` と `npm start` も動作しました。

次に、`bridge.manifest.yaml` でシステム名を変更し、`src/app.mjs` の業務ロジックを自分のものに置き換えます。
`npm test` が引き続き通ることを確認してください。フックが Bridge の規則に違反すると、適合性テストで分かります。

この例に含まれるのは**業務面**だけです。AI 社員を動かすには AI 面も必要です。フレームワークのプラグインを入れた
DeepSeek Harness のホーム、モデルの API キー、チャットボットを用意します。
AI 社員が人と休暇申請についてやり取りする様子を見たい場合は、`pnpm demo` が `examples/equipment-inspection` を
DeepSeek Harness のホームに接続する方法（`packages/testing/e2e/run.mjs`）を参考にするか、連携用のスキル（`docs/skill`）に従ってください。

| 環境変数 | 既定値 | 説明 |
|---|---|---|
| `LEAVE_PORT` / `LEAVE_HOST` | `19750` / `127.0.0.1` | |
| `LEAVE_SERVICE_TOKEN` / `LEAVE_BFF_SECRET` | 開発用の値 | それぞれ DSH の `x-service-token` と BFF の `x-bff-secret` に対応します。`NODE_ENV=production` のときは設定が必須です |
| `LEAVE_SEED_PASSWORD` | `leave-dev` | 架空の職員のパスワード |

## `src/app.mjs` の中身

Bridge v1 に必要なアクセス制御、チャットとの連携と連携コード、委託、イベントの送信箱と `/events`、通知先の決定、
承認カードと返信コード、提案、レポート、manifest を返すエンドポイントは、すべて `createBridgeApp` が提供します。
このファイルに書くのは業務に固有の処理だけです。

1. **データとログイン**。データを通常の Map に保存し、パスワードのハッシュ化とセッション管理を行います。キットにパスワードは渡しません。
2. **フック**。`employees` は職員の登録状況、役割、アカウントの有効・無効を返し、`authenticate` / `isSessionLive` は職員本人のセッションを扱います。
   `recipientsFor` は `leave.unanswered` の通知先を決めます。通知に含めるのは数値と日付だけです。
   `approvals` は誰が判断するか、チャットのカードに何を表示するか、結果をどう反映するかを決めます。
   `proposalKinds` は役割ごとに AI が提案できる内容を定めます。ほかに `reports.compute` と `piiScan` があり、氏名は職員名簿にだけ保存します。
3. **Web API**。AI の読み取りツールには、`kit.readToolPolicy` で制御する業務 API のエンドポイントを使います。
   利用できるのは、manifest の許可リストと職員の役割の両方で許されたものだけです。書き込みは人に限られ、委託で書き込もうとすると `403 delegation_not_permitted` が返ります。
4. **業務データの変更とイベントの記録**。`kit.tx` と `kit.emitEvent`（送信箱）を使って、同じトランザクションで処理します。

## 実際の業務システムに移行する

manifest とフックはそのまま使い、Map を自分のテーブルに、メモリストアを `createPostgresStore` または `createMysqlStore` に置き換えます（TiDB も使えます）。
スケジューラーから `unanswered-scan` を定期的に実行し、`@dsh-bridge/web-kit` で Web 画面を追加します。
`examples/equipment-inspection` は同じ構成で PostgreSQL を使う例です。マニュアル、Web ページ、エンドツーエンドのデモもあります。
