# Support FAQ and troubleshooting

This guide collects common questions and first checks for Biz AI. It complements the README and the support guidance in this repository.

## Getting support

Before opening an issue, search existing issues and check the README for setup steps. When you report a problem, include the plugin or package name, the channel involved, your database type, the exact error text, and the steps that reproduce it. Remove tokens, passwords, private messages, and customer data from logs and screenshots.

For security concerns, follow SECURITY.md instead of posting details in a public issue.

## FAQ

### Which systems can Biz AI connect to?

Biz AI is built around DeepSeek Harness plugins and can work with business data in SQLite or PostgreSQL. Notifications and approvals can be routed through supported chat channels such as Slack, LINE, Feishu, and Teams, subject to the plugins you install and configure.

### Why did only one person receive a notification?

That is expected when routing rules and permissions limit the audience. Check the recipient rule, the employee permission mapping, and whether the record changed in a way that matches the trigger.

### Can an employee see data outside their permissions?

Answers should respect each employee permission set. If a reply appears to include data the person should not see, stop using that configuration, preserve a redacted example, and report it promptly.

### Do I need a full business system to try it?

No. The project also supports working from a plain SQLite or PostgreSQL table, which is useful for a small trial before connecting a larger system.

## Troubleshooting

### No notification is sent

1. Confirm the plugin is installed and enabled.
2. Check that the source record changed and matches the trigger condition.
3. Verify the recipient mapping and channel credentials.
4. Look for errors in the harness or plugin logs.

### A message goes to the wrong person

Review identity mapping between the business system and the chat channel. Also check approval rules and permission groups, then test with a harmless sample record.

### The database connection fails

Confirm the database type, host, port, database name, and credentials. Check network access and whether the database user can read the required tables. Never paste real credentials into an issue.

### Approvals do not complete

Check that the approver is correctly identified, the approval action is still pending, and the channel integration can receive the response. Include timestamps and a redacted approval identifier when reporting the problem.
