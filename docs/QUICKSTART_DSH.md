# Run it on your own DSH in about 15 minutes

[English](QUICKSTART_DSH.md) · [简体中文](QUICKSTART_DSH.zh-CN.md) · [日本語](QUICKSTART_DSH.ja.md)

At the end of this page you have, on your own machine:

- **DSH** (DeepSeek Harness) running the Biz AI plugins in its own isolated folder (your personal `~/.dsh` is never touched);
- the smallest business system there is: the **table-bridge example** — one SQLite table and one YAML file;
- **one Telegram bot**: when a row of the table is assigned to you, the message arrives in your Telegram;
- with a model key, the **AI answering in that chat with your own permissions** only.

Nothing needs a public URL: Telegram is read with long polling. Run every command from the **root of your clone** (the folder
`git clone` created) unless a step says otherwise. Shell blocks come in two flavours: **bash** (macOS, Linux, WSL, Git Bash) and
**PowerShell** (Windows). Words in *italics* are explained in the [glossary](#glossary).

## 0. Prerequisites

| | |
|---|---|
| OS | macOS, Linux or Windows 10 / 11. On Windows everything runs natively in PowerShell; WSL is not needed. `cmd.exe` is not covered (the one-line commands below use single quotes) |
| Node.js | **22.19 or later** (`node --version`; the repository is also checked on 24). 22.21 or later if Telegram has to go through a proxy (step 7) |
| pnpm | **10** (`pnpm --version`; the repository pins `pnpm@10.11.0`). Install: `corepack enable pnpm`, or [pnpm.io/installation](https://pnpm.io/installation) |
| Disk | about 1 GB for the local DSH CLI (step 2) |
| Chat | a Telegram account (phone or desktop app) |
| Model key | **only for step 9** (AI answers). The pinned DSH's default model is DeepSeek (provider `deepseek-official`, model `deepseek-flash`), key name `DEEPSEEK_API_KEY` ([platform.deepseek.com](https://platform.deepseek.com/)). Azure OpenAI or any OpenAI-compatible server: [MODELS.md](MODELS.md). Notifications and approval cards never call the model |

## 1. Get the code

```sh
git clone https://github.com/ITC-cloud-soft/biz-ai.git
cd biz-ai
pnpm install
```

## 2. Install DSH (the pinned version, as a local copy)

The framework is tested with one DSH CLI version: `dshBridge.expectedDsh` in `profile/template/package.json` — **0.2.2-rc.1**.
`pnpm demo` and `pnpm e2e` keep that version in `.dsh-cli/<version>/` (git-ignored; `packages/testing/src/dsh-cli.mjs`). Install it the
same way (about 2 minutes, about 900 MB; a global DSH you may have is not touched):

```sh
npm install --prefix .dsh-cli/0.2.2-rc.1 --no-audit --no-fund @deepseek-ai/dsh@0.2.2-rc.1
```

Already ran `pnpm demo:en` (or `zh` / `ja`, or `pnpm e2e`)? Then this copy is there: skip the `npm install` line and only set
`DSH_BIN` below.

Recent npm versions list install scripts they did not run (`allow-scripts`). The steps on this page work without them.

Tell the profile installer where that CLI is (`DSH_BIN`; `profile/scripts/install.mjs` uses it instead of a `dsh` on `PATH`). Set it
in **every terminal** you use below:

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

## 3. Start the example business system (terminal A)

```sh
node packages/table-bridge/demo/run.mjs --keep
```

It creates a SQLite file with a `requests` table (fictional rows), serves it as a *Bridge v1* system on `http://127.0.0.1:8787` with
`packages/table-bridge/examples/requests.table-bridge.yaml`, plays one approval, and **keeps running**. It ends like this:

```
Still running on http://127.0.0.1:8787. The service token for a DSH / curl: <service token>
  ...
Change rows in <folder>/requests.db with any SQLite client and watch the events. Ctrl+C to stop.
Saved for demo/try.mjs (terminal C: env, link, add, pending): <repository>/packages/table-bridge/demo/.work/keep.json
```

Keep this terminal open. **Nothing to copy from it:** it saves its URL, service token and the path of `requests.db` in
`packages/table-bridge/demo/.work/keep.json` (git-ignored, deleted on Ctrl+C), and `packages/table-bridge/demo/try.mjs` reads them
in steps 6, 8 and 10. The demo's people are `alex` (admin),
`morgan` (manager), `amy` and `sam` (staff), all with the password `demo-password` (demo only). Every run makes a new file and a new
token; Ctrl+C deletes the file.

## 4. Install the profile into an isolated DSH home (terminal B)

A *profile* is the set of plugins DSH loads and their settings (`cordis.patch.yml`). This repository ships one for the example:
[`packages/table-bridge/dsh-profile/`](../packages/table-bridge/dsh-profile) — `profile/template/` with the example's application filled in.

```sh
node profile/scripts/install.mjs --source packages/table-bridge/dsh-profile --home .dsh-home-quickstart
```

- It copies the profile to `.dsh-home-quickstart/profiles/bridge/` and runs `dsh plugin --profile bridge install` (pnpm) there.
  `.dsh-home*` is git-ignored. The installer refuses `~/.dsh`.
- pnpm may print peer-dependency warnings for `@care/dsh-proactive`; they did no harm in our runs.
- The start command it prints at the end calls `dsh` from `PATH`; with the local copy of step 2, use step 6 instead.
- Optional: `node profile/scripts/check.mjs packages/table-bridge/dsh-profile/cordis.patch.yml` prints `ok` (the closed product values).

## 5. Where the model key goes (needed only for step 9)

Never write a key into `cordis.patch.yml` or into git. DSH looks up `DEEPSEEK_API_KEY` in this order: `<home>/.credentials.yaml`
(what the settings screen saves) → the environment of the DSH process → a `.env` file in the folder DSH starts in → `<home>/.env`.
Pick **one**:

- **Settings screen** (after step 6): bottom-left menu → **Settings → Models → DeepSeek → API key**, then **Apply**. It is stored
  in `.dsh-home-quickstart/.credentials.yaml`.
- **Environment variable**, in terminal B before step 6: `export DEEPSEEK_API_KEY=<your key>` (bash) or
  `$env:DEEPSEEK_API_KEY = "<your key>"` (PowerShell).

Another provider: follow [MODELS.md](MODELS.md) and edit the installed patch `.dsh-home-quickstart/profiles/bridge/cordis.patch.yml`.

## 6. Start DSH (terminal B)

The second line takes the service token of the running demo (step 3) from `try.mjs env`: nothing to paste. The working directory is
the home (DSH also reads a `.env` in its working directory, so never start it at the repository root).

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

If you restart the demo (step 3), its token changes: stop DSH and run these lines again.

The first start takes a minute or two. Then DSH prints one line: `dsh web: http://127.0.0.1:3280/?token=…`.

- That token is the **DSH owner's credential** (new for every start). In this local trial you are the owner: open the URL in your
  own browser on this machine to reach the settings. Never share it. In production the business web reaches DSH only through
  `@dsh-bridge/gateway` and never shows this token to a browser ([GUIDELINE a.4](GUIDELINE.en.md#a4-running-dsh-in-an-isolated-home)).
- DSH already reads the table's events: `.dsh-home-quickstart/storages/bridge_events.json` shows a `cursor` that grows when rows change.
- The screens follow the browser's language; change it under **Settings → General → Language**.

## 7. Create one Telegram bot and connect it

Why Telegram for the first run: dsh-im needs only a bot token and reads Telegram with long polling — no public URL, no webhook, no
app review.

1. In Telegram, talk to **@BotFather**: send `/newbot`, choose a name and a username ending in `bot`. BotFather answers with a
   **bot token**. (This repository cannot show Telegram's own screens; see Telegram's guide:
   [core.telegram.org/bots/features#botfather](https://core.telegram.org/bots/features#botfather).)
2. In the DSH page from step 6: left sidebar **IM bots** → **Telegram** → **Enter Bot Token** → paste the token and confirm.
   The token goes to the local DSH host only; it is never shown again.
3. **The botId.** dsh-im names the bot `telegram_<24 hex characters>`; you find it in
   `.dsh-home-quickstart/integrations/dsh-telegram/config.json` (`"botId"`). This profile has one application with `bots: []`, and a
   single application without bots receives every bot, so you do not have to write the botId anywhere now. With several
   applications, list it under that application in `bridge-apps` — `bots: [{ platform: telegram, botId: telegram_… }]` — and set
   `strict: true` ([GUIDELINE b.5](GUIDELINE.en.md#b5-register-in-the-dsh-product-profile)).

If the machine cannot reach the Telegram Bot API directly: start DSH with `NODE_USE_ENV_PROXY=1` and `HTTPS_PROXY` / `HTTP_PROXY` /
`NO_PROXY=localhost,127.0.0.1` (Node 22.21 or later; [vendor/dsh-im/README.en.md](../vendor/dsh-im/README.en.md), "Installation").

**Other platforms.** dsh-im supports them all on the same **IM bots** page; each asks for the credentials in the table. The steps in
each platform's console are theirs — follow the official page.

| Platform | What the IM bots page asks for | Public URL needed | Official page |
|---|---|---|---|
| Slack | an app created from the bundled App Manifest, Bot Token (`xoxb-`) and App Token (`xapp-`); Socket Mode | no | [api.slack.com/apps](https://api.slack.com/apps) |
| Feishu / Lark | create by QR code, or App ID + App Secret | no | [open.feishu.cn](https://open.feishu.cn/) · [open.larksuite.com](https://open.larksuite.com/) |
| Discord | Bot Token from the Developer Portal; Message Content Intent on | no | [discord.com/developers](https://discord.com/developers/applications) |
| DingTalk | create by QR code, or Client ID + Client Secret | no | [open.dingtalk.com](https://open.dingtalk.com/) |
| LINE | channel secret + channel access token; webhook `/dsh-hooks/line` | **yes** (HTTPS, through `@dsh-bridge/gateway`) | [developers.line.biz](https://developers.line.biz/en/docs/messaging-api/) |
| Microsoft Teams | App ID + app password of a Bot Framework bot (tenant ID for a single-tenant bot); webhook `/dsh-hooks/teams` | **yes** | [learn.microsoft.com](https://learn.microsoft.com/en-us/microsoftteams/platform/bots/what-are-bots) |
| WeCom self-built app | Corp ID, AgentId, Secret, Token, EncodingAESKey; callback URL | **yes** | [vendor/dsh-im/docs/企业微信自建应用接入.en.md](../vendor/dsh-im/docs/企业微信自建应用接入.en.md) |

WeChat, WeCom bot, QQ, WhatsApp and Matrix are on the same page too ([vendor/dsh-im/README.en.md](../vendor/dsh-im/README.en.md),
"Built-in channels").

## 8. Link your chat account and see the first notification (terminal C)

The business system decides who hears about what. It knows your Telegram account only after you link it, with a one-time code
issued under your own login. table-bridge has no web screens, so `try.mjs` signs in on its API as **amy** (staff) and asks for one
(the same line in bash and PowerShell, at the repository root):

```sh
node packages/table-bridge/demo/try.mjs link amy
```

It prints a six-digit code, valid for 10 minutes, once.

1. In Telegram, open your bot, press **Start**, and send `link 123456` (your code). The bot answers "Your account is linked…".
   Before that, any message only gets the link guide. One chat account links to one person.
2. Now do what your app would do: give amy a new request (`try.mjs` writes one row into the demo's table with plain SQL):

   ```sh
   node packages/table-bridge/demo/try.mjs add amy
   ```

3. Within about 10 seconds (table-bridge compares the table every 2 s, DSH reads events every 5 s) Telegram shows the message of
   the rule `when: { status: open }, notify: assignee`: "Request #… is waiting for you." with its action line and the signature
   "— Requests AI assistant". Its link points to `BRIDGE_WEB_PUBLIC_URL` (default `http://127.0.0.1:3010`); this trial has no web
   app there, so the link does not open.

Events carry ids and status values only, never the row's title.

## 9. Ask the AI (needs the model key from step 5)

In the same chat, ask for example "Which requests are mine?". The AI calls `request_list` with a *delegation* for amy: it sees only
the rows of the rule `staff: ["assignee = :userId", "requester = :userId"]` and only the columns of `read.columns`. A row of someone
else is "not found". The AI can never approve anything.

Then ask it to change something, e.g. "Propose marking request 4 as done". It calls `request_propose_status`: that only creates a
*proposal*; the row does not change. A reviewer decides it (table-bridge has no web screens, so in this trial from terminal C):
`node packages/table-bridge/demo/try.mjs proposals`, then `node packages/table-bridge/demo/try.mjs accept <id>` (or `reject <id>`).
Only an accepted proposal is written into the row.

## 10. Optional: an approval card

Approval cards go to the approvers (`admin`, `manager`), never to the requester. Link a **second** Telegram account as `morgan`
(`node packages/table-bridge/demo/try.mjs link morgan`, then `link <code>` from that account), then put request 1 into the approval
status:

```sh
node packages/table-bridge/demo/try.mjs pending 1
```

Morgan's chat gets an approval card with buttons; the decision is written back into the row (`approved` / `rejected`).

**Stop:** Ctrl+C in terminals A and B. To start over, delete `.dsh-home-quickstart` and run step 4 again.

## Minimum plugin sets

The profile installs all of the framework's bundles (`profile/template/package.json`). This table tells you which ones each capability
depends on. Every set also needs DSH itself (`@deepseek-ai/dsh-base`, `@deepseek-ai/dsh-web-app`) and a business system that serves
Bridge v1.

| Capability | Plugins (DSH entry id — package) | Model key |
|---|---|---|
| **Notifications only** | `xmanrui-dsh-im` — `@care/dsh-im` (the *dsh-im fork*, `vendor/dsh-im`: the chat platforms) · `bridge-apps` — `@dsh-bridge/dsh-core` (which business system, its URL, token and bots) · `bridge-identity` — `@dsh-bridge/plugin-identity` (link codes; only linked people get through) · `bridge-events` — `@dsh-bridge/plugin-events` (reads `GET /bridge/v1/events`) · `bridge-notify` — `@dsh-bridge/plugin-notify` (asks the business system for the recipients and sends) | no |
| **+ Approvals in chat** | the above + `bridge-approvals` — `@dsh-bridge/plugin-approvals` (approval cards with buttons, decision sent back to the business system) | no |
| **+ AI answers with each person's permissions** | the above + `bridge-tools` — `@dsh-bridge/plugin-tools` (the *delegation* gate, hand-written and propose tools) + `generateTools: true` in `bridge-apps` (read tools from the *manifest*) + an AI employee preset (`business-assistant` in `cordis.patch.yml`) | yes |

**About the two odd names.** `xmanrui-dsh-im` is the entry id of the original dsh-im plugin (its author's name in front); the fork
keeps it so that DSH's IM settings screens and the bots you already set up keep working. `@care/…` is only the package scope of the
three forks in `vendor/` — they are not on npm, `install.mjs` installs them from this repository. Neither name is something to install
or configure separately.

Optional bundles in the same profile: `bridge-assistant` (the AI panel inside the business web), `bridge-memory` (long-term memory),
`bridge-persona` (the AI employee's profile), `bridge-reader` (reading scanned documents), `dsh-proactive` (scheduled reports) and
`dsh-auto-tasks` (automatic tasks). See [profile/README.md](../profile/README.md).

## Glossary

| Term | Meaning |
|---|---|
| **DSH** | DeepSeek Harness, the agent host this framework runs on: the CLI `@deepseek-ai/dsh` boots a *profile* of plugins under a home folder (`DSH_HOME`). This repository pins 0.2.2-rc.1 |
| **Plugin** | A package DSH loads, configured by its entry id in `cordis.patch.yml`. The framework's are `@dsh-bridge/plugin-*` (entry ids `bridge-*`) |
| **Profile / `cordis.patch.yml`** | A folder `$DSH_HOME/profiles/<name>/`: `package.json` (the allow-listed, version-pinned bundles) and `cordis.patch.yml` (the settings of each entry: closed outbound values, the application registry, AI employee presets). A product copies `profile/template/` and fills it in |
| **Bridge v1** | The HTTP protocol a business system serves under `/bridge/v1` (`packages/protocol/openapi/bridge-v1.yaml`): manifest, identities and link codes, delegations, events, notifications, approvals, proposals. `@dsh-bridge/server-kit` implements it; table-bridge serves a table as one |
| **Manifest** | `GET /bridge/v1/manifest`: the system describes itself — id, name, language, roles, events and who is notified, read and propose tools, reports. DSH generates the AI's read tools from it |
| **Conformance** | The test suite of `@dsh-bridge/protocol` that checks a Bridge v1 implementation from outside (table-bridge passes all 52 items) |
| **Delegation** | A short-lived token the business system issues for one linked person. The AI's tool calls carry it, so the AI reads only what that person may read |
| **dsh-im (fork)** | The DSH plugin that connects chat platforms (Telegram, Slack, LINE, Teams, Feishu, WeCom …). The framework uses its fork in `vendor/dsh-im`, which adds cards, buttons, recipients by user id and the hooks the bridge plugins use |
| **Proposal** | The only way the AI writes: it proposes (`POST /bridge/v1/proposals`) and a person in the business system accepts or rejects it |
| **Approval** | A decision the business system asks a person to make (`approval.requested`). `bridge-approvals` puts a card with buttons in the approvers' chat; the business system checks and records the decision. The AI never approves |

## When something does not work

| Symptom | Check |
|---|---|
| `install.mjs` warns `dsh --version is "" …` | `DSH_BIN` is not set in this terminal (step 2) |
| `refusing to install into the personal DSH home` | pass `--home .dsh-home-quickstart` |
| No `dsh web:` line after a few minutes | another program uses port 3280: pick another `--port` and the same port in `--public-url` |
| The bot only sends the link guide | the account is not linked yet, or the code expired (10 minutes): issue a new one (step 8) |
| No notification | `TABLE_BRIDGE_SERVICE_TOKEN` must be the token of the demo **now running** (new every run): restart DSH with it. Then look at `cursor` in `.dsh-home-quickstart/storages/bridge_events.json` |
| The AI does not answer | no model key (step 5), or the key's provider is not the selected model (Settings → Models) |

## Next

- Your own table instead of the demo: [packages/table-bridge/README.md](../packages/table-bridge/README.md), "Your own table".
- Your own business system: [GUIDELINE.en.md](GUIDELINE.en.md) section b, and [profile/README.md](../profile/README.md) for your own
  product profile.
- Let a coding agent do the integration: [docs/skill/biz-assistant-integration](skill/biz-assistant-integration/SKILL.md).
