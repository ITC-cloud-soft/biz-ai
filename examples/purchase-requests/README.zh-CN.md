# purchase-requests — 业务系统主动提醒审批人

[English](README.md) · **简体中文**

![采购申请已等待 3 天，只有指定审批人在聊天中收到提醒并一键批准。申请人凭自己的权限查到进度，另一名员工则无权查看。](../../docs/images/speaks-first-zh.gif)

（日本語：[`speaks-first-ja.gif`](../../docs/images/speaks-first-ja.gif) · 中文：[`speaks-first-zh.gif`](../../docs/images/speaks-first-zh.gif) · 한국어：[`speaks-first-ko.gif`](../../docs/images/speaks-first-ko.gif) · MP4：`docs/images/speaks-first-<lang>.mp4`）

不用打开看板，也能知道哪份申请迟迟没有处理。采购申请待审批满 3 天时，**业务系统会主动在聊天中提醒指定的审批人**，
只有这位审批人会收到带有**[批准] [驳回]** 按钮的消息。审批人点一下，业务系统就会记录决定并通知申请人。
有人问“我的申请到哪一步了？”时，AI 会**按提问者本人的权限**回答。申请人能看到自己的申请，其他普通员工则会被告知无法查看。

和 [`leave-requests`](../leave-requests) 一样，这个示例只用到**一个源文件（`src/app.mjs`）和一份清单**。
它基于 [`@dsh-bridge/server-kit`](../../packages/server-kit)，使用工具包的内存存储，**无需数据库**，
已通过 Bridge v1 一致性测试，**52 / 52 项检查通过，跳过 0 项，已知缺口 0 个**。

| | |
|---|---|
| 业务场景 | 员工提交采购申请（物品、数量、金额，单位为日元），审批人在网页上或通过自己聊天窗口里的审批卡作出决定 |
| 角色 | `admin`、`manager`（显示为“审批人”）、`staff`（普通员工只能查看自己的申请） |
| 谁能审批 | 为申请人指定的审批人（未指定时，所有经理均可审批）或管理员。**申请人本人始终无权审批**。网页和审批卡使用同一规则，已有测试覆盖 |
| 业务事件 | `purchase.unanswered` — 申请待处理满 3 天时，仅通知指定的审批人，每份申请只通知一次。同一事务还会在聊天中发起审批（`approval.requested`）。`purchase.decided` — 只通知申请人，使用 `purchase.approved` 或 `purchase.rejected` 模板 |
| 审批对象 | `purchase_request`，可批准或驳回。任一人作出决定后，所有相关审批卡都会关闭 |
| AI 查询工具 | `purchase_list_requests`、`purchase_get_request`（按编号查询单份申请，普通员工查询他人的申请时返回*未找到*）、`purchase_list_unanswered`（供审批人使用） |
| AI 提案 | `purchase_quantity`（所有角色可用，普通员工只能处理自己的申请）、`purchase_cancel`（仅限审批人），由人决定接受或拒绝 |
| 智能体备注 | `agent_note` 提案是外部智能体在申请上留下的备注（DeepSeek 的 dsh-superagent 通过 [plugins/superagent-source](../../plugins/superagent-source/README.md) 提交）。审批人可将其标为已读或忽略，备注不会改变申请。每个 `messageId` 只能提交一次，重复提交返回 409 |
| 语言 | 每个实例使用一种语言。`locale` 可取 `en` / `ja` / `zh` / `ko`（`src/messages.mjs`），决定对外提供的清单（`system.locale` 对应 en-US / ja-JP / zh-CN / ko-KR）、卡片文案和回复。框架按清单语言补上消息标签（如 `[For your approval]` / 【承認のお願い】 / 【请审批】 / `[승인 요청]`）、问候语、回复码提示和签名，无需另写模板模块或翻译 |
| 存储 | 使用内存，无需安装，**重启后数据全部丢失** |
| 数据 | 仅使用虚构数据 |

## 运行示例

```sh
pnpm install                                                  # at the framework root
pnpm --filter @dsh-bridge/example-purchase-requests start     # http://127.0.0.1:19760 (PURCHASE_LOCALE=ja|zh|ko for the other languages)
pnpm --filter @dsh-bridge/example-purchase-requests test      # the business rules, the four languages, the conformance suite (52 / 52)
```

启动时会创建五名虚构员工（`admin`、`approver1`、`approver2`、`staff1` → approver1、`staff2` → approver2，
箭头指向各自的审批人）。密码默认为 `purchase-dev`，也可以通过 `PURCHASE_SEED_PASSWORD` 设置。
示例还会创建一份由 `staff1` 提交、已等待 3 天的采购申请。

```sh
curl -c jar -H 'content-type: application/json' -d '{"loginId":"approver1","password":"purchase-dev"}' http://127.0.0.1:19760/api/auth/login
curl -b jar -H 'content-type: application/json' -d '{}' http://127.0.0.1:19760/api/admin/unanswered-scan   # purchase.unanswered + approval.requested
curl -H 'x-service-token: purchase-dev-service-token-000000000' 'http://127.0.0.1:19760/bridge/v1/events?after=0'
```

## 演示：在真实框架中走完三个环节

`demo/run.mjs` 在**真实的 DeepSeek Harness** 上运行这个系统，加载框架配置（将 `profile/template` 制作为产品配置）
和框架插件。它使用 [`@dsh-bridge/testing`](../../packages/testing) 提供的脚本模型和模拟 LINE，与 `pnpm demo`
共用同一套测试环境。演示中的交互实际经过接口，用户消息通过 LINE webhook 送达，DSH 通过模拟 LINE API 回复。
每一步都会检查结果（PASS / FAIL）。

1. 申请已等待 3 天 → `scanUnanswered` → bridge-events → bridge-notify 和 bridge-approvals →
   指定审批人收到通知和审批卡。另一位审批人、申请人和另一名普通员工都不会收到消息。
2. 审批人点击批准（LINE postback）→ 业务 API 记录审批结果（已批准、审批人本人操作、渠道为 `im`）
   → 卡片更新 → `purchase.decided` → 申请人收到通知。
3. 申请人问“我的申请到哪一步了？” → AI 使用**申请人本人的委托权限**调用 `purchase_list_requests`。
   另一名普通员工询问同一份申请 → `purchase_get_request` 对该员工返回 404 → AI 告知对方无法查看。

```sh
node examples/purchase-requests/demo/run.mjs --lang all --reuse-home --update-view   # 4 runs (en, ja, zh, ko), about a minute each
node examples/purchase-requests/demo/build-view.mjs                   # demo-view/<lang>.html from demo-view/transcript.<lang>.json
PLAYWRIGHT_CORE=<an installed playwright-core> FFMPEG=<ffmpeg> node examples/purchase-requests/demo/record.mjs   # docs/images/speaks-first-*.gif / .mp4
```

`run.mjs` 需要 DSH CLI（通过 `DSH_BIN` 指定，或使用首次运行时安装到 `.dsh-cli/` 的固定版本）、
独立的主目录（`.dsh-home-purchase-demo`，绝不使用 `~/.dsh`）和空闲端口
（`PURCHASE_DEMO_PORTS`，默认为 `app=19761,dsh=3261,llm=3262,line=3263,gateway=3264`）。

每次运行都会按聊天顺序打印对话。加上 `--update-view` 后，还会将记录写入 `demo-view/transcript.<lang>.json`，
只保留参与者的操作和收到的消息，不含 ID、令牌、主机信息或回复码。`build-view.mjs` 将记录排成聊天页面，
把回放时长控制在约 15 秒。审批卡只保留标题、字段、首行和按钮。回放不做翻译，标签、问候语、按钮、签名和回答
均按发送时的原文显示（框架按实例的清单语言组装每条消息）。
`record.mjs` 使用 Playwright 逐帧渲染页面，再用 ffmpeg 编码，期间不会下载任何内容。

## `src/app.mjs` 中的实现

基本结构与 leave-requests 相同，包括数据和登录、钩子、Web API，以及在同一事务中完成的业务变更和事件发布。采购示例还包括以下逻辑。

- **`approversOf` / `mayDecide`** 根据管理员为申请人设置的 `approverId` 确定审批人。未指定时，所有经理均可审批。
  管理员也能审批，但任何人都不能审批自己的申请。审批卡（`hooks.approvals.approvers` / `mayDecide`）
  和网页（`POST /api/approvals/:id/decision`）使用相同的规则。
- **`scanUnanswered`** 触发业务系统的主动提醒，在同一事务中发出 `purchase.unanswered` 和 `approval.requested`，
  每份申请只触发一次。实际系统可通过定时任务调用它。
- **`recipientsFor`** 将 `purchase.unanswered` 发给指定的审批人，将 `purchase.decided` 按批准或驳回模板发给申请人。
  参数只包含数字（`requestNumber`、`daysWaiting`），不包含姓名。
- **`GET /api/purchase-requests/:requestNo`** 允许普通员工读取自己的申请。查询他人的申请时返回 `404`，
  不透露该申请是否存在。演示中 AI 也是这样回答另一名普通员工的。

要在此基础上搭建自己的业务系统，请按 [leave-requests](../leave-requests#use-it-as-the-start-of-your-own-system)
的说明复制目录。`demo/` 依赖框架的测试环境，应留在本仓库中。
