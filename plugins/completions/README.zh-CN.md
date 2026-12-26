# @dsh-bridge/plugin-completions (DSH plugin `bridge-completions`)

[English](README.md) · [日本語](README.ja.md) · **简体中文**

一个用于 **Shell 补全** 的 DSH 插件。无需安装 `dsh` CLI：`dsh` 可执行文件会为任何 Shell 提供补全脚本和动态候选项。

## `dsh completions`

```text
dsh completions <bash|zsh|fish|powershell>  # 输出补全脚本
```

```bash
# bash：加入 ~/.bashrc
eval "$(dsh completions bash)"
```

```zsh
# zsh：加入 ~/.zshrc
eval "$(dsh completions zsh)"
```

```fish
# fish：加入 ~/.config/fish/config.fish
dsh completions fish | source
```

```powershell
# PowerShell：加入 $PROFILE
dsh completions powershell | Out-String | Invoke-Expression
```

补全内容包括命令、标志、插件名称、配置文件名称、会话 ID、MCP 服务器名称和技能名称。

- **不卡顿**：每次触发补全时启动 `dsh` 可执行文件会很慢，因此候选项来自缓存。缓存会在安装插件、创建配置文件和创建会话时刷新。
- **安全**：补全不会执行任何命令。插件代码不会被加载，候选项只是缓存的名称。
