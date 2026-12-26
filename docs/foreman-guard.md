# Foreman Guard

![Foreman Guard: working rules that hold by themselves](../plugins/foreman-guard/images/banner.svg)

You agreed that every change starts with an issue, and that nothing reaches users without your yes. Foreman Guard makes that hold.

```
/plugin marketplace add DataCrusade1999/datacrusade-plugins
/plugin install foreman-guard@datacrusade-plugins
```

It needs Claude Code 2.1.295 or later, Node.js 20 or later, and the [GitHub CLI](https://cli.github.com), signed in.

> [!NOTE]
> **No Node.js?** Repos without rules aren't affected. In a repo with rules, the plugin then blocks whatever could be a merge, a release or a push, and tells you what to install or how to turn it off. On Windows, this part needs Git Bash, which comes with Git for Windows.

Then open your repo in Claude Code and say:

> Enforce our workflow: every pull request needs an issue, and nothing goes into main without my yes.

Claude shows you the rules, and sets them up once you agree. Until a repo has a rules file, nothing is checked or stopped there.

## What stops what

| Layer | Stops | Can't |
|---|---|---|
| **Branch rules** on GitHub | Everyone, in every tool | Know whether you said yes. Private repos need a paid GitHub plan |
| **A check** on every pull request | One without an issue, into the wrong branch, or with an issue that isn't filed properly | Stop someone who may change the branch rules or the workflow |
| **A stop** in Claude Code | Claude, before a merge into a release branch that you didn't ask for | See a click in a browser, what a script does, or which branch a variable names |

A pull request that `promotions` allows, such as `dev` into `main`, needs no issue of its own. Neither does one the other way, which brings an urgent fix back to `dev`.

> [!IMPORTANT]
> The stop in Claude Code guards against mistakes. It isn't a lock, and it works only in sessions started in your repo with the plugin on. A command goes through if the plugin can't start or its check takes more than a minute. The branch rules are what holds for everyone.

## Giving your yes

Type it as a message of its own. It counts for one release and for two hours, and anything else you type takes it back.

| This is a yes | This isn't |
|---|---|
| "make a release" | "can we make a release?" |
| "yes, release it" | "make a release when the tests pass" |
| "ship the 1.2.0 release" | "merge it" |

Your yes opens one door: `gh pr merge <number>` for the pull request into a release branch. `gh release create` and pushing a tag stay blocked. Let a workflow do that after the merge, or do it yourself.

A push that names no branch, such as a plain `git push`, is stopped when it could reach a release branch: when that branch is checked out or is the one yours pushes to, when the same command changes the branch, the folder or these settings, or when git is set to push several branches (`push.default` is `matching`, or a remote has its own `push` or `mirror` setting). Name the branch to settle it, as in `git push origin feat/12-search`. If git's settings send even that to a release branch, Claude is told to say where it goes: `git push origin feat/12-search:feat/12-search`.

## The rules file

`.github/foreman.json` holds all of it, so you can read and change it:

```json
{
  "collect": "dev",
  "promotions": { "main": "dev" },
  "release": ["main"],
  "stacked": true,
  "issue": "except-docs",
  "docs": ["**/*.md"],
  "branch": "^[a-z]+/(?<issue>\\d+)-[a-z0-9-]+$",
  "issueNeeds": { "tldr": true, "labels": ["^p\\d$", "^size: "], "milestone": true, "board": true }
}
```

| Key | Meaning |
|---|---|
| `collect` | The branch that pull requests go into |
| `promotions` | Which branch may take which: the target, then the source |
| `release` | The branches whose merge reaches users. If the list is empty, the stop in Claude Code is off, also for `gh release create` and tags |
| `names` | Optional. Names you may use when you ask, as in "release my-app" |
| `stacked` | Whether a pull request may go into the branch of another open one |
| `issue` | Which changes need an issue: `always`, `except-docs` or `never` |
| `docs` | The files that count as documents for `except-docs` |
| `branch` | The naming rule for branches. With a group called `issue`, as above, that number must be one that the pull request closes. Leave it out for no rule |
| `issueNeeds` | What an issue must have: a summary at the top (`tldr`), labels, a milestone, a place on the board. The summary is a line that starts with `> **TL;DR:**`, or the first field of an issue form if its label is `TL;DR`. The check on GitHub can't see the board, so only Claude Code points that out. An issue with the label `epic` needs none of the labels |

This hub [uses it too](https://github.com/DataCrusade1999/datacrusade-plugins/blob/main/.github/foreman.json).
