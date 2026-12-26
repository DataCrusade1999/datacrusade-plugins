---
name: repo-foreman
description: Run a project on GitHub from plan to merged PR with issues, epics, sub-issues, blocked-by links, milestones, labels, a project board and a roadmap file. Use it whenever the user wants to file or rewrite a GitHub issue, turn a plan, idea list, spec or feedback into issues, break a feature into an epic, set up labels, milestones, issue templates, a security policy, a contributing guide or a board, decide what to work on next, check a backlog for drift, start a branch for an issue, open a PR that closes one, sort review comments into fix now, follow-up issue or decline, agree on working rules, choose who a project is open to and how pull requests are merged (squash, rebase, merge commits), protect its checks, stack pull requests, or see if dev is ready to go to main and what a release would ship. Trigger even if they only say "track this", "make tickets", "plan this out on GitHub" or "what's left for the milestone". Not for Jira, Linear or other trackers, and not for reviewing code or debugging CI.
---

# Repo foreman

The aim: anyone, including the owner in three months, can open the repo and see what is being done, why, in what order, and when it counts as finished.

- An **issue** is one piece of work with a testable end.
- An **epic** is an issue that groups the issues of one goal, as sub-issues. It says why the goal matters.
- A **milestone** with the same name gives the goal a progress bar and a filter.
- **Blocked-by links** set the order. **Labels** say how urgent, how big, which area, and whether it is waiting for someone.
- The **board** shows what is moving. The **roadmap file** explains how it all fits together.

Small projects don't need all of this. Issues with labels are enough until a goal takes about five issues; only then add an epic and a milestone.

## First, read the repo's own rules

The repo's conventions win over everything below. A second style beside the first is worse than either one. Before the first write in a repo, look at:

- The files with instructions for Claude and other assistants, `CONTRIBUTING.md`, and any roadmap or status file, for the branch model and recorded decisions
- `.github/ISSUE_TEMPLATE/` and the PR template
- `gh label list --limit 200`, `gh issue list --state all --limit 20`, `gh api "repos/{owner}/{repo}/milestones?state=all"`, `gh project list --owner <owner>`

Reuse the labels, title style and sections you find, and use the formats here only for what the repo leaves open. In a repo the user doesn't maintain, fill in its template as it stands and keep it short; don't bring in epics, labels or a TL;DR.

**Say what is missing, once.** In a repo the user runs, compare what you found with what the work needs: labels, templates, a security policy in a public repo (it can come from the owner's `.github` repo; `references/setup.md` section 5 shows how to tell), and from about five open issues on a milestone, a board and a roadmap. If something is missing, do the task first, then offer the rest in one message with a sentence on what each part would give them. If they say no, offer to note that in the file with the repo's working rules, so that no later session asks again. Without such a file, leave it at the no.

## Let the user choose, with a recommendation

When something is the user's to decide, interview them. Use the question dialog (`AskUserQuestion`) if you have it: a few questions at a time, each with two to four options, a description under every option that says what it means for them, and your recommendation first, marked "(Recommended)", with the reason. Without the dialog, write the same as a short list. Before you set up a repo or any part of it, agree on working rules, or choose anything else from a list of ways, read `references/interview.md`: it has the questions and the options.

Ask only what the repo doesn't already answer, and don't interview anyone for a small task. A recommendation is never an answer: without one, nothing changes.

## What to do without asking

Issues notify people and are hard to unsend, so match the step to what was asked:

- **One issue the user asked for:** file it, then give the link.
- **A batch, or anything that changes the repo's set-up** (labels, milestones, a board, templates): show the plan first as a short table with title, labels and what blocks it. Create it once the user agrees. Asking them to correct ten issues after the fact costs far more than one check before.
- **Merging, closing someone else's issue, deleting anything:** only when the user or the repo's written rules say so.

Issues in a public repo are public. Leave out passwords, keys, private names, customer data and internal links. Send a security hole to a private advisory (`/security/advisories/new`), not to an issue. Write `@name` only for a person you mean to notify.

## Writing an issue

Search first, `gh issue list --state all --search "<key words>"`. If one exists, update it instead of filing a twin.

Every issue opens with a TL;DR in plain words, because most readers of a backlog read one line. That goes for every kind: epics, bugs, decisions, follow-ups, and issues that use the repo's own template, where it goes above the first section. When you edit an older issue or bring it into an epic, add the line if it is missing, and update it whenever the scope changes.

```markdown
> **TL;DR:** Let people pause an export and pick it up later, so a dropped connection doesn't cost them an hour.
```

What follows depends on the kind of issue, because each kind has to answer a different question:

| Kind | Sections after the TL;DR | The question it answers |
|---|---|---|
| Bug | Steps to reproduce, Expected and actual, Where, Acceptance criteria | How do I see it myself? |
| Feature | Problem, Proposal, Not included, Alternatives, Acceptance criteria | Who needs it, and what will they be able to do? |
| Task | What, Why now, Acceptance criteria | What is left to do, and why not later? |
| Epic | Goal, Done when, Not included | What is different once all of it is finished? |
| Decision | Options, Recommendation, Decision | What has to be chosen, and what waits for it? |
| Review follow-up | A checklist with file and line | What did the review find? |

A bug always has **steps to reproduce**; without them nobody can confirm the bug or the fix. If you couldn't reproduce it, keep the section, say so, and give what was seen, when and where.

Read `references/issue-formats.md` for the full format and an example of the kind you are writing. If the repo has its own template for that kind, use its sections, with the TL;DR on top, and for a bug add steps to reproduce if the template leaves them out.

- **Title:** a bug is named by its symptom ("Export fails above 2 GB"), other work by its result. Use Conventional Commit titles (`feat(api): ...`) only if the repo does.
- **Acceptance criteria** are things a person or a test can check. "Works well" isn't one; "every page passes the contrast check" is. Include the docs that the change makes out of date.
- **Don't guess.** Check a claim in the code before writing it down. If the cause is unknown, say "cause unknown" and list what was seen. An unanswered question goes under `## Questions`, with the `needs decision` label.
- **Size** it s (about a day), m (a few days) or l (a week or more). An l is usually an epic or several issues.

Write the body to a temporary file and pass `--body-file`; a quoted `--body` lets the shell run backticks.

```bash
gh issue create --title "..." --body-file body.md --label "bug,p1,size: s" --milestone "Exports" \
  --parent 40 --blocked-by 41,42 --project "Roadmap"
gh issue edit 40 --add-sub-issue 14        # bring an existing issue into an epic
gh issue edit 57 --add-blocked-by 41
```

`--parent`, `--blocked-by` and the board's `--field`/`--value` flags need gh 2.97 or later, and the board needs a sign-in with the `project` scope. If it is missing, `gh` says how to add it; the user does that. A label or milestone that doesn't exist makes the command fail, so create it first.

## Turning a plan into issues

1. **Check each item against the repo.** Drop what is already done. Drop what contradicts a recorded decision: the owner's decision beats an outside list, however sensible the list looks. Merge duplicates.
2. **Cut into issues** that one PR can close and that leave the project working when merged. The work sets the number: an epic may hold three issues or thirty, so don't pad, squeeze or stop at a round figure. If one epic covers several goals, split it by goal. Prefer thin slices a user could notice over layers ("all the database work").
3. **Order them** by real dependency only: B is blocked by A if B can't start until A is merged. Links added for taste hide the work that could run in parallel. A design or an owner's choice that must come first is its own issue, blocking the rest.
4. **Show the plan**, with each issue's TL;DR, and the dropped items and why. Then let the user choose: create all of it, only the part that you'd start with, or change something first. Create nothing before the answer.
5. **Create** the milestone, then the epic, then the issues in dependency order, so each number exists before something links to it. Before you run anything, check that every body file starts with its TL;DR.
6. **Report** the epic's link, what can start now, and what waits for the user.

An issue isn't filed until it is in its place: the labels for kind, priority and size, the milestone and the board card, as far as the repo has them. An epic needs no priority or size. Do it in the same step; "later" is how a board goes stale.

Use the real links (`--parent`, `--blocked-by`), not only text. GitHub shows progress and blocked badges from them, and the queries below read them.

## What to work on next

Work in progress comes first: an open PR that needs a fix or a merge beats a new issue. After that, take an open issue that isn't blocked and isn't waiting for a person: highest priority first, then whatever unblocks the most. This lists the candidates; change the label names to the repo's:

```bash
gh issue list --state open --limit 500 --json number,title,labels,milestone,blockedBy --jq '
  map(. + {l: [.labels[].name], waits: [.blockedBy.nodes[] | select(.state=="OPEN")]})
  | map(select((.waits|length)==0 and (.l|any(test("^(needs |epic$|tracking$)"))|not)))
  | sort_by([(.l|map(select(test("^p[0-9]$")))|first // "p9"), .number])
  | .[] | [.number, (.l|join(",")), .milestone.title // "-", .title] | @tsv'
```

If work is merged before it reaches users, some of these may be finished and only wait for the release. Leave those out, and don't count them as blockers of others: `references/flow.md`, section 2, shows how to find them.

Recommend one, with the reason, and name the next two.

## From issue to merged PR

Does the change need an issue? The repo's own rule decides. Without one, file an issue for everything except a small change that explains itself, such as a typo or a wording fix in the docs; that goes straight to a PR.

If work passes through more than one branch on its way to users (`dev`, `stage`, `main`), if PRs are stacked, or if the user wants to agree on such rules, read `references/flow.md` first.

1. **Branch** off the branch PRs go into, not off whatever is checked out, named `<type>/<issue>-<slug>`, such as `fix/57-large-export`. Move the card to In Progress:
   `gh project item-edit <board-number> --owner <owner> --url <issue-url> --field Status --value "In Progress"`
2. **Keep to the issue.** Something else you find becomes its own issue. If the scope changes, edit the issue, TL;DR included, so it still describes the work.
3. **Open the PR** with `Closes #57` in the body, what changed and how it was checked. For several issues, repeat the word: `Closes #57, closes #58`. Then check that GitHub made the link: `gh pr view <n> --json closingIssuesReferences` should list every issue. GitHub links and closes the issue only for the default branch; for any other base, see `references/flow.md`.
4. **Title it for the history.** With squash merges the PR title normally becomes the commit subject, and release tools may read it for the version. If the repo uses Conventional Commits, choose the type by effect: a feature titled `chore:` ships without a release.
5. **Sort every review comment**, from people and bots alike. Confirm the problem yourself, then judge the suggested fix separately; a real problem often comes with a wrong fix.

| Outcome | When | Do |
|---|---|---|
| Fix now | Real, and either small and in scope, or a bug this PR introduces | Push the fix, reply with the commit |
| Follow-up | Real, but large, out of scope or in need of a decision | File it with the `review-followup` label, reply with the link |
| Decline | Doesn't hold up, or is a matter of taste you'd advise against | Reply with the evidence or the reason |

   A reviewer's severity label is a hint, not a verdict. A bug with real impact that the PR introduces blocks the merge, whatever its size. Put small follow-ups from one PR into one issue with a checklist, so the backlog doesn't fill with crumbs.
6. **Merge** only with permission from the user or the repo's written rules. In a repo with staged releases, a merge into the branch users get is a release and needs its own yes, unless those rules say otherwise. Do it once the checks pass on the latest commit and every comment has an outcome. `gh pr merge <n> --squash --match-head-commit <full-sha>`, or with `--merge` or `--rebase` if the repo merges that way, refuses to merge if someone pushed in the meantime. A promotion, and the pull request that brings an urgent fix back down, always take `--merge`. Afterwards, do with the branch what the repo's rules say; without a rule, delete nothing. `references/access-and-history.md`, section 4, has the safe way.
7. **Keep the card true.** Whoever does the work moves the card, at the moment it changes:

   | Now | Status |
   |---|---|
   | A branch exists | In progress |
   | The PR is open | In review, if the board has it |
   | Merged, but not yet with users | Ready to release, if the board has it |
   | With users, or the work never leaves the repo | Done |
   | Closed as not planned or a duplicate | Take the card off the board |

   A board moves a card to Done by itself when its issue closes. Where that happens before the release, because `dev` is the default branch, move it back to Ready to release.

8. **Close the loop.** Before you call the work finished, check that the issue, the card and the PR agree, and move the card if it doesn't. (Merged into `dev`, issue open, card on Ready to release: that agrees. Don't close the issue early.) Update the docs the change made out of date, in the same PR. When an epic's last sub-issue closes, check its "Done when" list, then close the epic and the milestone and mark them done in the roadmap. If something on the list is still missing, file it as a new sub-issue and keep the epic open. GitHub does none of that by itself, so this is where backlogs start to drift.

## Setting up a repo, and checking a backlog

- To set up labels, milestones, a board, templates, a security policy (`SECURITY.md`), a contributing guide (`CONTRIBUTING.md`) or a roadmap file, read `references/setup.md`.
- To set up a new repo as a whole, or to choose who may file issues and send code, which merge style the history gets, and how checks are protected, read `references/access-and-history.md`. It starts with the interview, and changes settings after a yes.
- To tidy a backlog, or when the user asks if the board is up to date, read `references/health-check.md`.

## Shell notes

In PowerShell, quote `"@me"` and `"repos/{owner}/{repo}/..."`, which it would otherwise parse itself. `gh` lists stop at 30 items unless you pass `--limit`; a count from a default list is wrong for any larger repo.
