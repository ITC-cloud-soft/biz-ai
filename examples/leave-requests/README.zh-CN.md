# leave-requests — 接入 AI 员工的最小业务系统

[English](README.md) · [日本語](README.ja.md) · **简体中文**

一个业务系统接入 AI 员工，最少需要写多少代码？这个示例只用到**一个源文件（`src/app.mjs`，约 300 行）和一份清单**。
它基于 [`@dsh-bridge/server-kit`](../../packages/server-kit)，使用工具包的内存存储，**不需要数据库**，
已通过 Bridge v1 一致性测试，**52 / 52 项检查通过，跳过 0 项，已知缺口 0 个**。

| | |
|---|---|
| 业务场景 | 员工提交请假申请，经理在网页上或通过自己聊天窗口中的审批卡处理申请 |
| 角色 | `admin`、`manager`、`staff`（普通员工只能看到自己的申请） |
| 业务事件 | `leave.unanswered` — 申请待处理满 2 天时通知申请人和各位经理，每份申请只通知一次 |
| 审批对象 | `leave_request`（由经理或管理员审批，申请人本人不能审批。任一人作出决定后，所有相关审批卡都会关闭） |
| AI 提案 | `leave_new_dates`（所有角色可用，普通员工只能处理自己的申请）、`leave_cancel`（仅限经理），由人决定接受或拒绝 |
| 报表 | `daily_leave`（包含 `pending` 和 `approved_upcoming` 两部分，普通员工只能看到自己的 `pending`） |
| 存储 | 使用内存，无需安装，**重启后数据全部丢失** |
| 数据 | 仅使用虚构数据 |

## 运行示例

```sh
pnpm install                                               # at the framework root
pnpm --filter @dsh-bridge/example-leave-requests start     # http://127.0.0.1:19750
pnpm --filter @dsh-bridge/example-leave-requests test      # the business rules + the conformance suite (52 / 52)
```

示例启动时会创建四名虚构员工（`admin`、`manager`、`staff1`、`staff2`，密码默认为 `leave-dev`，
也可以通过 `LEAVE_SEED_PASSWORD` 设置），以及一份已等待 3 天的申请。可以用 curl 试一试。

```sh
curl -c jar -H 'content-type: application/json' -d '{"loginId":"manager","password":"leave-dev"}' http://127.0.0.1:19750/api/auth/login
curl -b jar -H 'content-type: application/json' -d '{}' http://127.0.0.1:19750/api/admin/unanswered-scan     # emits leave.unanswered
curl -H 'x-service-token: leave-dev-service-token-000000000000' 'http://127.0.0.1:19750/bridge/v1/events?after=0'
```

## 以此为起点搭建自己的系统

这个目录可以脱离仓库独立运行，所需的包从 npm 安装。

```sh
cp -r examples/leave-requests ../my-system && cd ../my-system
npm pkg set dependencies.@dsh-bridge/protocol=^0.1.1 dependencies.@dsh-bridge/server-kit=^0.1.1
npm install
npm test            # 52 / 52 conformance + the business rules
npm start           # http://127.0.0.1:19750
```

2026-11-14，项目在工作区外复制了该目录，安装打包后的依赖并完成验证。57 项测试通过，一致性检查通过 52 / 52 项，
`npm run validate` 和 `npm start` 均可正常运行。

接下来，在 `bridge.manifest.yaml` 中修改系统名称，在 `src/app.mjs` 中替换业务逻辑，并确保 `npm test` 一直通过。
如果某个钩子违反了 Bridge 规则，一致性测试会指出问题。

这个示例只包含**业务平面**。要让 AI 员工工作，还需要 AI 平面，包括装有框架插件的 DeepSeek Harness 主目录（DSH home）、
模型密钥和聊天机器人。要看 AI 员工如何与人讨论请假事项，可以参考 `pnpm demo` 为 `examples/equipment-inspection`
接入 DSH home 的做法（见 `packages/testing/e2e/run.mjs`），也可以按集成技能（`docs/skill`）的指引操作。

| 环境变量 | 默认值 | 说明 |
|---|---|---|
| `LEAVE_PORT` / `LEAVE_HOST` | `19750` / `127.0.0.1` | |
| `LEAVE_SERVICE_TOKEN` / `LEAVE_BFF_SECRET` | 开发用默认值 | 分别对应 DSH 的 `x-service-token` 和 BFF 的 `x-bff-secret`。当 `NODE_ENV=production` 时必须设置 |
| `LEAVE_SEED_PASSWORD` | `leave-dev` | 虚构员工的密码 |

## `src/app.mjs` 里有什么

Bridge v1 所需的访问控制、聊天绑定与绑定码、委托、事件发件箱与 `/events`、通知接收人解析、审批卡与回复码、
提案、报表和清单端点，都由 `createBridgeApp` 提供。这个文件只保留与业务相关的四部分。

1. **数据与登录**。用普通的 Map 存储数据，处理密码哈希和会话。工具包不会接触密码。
2. **钩子**。`employees` 提供员工信息、角色和账号启用状态，`authenticate` / `isSessionLive` 处理员工自己的会话。
   `recipientsFor` 决定谁收到 `leave.unanswered` 通知，通知仅包含数字和日期。
   `approvals` 决定谁来审批、聊天卡片显示什么以及如何应用审批结果。
   `proposalKinds` 限定 AI 能针对哪些角色提出哪些建议。另外还有 `reports.compute` 和 `piiScan`（姓名只保存在员工名册中）。
3. **Web API**。AI 的读取工具是受 `kit.readToolPolicy` 约束的业务端点，允许的操作取清单白名单与员工角色权限的交集。
   所有写操作都只能由人执行，使用委托身份写入会收到 `403 delegation_not_permitted`。
4. **同一事务中完成业务变更并记录事件**。使用 `kit.tx` 和 `kit.emitEvent`（事件发件箱）。

## 从示例到实际系统

保留清单和钩子，把 Map 换成自己的数据表，把内存存储换成 `createPostgresStore` 或 `createMysqlStore`（也支持 TiDB），
用调度器定期运行 `unanswered-scan`，再用 `@dsh-bridge/web-kit` 添加网页界面。
`examples/equipment-inspection` 采用同样的结构，基于 PostgreSQL，还提供了手册、网页和端到端演示。
