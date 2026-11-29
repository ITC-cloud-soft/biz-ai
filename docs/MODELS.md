# Choose the conversation model

The Bridge profile can send chat requests to Azure OpenAI or an
OpenAI-compatible server. The `llm-pi-ai` entry declares routes and models.
The `agent-default-model` entry selects one route and a model on it.

1. Find the installed profile patch at
   `<dsh-home>/profiles/<profile>/cordis.patch.yml`. With the install script’s
   defaults this is `.dsh-home/profiles/bridge/cordis.patch.yml`.
2. Add the route under `llm-pi-ai` → `config.providers`. Update the existing
   model-selection entry. If either entry already exists, edit it in place.
3. Set the named credential in the DSH credential store or in the DSH
   process environment. `apiKeyEnv` is a reference. Keep key values out of
   YAML and version control.
4. Reload the profile and send a harmless test question. If a particular
   assistant already overrides its model, also change that assistant’s model
   selection in the settings UI.

## Azure OpenAI v1

Use your Azure resource URL ending in `/openai/v1`. Set the model ID to the
**deployment name** in Azure. This example uses the v1 Chat Completions
protocol and an Azure API key. Verify the protocol against your deployment.
See [Microsoft’s endpoint guide](https://learn.microsoft.com/en-us/azure/developer/ai/how-to/switching-endpoints).

```yaml
- id: llm-pi-ai
  name: '@deepseek-ai/dsh-llm-pi-ai'
  config:
    providers:
      azure-demo:
        api: openai-completions
        baseURL: https://example.openai.azure.com/openai/v1
        apiKeyEnv: AZURE_OPENAI_API_KEY
        models:
          - id: example-chat-deployment
- id: agent-default-model
  name: '@deepseek-ai/dsh-agent-default-model'
  config:
    provider: azure-demo
    model: example-chat-deployment
```

## Self-hosted OpenAI-compatible Chat Completions

Set the URL to the server’s OpenAI-compatible API prefix and use a model ID
that it actually serves. If DSH runs in a container, use the address reachable
from that container.

```yaml
- id: llm-pi-ai
  name: '@deepseek-ai/dsh-llm-pi-ai'
  config:
    providers:
      team-local:
        api: openai-completions
        baseURL: https://models.example.test/v1
        apiKeyEnv: TEAM_MODEL_API_KEY
        models:
          - id: team-chat
            contextWindow: 8192
            maxTokens: 1024
- id: agent-default-model
  name: '@deepseek-ai/dsh-agent-default-model'
  config:
    provider: team-local
    model: team-chat
```

If the trusted server does not require a credential, omit its `apiKeyEnv`
entry. Otherwise supply the named credential before starting DSH. Replace the
example limits with the server’s actual context and output limits.

## Reinstalling the Bridge profile

The [profile installer](../profile/README.md) preserves these two entries
when reinstalling a locally edited installed patch. Its
[`patch-preserve.mjs`](../profile/scripts/patch-preserve.mjs) helper carries
over model settings. Credential values remain in the credential store or
environment.
