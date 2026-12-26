# @dsh-bridge/plugin-completions (bridge-completions)

[English](README.md) · [日本語](README.ja.md) · **简体中文**

一个用于回答业务系统所请求的**单次模型调用**的 DSH 插件（docs/LLM_COMPLETIONS.en.md）。业务系统无法访问 DSH，因此它把调用（system、prompt、maxTokens、可选的备用模型）放在 `GET /bridge/v1/llm-completions`（服务令牌，可选功能）。

- 每次调用都是一个使用 **DSH 默认模型**（`session.modelCatalog`）、temperature 为 0 的 `ctx.llm.stream` 请求。文本以 `{ text, model, usedFallback }` 的形式返回到 `POST /bridge/v1/llm-completions/{id}/result`。
- **备用模型**：当默认模型失败（无法访问、5xx、空回复、超时）且调用指定了 `fallback: { provider, model }` 时，备用模型会再回答一次（`usedFallback: true`）。`refused` / `too_long` 不会重试。其他情况返回 `{ error }`。
- **不会创建对话**；提示词和回复永远不会被记录（只记录数量和错误代码）。不让个人数据进入提示词，是业务系统一方的承诺。
- 按应用程序：仅限 bridge-apps 条目中带有 `paths.llmCompletions` / `paths.llmCompletionResult` 的应用。返回 404 的应用在 10 分钟内不会再次被询问。

## 配置

| 键 | 默认值 | 说明 |
|---|---|---|
| `enabled` | `true` | 回答业务系统的调用 |
| `intervalSeconds` | `10` | 询问的频率 |
| `claimLimit` | `2` | 每个请求认领的调用数（1–8；业务系统一方可能限制得更低） |
| `concurrency` | `2` | 同时进行的模型请求数（1-8） |

inject：`llm`、`connection`、`typertGateway`。提供：`ctx.bridgeCompletions`（`tick()`、`stats()`）。
