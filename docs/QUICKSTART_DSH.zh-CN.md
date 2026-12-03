# 约 15 分钟，在你自己的 DSH 上跑起来

[English](QUICKSTART_DSH.md) · [简体中文](QUICKSTART_DSH.zh-CN.md) · [日本語](QUICKSTART_DSH.ja.md)

读完这一页，你自己的电脑上会有：

- **DSH**（DeepSeek Harness）带着 Biz AI 插件，运行在一个独立的文件夹里（绝不碰你个人的 `~/.dsh`）；
- 最小的业务系统：**table-bridge 示例**——一张 SQLite 表加一个 YAML 文件；
- **一个 Telegram 机器人**：表里有一行分配给你时，消息会出现在你的 Telegram 里；
- 配上模型密钥后，**AI 在这个聊天里只用你本人的权限回答**。

不需要公网 URL：Telegram 用长轮询读取。除非步骤里另有说明，所有命令都在**你 clone 下来的文件夹（仓库根目录）**里执行。
命令分两种：**bash**（macOS、Linux、WSL、Git Bash）和 **PowerShell**（Windows）。*斜体*的词在[术语表](#术语表)里解释。
界面上的按钮名以英文界面为准（DSH 界面语言可在 **Settings → General → Language** 切换）。

## 0. 前提条件

| | |
|---|---|
| 操作系统 | macOS、Linux 或 Windows 10 / 11。Windows 上全部在 PowerShell 里原生运行，不需要 WSL。不覆盖 `cmd.exe`（下面的单行命令用了单引号） |
| Node.js | **22.19 及以上**（`node --version`；仓库也在 24 上确认过）。如果 Telegram 必须走代理（第 7 步），需要 22.21 及以上 |
| pnpm | **10**（`pnpm --version`；仓库固定为 `pnpm@10.11.0`）。安装：`corepack enable pnpm`，或见 [pnpm.io/installation](https://pnpm.io/installation) |
| 磁盘 | 本地 DSH CLI 约需 1 GB（第 2 步） |
| 聊天 | 一个 Telegram 账号（手机或桌面版） |
| 模型密钥 | **只有第 9 步**（AI 回答）需要。固定版本 DSH 的默认模型是 DeepSeek（provider `deepseek-official`，模型 `deepseek-flash`），密钥名 `DEEPSEEK_API_KEY`（[platform.deepseek.com](https://platform.deepseek.com/)）。Azure OpenAI 或任何 OpenAI 兼容服务：见 [MODELS.md](MODELS.md)。通知和审批卡片从不调用模型 |

## 1. 获取代码

```sh
git clone https://github.com/ITC-cloud-soft/biz-ai.git
cd biz-ai
pnpm install
```

## 2. 安装 DSH（固定版本，本地副本）

框架只用一个 DSH CLI 版本测试：`profile/template/package.json` 里的 `dshBridge.expectedDsh`——**0.2.2-rc.1**。
`pnpm demo` 和 `pnpm e2e` 把这个版本放在 `.dsh-cli/<version>/`（已被 git 忽略；`packages/testing/src/dsh-cli.mjs`）。用同样的方式安装
（约 2 分钟，约 900 MB；你可能已有的全局 DSH 不受影响）：

```sh
npm install --prefix .dsh-cli/0.2.2-rc.1 --no-audit --no-fund @deepseek-ai/dsh@0.2.2-rc.1
```

较新的 npm 会列出它没有执行的安装脚本（`allow-scripts`）。本页的步骤不需要这些脚本。

告诉 profile 安装脚本 CLI 在哪里（`DSH_BIN`；`profile/scripts/install.mjs` 会优先用它，而不是 `PATH` 上的 `dsh`）。下面用到的**每个终端**
都要设置：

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

## 3. 启动示例业务系统（终端 A）

```sh
node packages/table-bridge/demo/run.mjs --keep
```

它会创建一个带 `requests` 表（虚构数据）的 SQLite 文件，用 `packages/table-bridge/examples/requests.table-bridge.yaml` 把它作为
*Bridge v1* 系统在 `http://127.0.0.1:8787` 上提供，演示一次审批，然后**保持运行**。最后几行就是你需要的：

```
Still running on http://127.0.0.1:8787. The service token for a DSH / curl: <service token>
  ...
Change rows in <folder>/requests.db with any SQLite client and watch the events. Ctrl+C to stop.
```

保持这个终端开着，记下 **service token** 和 **`requests.db` 的路径**。演示里的人员是 `alex`（admin）、`morgan`（manager）、`amy` 和
`sam`（staff），密码都是 `demo-password`（仅限演示）。每次运行都会生成新文件和新 token；Ctrl+C 会删除该文件。

## 4. 把 profile 安装到隔离的 DSH home（终端 B）

*profile* 就是 DSH 加载哪些插件以及它们的设置（`cordis.patch.yml`）。仓库为这个示例准备了一份：
[`packages/table-bridge/dsh-profile/`](../packages/table-bridge/dsh-profile)——即填好了示例应用的 `profile/template/`。

```sh
node profile/scripts/install.mjs --source packages/table-bridge/dsh-profile --home .dsh-home-quickstart
```

- 它把 profile 复制到 `.dsh-home-quickstart/profiles/bridge/`，并在那里执行 `dsh plugin --profile bridge install`（pnpm）。
  `.dsh-home*` 已被 git 忽略。安装脚本拒绝写入 `~/.dsh`。
- pnpm 可能对 `@care/dsh-proactive` 打印 peer 依赖警告；在我们的运行中没有影响。
- 它最后打印的启动命令用的是 `PATH` 上的 `dsh`；用第 2 步的本地副本时，请改用第 6 步的命令。
- 可选：`node profile/scripts/check.mjs packages/table-bridge/dsh-profile/cordis.patch.yml` 输出 `ok`（关闭状态的产品值）。

## 5. 模型密钥放在哪里（只有第 9 步需要）

绝不要把密钥写进 `cordis.patch.yml` 或 git。DSH 按以下顺序查找 `DEEPSEEK_API_KEY`：`<home>/.credentials.yaml`（设置界面保存的位置）
→ DSH 进程的环境变量 → DSH 启动目录下的 `.env` → `<home>/.env`。**任选一种**：

- **设置界面**（第 6 步之后）：左下角菜单 → **Settings → Models → DeepSeek → API key**，然后 **Apply**。保存在
  `.dsh-home-quickstart/.credentials.yaml`。
- **环境变量**，在第 6 步之前于终端 B 设置：`export DEEPSEEK_API_KEY=<你的密钥>`（bash）或 `$env:DEEPSEEK_API_KEY = "<你的密钥>"`（PowerShell）。

其他模型服务：按 [MODELS.md](MODELS.md) 编辑已安装的 patch `.dsh-home-quickstart/profiles/bridge/cordis.patch.yml`。

## 6. 启动 DSH（终端 B）

把 `<service token>` 换成第 3 步的值。工作目录是 home（DSH 也会读取工作目录下的 `.env`，所以绝不要在仓库根目录启动）。

```sh
# bash
cd .dsh-home-quickstart
DSH_HOME="$PWD" DSH_AGENTS_HOME="$PWD/agents" BRIDGE_DSH_WORKSPACE="$PWD/workspace" \
TABLE_BRIDGE_SERVICE_TOKEN=<service token> \
node "$DSH_BIN" --profile bridge --no-open --host 127.0.0.1 --port 3280 --public-url http://127.0.0.1:3280/
```

```powershell
# PowerShell
cd .dsh-home-quickstart
$env:DSH_HOME = "$PWD"; $env:DSH_AGENTS_HOME = "$PWD\agents"; $env:BRIDGE_DSH_WORKSPACE = "$PWD\workspace"
$env:TABLE_BRIDGE_SERVICE_TOKEN = "<service token>"
node $env:DSH_BIN --profile bridge --no-open --host 127.0.0.1 --port 3280 --public-url http://127.0.0.1:3280/
```

第一次启动需要一两分钟。随后 DSH 打印一行：`dsh web: http://127.0.0.1:3280/?token=…`。

- 这个 token 是 **DSH owner 的凭据**（每次启动都会变）。在这个本地试用里你就是 owner：在本机自己的浏览器里打开这个 URL 进入设置。
  不要分享给任何人。正式环境中，业务 Web 只通过 `@dsh-bridge/gateway` 访问 DSH，绝不把这个 token 交给浏览器
  （[GUIDELINE a.4](GUIDELINE.zh-CN.md#a4-在隔离的-home-中运行-dsh)）。
- DSH 已经在读取这张表的事件：`.dsh-home-quickstart/storages/bridge_events.json` 里的 `cursor` 会随着行的变化增加。

## 7. 创建一个 Telegram 机器人并连接

为什么第一次用 Telegram：dsh-im 只需要一个 bot token，并用长轮询读取 Telegram——不需要公网 URL、webhook 或应用审核。

1. 在 Telegram 里找 **@BotFather**：发送 `/newbot`，起一个名字和一个以 `bot` 结尾的用户名。BotFather 会回复一个 **bot token**。
   （本仓库无法展示 Telegram 自己的界面；请看 Telegram 的说明：
   [core.telegram.org/bots/features#botfather](https://core.telegram.org/bots/features#botfather)。）
2. 在第 6 步打开的 DSH 页面：左侧栏 **IM bots** → **Telegram** → **Enter Bot Token** → 粘贴 token 并确认。
   token 只发送到本地 DSH 主机，之后不会再显示。
3. **botId。** dsh-im 把这个机器人命名为 `telegram_<24 个十六进制字符>`，可以在
   `.dsh-home-quickstart/integrations/dsh-telegram/config.json`（`"botId"`）里找到。这个 profile 只有一个应用且 `bots: []`，而没有列出
   bots 的唯一应用会接收所有机器人，所以现在不需要在任何地方写 botId。有多个应用时，在 `bridge-apps` 里把它写到对应应用下——
   `bots: [{ platform: telegram, botId: telegram_… }]`——并设置 `strict: true`（[GUIDELINE b.5](GUIDELINE.zh-CN.md)）。

如果本机无法直接访问 Telegram Bot API：启动 DSH 时设置 `NODE_USE_ENV_PROXY=1` 以及 `HTTPS_PROXY` / `HTTP_PROXY` /
`NO_PROXY=localhost,127.0.0.1`（Node 22.21 及以上；见 [vendor/dsh-im/README.md](../vendor/dsh-im/README.md) 的安装一节）。

**其他平台。** dsh-im 在同一个 **IM bots** 页面支持它们；每个平台需要表中的凭据。各平台控制台里的操作以官方说明为准。

| 平台 | IM bots 页面需要什么 | 是否需要公网 URL | 官方页面 |
|---|---|---|---|
| Slack | 用自带的 App Manifest 创建的应用、Bot Token（`xoxb-`）和 App Token（`xapp-`）；Socket Mode | 否 | [api.slack.com/apps](https://api.slack.com/apps) |
| 飞书 / Lark | 扫码创建，或 App ID + App Secret | 否 | [open.feishu.cn](https://open.feishu.cn/) · [open.larksuite.com](https://open.larksuite.com/) |
| Discord | Developer Portal 生成的 Bot Token；打开 Message Content Intent | 否 | [discord.com/developers](https://discord.com/developers/applications) |
| 钉钉 | 扫码创建，或 Client ID + Client Secret | 否 | [open.dingtalk.com](https://open.dingtalk.com/) |
| LINE | channel secret + channel access token；webhook `/dsh-hooks/line` | **是**（HTTPS，经 `@dsh-bridge/gateway`） | [developers.line.biz](https://developers.line.biz/en/docs/messaging-api/) |
| Microsoft Teams | Bot Framework 机器人的 App ID + app password（单租户机器人还需 tenant ID）；webhook `/dsh-hooks/teams` | **是** | [learn.microsoft.com](https://learn.microsoft.com/en-us/microsoftteams/platform/bots/what-are-bots) |
| 企业微信自建应用 | Corp ID、AgentId、Secret、Token、EncodingAESKey；回调 URL | **是** | [vendor/dsh-im/docs/企业微信自建应用接入.md](../vendor/dsh-im/docs/企业微信自建应用接入.md) |

微信、企业微信机器人、QQ、WhatsApp 和 Matrix 也在同一个页面（[vendor/dsh-im/README.md](../vendor/dsh-im/README.md)）。

## 8. 绑定你的聊天账号，收到第一条通知（终端 C）

谁收到什么由业务系统决定。只有你用自己的登录签发一次性绑定码并完成绑定后，它才知道你的 Telegram 账号。table-bridge 没有 Web 页面，
所以用 **amy**（staff）的身份通过它的 API 签发绑定码：

```sh
# bash (curl)
curl -s -c .dsh-home-quickstart/tb-cookies.txt -H "content-type: application/json" \
  -d '{"loginId":"amy","password":"demo-password"}' http://127.0.0.1:8787/api/auth/login
curl -s -b .dsh-home-quickstart/tb-cookies.txt -X POST http://127.0.0.1:8787/bridge/v1/me/link-codes
```

```powershell
# PowerShell
$null = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8787/api/auth/login -ContentType application/json -Body '{"loginId":"amy","password":"demo-password"}' -SessionVariable tb
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8787/bridge/v1/me/link-codes -WebSession $tb
```

返回里有一个六位数的 `code`，10 分钟内有效。

1. 在 Telegram 里打开你的机器人，点 **Start**，发送 `link 123456`（换成你的码；`绑定 123456` 也可以）。机器人回复
   "Your account is linked…"（示例系统的语言是英文）。在此之前，任何消息都只会收到绑定说明。一个聊天账号只能绑定一个人。
2. 现在做你的应用平时会做的事：给 amy 分配一个新请求（对表执行普通 SQL；同一行在 bash 和 PowerShell 里都能用）：

   ```sh
   node -e 'const{DatabaseSync}=require(`node:sqlite`);new DatabaseSync(process.argv[1]).prepare(`insert into requests (title, status, assignee, requester, updated_at) values (?, ?, ?, ?, ?)`).run(`Try the chat`,`open`,`amy`,`sam`,new Date().toISOString());console.log(`row added`)' '<requests.db 的路径>'
   ```

3. 大约 10 秒内（table-bridge 每 2 秒比对一次表，DSH 每 5 秒读取一次事件），Telegram 会收到规则
   `when: { status: open }, notify: assignee` 的消息："Request #… is waiting for you."，带行动说明和签名 "— Requests AI assistant"。
   其中的链接指向 `BRIDGE_WEB_PUBLIC_URL`（默认 `http://127.0.0.1:3010`）；这个试用没有对应的 Web 应用，所以链接打不开。

事件只携带 ID 和状态值，从不包含行的标题。

## 9. 向 AI 提问（需要第 5 步的模型密钥）

在同一个聊天里问，例如 "Which requests are mine?"。AI 会带着 amy 的*委托*调用 `request_list`：只能看到规则
`staff: ["assignee = :userId", "requester = :userId"]` 允许的行，以及 `read.columns` 里的列。别人的行一律"不存在"。AI 永远不能审批。

## 10. 可选：审批卡片

审批卡片发给审批人（`admin`、`manager`），从不发给申请人。用**另一个** Telegram 账号以 `morgan` 身份绑定（第 8 步，`"loginId":"morgan"`），
然后把请求 1 改成待审批状态：

```sh
node -e 'const{DatabaseSync}=require(`node:sqlite`);new DatabaseSync(process.argv[1]).prepare(`update requests set status = ?, updated_at = ? where id = ?`).run(`pending_approval`,new Date().toISOString(),1);console.log(`row updated`)' '<requests.db 的路径>'
```

morgan 的聊天会收到带按钮的审批卡片；决定会写回那一行（`approved` / `rejected`）。

**停止：** 在终端 A 和 B 按 Ctrl+C。想从头再来，删除 `.dsh-home-quickstart` 后重新执行第 4 步。

## 最小插件组合

profile 会安装框架的全部 bundle（`profile/template/package.json`）。下表说明每种能力依赖哪些插件。每种组合都还需要 DSH 本身
（`@deepseek-ai/dsh-base`、`@deepseek-ai/dsh-web-app`）和一个提供 Bridge v1 的业务系统。

| 能力 | 插件（DSH 条目 id — 包名） | 模型密钥 |
|---|---|---|
| **只有通知** | `xmanrui-dsh-im` — `@care/dsh-im`（*dsh-im fork*，`vendor/dsh-im`：各聊天平台）· `bridge-apps` — `@dsh-bridge/dsh-core`（哪个业务系统、它的 URL、token 和机器人）· `bridge-identity` — `@dsh-bridge/plugin-identity`（绑定码；只有已绑定的人能通过）· `bridge-events` — `@dsh-bridge/plugin-events`（读取 `GET /bridge/v1/events`）· `bridge-notify` — `@dsh-bridge/plugin-notify`（向业务系统询问收件人并发送） | 不需要 |
| **+ 聊天里审批** | 以上 + `bridge-approvals` — `@dsh-bridge/plugin-approvals`（带按钮的审批卡片，决定回传给业务系统） | 不需要 |
| **+ AI 按每个人的权限回答** | 以上 + `bridge-tools` — `@dsh-bridge/plugin-tools`（*委托*的关卡、手写工具和提议工具）+ `bridge-apps` 的 `generateTools: true`（从 *manifest* 生成读工具）+ 一个 AI 员工预设（`cordis.patch.yml` 里的 `business-assistant`） | 需要 |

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
| `install.mjs` 警告 `dsh --version is "" …` | 这个终端没有设置 `DSH_BIN`（第 2 步） |
| `refusing to install into the personal DSH home` | 加上 `--home .dsh-home-quickstart` |
| 几分钟后仍没有 `dsh web:` 这一行 | 端口 3280 被其他程序占用：换一个 `--port`，`--public-url` 里用同一个端口 |
| 机器人只回复绑定说明 | 账号还没绑定，或绑定码已过期（10 分钟）：重新签发（第 8 步） |
| 收不到通知 | `TABLE_BRIDGE_SERVICE_TOKEN` 必须是**当前正在运行**的演示的 token（每次运行都会变）：用它重启 DSH。然后查看 `.dsh-home-quickstart/storages/bridge_events.json` 里的 `cursor` |
| AI 不回答 | 没有模型密钥（第 5 步），或密钥对应的 provider 不是当前选择的模型（Settings → Models） |

## 下一步

- 用你自己的表代替演示：[packages/table-bridge/README.zh-CN.md](../packages/table-bridge/README.zh-CN.md) 的"用在你自己的表上"。
- 接入你自己的业务系统：[GUIDELINE.zh-CN.md](GUIDELINE.zh-CN.md) 的 b 节，以及制作自己产品 profile 的 [profile/README.md](../profile/README.md)。
- 让编码 agent 来完成接入：[docs/skill/biz-assistant-integration](skill/biz-assistant-integration/SKILL.md)。
