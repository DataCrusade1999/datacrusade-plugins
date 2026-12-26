![Foreman Guard: working rules that hold by themselves](images/banner.svg)

# Foreman Guard

You agreed that every change starts with an issue, and that nothing reaches users without your yes. Foreman Guard makes that hold. GitHub refuses the pull request that breaks a rule, and Claude is stopped before it releases something you didn't ask for.

It works on its own, and is made to go with [Repo Foreman](https://github.com/DataCrusade1999/datacrusade-plugins/tree/main/plugins/repo-foreman).

[![Checks](https://github.com/DataCrusade1999/datacrusade-plugins/actions/workflows/plugins.yml/badge.svg)](https://github.com/DataCrusade1999/datacrusade-plugins/actions/workflows/plugins.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-0078bf)](LICENSE)

## Get it

```
/plugin marketplace add DataCrusade1999/datacrusade-plugins
/plugin install foreman-guard@datacrusade-plugins
```

It works on macOS, Linux and Windows. You also need Claude Code 2.1.295 or later, Node.js 20 or later, and the [GitHub CLI](https://cli.github.com), signed in.

**Without Node.js,** the plugin can't check anything. In a repo without rules, it stops nothing then either. In a repo with rules, it blocks whatever could be a merge, a release or a push, and tells you what to install or how to turn it off. On Windows, this part needs Git Bash, which comes with Git for Windows.

Then open your repo in Claude Code and say:

> **Enforce our workflow: every pull request needs an issue, and nothing goes into main without my yes.**

Claude shows you the rules first, and sets them up once you agree. **Until a repo has a rules file, nothing is checked or stopped there.**

## Three layers, strongest first

| | Layer | Stops | Can't |
|---|---|---|---|
| 1 | **Branch rules** on GitHub | Everyone, in every tool | Know whether you said yes. Private repos need a paid GitHub plan |
| 2 | **A check** on every pull request | One without an issue, into the wrong branch, or with an issue that misses its labels or milestone | Stop someone who may change the branch rules or the workflow |
| 3 | **A stop** in Claude Code | Claude, before a merge into a release branch that you didn't ask for, or a push straight to one | See a click in a browser, what a script does, or which branch a variable names |

The third layer guards against mistakes. It isn't a lock. It only works in sessions started in your repo with the plugin on, and a command goes through if the plugin can't start or its check takes more than a minute.

## How you give your yes

Type it as a message of its own: **"make a release"**, "yes, release it" or "ship the 1.2.0 release". It counts for one release and for two hours. Anything else you type takes it back.

Your yes opens one door: `gh pr merge <number>` for the pull request into a release branch. Claude can't make a release any other way in such a repo, not with `gh release create` and not by pushing a tag. Let a workflow do that after the merge, or do it yourself. If merges aren't releases in your repo, leave the `release` list empty, and this layer stops nothing.

A push that names no branch, such as a plain `git push`, is stopped when it could reach a release branch: when that branch is checked out or is the one yours pushes to, when the same command changes the branch, the folder or these settings, or when git is set to push several branches (`push.default` is `matching`, or a remote has its own `push` or `mirror` setting). Name the branch to settle it, as in `git push origin feat/12-search`. If git's settings send even that to a release branch, Claude is told to say where it goes: `git push origin feat/12-search:feat/12-search`.

## One file holds the rules

`.github/foreman.json`:

```json
{
  "collect": "dev",
  "promotions": { "main": "dev" },
  "release": ["main"],
  "issue": "except-docs",
  "docs": ["**/*.md"],
  "issueNeeds": { "tldr": true, "labels": ["^p\\d$"], "milestone": true }
}
```

In words: work goes into `dev`, only `dev` goes into `main`, and a merge into `main` is a release. Every change needs an issue, except to documents. A pull request from `dev` into `main`, or back, needs no issue of its own. An issue needs a priority, a milestone and a summary at the top: a line that starts with `> **TL;DR:**`, or an issue form's `TL;DR` field. An issue with the label `epic` needs no other label. The [guide for Claude](skills/foreman-guard/SKILL.md) explains every key.

## What it runs and sends

- **In every Claude Code session,** hooks start a small Node script: when you send a message, and before and after a command or a merge runs. In a repo without a rules file, the script ends right there. A second script, for computers without Node.js, runs before each command.
- **In a repo with rules,** it reads your message only to see whether it asks for a release, and the command to see whether it would make one. It keeps neither. Before a push, it also reads from git which branch is checked out, where the remotes are and how pushes are set up. If the checked-out branch has no rules file, it uses the one from the default branch, `dev` or `develop`, as last fetched. The one thing it writes is a small folder in your computer's temp folder that stands for your yes, with the id of the command that used it.
- It uses the GitHub CLI with your own sign-in to look up where a pull request goes, and what a new issue or pull request misses.
- **On GitHub,** the check reads the pull request, its issue and the rules, with the read-only token of the run.
- Set-up adds two files to your repo and, with your yes, changes its branch rules.
- It has no server and no tracking.

More in the [privacy policy](PRIVACY.md).

## Turn it off

Turn the plugin off in `/plugin`. To take it out of a repo, delete `.github/foreman.json` and the workflow, and remove `working rules` from the required checks.

## Questions and problems

Open an [issue](https://github.com/DataCrusade1999/datacrusade-plugins/issues). For a security problem, use a [private report](https://github.com/DataCrusade1999/datacrusade-plugins/security/advisories/new).

© 2026 [Ashutosh Pandey](https://github.com/DataCrusade1999) · [MIT license](LICENSE)
