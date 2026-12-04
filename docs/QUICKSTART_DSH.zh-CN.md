# 约 15 分钟，在你自己的 DSH 上跑起来

[English](QUICKSTART_DSH.md) · [简体中文](QUICKSTART_DSH.zh-CN.md) · [日本語](QUICKSTART_DSH.ja.md)

读完这一页，你自己的电脑上会有：

- **DSH**（DeepSeek Harness）带着 Biz AI 插件，运行在一个独立的文件夹里（绝不碰你个人的 `~/.dsh`）；
- 最小的业务系统：**table-bridge 示例**——一张 SQLite 表加一个 YAML 文件；
- **你的 Slack**（也可以用飞书、钉钉、Telegram、Discord 等）：表里有一行分配给你时，消息会出现在那里；
- 配上模型密钥后，**AI 在这个聊天里只用你本人的权限回答**。

一条命令同时启动示例系统和 DSH（第 2 步）。不需要公网 URL：Slack 用 Socket Mode 连接。
所有命令都在**你 clone 下来的文件夹（仓库根目录）**里执行。*斜体*的词在[术语表](#术语表)里解释。
界面上的按钮名以英文界面为准（DSH 界面语言可在 **Settings → General → Language** 切换）。

## 0. 前提条件

| | |
|---|---|
| 操作系统 | macOS、Linux 或 Windows 10 / 11。Windows 上全部在 PowerShell 里原生运行，不需要 WSL |
| Node.js | **22.19 及以上**（`node --version`；仓库也在 24 上确认过）。如果聊天平台必须走代理，需要 22.21 及以上 |
| pnpm | **10**（`pnpm --version`；仓库固定为 `pnpm@10.11.0`）。安装：`corepack enable pnpm`，或见 [pnpm.io/installation](https://pnpm.io/installation) |
| 磁盘 | 本地 DSH CLI 约需 1 GB（第 2 步下载） |
| 聊天 | 一个**允许你添加应用的 Slack workspace**。公司的 workspace 不允许的话，可以在 [slack.com/get-started](https://slack.com/get-started#/createnew) 免费新建一个。飞书、钉钉、Telegram 等也可以（第 4 步） |
| 模型密钥 | **只有第 6 步**（AI 回答）需要。固定版本 DSH 的默认模型是 DeepSeek（provider `deepseek-official`，模型 `deepseek-flash`），密钥名 `DEEPSEEK_API_KEY`（[platform.deepseek.com](https://platform.deepseek.com/)）。Azure OpenAI 或任何 OpenAI 兼容服务：见 [MODELS.md](MODELS.md)。通知和审批卡片从不调用模型 |

## 1. 获取代码

```sh
git clone https://github.com/ITC-cloud-soft/biz-ai.git
cd biz-ai
pnpm install
```

## 2. 启动示例系统和 DSH（终端 A）

```sh
pnpm try:chat
```

它做四件事，然后保持运行：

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

1. **DSH CLI。** 框架测试用的版本（0.2.2-rc.1），作为本地副本放在 `.dsh-cli/`（git 忽略）。第一次运行会下载它（约 900 MB，
   几分钟，每 15 秒显示一次进度）；跑过 `pnpm demo:zh`（或 `en` / `ja`）的话已经有了。你可能已有的全局 DSH 不受影响。
   `DSH_BIN=<bin.js 的路径>` 可以改用另一份。
2. **这个示例的 *profile***——DSH 加载哪些插件以及它们的设置——[`packages/table-bridge/dsh-profile/`](../packages/table-bridge/dsh-profile)，
   只在第一次运行时安装到 `.dsh-home-quickstart`（git 忽略）。`--reinstall` 会重新安装。
3. **示例业务系统：** 新建一个带 `requests` 表（虚构数据）的 SQLite 文件，table-bridge 用
   [`requests.table-bridge.yaml`](../packages/table-bridge/examples/requests.table-bridge.yaml) 把它作为 *Bridge v1* 系统提供。
4. **DSH**，带着这个系统的 service token。它打印的 URL 是你（这个本地 DSH 的 owner）进入设置的入口。
   正式环境中，业务 Web 只通过 `@dsh-bridge/gateway` 访问 DSH，绝不把这个 token 交给浏览器
   （[GUIDELINE a.4](GUIDELINE.zh-CN.md#a4-在隔离的-home-中运行-dsh)）。

保持终端 A 开着。之后每次启动约 1 分钟。**Ctrl+C** 会同时停掉两者，并删除演示的 SQLite 文件。
两个程序的输出在 `.dsh-home-quickstart/dsh.log` 和 `.dsh-home-quickstart/table-bridge.log`。
端口 3280 被占用？`pnpm try:chat --port 3281`。想看每一部分分别手动启动，见[手动启动](#手动启动)。

## 3. 模型密钥放在哪里（只有第 6 步需要）

绝不要把密钥写进 `cordis.patch.yml` 或 git。DSH 按以下顺序查找 `DEEPSEEK_API_KEY`：`<home>/.credentials.yaml`（设置界面保存的位置）
→ DSH 进程的环境变量 → DSH 启动目录下的 `.env` → `<home>/.env`。**任选一种**：

- **设置界面**（第 2 步之后）：左下角菜单 → **Settings → Models → DeepSeek → API key**，然后 **Apply**。保存在
  `.dsh-home-quickstart/.credentials.yaml`。
- **环境变量**，在第 2 步之前于终端 A 设置：`export DEEPSEEK_API_KEY=<你的密钥>`（bash）或 `$env:DEEPSEEK_API_KEY = "<你的密钥>"`（PowerShell）。

其他模型服务：按 [MODELS.md](MODELS.md) 编辑已安装的 patch `.dsh-home-quickstart/profiles/bridge/cordis.patch.yml`。

## 4. 创建一个 Slack 应用并连接

dsh-im 用 Socket Mode 连接 Slack：不需要公网 URL、webhook 或应用审核。应用用 DSH 提供的 manifest 创建，不用手动勾选任何权限。

1. 在第 2 步打开的 DSH 页面：左侧栏 **IM bots** → **Slack** → **Start setup** → **Copy manifest**，再点
   **Open Slack app creation**（打开 [api.slack.com/apps](https://api.slack.com/apps?new_app=1)）。
2. 在 Slack：**Create New App** → **Paste a manifest**（在 *From scratch* 下面）→ **Continue** → 切到 **YAML** 标签，用 manifest 替换示例
   → 选择你的 workspace → **Next** → **Create**。如果 Slack 先显示「登录到你的 workspace」，就在这个浏览器里登录那个 workspace，
   再重新打开 [api.slack.com/apps](https://api.slack.com/apps?new_app=1)（那里的「打开」按钮只会启动 Slack 应用，不会回到这一页）。
3. **Install App**（左侧菜单）→ **Install to *你的 workspace*** → **Allow**。然后 **OAuth & Permissions** → 复制
   **Bot User OAuth Token**（`xoxb-…`）。
4. **Basic Information** → **App-Level Tokens** → **Generate Token and Scopes** → 随便起个名字，**Add Scope** 选 `connections:write` →
   **Generate** → 复制这个 token（`xapp-…`）。
5. 回到 DSH：把两个 token 分别粘贴到 **Bot Token** 和 **App Token** → **Verify and connect**。token 只发送到本地 DSH 主机，
   之后不会再显示。

应用在 Slack 里显示为 **DeepSeek Harness**（想换名字，粘贴前改 manifest 里的 `display_information.name`）。
Slack 自己的界面以官方说明为准，有时会变：见 [Creating apps using manifests](https://api.slack.com/reference/manifests#creating_apps)。

**botId。** dsh-im 把这个机器人命名为 `slack_<…>`。这个 profile 只有一个应用且 `bots: []`，而没有列出 bots 的唯一应用会接收所有
机器人，所以现在不需要在任何地方写 botId。有多个应用时，在 `bridge-apps` 里把它写到对应应用下——
`bots: [{ platform: slack, botId: slack_… }]`——并设置 `strict: true`（[GUIDELINE b.5](GUIDELINE.zh-CN.md)）。

**改用 Telegram**（只要一个 token；但不是所有网络都能访问）：在 Telegram 里找 **@BotFather**，发送 `/newbot`，起一个名字和一个
以 `bot` 结尾的用户名，把它回复的 **bot token** 粘贴到 **IM bots** → **Telegram** → **Enter Bot Token**
（[core.telegram.org/bots/features#botfather](https://core.telegram.org/bots/features#botfather)）。如果本机无法直接访问 Telegram Bot API：
启动前设置 `NODE_USE_ENV_PROXY=1` 以及 `HTTPS_PROXY` / `HTTP_PROXY` / `NO_PROXY=localhost,127.0.0.1`（Node 22.21 及以上；见
[vendor/dsh-im/README.md](../vendor/dsh-im/README.md) 的安装一节）。

**其他平台。** dsh-im 在同一个 **IM bots** 页面支持它们；每个平台需要表中的凭据。各平台控制台里的操作以官方说明为准。

| 平台 | IM bots 页面需要什么 | 是否需要公网 URL | 官方页面 |
|---|---|---|---|
| 飞书 / Lark | 扫码创建，或 App ID + App Secret | 否 | [open.feishu.cn](https://open.feishu.cn/) · [open.larksuite.com](https://open.larksuite.com/) |
| 钉钉 | 扫码创建，或 Client ID + Client Secret | 否 | [open.dingtalk.com](https://open.dingtalk.com/) |
| Telegram | @BotFather 给的 Bot Token；长轮询 | 否 | [core.telegram.org/bots](https://core.telegram.org/bots/features#botfather) |
| Discord | Developer Portal 生成的 Bot Token；打开 Message Content Intent | 否 | [discord.com/developers](https://discord.com/developers/applications) |
| LINE | channel secret + channel access token；webhook `/dsh-hooks/line` | **是**（HTTPS，经 `@dsh-bridge/gateway`） | [developers.line.biz](https://developers.line.biz/en/docs/messaging-api/) |
| Microsoft Teams | Bot Framework 机器人的 App ID + app password（单租户机器人还需 tenant ID）；webhook `/dsh-hooks/teams` | **是** | [learn.microsoft.com](https://learn.microsoft.com/en-us/microsoftteams/platform/bots/what-are-bots) |
| 企业微信自建应用 | Corp ID、AgentId、Secret、Token、EncodingAESKey；回调 URL | **是** | [vendor/dsh-im/docs/企业微信自建应用接入.md](../vendor/dsh-im/docs/企业微信自建应用接入.md) |

微信、企业微信机器人、QQ、WhatsApp 和 Matrix 也在同一个页面（[vendor/dsh-im/README.md](../vendor/dsh-im/README.md)）。

## 5. 绑定你的聊天账号，收到第一条通知（终端 B）

谁收到什么由业务系统决定。只有你用自己的登录签发一次性绑定码并完成绑定后，它才知道你的 Slack 账号。table-bridge 没有 Web 页面，
所以由 `try.mjs` 以 **amy**（staff）的身份登录它的 API 并签发绑定码。在同一个文件夹里再开一个终端（bash 和 PowerShell 写法相同）：

```sh
node packages/table-bridge/demo/try.mjs link amy
```

它会打印一个六位数的码，10 分钟内有效，只能用一次。

1. 在 Slack 里打开这个应用（侧栏 **Apps** → **DeepSeek Harness**，或搜索它的名字）→ **Messages**，发送 `link 123456`
   （换成你的码；`绑定 123456` 也可以）。机器人在同一个对话里回复 "Your account is linked…"（示例系统的语言是英文）。
   在此之前，任何消息都只会收到绑定说明。一个聊天账号只能绑定一个人。
2. 现在做你的应用平时会做的事：给 amy 分配一个新请求（`try.mjs` 用普通 SQL 往演示的表里写一行）：

   ```sh
   node packages/table-bridge/demo/try.mjs add amy
   ```

3. 大约 10 秒内（table-bridge 每 2 秒比对一次表，DSH 每 5 秒读取一次事件），Slack 会收到规则
   `when: { status: open }, notify: assignee` 的消息："Request #… is waiting for you."，带行动说明和签名 "— Requests AI assistant"。
   其中的链接指向 `BRIDGE_WEB_PUBLIC_URL`（默认 `http://127.0.0.1:3010`）；这个试用没有对应的 Web 应用，所以链接打不开。

事件只携带 ID 和状态值，从不包含行的标题。

## 6. 向 AI 提问（需要第 3 步的模型密钥）

在同一个聊天里问，例如 "Which requests are mine?"。AI 会带着 amy 的*委托*调用 `request_list`：只能看到规则
`staff: ["assignee = :userId", "requester = :userId"]` 允许的行，以及 `read.columns` 里的列。别人的行一律"不存在"。AI 永远不能审批。

再让它改点什么，例如 "Propose marking request 4 as done"。它会调用 `request_propose_status`：这只会生成一条*提案*，那一行不会变。
由审核人决定（table-bridge 没有网页，所以这次在终端 B 里）：`node packages/table-bridge/demo/try.mjs proposals`，再
`node packages/table-bridge/demo/try.mjs accept <id>`（或 `reject <id>`）。只有被采纳的提案才会写进那一行。

## 7. 可选：审批卡片

审批卡片发给审批人（`admin`、`manager`），从不发给申请人。用**另一个**聊天账号（同一个 Slack workspace 的另一位成员，或一个
Telegram 账号）以 `morgan` 身份绑定（`node packages/table-bridge/demo/try.mjs link morgan`，再从那个账号发 `link <码>`），然后把请求 1
改成待审批状态：

```sh
node packages/table-bridge/demo/try.mjs pending 1
```

morgan 的聊天会收到带按钮的审批卡片；决定会写回那一行（`approved` / `rejected`）。

**停止：** 在终端 A 按 Ctrl+C。想从一个干净的 DSH 重新开始，删除 `.dsh-home-quickstart` 后重新执行第 2 步。

## 手动启动

`pnpm try:chat` 做的事，每一部分一个终端——想看清每一部分，或者想用自己的方式启动 DSH 时用。
命令分两种：**bash**（macOS、Linux、WSL、Git Bash）和 **PowerShell**（Windows）。

**DSH CLI**，固定版本的本地副本（`.dsh-cli/0.2.2-rc.1` 已经在的话跳过 `npm install` 这一行），下面**每个**终端都要设置 `DSH_BIN`：

```sh
npm install --prefix .dsh-cli/0.2.2-rc.1 --no-audit --no-fund @deepseek-ai/dsh@0.2.2-rc.1
export DSH_BIN="$PWD/.dsh-cli/0.2.2-rc.1/node_modules/@deepseek-ai/dsh/lib/bin.js"     # bash
$env:DSH_BIN = "$PWD\.dsh-cli\0.2.2-rc.1\node_modules\@deepseek-ai\dsh\lib\bin.js"     # PowerShell
```

**终端 A——示例系统。** 它把自己的 URL、service token 和 SQLite 路径存进 `packages/table-bridge/demo/.work/keep.json`
（git 忽略，Ctrl+C 时删除），供 `try.mjs` 读取：

```sh
node packages/table-bridge/demo/run.mjs --keep
```

**终端 B——先装 profile，再启动 DSH。** `try.mjs env` 把正在运行的演示的 service token 打印成一行可以执行的命令。DSH 在它的
home 里启动（DSH 也会读取工作目录下的 `.env`，所以绝不要在仓库根目录启动）：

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

演示的 token 每次运行都会变：重新启动终端 A 后，停掉 DSH，再执行一遍最后三行。安装脚本最后打印的启动命令用的是 `PATH` 上的 `dsh`；
用本地副本时请改用上面几行。可选：`node profile/scripts/check.mjs packages/table-bridge/dsh-profile/cordis.patch.yml` 输出 `ok`
（关闭状态的产品值）。

## 最小插件组合

profile 会安装框架的全部 bundle（`profile/template/package.json`）。下表说明每种能力依赖哪些插件。每种组合都还需要 DSH 本身
（`@deepseek-ai/dsh-base`、`@deepseek-ai/dsh-web-app`）和一个提供 Bridge v1 的业务系统。

| 能力 | 插件（DSH 条目 id — 包名） | 模型密钥 |
|---|---|---|
| **只有通知** | `xmanrui-dsh-im` — `@care/dsh-im`（*dsh-im fork*，`vendor/dsh-im`：各聊天平台）· `bridge-apps` — `@dsh-bridge/dsh-core`（哪个业务系统、它的 URL、token 和机器人）· `bridge-identity` — `@dsh-bridge/plugin-identity`（绑定码；只有已绑定的人能通过）· `bridge-events` — `@dsh-bridge/plugin-events`（读取 `GET /bridge/v1/events`）· `bridge-notify` — `@dsh-bridge/plugin-notify`（向业务系统询问收件人并发送） | 不需要 |
| **+ 聊天里审批** | 以上 + `bridge-approvals` — `@dsh-bridge/plugin-approvals`（带按钮的审批卡片，决定回传给业务系统） | 不需要 |
| **+ AI 按每个人的权限回答** | 以上 + `bridge-tools` — `@dsh-bridge/plugin-tools`（*委托*的关卡、手写工具和提议工具）+ `bridge-apps` 的 `generateTools: true`（从 *manifest* 生成读工具）+ 一个 AI 员工预设（`cordis.patch.yml` 里的 `business-assistant`） | 需要 |

**关于两个看不懂的名字。** `xmanrui-dsh-im` 是原版 dsh-im 插件的条目 id（前面是原作者的名字）；fork 保留它，是为了让 DSH 的 IM 设置画面
和已经配好的机器人继续能用。`@care/…` 只是 `vendor/` 里三个 fork 的包名前缀——它们不在 npm 上，由 `install.mjs` 从本仓库安装。
这两个名字都不需要另外安装或配置。

同一 profile 里的可选 bundle：`bridge-assistant`（业务 Web 里的 AI 面板）、`bridge-memory`（长期记忆）、`bridge-persona`（AI 员工档案）、
`bridge-reader`（读取扫描文档）、`dsh-proactive`（定时报告）和 `dsh-auto-tasks`（自动任务）。见 [profile/README.md](../profile/README.md)。

## 术语表

| 术语 | 含义 |
|---|---|
| **DSH** | DeepSeek Harness，本框架运行的 agent 宿主：CLI `@deepseek-ai/dsh` 在一个 home 文件夹（`DSH_HOME`）下启动一个由插件组成的 *profile*。本仓库固定 0.2.2-rc.1 |
| **插件（plugin）** | DSH 加载的一个包，在 `cordis.patch.yml` 里按条目 id 配置。框架自己的插件是 `@dsh-bridge/plugin-*`（条目 id `bridge-*`） |
| **profile / `cordis.patch.yml`** | 文件夹 `$DSH_HOME/profiles/<name>/`：`package.json`（白名单内、版本固定的 bundle）和 `cordis.patch.yml`（每个条目的设置：关闭状态的外发值、应用注册表、AI 员工预设）。产品复制 `profile/template/` 后填写 |
| **Bridge v1** | 业务系统在 `/bridge/v1` 下提供的 HTTP 协议（`packages/protocol/openapi/bridge-v1.yaml`）：manifest、身份与绑定码、委托、事件、通知、审批、提议。`@dsh-bridge/server-kit` 实现了它；table-bridge 把一张表作为这样的系统提供 |
| **manifest** | `GET /bridge/v1/manifest`：系统的自我描述——id、名称、语言、角色、事件及通知谁、读工具和提议工具、报表。DSH 从它生成 AI 的读工具 |
| **conformance** | `@dsh-bridge/protocol` 的测试套件，从外部检查一个 Bridge v1 实现（table-bridge 通过全部 52 项） |
| **委托（delegation）** | 业务系统为一个已绑定的人签发的短期 token。AI 的工具调用都带着它，所以 AI 只能读到这个人能读的内容 |
| **dsh-im（fork）** | 把聊天平台（Telegram、Slack、LINE、Teams、飞书、企业微信等）接入 DSH 的插件。框架使用 `vendor/dsh-im` 里的 fork，它增加了卡片、按钮、按用户 id 指定收件人，以及 bridge 插件用到的钩子 |
| **提议（proposal）** | AI 唯一的"写"方式：它提出提议（`POST /bridge/v1/proposals`），由业务系统里的人接受或拒绝 |
| **审批（approval）** | 业务系统请某个人做出的决定（`approval.requested`）。`bridge-approvals` 在审批人的聊天里放一张带按钮的卡片；决定由业务系统检查并记录。AI 永远不审批 |

## 遇到问题时

| 现象 | 检查 |
|---|---|
| `pnpm try:chat`：`port 8787 … is in use` / `port 3280 … is in use` | 另一个终端里已经在跑 `try:chat`（先停掉它），或者别的程序占用了端口：DSH 换端口用 `pnpm try:chat --port 3281` |
| `pnpm try:chat` 停在 `the profile install failed` | 下面会打印安装的最后几行；解决原因（多半是网络）后加 `--reinstall` 再运行 |
| 几分钟后仍没有 `DSH is ready` | 查看 `.dsh-home-quickstart/dsh.log` |
| Slack：应用没有 **Messages** 标签，或提示不能发消息 | 应用不是用 DSH 的 manifest 创建的（manifest 会打开 Messages 标签）：用 **Copy manifest** 重新创建，或打开 **App Home → Messages Tab** 后重新安装应用 |
| Slack：**Verify and connect** 失败 | Bot Token 要用 `xoxb-` 开头的那个（OAuth & Permissions），App Token 要用带 `connections:write` 的 `xapp-`（Basic Information），并且应用已安装到 workspace |
| 机器人只回复绑定说明 | 账号还没绑定，或绑定码已过期（10 分钟）：重新签发（第 5 步） |
| 收不到通知 | 查看 `.dsh-home-quickstart/storages/bridge_events.json` 里的 `cursor`（行变化时会增加）。手动启动时：`TABLE_BRIDGE_SERVICE_TOKEN` 必须是**当前正在运行**的演示的 token（每次运行都会变）——用它重启 DSH |
| 手动启动：`install.mjs` 警告 `dsh --version is "" …` | 这个终端没有设置 `DSH_BIN` |
| 手动启动：`refusing to install into the personal DSH home` | 加上 `--home .dsh-home-quickstart` |
| AI 不回答 | 没有模型密钥（第 3 步），或密钥对应的 provider 不是当前选择的模型（Settings → Models） |

## 下一步

- 用你自己的表代替演示：[packages/table-bridge/README.zh-CN.md](../packages/table-bridge/README.zh-CN.md) 的"用在你自己的表上"。
- 接入你自己的业务系统：[GUIDELINE.zh-CN.md](GUIDELINE.zh-CN.md) 的 b 节，以及制作自己产品 profile 的 [profile/README.md](../profile/README.md)。
- 让编码 agent 来完成接入：[docs/skill/biz-assistant-integration](skill/biz-assistant-integration/SKILL.md)。
- 员工自己绑定聊天账号：这里用 `try.mjs link` 代替了你的业务网页。在你的系统里，每个登录的人点一个按钮（调用
  `POST /bridge/v1/me/link-codes`）拿到绑定码，再发给机器人。`@dsh-bridge/web-kit` 已经有现成的页面（`SnsLinkPage`、`LinkCode`：按钮、
  三步说明和本人的绑定列表）；没绑定的人给机器人发消息时，机器人也会告诉他怎么绑定。
