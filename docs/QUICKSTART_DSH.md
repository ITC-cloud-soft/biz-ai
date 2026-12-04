# Run it on your own DSH in about 15 minutes

[English](QUICKSTART_DSH.md) · [简体中文](QUICKSTART_DSH.zh-CN.md) · [日本語](QUICKSTART_DSH.ja.md)

At the end of this page you have, on your own machine:

- **DSH** (DeepSeek Harness) running the Biz AI plugins in its own isolated folder (your personal `~/.dsh` is never touched);
- the smallest business system there is: the **table-bridge example** — one SQLite table and one YAML file;
- **your Slack** (or Telegram, Feishu / Lark, Discord, DingTalk …): when a row of the table is assigned to you, the message arrives there;
- with a model key, the **AI answering in that chat with your own permissions** only.

One command starts the example system and DSH together (step 2). Nothing needs a public URL: Slack connects over Socket Mode.
Run every command from the **root of your clone** (the folder `git clone` created). Words in *italics* are explained in the
[glossary](#glossary).

## 0. Prerequisites

| | |
|---|---|
| OS | macOS, Linux or Windows 10 / 11. On Windows everything runs natively in PowerShell; WSL is not needed |
| Node.js | **22.19 or later** (`node --version`; the repository is also checked on 24). 22.21 or later if your chat platform has to go through a proxy |
| pnpm | **10** (`pnpm --version`; the repository pins `pnpm@10.11.0`). Install: `corepack enable pnpm`, or [pnpm.io/installation](https://pnpm.io/installation) |
| Disk | about 1 GB for the local DSH CLI (downloaded in step 2) |
| Chat | a **Slack workspace where you may add apps**. If your company's workspace does not allow it, create a free one at [slack.com/get-started](https://slack.com/get-started#/createnew). Telegram and other platforms work too (step 4) |
| Model key | **only for step 6** (AI answers). The pinned DSH's default model is DeepSeek (provider `deepseek-official`, model `deepseek-flash`), key name `DEEPSEEK_API_KEY` ([platform.deepseek.com](https://platform.deepseek.com/)). Azure OpenAI or any OpenAI-compatible server: [MODELS.md](MODELS.md). Notifications and approval cards never call the model |

## 1. Get the code

```sh
git clone https://github.com/ITC-cloud-soft/biz-ai.git
cd biz-ai
pnpm install
```

## 2. Start the example system and DSH (terminal A)

```sh
pnpm try:chat
```

It does four things and then keeps running:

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

1. **DSH CLI.** The version the framework is tested with (0.2.2-rc.1), as a local copy in `.dsh-cli/` (git-ignored). The first run
   downloads it (about 900 MB, a few minutes, with a progress line every 15 s); after `pnpm demo:en` / `zh` / `ja` it is already
   there. Your global DSH, if any, is not touched. `DSH_BIN=<path to bin.js>` uses another copy.
2. **The *profile*** — which plugins DSH loads and their settings — of this example,
   [`packages/table-bridge/dsh-profile/`](../packages/table-bridge/dsh-profile), installed into `.dsh-home-quickstart` (git-ignored)
   on the first run only. `--reinstall` installs it again.
3. **The example business system:** a new SQLite file with a `requests` table (fictional rows), served as a *Bridge v1* system by
   table-bridge with [`requests.table-bridge.yaml`](../packages/table-bridge/examples/requests.table-bridge.yaml).
4. **DSH** with that system's service token. The URL it prints is how you, the owner of this local DSH, open its settings.
   In production the business web reaches DSH only through `@dsh-bridge/gateway` and never gives this token to a browser
   ([GUIDELINE a.4](GUIDELINE.en.md#a4-running-dsh-in-an-isolated-home)).

Keep terminal A open. Afterwards the whole start takes about a minute. **Ctrl+C** stops both and deletes the demo's SQLite file.
The output of the two programs goes to `.dsh-home-quickstart/dsh.log` and `.dsh-home-quickstart/table-bridge.log`.
Port 3280 taken? `pnpm try:chat --port 3281`. To see each piece started by hand instead, read
[Starting it by hand](#starting-it-by-hand).

## 3. Where the model key goes (needed only for step 6)

Never put a key in `cordis.patch.yml` or in git. DSH looks for `DEEPSEEK_API_KEY` in this order: `<home>/.credentials.yaml` (where the
settings screen saves it) → the DSH process's environment → `.env` in the folder DSH starts in → `<home>/.env`. **Either**

- **settings screen** (after step 2): bottom-left menu → **Settings → Models → DeepSeek → API key**, then **Apply**. Saved in
  `.dsh-home-quickstart/.credentials.yaml`;
- **environment variable**, set in terminal A before step 2: `export DEEPSEEK_API_KEY=<your key>` (bash) or
  `$env:DEEPSEEK_API_KEY = "<your key>"` (PowerShell).

Another model provider: edit the installed patch `.dsh-home-quickstart/profiles/bridge/cordis.patch.yml` as
[MODELS.md](MODELS.md) shows.

## 4. Create a Slack app and connect it

dsh-im connects to Slack over Socket Mode: no public URL, no webhook, no app review. The app is created from a manifest that DSH
gives you, so there is nothing to tick by hand.

1. In the DSH page from step 2: left sidebar **IM bots** → **Slack** → **Start setup** → **Copy manifest**, then
   **Open Slack app creation** (it opens [api.slack.com/apps](https://api.slack.com/apps?new_app=1)).
2. In Slack: **Create New App** → **Paste a manifest** (under *From scratch*) → **Continue** → the **YAML** tab → replace the sample with
   the manifest → choose your workspace → **Next** → **Create**. If Slack first shows *Sign in to your workspace*, sign in to the
   workspace in this browser and open [api.slack.com/apps](https://api.slack.com/apps?new_app=1) again (choosing *Open* there starts
   the Slack app instead).
3. **Install App** (left menu) → **Install to *your workspace*** → **Allow**. Then **OAuth & Permissions** → copy the
   **Bot User OAuth Token** (`xoxb-…`).
4. **Basic Information** → **App-Level Tokens** → **Generate Token and Scopes** → any name, **Add Scope** `connections:write` →
   **Generate** → copy the token (`xapp-…`).
5. Back in DSH: paste the two tokens into **Bot Token** and **App Token** → **Verify and connect**. The tokens go to the local
   DSH host only and are never shown again.

The app appears in Slack as **DeepSeek Harness** (to name it differently, change `display_information.name` in the manifest before you
paste it). Slack's own screens are theirs and change from time to time: see
[Creating apps using manifests](https://api.slack.com/reference/manifests#creating_apps).

**The botId.** dsh-im names the bot `slack_<…>`. This profile has one application with `bots: []`, and a single application
without bots receives every bot, so you do not have to write the botId anywhere now. With several applications, list it under that
application in `bridge-apps` — `bots: [{ platform: slack, botId: slack_… }]` — and set `strict: true`
([GUIDELINE b.5](GUIDELINE.en.md#b5-register-in-the-dsh-product-profile)).

**Telegram instead** (one token; not reachable from every network): in Telegram talk to **@BotFather**, send `/newbot`, choose a
name and a username ending in `bot`, and paste the **bot token** it answers with into **IM bots** → **Telegram** → **Enter Bot Token**
([core.telegram.org/bots/features#botfather](https://core.telegram.org/bots/features#botfather)). If the machine cannot reach the
Telegram Bot API directly, start with `NODE_USE_ENV_PROXY=1` and `HTTPS_PROXY` / `HTTP_PROXY` / `NO_PROXY=localhost,127.0.0.1` set
(Node 22.21 or later; [vendor/dsh-im/README.en.md](../vendor/dsh-im/README.en.md), "Installation").

**Other platforms.** dsh-im supports them all on the same **IM bots** page; each asks for the credentials in the table. The steps in
each platform's console are theirs — follow the official page.

| Platform | What the IM bots page asks for | Public URL needed | Official page |
|---|---|---|---|
| Telegram | Bot Token from @BotFather; long polling | no | [core.telegram.org/bots](https://core.telegram.org/bots/features#botfather) |
| Feishu / Lark | create by QR code, or App ID + App Secret | no | [open.feishu.cn](https://open.feishu.cn/) · [open.larksuite.com](https://open.larksuite.com/) |
| Discord | Bot Token from the Developer Portal; Message Content Intent on | no | [discord.com/developers](https://discord.com/developers/applications) |
| DingTalk | create by QR code, or Client ID + Client Secret | no | [open.dingtalk.com](https://open.dingtalk.com/) |
| LINE | channel secret + channel access token; webhook `/dsh-hooks/line` | **yes** (HTTPS, through `@dsh-bridge/gateway`) | [developers.line.biz](https://developers.line.biz/en/docs/messaging-api/) |
| Microsoft Teams | App ID + app password of a Bot Framework bot (tenant ID for a single-tenant bot); webhook `/dsh-hooks/teams` | **yes** | [learn.microsoft.com](https://learn.microsoft.com/en-us/microsoftteams/platform/bots/what-are-bots) |
| WeCom self-built app | Corp ID, AgentId, Secret, Token, EncodingAESKey; callback URL | **yes** | [vendor/dsh-im/docs/企业微信自建应用接入.en.md](../vendor/dsh-im/docs/企业微信自建应用接入.en.md) |

WeChat, WeCom bot, QQ, WhatsApp and Matrix are on the same page too ([vendor/dsh-im/README.en.md](../vendor/dsh-im/README.en.md),
"Built-in channels").

## 5. Link your chat account and see the first notification (terminal B)

The business system decides who hears about what. It knows your Slack account only after you link it, with a one-time code
issued under your own login. table-bridge has no web screens, so `try.mjs` signs in on its API as **amy** (staff) and asks for one.
Open a second terminal in the same folder (the same line in bash and PowerShell):

```sh
node packages/table-bridge/demo/try.mjs link amy
```

It prints a six-digit code, valid for 10 minutes, once.

1. In Slack, open the app (sidebar **Apps** → **DeepSeek Harness**, or search for its name) → **Messages**, and send
   `link 123456` (your code). The bot answers "Your account is linked…" in the same conversation. Before that, any message only
   gets the link guide.
   One chat account links to one person.
2. Now do what your app would do: give amy a new request (`try.mjs` writes one row into the demo's table with plain SQL):

   ```sh
   node packages/table-bridge/demo/try.mjs add amy
   ```

3. Within about 10 seconds (table-bridge compares the table every 2 s, DSH reads events every 5 s) Slack shows the message of
   the rule `when: { status: open }, notify: assignee`: "Request #… is waiting for you." (greeted in this machine's time zone) with its
   action line and the signature
   "— Requests AI assistant". Its link points to `BRIDGE_WEB_PUBLIC_URL` (default `http://127.0.0.1:3010`); this trial has no web
   app there, so the link does not open.

Events carry ids and status values only, never the row's title.

## 6. Ask the AI (needs the model key from step 3)

In the same chat, ask for example "Which requests are mine?". The AI calls `request_list` with a *delegation* for amy: it sees only
the rows of the rule `staff: ["assignee = :userId", "requester = :userId"]` and only the columns of `read.columns`. A row of someone
else is "not found". The AI can never approve anything.

Then ask it to change something, e.g. "Propose marking request 4 as done". It calls `request_propose_status`: that only creates a
*proposal*; the row does not change. A reviewer decides it (table-bridge has no web screens, so in this trial from terminal B):
`node packages/table-bridge/demo/try.mjs proposals`, then `node packages/table-bridge/demo/try.mjs accept <id>` (or `reject <id>`).
Only an accepted proposal is written into the row.

## 7. Optional: an approval card

Approval cards go to the approvers (`admin`, `manager`), never to the requester. Link a **second** chat account (another member of
the Slack workspace, or a Telegram account) as `morgan` (`node packages/table-bridge/demo/try.mjs link morgan`, then `link <code>`
from that account), then put request 1 into the approval status:

```sh
node packages/table-bridge/demo/try.mjs pending 1
```

Morgan's chat gets an approval card with buttons; the decision is written back into the row (`approved` / `rejected`).

**Stop:** Ctrl+C in terminal A. To start over from a clean DSH, delete `.dsh-home-quickstart` and run step 2 again.

## Starting it by hand

What `pnpm try:chat` does, one piece per terminal — for when you want to see each piece, or start DSH your own way.
Shell blocks come in two flavours: **bash** (macOS, Linux, WSL, Git Bash) and **PowerShell** (Windows).

**The DSH CLI**, the pinned version as a local copy (skip the `npm install` line when `.dsh-cli/0.2.2-rc.1` is there already), and
`DSH_BIN` in **every** terminal below:

```sh
npm install --prefix .dsh-cli/0.2.2-rc.1 --no-audit --no-fund @deepseek-ai/dsh@0.2.2-rc.1
export DSH_BIN="$PWD/.dsh-cli/0.2.2-rc.1/node_modules/@deepseek-ai/dsh/lib/bin.js"     # bash
$env:DSH_BIN = "$PWD\.dsh-cli\0.2.2-rc.1\node_modules\@deepseek-ai\dsh\lib\bin.js"     # PowerShell
```

**Terminal A — the example system.** It saves its URL, service token and SQLite path in
`packages/table-bridge/demo/.work/keep.json` (git-ignored, deleted on Ctrl+C) for `try.mjs`:

```sh
node packages/table-bridge/demo/run.mjs --keep
```

**Terminal B — the profile, then DSH.** `try.mjs env` prints the running demo's service token as a line to evaluate. DSH starts in
its home (it also reads `.env` in its working folder, so never start it at the repository root):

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

The demo's token is new on every run: after restarting terminal A, stop DSH and run the last three lines again. The install prints a
start command with `dsh` on `PATH`; with the local copy use the lines above. Optional:
`node profile/scripts/check.mjs packages/table-bridge/dsh-profile/cordis.patch.yml` prints `ok` (the closed product values).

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
| `pnpm try:chat`: `port 8787 … is in use` / `port 3280 … is in use` | `try:chat` already runs in another terminal (stop it), or another program uses the port: `pnpm try:chat --port 3281` for DSH |
| `pnpm try:chat` stops with `the profile install failed` | the last lines of the install are printed under it; run it again with `--reinstall` after fixing the cause (often the network) |
| No `DSH is ready` after a few minutes | look at `.dsh-home-quickstart/dsh.log` |
| Slack: the app has no **Messages** tab, or says sending messages is turned off | the app was not created from DSH's manifest (it turns the Messages tab on): create it again from **Copy manifest**, or turn on **App Home → Messages Tab** and reinstall the app |
| Slack: **Verify and connect** fails | the Bot Token must be the `xoxb-` one (OAuth & Permissions), the App Token the `xapp-` one with `connections:write` (Basic Information), and the app installed to the workspace |
| The bot only sends the link guide | the account is not linked yet, or the code expired (10 minutes): issue a new one (step 5) |
| No notification | look at `cursor` in `.dsh-home-quickstart/storages/bridge_events.json` (it grows as rows change). Started by hand: `TABLE_BRIDGE_SERVICE_TOKEN` must be the token of the demo **now running** (new every run) — restart DSH with it |
| By hand: `install.mjs` warns `dsh --version is "" …` | `DSH_BIN` is not set in this terminal |
| By hand: `refusing to install into the personal DSH home` | pass `--home .dsh-home-quickstart` |
| The AI does not answer | no model key (step 3), or the key's provider is not the selected model (Settings → Models) |

## Next

- Your own table instead of the demo: [packages/table-bridge/README.md](../packages/table-bridge/README.md), "Your own table".
- Your own business system: [GUIDELINE.en.md](GUIDELINE.en.md) section b, and [profile/README.md](../profile/README.md) for your own
  product profile.
- Let a coding agent do the integration: [docs/skill/biz-assistant-integration](skill/biz-assistant-integration/SKILL.md).
- Your employees link their chat accounts themselves: here `try.mjs link` stood in for a page of your business web. In your system,
  each signed-in person presses a button that calls `POST /bridge/v1/me/link-codes` and sends the code to the bot. `@dsh-bridge/web-kit`
  has that page ready (`SnsLinkPage`, `LinkCode`: the button, the three steps and the person's own links); the bot also answers anyone
  not linked yet with how to link.
