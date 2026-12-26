# @dsh-bridge/plugin-completions (DSH plugin `bridge-completions`)

[English](README.md) · **日本語** · [简体中文](README.zh-CN.md)

**シェル補完**のための DSH プラグインです。`dsh` CLI のインストールは不要です。`dsh` の実行ファイルが、どのシェルで使う場合でも、補完スクリプトと動的な候補を提供します。

## `dsh completions`

```text
dsh completions <bash|zsh|fish|powershell>  # 補完スクリプトを表示
```

```bash
# bash: ~/.bashrc に追記
eval "$(dsh completions bash)"
```

```zsh
# zsh: ~/.zshrc に追記
eval "$(dsh completions zsh)"
```

```fish
# fish: ~/.config/fish/config.fish に追記
dsh completions fish | source
```

```powershell
# PowerShell: $PROFILE に追記
dsh completions powershell | Out-String | Invoke-Expression
```

補完の対象は、コマンド、フラグ、プラグイン名、プロファイル名、セッション ID、MCP サーバー名、スキル名です。

- **遅延しない**ようにしています。補完をトリガーするたびに `dsh` の実行ファイルを起動すると遅くなるため、候補はキャッシュから提供されます。キャッシュは、プラグインがインストールされたとき、プロファイルが作成されたとき、セッションが作成されたときに更新されます。
- **安全**です。補完によってコマンドが実行されることはありません。プラグインのコードは読み込まれず、候補はキャッシュされた名前だけです。
