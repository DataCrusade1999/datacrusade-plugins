# Working rules, staged releases and stacked pull requests

1. Working rules: ask once, write them down
2. Staged releases: `dev`, `stage`, `main`
3. Stacked pull requests

## 1. Working rules

Teams differ on how much process they want, and asking again every time is worse than any answer. So find out what the repo does, ask for what it doesn't show, and record it.

First look at the branches, the default branch, and what recent work did:

```bash
gh repo view --json defaultBranchRef --jq .defaultBranchRef.name
gh pr list --state merged --limit 30 --json number,baseRefName,headRefName,title
```

Then ask only what is still open. Suggest the first option:

| Question | Options |
|---|---|
| Which changes need an issue? | Every change except small ones that explain themselves, such as a typo or a wording fix in the docs. Or: every change. Or: only work that needs planning |
| Where does a branch start? | On the branch that collects work, unless it is stacked on an open pull request. Or: never stacked |
| What is a release, and who says yes? | For example "a merge into `main`; the owner, each time" |
| What happens to a branch once it is merged? | It is deleted, on GitHub and on this computer. Or: on GitHub only. Or: it stays. Section 4 of `access-and-history.md` has the safe way |

Write the answers into the repo's instructions for Claude, or into `CONTRIBUTING.md` if people outside need them too, so every later session and person follows the same rules:

```markdown
## Working rules

- Every change starts with an issue. Small documentation fixes go straight to a pull request.
- Branch off `dev`. Stack on another branch only when the work needs code that isn't merged yet.
- A merge into `main` is a release. The owner approves each one.
- A merged branch is deleted, on GitHub and locally.
```

**Written rules get forgotten, so offer to make them hold.** GitHub's branch rules are the strongest way: pull requests only, passing checks, no force pushes and no deletion for `dev` and `main`. Look at what is there with `gh api "repos/{owner}/{repo}/rulesets"` first, and show the user what you would add, because it binds everyone. The hub's second plugin, [Foreman Guard](https://github.com/DataCrusade1999/datacrusade-plugins/tree/main/plugins/foreman-guard), adds what branch rules can't: a check that each pull request closes a properly filed issue, and a stop on releases that nobody asked for. The user decides whether to get it.

In the middle of a small task, don't stop for this. Follow what recent work shows, and offer to write the rules down afterwards.

## 2. Staged releases

Work collects on one branch (often `dev`), may pass a test stage (`stage`), and reaches users from another (`main`). A **promotion** is the pull request that moves everything up one step.

**Pull requests go into the collecting branch.** `gh pr create` picks the default branch, so name the base when they differ: `--base dev`.

**Know when an issue closes.** GitHub acts on `Closes #57` when the commit reaches the default branch:

| Default branch | `Closes #57` in a pull request into `dev` | So a closed issue means |
|---|---|---|
| `dev` | Closes at that merge | Merged, but maybe not released |
| `main` | Shows no link, and closes at the promotion, if the text is in a commit message | Released |

In the second case, `closingIssuesReferences` stays empty, which is no mistake. With squash merges, the text only reaches the commit if the repo uses the pull request's body for it: `gh api "repos/{owner}/{repo}" --jq .squash_merge_commit_message` should say `PR_BODY`. If it says something else, or pull requests into `dev` use merge commits, list the `Closes` lines in the promotion pull request. Don't close the issue by hand at the merge into `dev`: agree with the user what "done" means and keep to that.

**Mark what is merged but not released**, or it looks like work that nobody has started. Use the board's "Ready to release" status, or a `ready to release` label without a board. Leave these issues out when you recommend what to do next or look for stalled work, and count what they block as free to start. To find them, look for their numbers in the merged work: `git log --format=%B origin/main..origin/dev`.

**A promotion** moves one step at a time and carries everything on the branch:

- See what it would ship: `git fetch origin`, then `git log --no-merges --format='- %s' origin/<target>..origin/<source>`, such as `origin/main..origin/stage`. Put it in the body, sorted by what users will notice.
- Make sure that the merge can't delete the source branch. `gh api "repos/{owner}/{repo}" --jq .delete_branch_on_merge` may say `true`; then a rule has to protect `dev` and `stage` from deletion. Never pass `--delete-branch` here.
- Merge it with a merge commit. A squash gives the two branches different histories, and the next promotion shows old work again or conflicts.
- **Passing checks are not a yes.** A promotion into the branch users get is a release, so show what ships and wait for the person who approves releases, unless the repo's rules say otherwise.
- If one change isn't ready, revert it on `dev` or wait. Picking single commits past it makes the branches drift apart. A reverted change still carries its `Closes #57`, so reopen that issue after the promotion.
- Afterwards, check that the issues it shipped are closed and their cards say Done.

**An urgent fix** takes the normal road if everything on `dev` can ship. If not, branch off `main`, open the pull request into `main`, and bring the fix down right after: a pull request from `main` into `stage`, then `stage` into `dev`, each merged with a merge commit so the histories stay the same. Otherwise the next promotion brings the bug back. If the repo's rules only let `dev` into `main`, ask the owner instead of working around them.

## 3. Stacked pull requests

Stack only when the next piece needs code that is still in review. Two pieces that don't touch each other both start on the collecting branch, where they can merge in any order. More than three in a stack costs more than it saves.

1. Branch off the lower branch, and make that the base: `gh pr create --base fix/57-large-export`. Write "Stacked on #60" at the top of the body. Reviewers then see only the new part. Check that the repo's workflows run for such a base; some only run for `dev` or `main`.
2. Merge from the bottom up.
3. When the lower one was **squashed**, its commits don't exist on `dev`, so the next pull request would show them again. Move only your own commits over, with the lower branch's last commit as the cut:

   ```bash
   git fetch origin
   git rebase --onto origin/dev <last-commit-of-the-lower-branch> feat/58-progress-bar
   git push --force-with-lease --force-if-includes
   gh pr edit <n> --base dev
   ```

   Then check that `gh pr diff <n> --name-only` lists only your files. Force-push only your own branch, and say so if someone else works on it. If the push is refused because the remote has commits you don't, stop and look at them.
4. **Whenever a lower branch is rewritten, move the ones above it too**, from the bottom up. Note the lower branch's last commit before you start, because that is the cut: `git rebase --onto feat/58-progress-bar <its-old-last-commit> feat/59-cancel-button`. The base of that pull request stays the lower branch.
