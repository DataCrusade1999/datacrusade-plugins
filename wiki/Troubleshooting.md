![Troubleshooting: what you see, why, and what to do](https://raw.githubusercontent.com/wiki/DataCrusade1999/datacrusade-plugins/images/troubleshooting.svg)

## Installing

| You see | Why | Do |
|---|---|---|
| `Cannot add marketplace "datacrusade-plugins": its source doesn't match` | You have the stable or the preview channel already, and add the other | Remove it first: `/plugin marketplace remove datacrusade-plugins`. Then add the one you want |
| "already at the latest version", but something changed in the preview | A preview can change without a new number | Uninstall the plugin and install it again |
| The plugin is installed, but Claude doesn't use it | Claude picks a skill by what you ask for | Name what you want: "file a GitHub issue". Or call it: `/repo-foreman:repo-foreman` |

## 👷 Repo Foreman

| You see | Why | Do |
|---|---|---|
| `unknown flag: --parent` | An old GitHub CLI | Update it to 2.97 or later. `gh --version` shows yours |
| `your authentication token is missing required scopes [project]` | Boards need one more permission | Run `gh auth refresh -s project` |
| New issues don't show up on the board | GitHub leaves that off by default, and only its website can turn it on | Open the board, then its menu, **Workflows** and **Auto-add to project** |
| An issue stays open after its pull request was merged | GitHub closes it when the change reaches the default branch | Nothing. It closes with the release |
| Issue forms don't show on GitHub | They count only on the default branch | Merge them there |

## 🛡️ Foreman Guard

| You see | Why | Do |
|---|---|---|
| "Foreman Guard needs Node.js 20 or later" | The repo has rules, and nothing can check them. Only what could be a merge, a release or a push is blocked | Install Node.js and start Claude Code again, or turn the plugin off in `/plugin` |
| "hook failed" after each command, but nothing is blocked | Node.js is missing. The repo has no rules, or this is Windows without Git Bash, where nothing holds the rules in Claude Code | Install Node.js. Without rules, you can also ignore it |
| "This would release to users" | Nobody asked for a release in this session | Answer "make a release", as a message of its own |
| It still blocks after your yes | You typed something else since, or two hours went by | Say it again |
| "happens in one way only" | The command does more than one thing, or only mentions a merge | Let Claude run the merge by itself. If the command only mentions one, as in a pull request's description, let Claude put the text in a file and pass that |
| The check fails, and you fixed the issue | The check runs again only when the pull request changes | Run it again from the pull request's **Checks** tab |
| Every pull request waits for `working rules` | The check is required, but its workflow isn't on that branch | Add the workflow there, or take the check out of the branch rules |

## Still stuck?

Ask in [Q&A](https://github.com/DataCrusade1999/datacrusade-plugins/discussions/categories/q-a), with the plugin's version and the exact message.
