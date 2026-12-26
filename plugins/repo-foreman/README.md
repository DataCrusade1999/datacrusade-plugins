![Repo Foreman: runs your GitHub project, from loose plan to merged pull request](images/banner.svg)

# Repo Foreman

Tell Claude what you want to get done. Repo Foreman turns it into clear GitHub issues in the right order, tells you what to do next, and keeps the board honest until the work is merged.

[![Checks](https://github.com/DataCrusade1999/datacrusade-plugins/actions/workflows/plugins.yml/badge.svg)](https://github.com/DataCrusade1999/datacrusade-plugins/actions/workflows/plugins.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-0078bf)](LICENSE)

## Get it

Follow [the three lines on the hub's front page](https://github.com/DataCrusade1999/datacrusade-plugins#get-started).

It works on macOS, Linux and Windows, through the [GitHub CLI](https://cli.github.com), version 2.97 or later, which has to be signed in to your account. Project boards need one more permission, `project`; Claude tells you when it is missing.

## Use it

Just ask. Claude picks the skill up by itself:

| Say this | And you get |
|---|---|
| **"Turn notes/plan.md into GitHub issues"** | A plan to approve: what becomes an issue, what blocks what, and what was dropped because it's already done |
| **"File a bug: export crashes on big files"** | A bug report with steps to reproduce, after a search for duplicates |
| **"What should I work on next?"** | One recommendation with the reason, and the two after it |
| **"Is the board up to date?"** | A list of what has drifted, with a fix for each |
| **"Sort out the review comments on PR 31"** | Each comment checked, then fixed, filed for later or declined with evidence |
| **"Set up labels, milestones and a board for this repo"** | A proposal first, then the set-up |
| **"Is dev ready to go to main?"** | What the release would ship, and what is still open. It waits for your yes |
| **"Agree on working rules for this repo"** | A short interview: how work reaches your users, what needs an issue, who approves a release, and what happens to merged branches. The answers go into the repo |
| **"Set this repo up. Who should be able to do what?"** | An interview: who it is for, how its history looks, how work flows, and which parts you want. Then a table of settings to approve |
| **"Add a security policy"** | A `SECURITY.md` that names your project's real parts, with private reports switched on once you agree |
| **"Do we need a contributing guide?"** | A question first: who may contribute? Then a `CONTRIBUTING.md` that fits the answer, or the advice to skip it |

To call it by name, type `/repo-foreman:repo-foreman` and add your request:

```
/repo-foreman:repo-foreman break the sharing feature into an epic
```

## It asks, and tells you what it would do

You don't have to know the answer. When something is yours to choose, you get a few options, what each means for you, and the one it recommends:

> **When you look back in a year, what do you want to see in the history?**
>
> 1. **One line per change (Recommended)**<br>Each pull request becomes one commit. Easy to read and to take back. The small steps inside are gone. I suggest it because your branches hold many small fix-up commits.
> 2. **Every step, grouped**<br>All commits stay as they were, and you see which ones belonged together. Busier to read.
> 3. **Every step, one line**<br>All commits in one straight line. Each has to work by itself.

It skips what your repo already answers, and a recommendation is never applied without your answer.

## See what comes out

<details open>
<summary><b>A plan, before anything is created</b></summary>

> **You:** turn notes/next-version.md into tickets under one epic

| Issue | Labels | Blocked by |
|---|---|---|
| Set a due date when lending a book | `p1` `size: s` | |
| List every overdue loan | `p1` `size: s` | Due date |
| Choose the online source for book details | `needs decision` | |
| Add a book by its ISBN | `p2` `size: m` | Online source |

**Dropped:** CSV export (already done in #12) and user accounts (your decisions file says no accounts).

Shall I create these?

</details>

<details>
<summary><b>A bug report</b></summary>

> **TL;DR:** The date filter shows no results for users west of UTC. It compares local dates with UTC dates.
>
> **Steps to reproduce**
> 1. Set the system time zone to America/Los_Angeles
> 2. Open Reports and choose "Today"
>
> **Expected:** today's 14 orders. **Actual:** an empty table.
>
> **Acceptance criteria**
> - [ ] "Today" shows the same orders in UTC-8, UTC and UTC+9
> - [ ] A test covers all three

</details>

<details>
<summary><b>What to do next</b></summary>

> **You:** what's next?

**Finish PR #31 first.** Its checks pass, but returning a book overwrites the dates of its earlier loans.

**Then #19,** lending a book twice. It is the only high-priority bug, and nothing blocks it any more.

**Waiting for you:** #16, which list format to use. It holds up #17 and #18. I'd choose a table, with JSON behind a flag.

</details>

## How it works

A plan becomes issues, grouped in an epic. What is blocked waits until the decision or the work before it is done. The rest gets a branch and a pull request, its review comments are sorted, and it is merged. Then the issue, the epic, the docs and the board are brought up to date.

```mermaid
flowchart LR
  accTitle: From a plan to a merged change
  accDescr: The steps of the paragraph above, as a flow chart.
  A[Plan or idea] --> B[Issues in an epic]
  B --> C{Blocked?}
  C -- yes --> D[Decide or finish that first]
  D --> C
  C -- no --> E[Branch and pull request]
  E --> F[Review comments sorted]
  F --> G[Merged, issue closed]
  G --> H[Epic, docs and board updated]
```

- **Every issue starts with a TL;DR,** so you can read a backlog in a minute.
- **Each kind of issue gets its own format.** Bugs have steps to reproduce, features start from the problem, and decisions list the options.
- **Your repo's rules win.** It reads the instructions your repo has for Claude, `CONTRIBUTING.md`, your labels and your templates first, and follows them over its own defaults.

## What it runs and sends

- It runs `gh` and `git` commands on your computer, with your own GitHub sign-in. They read and change the repo you are working in: issues, labels, milestones, boards, branches and pull requests, and files such as templates, `SECURITY.md` and `CONTRIBUTING.md`.
- It changes repo settings only after showing you each one, and only with your yes: whether issues are on, who may open pull requests, how they are merged, whether merged branches are deleted, branch rules, what runs in GitHub Actions, and private vulnerability reports. It archives a repo only if you say the project is finished.
- The text of issues, pull requests and comments goes to GitHub. In a public repo, everyone can read it.
- It asks before it creates a batch of issues or changes your repo's set-up. It merges only if you or your repo's rules allow it.
- When you set up a repo or agree on working rules, it asks what should happen to merged branches. If you want them gone, it also deletes the copy on your computer, with its work folder, after checking that all of it was merged. Without an answer, it deletes none.
- It has no server, no tracking and no background process. The plugin is text files that Claude reads.

More in the [privacy policy](PRIVACY.md).

## Questions and problems

Open an [issue](https://github.com/DataCrusade1999/datacrusade-plugins/issues). For a security problem, use a [private report](https://github.com/DataCrusade1999/datacrusade-plugins/security/advisories/new).

© 2026 [Ashutosh Pandey](https://github.com/DataCrusade1999) · [MIT license](LICENSE)
