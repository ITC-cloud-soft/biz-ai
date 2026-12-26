# @dsh-bridge/plugin-completions (bridge-completions)

[English](README.md) · **日本語** · [简体中文](README.zh-CN.md)

業務システムが依頼する**単発のモデル呼び出し**に応答する DSH プラグインです（docs/LLM_COMPLETIONS.en.md）。業務システムは DSH に到達できないため、呼び出し（system、prompt、maxTokens、任意のフォールバックモデル）を `GET /bridge/v1/llm-completions` に置きます（サービストークン、任意機能）。

- 各呼び出しは、temperature 0 で **DSH のデフォルトモデル**（`session.modelCatalog`）を使う 1 件の `ctx.llm.stream` リクエストです。テキストは `{ text, model, usedFallback }` として `POST /bridge/v1/llm-completions/{id}/result` に返されます。
- **フォールバック**：デフォルトモデルが失敗し（到達不能、5xx、空の応答、タイムアウト）、呼び出しが `fallback: { provider, model }` を指定している場合、フォールバックがもう一度応答します（`usedFallback: true`）。`refused` / `too_long` は再試行されません。それ以外の場合は `{ error }` です。
- **会話は作成されません**。プロンプトと応答がログに記録されることはありません（件数とエラーコードのみ）。プロンプトに個人データを含めないことは業務システム側の約束です。
- アプリケーションごと：bridge-apps のエントリに `paths.llmCompletions` / `paths.llmCompletionResult` があるアプリのみです。404 を返したアプリには 10 分間再度問い合わせません。

## 設定

| キー | デフォルト | 説明 |
|---|---|---|
| `enabled` | `true` | 業務システムの呼び出しに応答する |
| `intervalSeconds` | `10` | 問い合わせの間隔 |
| `claimLimit` | `2` | 1 リクエストで引き受ける呼び出し数（1〜8。業務システム側でさらに小さく制限される場合があります） |
| `concurrency` | `2` | 同時に行うモデルリクエスト数（1-8） |

inject: `llm`、`connection`、`typertGateway`。提供：`ctx.bridgeCompletions`（`tick()`、`stats()`）。
