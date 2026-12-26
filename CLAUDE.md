# CLAUDE.md

A marketplace of Claude Code plugins, one folder each under `plugins/`. `docs/publishing.md` is the guide for adding, changing and submitting them.

## Flow

- Every change starts with an issue. Only a simple update to a document can go without one, but it still gets a pull request.
- Every branch starts on `dev` and is named `<type>/<issue>-<slug>`. The one exception is a stacked pull request: it starts on the branch below it, and moves to `dev` once that is merged.
- A pull request goes into `dev` with `Closes #n` and is squashed.
- A merged branch goes away, on GitHub and locally, with its worktree. GitHub deletes its own copy at the merge. Delete the local one right after, without asking, if its last commit is the merged pull request's head commit (`git branch -d` can't tell after a squash) and `git status --short --ignored` in its worktree lists nothing that would be missed. Never force `git worktree remove`: if it refuses, there is work in it. Keep the local copy while another branch is still stacked on it, and always keep `main`, `dev` and the branch of an open pull request.
- `main` only takes a pull request from `dev`, merged with a merge commit. That is a release: people get it on their next update.
- `main` stays the default branch, because Claude Code and Anthropic's directory read the default branch. So an issue closes at the promotion, not at the merge into `dev`, and `gh pr create` needs `--base dev`.
- Rulesets hold this: every commit on every branch is signed, `dev` and `main` need pull requests and passing checks, and release tags are permanent. A required check that is renamed has to be renamed in the ruleset too.

## Reviews

No pull request merges without a review of its last commit, Dependabot's included.

1. Wait until the checks pass, then comment `@coderabbitai review` and `@codex review`, unless they already reviewed this commit. CodeRabbit starts nothing by itself while this repo has fewer than 10 stars. "Review skipped" means it is waiting to be asked.
   - It gives this repo about one free review an hour. "Review limit reached" names the wait. Wait it out for a release, and for other pull requests go on with step 2.
   - In a stack, spend its review on the riskiest pull request, not on the first one.
2. If neither has reviewed it after 15 minutes, or both say they are out of quota, run `/code-review medium <n> --comment`. Its findings go on the pull request like the bots' do. If it finds nothing, say so in a comment with the commit it read. A failed or refused run is not a review.
3. Triage every finding. Confirm the problem yourself first, and judge the suggested fix separately. The reviewer's severity label is a hint.

| Outcome | When | Do |
|---|---|---|
| Fix now | This change introduces a real problem, or the fix is small and in scope | Push the fix, reply with the commit, resolve the conversation |
| Put off | Real, but unlikely, large or out of scope | File a `review-followup` issue, one per pull request with a checklist, reply with the link, resolve |
| Decline | It doesn't hold up, or is a matter of taste | Reply with the reason, resolve |

4. After a fix, review the new commits again. Stop when nothing is left that blocks.

**What blocks:** a security hole, lost data, a broken or wrong release, a plugin that does something its README doesn't say, or one that silently does the wrong thing in normal use. Nothing else holds a merge or a release. Resolve a conversation only after it has an answer; an open one blocks the merge.

## Releases

- **The owner approves every release, each time.** Before asking, open the pull request from `dev` into `main`, have it reviewed like any other, and show the plugins with their old and new versions, what changed for people, and what was put off. Earlier approvals don't count for the next release.
- Foreman Guard, from `plugins/foreman-guard`, holds the rules in `.github/foreman.json`. On GitHub it is the `working rules` check on every pull request. In Claude Code it blocks a merge into `main` until the owner has typed something like "make a release" as a message of its own. Anything else they type takes that back, and one yes is good for one release, so merge in the same turn. Merges work in one form only: `gh pr merge <number> ...` as a command of its own. The hook only runs in sessions started in this repo, so in any other session keep the rule by hand. Never work around it, and change it only when the owner asks.
- Everything short of a release can go ahead: a pull request into `dev` merges once the checks pass and its review is settled.
- Each plugin has its own [semantic version](https://semver.org). `docs/versioning.md` is the policy and says which number to raise. Its section in `CHANGELOG.md` becomes the release notes.

## Rules

- Everything here is public: made-up examples only, no private names, hosts or keys.
- Rules for one part of the repo are in `.claude/rules/` and load when you work there: `plugins.md` (plugins and the marketplace), `github.md` (workflows and scripts), `pages.md` (READMEs, docs and pictures). Put a new rule there, unless it matters in every session. Say which check holds it, if one does.
