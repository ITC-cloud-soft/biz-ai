# 業務システムが頼むモデルの呼び出し（llm completions）

**日本語** · [English](LLM_COMPLETIONS.en.md)

> 2026-12-08。状態：**実装済み**（framework：protocol・dsh-core の経路・server-kit の経路・`@dsh-bridge/plugin-completions`）。
> 最初の導入例は、最初の本番ユーザーの「LLM で作るシフトの案」。

## 0. 結論（先に）

1. 業務システム（API・worker）は DSH につながらない。モデルに 1 回答えてほしいとき（system・prompt・maxTokens）は、呼び出しを
   自分の表に置き、`GET /bridge/v1/llm-completions` で出す（Bridge v1 の任意の機能、サービストークン）。返したものは claim、10 分で出し直してよい。
2. DSH の **bridge-completions** が数件ずつ受け取り、**DSH の既定のモデル**（新しい会話のモデル、`session.modelCatalog`）で 1 回答えさせ、
   `POST /bridge/v1/llm-completions/{id}/result` に `{ text, model, usedFallback }`（だめなら `{ error }`）で返す。
3. **副モデル（fallback）**：呼び出しに `fallback: { provider, model }` があり、既定のモデルが失敗（つながらない・5xx・空の答え・時間切れ）したら、
   副でもう 1 回。`refused`・`too_long` は副でも同じなので切り替えない。副が無ければ失敗のまま返す（業務システムは規則の処理に戻さない）。
4. **会話は作らない**（`ctx.llm.stream` の 1 回）。DSH の会話のログに prompt も答えも残らない。ログは件数と理由のコードだけ。
5. **prompt に個人情報を入れない**のは業務システムの約束（例：シフトは職員・利用者を S01 / R01 の代号で送る）。答えの使い方・人の確認も業務システム。
6. JSON モードは無い（DSH の `GenerateOptions` に無い）。JSON がほしいときは prompt で求め、業務システムが読んで確かめる。

## 1. プロトコル（Bridge v1、x-optional、tag llm-completions）

| 操作 | 内容 |
|---|---|
| `GET /bridge/v1/llm-completions?limit=1..4` | `{ completions: [{ id, purpose?, system, prompt, maxTokens, fallback? }] }` |
| `POST /bridge/v1/llm-completions/{id}/result` | `{ text, model?, usedFallback? }` か `{ error: model_failed \| no_model \| timeout \| too_long \| refused, model? }`。受け取っていない・終わった呼び出しは 409 |

機能の無い業務システムは 404（server-kit は経路を必ず登録し、`hooks.llmCompletions` が無ければ認証のあと 404）。

## 2. DSH の設定

`@dsh-bridge/plugin-completions`（`bridge-completions`）：`enabled`（既定 true）、`intervalSeconds`（既定 10）。モデルは DSH の既定のモデル
（AI モデル設定で変える）。副モデルは呼び出しごとに業務システムが渡す（業務システムの設定）。
