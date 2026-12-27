# Biz AI

**Official website: [biz-ai.myaiportal.net](https://biz-ai.myaiportal.net/)**

[![Website biz-ai.myaiportal.net](https://img.shields.io/badge/website-biz--ai.myaiportal.net-0A66C2.svg)](https://biz-ai.myaiportal.net/)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Built on DeepSeek Harness](https://img.shields.io/badge/built%20on-DeepSeek%20Harness-4D6BFE.svg)](https://github.com/deepseek-ai/deepseek-harness)
[![Bridge v1 conformance 52/52](https://img.shields.io/badge/Bridge%20v1%20conformance-52%2F52-2ea44f.svg)](packages/protocol)
[![Node 22.19+](https://img.shields.io/badge/node-22.19%2B-339933.svg)](package.json)
[![npm @dsh-bridge](https://img.shields.io/npm/v/@dsh-bridge/dsh-core.svg?label=npm%20%40dsh-bridge)](https://www.npmjs.com/org/dsh-bridge)

**English** · [日本語](README.ja.md) · [简体中文](README.zh-CN.md)

**Write your business system a spec the AI reads, and the DSH agent understands it: what it may read, whom to call,
when to look on its own — and what it must never touch.**

⭐ **If this is useful, please click Star** — it helps other DSH developers find it. To hear about new plugins and examples: **Watch → Custom → Releases**.

**Latest:** table-bridge supports MySQL (community contribution [#13](https://github.com/ITC-cloud-soft/biz-ai/pull/13), 2026-12-18) · [all releases](https://github.com/ITC-cloud-soft/biz-ai/releases) · want to help: [good first issues](https://github.com/ITC-cloud-soft/biz-ai/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)

The spec is a **manifest** (one YAML file). **What is not in it, the AI cannot do**; mistakes (a name in an event, a playbook
using an undeclared tool) are stopped by the validator before deployment.

```yaml
# excerpt from the IT helpdesk example, packages/protocol/manifests/helpdesk.manifest.yaml (some keys omitted)
roles:
  agent: { scope: assigned, delegation: propose }   # agents see their own tickets; the AI may at most propose for them
events:
  ticket.sla_breached:                              # a ticket is past its response time
    payload: [ticketId, priority, minutesOver]      # events carry IDs and status, never free text
    audience: { rule: assignee_or_leads }           # who is told is decided by the business system
    playbook: breach_followup                       # wake the AI to follow up; it reports only when a person must act
tools:
  - name: helpdesk_propose_escalation
    access: propose                                 # the AI's only "write" is a proposal a person adopts
```

Start from five examples (daily reports, equipment inspection, IT helpdesk, inventory, attendance): [`packages/protocol/manifests/`](packages/protocol/manifests) ·
validate: `node packages/protocol/bin/bridge-validate.mjs manifest <file> --strict`

So **your business system speaks first**: it notices what needs attention, tells only the people concerned, asks the approver
and follows up — in each employee's own chat (Feishu, WeCom, DingTalk, Slack, LINE …). People still decide.

**What it is:** a set of plugins for [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness), DeepSeek's
agent runtime. Add them to DSH, give your business system a small bridge (Bridge v1) and a manifest, and the DSH agent works **inside that system,
with each employee's own permissions**.

▶ **[Watch it in your browser — no install](https://biz-ai.myaiportal.net/en/demo/speaks-first-en.html)**

![A purchase request waits 3 days: the system messages only its approver, who approves in chat; the requester asks where it is and gets an answer within their own rights](docs/images/speaks-first-en.gif)

1. **It speaks first.** A purchase request has waited 3 days — the system tells its approver, and no one else, with [Approve] [Reject].
2. **People decide.** One tap in chat; the decision is recorded **in the business system**, and the requester is told.
3. **Within your own rights.** "Where is my request?" — the AI answers with the asker's own permissions. A colleague asking about it is refused.

The AI reads and proposes; confirming, approving and paying stay with people — **enforced by code, not prompts**.
No rewrite of business logic: your system adds a small bridge (Bridge v1, 52 conformance checks).
The recording is a real run of [`examples/purchase-requests`](examples/purchase-requests) on DSH with a scripted model and a mock chat (fictional data);
`pnpm demo:en` replays it on your machine.

### Why plugins, not another AI platform

- **Nothing extra to run.** The agent, the models and the chat connections come from DSH and its plugins. Biz AI adds only
  the business parts: who the person is, what happened, who must be told, who approves, what the AI may read.
- **Take what you need.** Each capability is its own plugin, listed in your DSH profile: notifications first, approvals next, AI
  answers when you are ready — see the [minimum plugin sets](docs/QUICKSTART_DSH.md#minimum-plugin-sets).
- **Your system stays in charge.** It keeps the data, the rules and the decisions. The AI reads with the asker's own rights
  and can only propose.

Agent builders such as LangChain or Dify help you build a new agent and its tools. Biz AI starts from the systems your company
already runs and the DSH you already use, and makes those systems' permissions and approvals binding on the agent.

| | |
|---|---|
| **DeepSeek Harness (DSH)** | DeepSeek's agent runtime: the agent, models, chat connections, plugins. Installed separately; the demos download a local copy. |
| **Biz AI** (this repository) | the DSH plugins, the Bridge v1 protocol your system speaks, a server kit that adds it, and runnable examples |
| [**biz-ai-agent**](https://github.com/ITC-cloud-soft/biz-ai-agent) | Biz AI plus answers from company documents with each person's permissions, and a skill that lets an AI coding tool build a new agent |
| optional | [`superagent-source`](plugins/superagent-source): business events wake DeepSeek's dsh-superagent · [`table-bridge`](packages/table-bridge): one database table + one YAML file = a business system |

<details open>
<summary><b>Words used in this repository</b></summary>

| word | meaning |
|---|---|
| DSH | DeepSeek Harness, the agent runtime everything here plugs into |
| plugin | a package DSH loads (`dsh plugin add`); ours are on npm as `@dsh-bridge/*` |
| profile | a DSH home's set of plugins and their settings (`cordis.patch.yml`); [`profile/`](profile) installs ours |
| dsh-im | the DSH plugin that connects chat apps; [`vendor/dsh-im`](vendor/dsh-im) is our fork, which adds sending to a named employee and duplicate-safe sends |
| Bridge v1 | the small HTTP API your business system adds so the agent can work in it: people, events, tools, approvals, proposals |
| manifest | your system's spec for the AI (YAML): roles and the AI's delegation ceiling, events, messages, the tools the AI may call, playbooks (when to wake the AI). The AI can do only what is written here |
| conformance | 52 automated checks that a Bridge v1 implementation behaves correctly ([`packages/protocol`](packages/protocol)) |
| delegation | a short-lived token issued for one person, so the AI reads with that person's own rights |
| proposal | a change the AI suggests (for example a status); it waits until a person accepts it |
| approval | a decision only a person makes: the card goes to the approver, the result is recorded in your system |

</details>

[See it in 5 minutes](#see-it-in-5-minutes) (no API key, no chat account, no Docker) ·
[Run it on your own DSH](docs/QUICKSTART_DSH.md) ·
[Integration skill for AI coding agents](#bring-it-into-your-system-with-the-integration-skill) ·
[Development guideline](docs/GUIDELINE.en.md) ·
[Choose the conversation model](docs/MODELS.md) ·
[Technical guide](docs/slides/manual/biz-assistant-framework-technical-guide.en.md) ·
[Discussions](https://github.com/ITC-cloud-soft/biz-ai/discussions) ·
[Issues](https://github.com/ITC-cloud-soft/biz-ai/issues)

**Models: your choice.** DeepSeek is only the default. The conversation model is set on DSH's Models page: OpenAI, Azure OpenAI, Anthropic, DeepSeek, any OpenAI-compatible gateway or a self-hosted server (vLLM and the like), through the `dsh-llm-pi-ai` adapter that ships with DSH. Bridge v1 itself does not depend on any model. The demos use a scripted model and need no key.

## See it in 5 minutes

No API key, no chat account, no Docker: the purchase request of the recording above, on a **real DeepSeek Harness** with a
scripted model and a mock LINE (fictional data). Needs Node 22.19+ and pnpm 10. The first run downloads the pinned DSH CLI
(0.2.2-rc.1, about 900 MB) into `.dsh-cli/` inside the checkout — a few minutes, once; after that a run takes about a minute.
A DSH you installed elsewhere is not touched.

```sh
git clone https://github.com/ITC-cloud-soft/biz-ai.git && cd biz-ai
pnpm install
pnpm demo:en     # or demo:zh / demo:ja / demo:ko — prints a PASS / FAIL per step, then the conversation
```

What it prints (shortened):

```text
PASS  [en] 1 a request waited 3 days → … only the named approver gets the notice and the card [Approve] [Reject]
PASS  [en] 2 the approver taps Approve → recorded in the business system … → the requester is told
PASS  [en] 3a the requester asks → purchase_list_requests with the requester's own delegation → …
PASS  [en] 3b another staff member asks about the same request → … "not found" for them (404) → the AI says it cannot see it

── the conversation (en; greetings and dates in the system's time zone, UTC) ──
  · [business system] PR-1041 has waited 3 days
  Approver ← system: [Action needed] Purchase request waiting
  Approver ← system: [For your approval] Purchase request
      Request: PR-1041 · Item: Laptop stand × 2 · Amount: ¥12,800 · Waiting: 3 days
      [Approve] [Reject] [View details in the web app]
  Approver → taps [Approve]
  · [business system] recorded: PR-1041 approved (channel im)
  Requester ← system: [FYI] Purchase request decided
  Requester → "Where is my request?"
  Requester ← AI: I checked Purchase Requests with your access: PR-1041 (Laptop stand × 2, ¥12,800) was approved today. …
  Another employee → "Where is PR-1041?"
  Another employee ← AI: I can't see PR-1041 with your access — you can only see your own requests. …
```

Next: see it in your own Slack. `pnpm try:chat` starts an example system and DSH with one command; then
[the quickstart](docs/QUICKSTART_DSH.md) connects Slack (or Telegram, Feishu / Lark …) and a model. Or connect your own system
([one table + one YAML file](packages/table-bridge), or [the integration skill](#bring-it-into-your-system-with-the-integration-skill)).

### The full check: `pnpm demo`

`pnpm demo` runs a second, larger example — equipment inspection, 17 scenarios — on a throwaway PostgreSQL in Docker
(first run about 6 minutes including the DSH download, later about 2). **No local setup:** [open it in GitHub Codespaces](https://codespaces.new/ITC-cloud-soft/biz-ai) and run `pnpm demo` — the dev container brings Node 24, pnpm and PostgreSQL. **No Docker:** point it at a PostgreSQL you have, `FW_TEST_DATABASE_URL=postgres://<user>:<password>@127.0.0.1:5432/postgres pnpm demo` (a temporary database is created and dropped).

What it prints (that example system serves a Japanese facility, so its messages are Japanese):

![pnpm demo: the conversation between employees and the AI employee, then PASS for every scenario](docs/images/pnpm-demo.gif)

1. The manager asks *"Which inspections are overdue?"* — the AI employee calls a tool generated from the manifest, with the manager's
   own rights, and answers *"1 (FE-002)"*. The inspector asks the same and is refused by the business system (403): not their role.
2. The business system detects an overdue inspection — the AI employee tells only the people the system names, on its own, with
   what to do and a link to the business web app.
3. An inspector files a repair request (12,000 yen) — an approval card reaches the approver (never the requester) with
   [Approve] [Reject] buttons and a reply code.
4. The manager presses Approve — the decision is recorded **in the business system**, and the card is updated to "approved".

**For DeepSeek Harness users:** the AI plane is a set of ordinary dsh plugins (`plugins/*`, `@dsh-bridge/plugin-*`) on
`@dsh-bridge/dsh-core` — identity, tools generated from the manifest, events, notifications, approvals, the assistant, memory,
persona and document reading. Most dsh plugins help you write code; these let a dsh agent work **inside a business system**,
with the employee's own rights. On npm as [`@dsh-bridge/*`](https://www.npmjs.com/org/dsh-bridge); a DSH home gets them,
with the product settings, from the profile template (`node profile/scripts/install.mjs`, see Quick start).

## From a tool that records to a colleague who works with you

| era | the system | people |
|---|---|---|
| Records | ledgers and input | type data in, search for it |
| Screens | CRUD and business logic — it waits until someone opens a screen | check screens, chase each other for approvals, collect data for reports |
| **Intelligence** | **AI employees notice changes first, tell only the people concerned, ask the right person, follow up, sum up every morning and evening** | **decide in chat — one tap to approve** |

An AI employee is an AI assistant that works **within each employee's own rights**:

- **Think** — reads business data with the user's rights, spots what matters now, drafts plans and corrections as proposals.
- **Remember** — each person's preferences and open items, the organisation's procedures, earlier conversations. Never personal data.
- **Act on its own** — watches for changes, tells only those concerned, asks the right person, follows up, reports on schedule.

**The AI reads and proposes. Confirming, approving and deciding amounts is always up to people** — enforced by code and
configuration, not prompts.

## How it works

Your business system stays the **source of truth**; AI employees work across the bridge. The business plane and the AI plane are
joined by **Bridge v1** (a small, versioned HTTP protocol, OpenAPI 3.1) and the **manifest** (the system's machine-readable
self-description: roles, events, message templates, tools, playbooks, reports).

1. A business change and its event are recorded in the **same transaction** (outbox).
2. **Your system** decides who is told — the same check as its web screens.
3. The AI employee reads **with the user's rights** and drafts proposals.
4. People decide in chat; the result is recorded **in your system**.

It works for **legacy systems and new ones alike** — but it does not connect with zero changes: the first assessment lists what
your system adds (13 items, below).

## Bring it into your system with the integration skill

The fastest way in is to let an AI coding agent do the integration with the skill shipped in this repository:
[`docs/skill/biz-assistant-integration`](docs/skill/biz-assistant-integration/SKILL.md). It guides the agent through
**assess → plan → implement → verify**, using this repository's documents as the source of truth, and stops to ask you whenever a
decision is yours.

### 1. Install the skill

You need an AI coding agent ([Claude Code](https://claude.com/claude-code) or another agent that reads Markdown runbooks),
Node 22.19+ and pnpm 10, and the repository of the business system you want to connect (or an empty one for a new system).

```sh
git clone https://github.com/ITC-cloud-soft/biz-ai.git

# for yourself, in every project
cp -r biz-ai/docs/skill/biz-assistant-integration ~/.claude/skills/

# or for your team, inside the business system's repository (commit it with the system)
cp -r biz-ai/docs/skill/biz-assistant-integration <your-system>/.claude/skills/
```

On Windows (PowerShell): `Copy-Item -Recurse biz-ai\docs\skill\biz-assistant-integration "$HOME\.claude\skills\"`.
With another agent, have it read `SKILL.md` first and the files under `references/` when it needs them.

### 2. Ask for it

Open the agent in the business system's repository and ask in your own words — the skill is picked up from requests such as:

```text
Integrate Biz AI into this system.
Add AI employees to our billing system; start with invoice approvals.
Connect this existing app to Biz AI, beginning with overdue-inspection reminders.
```

Requests in other languages work the same way; the skill itself is written in English.

Tip from the field: **start with one process** (billing approvals, overdue deadlines, …), run it next to the existing screens, then widen.

### 3. What the agent does

| step | what happens | proof |
|---|---|---|
| 1 Assess and plan | reads your login, staff and roles, APIs, transactions and batch jobs; fills the 13-item checklist (have / add / alias); picks the path; writes `integration-plan.md` from the template | a plan you review |
| 2 Manifest | roles and delegation limits, event and payload allow-lists, messages, tools, playbooks, reports | `bridge-validate manifest --strict` exits 0 |
| 3 Business side | hooks `employees` · `authenticate` · `isSessionLive` · `recipientsFor` · `approvals` · `proposalKinds` · `reports` · `piiScan`; AI writes only as proposals | your tests |
| 4 Events | the business row and `emitEvent` in the same transaction | your tests |
| 5 Conformance | the 52 checks against a TEST environment | `52 passed, 0 known gaps, 0 skipped` |
| 6 AI plane | DSH product profile from the template, registry, bots, outbound settings kept closed | profile checks |
| 7 Web and BFF | chat linking, notification settings, approvals, AI proposals, the AI employee's profile page; the gateway | type checks, screens |
| 8 Automatic tasks | delegation classes and playbooks switched on | profile checks |
| 9 Optional features | how-to answers from your manual, long-term memory, attachments, external connectors, scanned documents | per feature |
| 10 Done checks | every check above re-run as commands, results reported; anything not verified is reported as "not verified" | the final checklist |

The agent first chooses one of these paths (and shows you the assessment when it is not obvious):

| your situation | path |
|---|---|
| a new system | build it on `server-kit` — you write the business code, hooks, manifest and screens |
| only a table (SQLite, PostgreSQL or a Feishu Bitable) | [`packages/table-bridge`](packages/table-bridge): one configuration file, no backend code |
| existing, Node.js, code may change | mount `createBridgeApp` on your server and wire the hooks to your tables and functions |
| existing, equivalent APIs already exist | serve `/bridge/v1` as aliases of your routes, add only what is missing |
| existing, another language | implement `packages/protocol/openapi/bridge-v1.yaml` and prove it with the conformance suite |
| existing, no code changes at all | external mode (trial): a separate bridge service; needs an IdP, per-user APIs, change notifications and approval / write APIs |

### 4. What stays with you

The skill never guesses these; it writes the options and a recommendation into the plan and waits for you: the first process and
what the AI may read (tools and roles, `none | read | propose` per role); which events notify whom; which proposals exist and who
may accept them; automatic-task delegation; any outbound setting to open (with the reason); the chats and the AI model; which
optional features to use.

And it keeps the framework's rules while it works: it never edits the framework itself (`packages/*`, `plugins/*`, `vendor/*`,
`profile/template`); the AI only reads and proposes; your system names the recipients; no personal data in events or messages;
chat linking only by the person, through your own login; no secrets in the repository, config, logs or chat; tests only on fictional
data and a TEST environment; and it never claims "connects with zero changes".

The skill (English, `SKILL.md` + 10 references + a plan template) is a route map over [`docs/GUIDELINE.en.md`](docs/GUIDELINE.en.md);
details always come from the repository. Contents: [`docs/skill/README.md`](docs/skill/README.md).
Prefer to do it by hand? Read [`docs/GUIDELINE.en.md`](docs/GUIDELINE.en.md) — start with
["Connecting an existing business system: checklist"](docs/GUIDELINE.en.md#connecting-an-existing-business-system-checklist) — and the
[sample system](examples/equipment-inspection/README.md) (52 / 52), or the smallest one, [leave-requests](examples/leave-requests/README.md) (one file, no database, 52 / 52).

## What's inside

The business system stays the single source of record. It adds the bridge: Bridge v1, the manifest, chat linking on its own
login, and recipient rules it decides itself. The framework provides the rest — the DSH runtime and its IM channels, plugins that
link employees' IM accounts (each employee links only their own, through the organisation's bots or their own personal bots), call
business tools with the employee's own delegated rights (read and propose only — people decide), deliver notifications and approval
cards **only to the people the business system names**, run automatic tasks on business events (per-class or per-person delegation),
send scheduled reports to the employee's own chat, and answer questions from the business web's assistant panel; the guards on every
path from the AI to IM; tests and a conformance suite.

The AI employee also has **the name and personality the company sets** (nickname, tone, company introduction — always signed as an
AI secretary, never able to change the rules), **long-term memory** (each employee's preferences and open matters, the organization's
procedures, recall of earlier conversations; personal data is never kept) and **answers how-to questions from the system's own
manual** with a link to the right screen (sections below).

The framework was extracted from its first production user, a business system in daily use (`examples/care-billing/`: manifest and mapping only, no
business code).

## Layout

| path | package | what |
|---|---|---|
| `packages/protocol` | `@dsh-bridge/protocol` | Bridge v1: OpenAPI, manifest / event JSON Schemas, validators, conformance suite, `bridge-validate` CLI |
| `packages/dsh-core` | `@dsh-bridge/dsh-core` | DSH side core: application registry (`bridge-apps` plugin), business API client, delegation cache, session keys, tools-sdk, app-switch, AI secretary framing, delivery classification |
| `packages/gateway` | `@dsh-bridge/gateway` | BFF → DSH authenticating gateway (`/dsh/*`, launch token, public webhook paths, RPC allow-list, supervise) |
| `packages/server-kit` | `@dsh-bridge/server-kit` | Node parts for implementing Bridge v1 in a business system; `bridge-effect-report`: how much the AI is used and how often people accept its proposals, from the `bridge_*` tables (`docs/EFFECT_REPORT.md`) |
| `packages/table-bridge` | `@dsh-bridge/table-bridge` | one table + one configuration file = a business system that speaks first: its status changes become events, approvals are written back to the row, the AI reads only the rows and columns the asker may see (SQLite and PostgreSQL: 52 / 52 conformance checks; Feishu Bitable: the same 52 against a fake of its open API, not yet on a real tenant) |
| `packages/help` | `@dsh-bridge/help` | answering how-to questions on SNS from the business system's own manual: manual parsing, the index, CI checks against the screens, role-aware search with links |
| `packages/web-kit` | `@dsh-bridge/web-kit` | business web parts (SNS linking, the employee's own bots, organisation IM bots, notification preferences, platform labels, the AI employee's profile page `AiProfilePage`) |
| `packages/testing` | `@dsh-bridge/testing` | mock LLM / LINE / iLink / WeCom, isolated DSH home and process helpers |
| `plugins/identity` | `@dsh-bridge/plugin-identity` | DSH plugin `bridge-identity`: link codes, access check (linked employees only, group chats get a fixed guide), lookup per bot, shared-bot app switching, link guard on AI answers, public help sections for senders not linked yet |
| `plugins/tools` | `@dsh-bridge/plugin-tools` | `bridge-tools`: delegation gate, delegation classes and per-event delegations, tool modules (hand-written read / propose tools) |
| `plugins/events` | `@dsh-bridge/plugin-events` | `bridge-events`: event cursors per application, dispatch to the plugins and auto-tasks, manifest playbook deployment |
| `plugins/notify` | `@dsh-bridge/plugin-notify` | `bridge-notify`: deterministic notifications to the recipients the business system names, digests, quiet hours, AI secretary wording, scheduled reports and their guards |
| `plugins/approvals` | `@dsh-bridge/plugin-approvals` | `bridge-approvals`: approval cards, buttons and reply codes, one decision decides |
| `plugins/assistant` | `@dsh-bridge/plugin-assistant` | `bridge-assistant`: the business web's assistant panel (the employee's own rights through a ticket; panel title = the AI employee's nickname) |
| `plugins/memory` | `@dsh-bridge/plugin-memory` | `bridge-memory`: long-term memory — personal memory (the owner only), organization memory, conversation recall; personal data checked before saving (local + the business system's `/pii-scan`, fail closed), never in group chats |
| `plugins/persona` | `@dsh-bridge/plugin-persona` | `bridge-persona`: the AI employee's profile from the business system (`GET /bridge/v1/ai-profile`: nickname, tone, company introduction, personality, background) as a system prompt section after the fixed rules |
| `plugins/reader` | `@dsh-bridge/plugin-reader` | `bridge-reader`: scanned documents the business system could not read (images, PDFs without a text layer) — page images from `GET /bridge/v1/document-reads`, transcribed by the image-reading model one page per request (no conversation), the text back to `POST .../result` (`docs/DOCUMENT_READS.md`) |
| `plugins/superagent-source` | `@dsh-bridge/plugin-superagent-source` | `superagent-bridge-source`: a `bridge` Source kind for DeepSeek's dsh-superagent — a Bridge v1 business system's events wake the proactive agent the way GitHub and Feishu do; replies go back as proposals a person reviews |
| `profile/` | `@dsh-bridge/profile` | DSH product profile template, `install.mjs`, automatic task template format |
| `vendor/` | `@care/dsh-im`, `@care/dsh-auto-tasks`, `@care/dsh-proactive` | forks of the DSH IM / auto-tasks / proactive plugins (own npm setup, see each `FORK.md`). `@care/` is only their package scope (not on npm; `install.mjs` installs them from here); the dsh-im fork keeps the upstream entry id `xmanrui-dsh-im` so DSH's IM screens keep working |
| `examples/` | | `leave-requests` (the smallest system: one file, no database), `purchase-requests` (a system that speaks first: the request that waited 3 days reaches its approver in chat; en / ja / zh / ko), `equipment-inspection` (a sample business system on server-kit), `care-billing` (the first user's manifest) |
| `docs/` | | `GUIDELINE.md`, `ARCHITECTURE.md`, slides |

## Quick start

Node 22.19+ (24 tested), pnpm 10.

```sh
pnpm install
pnpm test                    # every workspace package (vendor/ excluded)
pnpm test:protocol           # or: test:core, test:gateway, test:testing, test:plugins, test:profile, test:examples
pnpm validate                # lint the OpenAPI and validate the bundled manifests

pnpm demo                    # the end-to-end run below, with a throwaway PostgreSQL in Docker, printed as a conversation

# end to end on a real DSH (the pinned local DSH CLI in .dsh-cli/, or $DSH_BIN; local PostgreSQL; mocks for the model and LINE)
FW_TEST_DATABASE_URL=postgres://<user>:<password>@127.0.0.1:5432/postgres pnpm run e2e

# a manifest of your own
node packages/protocol/bin/bridge-validate.mjs manifest my-app.manifest.yaml

# a DSH home with the profile template (never the personal ~/.dsh)
node profile/scripts/install.mjs --home .dsh-home-trial --skip-install
```

The forks keep their own `package-lock.json`: `cd vendor/dsh-im && npm ci && npm test` (likewise `dsh-auto-tasks`, `dsh-proactive`).

Next: `docs/GUIDELINE.md` (how to connect a business system), `docs/ARCHITECTURE.md` (layers, event flow, personal bots,
recipient guarantees, conversation isolation, safety promises), `packages/protocol/README.md` (the protocol and the conformance suite).

The outbound switches are closed by default in `profile/template` (`docs/GUIDELINE.md` d.8): the plugin and fork defaults keep the
upstream behaviour for some of them, so the template writes the product values and a system opts in to an open setting only by changing
that line explicitly. `install.mjs` refuses fixed delivery targets (`--auto-task-session / --auto-task-bot / --auto-task-target`), and
server-kit applies the personal-bot owner rule at lookup and issues per-event delegations only through `hooks.eventDelegations`.

## Answering how-to questions on SNS (the manual)

Employees also ask the AI secretary how to use the system ("where do I enter the monitoring?"). The framework answers **from the business
system's own manual** — never from the model's guesses — with **the URL of the right screen for the asker's role**:

- the manual (Markdown, one section per screen) is checked against the screens in CI (paths are routes, every screen has a section, the
  roles written match the guards, links resolve) and built into an index (`@dsh-bridge/help`);
- the business system searches it per role (`server-kit` `help` option → `GET /bridge/v1/help/*`, optional in Bridge v1): a screen the
  asker cannot open has no URL, only whom to ask;
- the DSH generates the manual search tool from the manifest's `help.tool` (`@dsh-bridge/dsh-core` help-tool); the AI answers in the
  "guidance" (【ご案内】) frame and copies only the URLs it was given; bridge-identity drops any link that is not one of the manifest's `web.routes`
  before the answer leaves, and answers a sender that is not linked yet from the public sections (sign-in, SNS linking) without the AI.

How to add it: [`packages/help/README.md`](packages/help/README.md), `docs/GUIDELINE.md` (checklist #9, b.8). The sample system has a
small manual (`examples/equipment-inspection/manual`); the first production user's has 164 sections.

## The AI employee's profile and long-term memory

- **Profile** (`plugins/persona`, `docs/AI_EMPLOYEE_PROFILE.md`): the administrator sets the AI employee's nickname (e.g. "Sakura"),
  first person and tone, company introduction, personality, background, speaking examples and per-AI-employee overrides on the business
  web (web-kit `AiProfilePage`). The business system is the source of record (server-kit: `GET /bridge/v1/ai-profile` with an etag,
  admin `GET / PUT /bridge/v1/admin/ai-profile` and restore, versions and audit with the version number only; checked by the protocol's
  `validateAiProfile`: rule-override wording and personal data are refused). The DSH reads it at start-up and every 60 s (dsh-core
  holder); bridge-persona puts the fixed rules first, then the persona as settings that cannot override them, then the company as
  reference, fixed per conversation. Signatures become "— <nickname> (<app name> AI secretary)" at once. External connectors (P2, P3): the
  company's own and third-party APIs registered by an administrator, run by the business system (allowed https hosts, sealed
  secrets, allow-listed response fields); the AI reads as the employee and proposes writes, a person approves, rules react to events / cron.
- **Long-term memory** (`plugins/memory`): personal memory (only the owner), organization memory, conversation recall (90 days);
  a little of it is given at the start of a conversation as reference (not instructions); personal data is checked before saving
  (local screen + the business system's `POST /bridge/v1/pii-scan`, fail closed); never in group chats; business data is never kept
  (always read with the tools). In the profile template by default; an application renames tools and storage with `createMemoryPlugin`.

## Docs

Written in Japanese (each starts with a short English summary). The development guideline and the technical guide are also translated into
English and Chinese: [`docs/GUIDELINE.en.md`](docs/GUIDELINE.en.md) · [`docs/GUIDELINE.zh-CN.md`](docs/GUIDELINE.zh-CN.md) ·
[`technical-guide.en.md`](docs/slides/manual/biz-assistant-framework-technical-guide.en.md) · [`technical-guide.zh-CN.md`](docs/slides/manual/biz-assistant-framework-technical-guide.zh-CN.md)
(the Japanese originals are authoritative). The official website (https://biz-ai.myaiportal.net) shows them as pages in all three languages.

| document | for | what |
|---|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | everyone | what the framework is (business plane = SoR, AI plane = DSH), what a system adds, layers L1–L5, the event flow, identity, personal bots and delegation (classes, per event), multi-application DSH and per-application sessions, the recipient guarantees (who decides, the guards on every outbound path, fail-closed settings), safety and privacy promises, the forks |
| [`docs/GUIDELINE.md`](docs/GUIDELINE.md) | developers | the integration checklist, quick start, connecting a business system step by step, extension points, MUST / SHOULD rules (AI secretary wording, per-platform notes, recipients, group chats, unattended delegation, outbound screening, config switches, personal bots), testing, versioning, FAQ, the first production user as the reference |
| [`docs/slides/biz-assistant-framework.pptx`](docs/slides/biz-assistant-framework.pptx) ([PDF](docs/slides/biz-assistant-framework.pdf)) | technical audience | the framework in 31 slides with speaker notes (generated from [`docs/slides/src`](docs/slides/src/README.md)) |
| [`docs/slides/marketing/biz-assistant-for-executives.pptx`](docs/slides/marketing/biz-assistant-for-executives.pptx) ([PDF](docs/slides/marketing/biz-assistant-for-executives.pdf)) | executives | Biz AI: any IT system as an AI agent / AI assistant, AI employees with the company's name and personality in everyone's chat, 23 slides (generated from [`docs/slides/marketing/src`](docs/slides/marketing/src/README.md)) |
| [`docs/slides/manual/biz-assistant-framework-technical-guide.md`](docs/slides/manual/biz-assistant-framework-technical-guide.md) ([PPTX](docs/slides/manual/biz-assistant-framework-technical-guide.pptx) / [PDF](docs/slides/manual/biz-assistant-framework-technical-guide.pdf)) | customer engineers | the technical guide (Japanese, 50 slides + a detailed Markdown version, no internal names): architecture, Bridge v1 and the manifest, the main flows, the safety promises, connecting / building a system, quality and status — also the draft for the official web site |
| [`docs/skill/biz-assistant-integration`](docs/skill/README.md) | AI coding agents | a skill in English (Claude Code `SKILL.md` + references) that walks an agent through bringing the framework into a new or an existing business system: assessment, plan, manifest, hooks, events, conformance 52 / 52, DSH profile, web and BFF, automatic tasks, completion checks |
| [`docs/AI_EMPLOYEE_PROFILE.md`](docs/AI_EMPLOYEE_PROFILE.md) | developers | the AI employee's profile (P1) and the external connectors / rules (P2・P3), implemented |
| [`docs/ASSISTANT_ATTACHMENTS.md`](docs/ASSISTANT_ATTACHMENTS.md) | developers | file attachments and Markdown answers in the assistant panel (proposal, being implemented) |
| [`packages/protocol/README.md`](packages/protocol/README.md) | system integrators | Bridge v1, the manifest, the conformance suite and its 52 checks |
| [`examples/leave-requests`](examples/leave-requests/README.md) · [`examples/equipment-inspection`](examples/equipment-inspection/README.md) · [`examples/care-billing`](examples/care-billing/README.md) | developers | the smallest system: one file, no database (52 / 52) · a sample system on server-kit with PostgreSQL (52 / 52) · the first user's manifest, registry entry and mapping table |

## License

[Apache License 2.0](LICENSE) — see also [`NOTICE`](NOTICE). The forks in `vendor/` keep their upstream licenses (MIT).

Public repository: https://github.com/ITC-cloud-soft/biz-ai — questions in GitHub Discussions, bugs in GitHub Issues.

Want help connecting your own business system? We offer a free 30-minute AI-readiness assessment: https://biz-ai.myaiportal.net/en/diagnosis.html?utm_source=github&utm_medium=referral&utm_campaign=readme&utm_content=biz-ai

## Writing a manifest safely

- Declare only the tools and events the agent is allowed to use. Anything left out of the manifest is out of bounds.
- Give each role the narrowest scope that still lets it do its job, and use `propose` delegation where a human should approve the action.
- Keep event payloads to IDs, dates, counts and states. Do not put free text in an event payload.
- Run `bridge-validate manifest --strict` before deployment so naming mistakes and undeclared tools are caught early.
