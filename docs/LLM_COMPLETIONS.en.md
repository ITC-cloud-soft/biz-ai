# Model calls the business system asks for (llm completions)

[日本語](LLM_COMPLETIONS.md) · **English**

> 2026-12-08. Status: **implemented** (framework: protocol, dsh-core paths, server-kit routes, `@dsh-bridge/plugin-completions`).
> First adopter: the first production user's "shift draft made by an LLM".

## 0. In short

1. The business system (API, worker) cannot reach DSH. When it wants one answer from the model (system, prompt, maxTokens) it stores the call in
   its own table and hands it out at `GET /bridge/v1/llm-completions` (optional Bridge v1 capability, service token). A returned call is claimed; after 10 minutes it may be handed out again.
2. DSH's **bridge-completions** claims a few and has **DSH's default model** (the model of new conversations, `session.modelCatalog`) answer each
   once, then posts `{ text, model, usedFallback }` (or `{ error }`) to `POST /bridge/v1/llm-completions/{id}/result`.
3. **Fallback model**: when the call carries `fallback: { provider, model }` and the default model fails (unreachable, 5xx, empty answer, timeout), the
   fallback answers once more. `refused` and `too_long` are not retried (the fallback would answer the same). Without a fallback the failure is returned.
4. **No conversation** is created (one `ctx.llm.stream` request); neither prompt nor answer reaches DSH's conversation log. Logs carry counts and codes only.
5. **No personal data in a prompt** is the business system's promise (e.g. shifts send staff and clients as codes S01 / R01). What to do with the answer, and the human check, is the business system's.
6. There is no JSON mode (DSH `GenerateOptions` has none): ask for JSON in the prompt and have the business system parse and check it.

## 1. Protocol (Bridge v1, x-optional, tag llm-completions)

| Operation | Content |
|---|---|
| `GET /bridge/v1/llm-completions?limit=1..4` | `{ completions: [{ id, purpose?, system, prompt, maxTokens, fallback? }] }` |
| `POST /bridge/v1/llm-completions/{id}/result` | `{ text, model?, usedFallback? }` or `{ error: model_failed \| no_model \| timeout \| too_long \| refused, model? }`. A call not claimed (or already answered) is 409 |

A system without the capability answers 404 (server-kit always registers the routes; without `hooks.llmCompletions` it answers 404 after authentication).

## 2. DSH configuration

`@dsh-bridge/plugin-completions` (`bridge-completions`): `enabled` (default true), `intervalSeconds` (default 10). The model is DSH's default model
(change it in the model settings). The fallback is passed per call by the business system (its own setting).
