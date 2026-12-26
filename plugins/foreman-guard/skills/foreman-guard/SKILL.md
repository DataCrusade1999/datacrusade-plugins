---
name: foreman-guard
description: Set up or change the enforcement of a GitHub repo's working rules, with branch rules, a required check on pull requests and a stop on releases nobody asked for. Use it when the user wants rules that hold by themselves, such as "nobody merges into main without my yes", "every pull request needs an issue", "enforce our workflow", "protect main", or "stop Claude from releasing", and when Foreman Guard blocks something and the user wants to know why or change it.
---

# Foreman Guard

Rules that are only written down get forgotten. This sets up three layers in the user's repo, strongest first:

| Layer | Who it stops | What it can't do |
|---|---|---|
| **Branch rules** on GitHub | Everyone, in every tool | Know whether an issue is filed well, or whether the owner said yes. Private repos need a paid GitHub plan |
| **The check** on each pull request | Every pull request that breaks a rule, once the branch rules require the check | Stop someone who may change the branch rules or the workflow |
| **The stop on releases** in Claude Code | Claude, in a session started in this repo with this plugin on | See a click in a browser or inside a script. It guards against a mistake, not against intent |

Say plainly what each layer can't do. A user who thinks the last one is a lock will rely on it.

## 1. Agree on the rules

Read the repo's written rules, its branches and its recent pull requests first. Ask only for what they don't show, then show the file and wait for a yes. Save it as `.github/foreman.json`:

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
| `collect` | The branch that pull requests go into. In a repo with one branch, `main` |
| `promotions` | Which branch may take which: the target, then the source. `{}` in a repo with one branch |
| `release` | The branches whose merge reaches users. Claude needs the owner's word for each merge into them. `[]` if a merge isn't a release: then the stop in Claude Code is off, for `gh release create` and tags too, so say that to the user |
| `names` | Optional. Names that the owner may use when they ask, as in "release my-app" |
| `stacked` | Whether a pull request may go into the branch of another open one |
| `issue` | `always`, `except-docs` (not when it only changes files that match `docs`) or `never`. If only planned work gets an issue, that is `never`: the check can't tell what was planned. `branch` holds with `never` too, so don't make its number a must there. Dependabot, Renovate and a documents-only change under `except-docs` are free of both |
| `branch` | The naming rule. A group called `issue` must match the issue that the pull request closes. Leave it out for no rule |
| `issueNeeds` | What a filed issue has to have. `tldr` is a first line that starts with `> **TL;DR:**`, or an issue form whose first field has the label `TL;DR`. Leave out what the repo doesn't use. The check on GitHub skips `board`, which its token can't read. An issue with the label `epic` needs none of the labels |

With `"collect": "main"` and `"release": ["main"]`, every merge needs the owner's word. That is right for a repo where each merge goes live, and tiresome anywhere else.

## 2. Add the check

Save this as `.github/workflows/working-rules.yml`. Replace `<commit>` with the full SHA of the newest `foreman-guard--v*` tag of `DataCrusade1999/datacrusade-plugins`, so that the code can't change underneath the repo:

```yaml
name: Working rules
on:
  pull_request:
    types: [opened, edited, synchronize, reopened]
permissions:
  contents: read
  issues: read
  pull-requests: read
jobs:
  check:
    name: working rules
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: DataCrusade1999/datacrusade-plugins/plugins/foreman-guard@<commit>
```

If the repo only allows chosen actions, the user has to allow this one. Put the rules and the workflow in one pull request. The check reads the rules from the branch that a pull request goes into, so it starts with the next one.

A check doesn't run again when only the issue changes. After fixing an issue, rerun it: `gh run rerun <run-id>`.

## 3. Add the branch rules

Only after the check has run once on a pull request. A required check that never runs blocks every merge. Look at what is there, `gh api "repos/{owner}/{repo}/rulesets"`, and change that instead of adding a twin. Show the user the rules and wait for a yes, because they bind everyone:

```bash
gh api "repos/{owner}/{repo}/rulesets" --input rules.json
```

```json
{
  "name": "working-rules", "target": "branch", "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/heads/dev", "refs/heads/main"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": { "required_approving_review_count": 0, "dismiss_stale_reviews_on_push": false, "require_code_owner_review": false, "require_last_push_approval": false, "required_review_thread_resolution": true } },
    { "type": "required_status_checks", "parameters": { "strict_required_status_checks_policy": false, "required_status_checks": [{ "context": "working rules" }] } }
  ]
}
```

- Add the repo's own checks beside `working rules`, by the exact names that GitHub shows on a pull request.
- With one maintainer, keep the approving reviews at 0: nobody can approve their own pull request.
- Stacked pull requests go into other branches, which these rules don't cover. They are checked again when they move to `dev`.

## 4. Show that it holds

Open a pull request that breaks a rule, for example without an issue. Show the user the failed check, then close it. For the stop on releases, start a new Claude Code session in the repo and try to merge into the release branch before anyone asked for it.

## When something is blocked

Tell the user which rule it was and what would satisfy it. Don't work around it: not with another command, a script, the website or a change to the rules. If the rule itself is wrong for them, change `.github/foreman.json` with their yes, in a pull request of its own.
