# Support FAQ and troubleshooting

This guide collects common questions and first checks for Biz AI. It complements the README and [SUPPORT.md](../SUPPORT.md).

## Getting support

Follow [SUPPORT.md](../SUPPORT.md) to choose the right place: GitHub Discussions for questions and setup help, the issue forms for bugs. Search existing issues first. When you report a problem, include the plugin or package name, your Biz AI and Node.js versions, the chat platform and database involved, the exact error text, and the steps that reproduce it. Remove tokens, passwords, private messages, and customer data from logs and screenshots.

For security concerns, follow [SECURITY.md](../SECURITY.md) instead of posting details in a public issue.

## FAQ

### Which systems can Biz AI connect to?

Any business system that implements Bridge v1: the system describes its roles, events and tools in a manifest, and DeepSeek Harness (DSH) plugins carry its events to people. If you only have a table, [`packages/table-bridge`](../packages/table-bridge) turns a SQLite, PostgreSQL or MySQL table, or a Feishu Bitable, into such a system with one configuration file. Messages reach people through the chat platforms DSH supports, such as Slack, Feishu / Lark, DingTalk, WeCom and LINE.

### Why did only one person receive a notification?

That is usually expected: an event goes to the people its role and routing allow, not to everyone. Check the roles and messages in the manifest, which person the event's IDs point to, whether that person's chat account is linked, and whether the record changed in a way that matches the trigger.

### Can an employee see data outside their permissions?

It should not happen: the AI reads business data only through the system's tools, which answer with what the asker may see. If a reply includes data the person should not see, stop using that configuration and report it privately as described in [SECURITY.md](../SECURITY.md), not in a public issue.

### Do I need a full business system to try it?

No. `pnpm demo:en` runs a complete example on your machine with a scripted model, a mock chat and fictional data (no API key, chat account or Docker). For a small trial on your own data, start from a single table with [`packages/table-bridge`](../packages/table-bridge).

## Troubleshooting

### First checks

1. Run `pnpm demo:en`. If it passes, Node.js, pnpm and the pinned DSH CLI work on this machine. The first run downloads DSH and takes a few minutes.
2. Validate your manifest: `node packages/protocol/bin/bridge-validate.mjs manifest <file> --strict`. Fix every reported error before you look further.

### No notification is sent

1. Confirm the plugin is installed and enabled in DSH.
2. Check that the source record changed and matches the trigger condition, and that the event and its payload keys are listed in the manifest.
3. Verify the recipient's linked chat account and the channel credentials.
4. Look for errors in the DSH and plugin logs.

### A message goes to the wrong person

Review how people in the business system are linked to their chat accounts. Also check the roles and delegation in the manifest, then test with a harmless sample record.

### The database connection fails

Confirm the database type, host, port, database name, and credentials in the configuration (for table-bridge, the `database` section). Check network access and whether the database user can read the required tables. Never paste real credentials into an issue.

### Approvals do not complete

Check that the approver is correctly identified, the approval is still pending, and the chat integration can receive the response. Include timestamps and a redacted approval identifier when reporting the problem.
