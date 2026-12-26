# Who the project is open to, and how its history looks

A new repo starts with everything on: anyone can send code that runs in its checks, and all three merge buttons work, and merged branches pile up. These choices belong to the owner, so look, interview, show, and only then change something.

1. Look
2. Interview
3. Who it is open to
4. How history looks
5. Show, apply, read back

## 1. Look

```bash
gh api "repos/{owner}/{repo}" --jq '{visibility, has_issues, has_discussions, pull_request_creation_policy, allow_squash_merge, allow_merge_commit, allow_rebase_merge, squash_merge_commit_title, squash_merge_commit_message, delete_branch_on_merge}'
gh api "repos/{owner}/{repo}/actions/permissions"
gh api "repos/{owner}/{repo}/actions/permissions/workflow"
gh api "repos/{owner}/{repo}/actions/permissions/fork-pr-contributor-approval"   # public repos only
gh api "repos/{owner}/{repo}/rulesets"
gh api "repos/{owner}/{repo}/collaborators" --jq '.[] | [.login, .role_name] | @tsv'
git log --graph --oneline -30
```

Read the workflows as well: what they run for a pull request, which secrets they use, and which actions from other owners. Keep what the repo already does on purpose. If a written rule settles a question, don't ask it again.

## 2. Interview

Ask in one message, and leave out what you know already. Put your suggestion first in each, with the reason from what you saw. **Then wait for the answers.** Being asked to "set it up properly" is no answer to any of them.

1. **Who may see it, who may report something, and who may change the code?** Offer the two or three kinds from section 3 that fit.
2. **Who else merges, now or soon?** Someone who works alone can't approve their own pull request, so a required approval would lock them out.
3. **When you look back in a year, what do you want to see in the history?** Offer the styles from section 4 in these words:
   - One line for each finished change
   - Every step, in one straight line
   - Every step, and which ones belonged together
   - The same, but tidy: every change was tested on top of the one before it
4. **What happens to a branch once it is merged?** Suggest the first, unless old branches are kept on purpose:
   - It is deleted, on GitHub and on this computer
   - It is deleted on GitHub, and the copy here stays
   - It stays in both places

## 3. Who it is open to

| Kind | Reads the code | Files issues | Sends code | Suits |
|---|---|---|---|---|
| **Open** | Everyone | Everyone | Everyone | A library or tool that wants helpers |
| **Open, talk first** | Everyone | Everyone | Everyone, for an issue that a maintainer agreed to | The same, with little time for reviews |
| **Public, guarded** | Everyone | Everyone | Collaborators | A product or design by one person or a small team |
| **Shop window** | Everyone | Nobody | Collaborators | A portfolio, a mirror, code shown so that people can check it |
| **Private team** | The team | The team | The team, with approval | Work for a company or a client |
| **Private, alone** | You | You | You | An early idea, or anything personal |
| **Private code, public front** | The team | Everyone, in a second, public repo | The team | A closed product with public issues, docs and downloads |
| **Finished** | Everyone | Nobody | Nobody | A project that nobody maintains: archive it |

What each needs:

| Setting | Open | Open, talk first | Public, guarded | Shop window | Private |
|---|---|---|---|---|---|
| `pull_request_creation_policy` | `all` | `all` | `collaborators_only` | `collaborators_only` | leave |
| Issues | on | on | on | off | on |
| Contributing guide | the whole guide | says "issue first" at the top | says that code is closed, at the top | one line in the README | for the team, or none |
| Security policy with private reports | yes | yes | yes | yes, or a contact | a contact |
| Approvals needed | 1, or 0 if you are alone | same | 0 if you are alone | 0 if you are alone | 1 in a team |
| Protect the checks, below | all of it | all of it | all of it | all of it | tokens and actions |

- **Archiving** makes the repo read-only for everyone until it is undone. Close or answer what is open first, and ask before you do it.
- **Public or private is the user's own step,** on the website. Making a repo public shows its whole history, its issues and the logs of its runs, and copies can't be called back. So look for keys, private names and customer data in the history first, and say what you couldn't check. Making it private erases its stars, and public forks stay public.
- **A private repo on a free plan** can't enforce branch rules or use environments. Say so plainly: there the rules are an agreement.

### Protect the checks

In a public repo a pull request brings its own code, and the checks run it. That is safe only as long as it finds nothing to steal.

```bash
# Nothing from outside runs until someone has looked at it. Public repos only
gh api -X PUT "repos/{owner}/{repo}/actions/permissions/fork-pr-contributor-approval" -f approval_policy=all_external_contributors
# Runs can read by default, and can't approve pull requests
gh api -X PUT "repos/{owner}/{repo}/actions/permissions/workflow" -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false
# Only known actions, each pinned to a full commit
gh api -X PUT "repos/{owner}/{repo}/actions/permissions" -F enabled=true -f allowed_actions=selected -F sha_pinning_required=true
gh api -X PUT "repos/{owner}/{repo}/actions/permissions/selected-actions" -F github_owned_allowed=true -F verified_allowed=false -f "patterns_allowed[]=<owner>/*"
```

`first_time_contributors` is the lighter choice for a busy open project: only a person's first pull request waits.

**These can break a repo that works.** Before you switch them on, check that every workflow which writes (releases, comments, deployments) asks for its own `permissions`, and that every action in use is allowed and pinned. Fix that first, in its own pull request.

Then look for these in the workflows, and file or fix each one you find:

- **`pull_request_target` or `workflow_run` that checks out the pull request's code.** It runs a stranger's code with the repo's own secrets. Use `pull_request`.
- **A self-hosted runner in a public repo.** Anyone's pull request could run on that machine.
- **A title, branch name or comment put straight into a `run` line.** Whoever writes it can run commands. Pass it through `env`.
- **Deploy keys that every job can read.** Put them in an environment that only the release branch may use, with a person who approves.
- **Workflows that anyone with write access can change without a review.** In a team, name owners for `.github/` in `CODEOWNERS` and require their review.

## 4. How history looks

Git keeps one graph of commits. How pull requests are merged decides what it looks like.

| Style | What lands | Good | Costs |
|---|---|---|---|
| **Squash** | One commit for each pull request | Easy to read, and one revert takes back a whole change | The steps inside are gone from the branch. Pull requests stacked on it have to be moved |
| **Rebase** | Every commit, copied onto the end | One straight line with every step | Every step has to work by itself. The copies get new ids, and **GitHub adds them unsigned**, so it can't go with a rule for signed commits |
| **Merge commit** | Every commit as it was, and one that joins them | Nothing is rewritten: ids and signatures stay, and you see what belonged together | Many branches side by side are hard to follow |
| **Semi-linear** | The same, but only from a branch that is up to date | Every change was tested on the code it landed on, and the graph stays tidy | Each merge makes the other open pull requests out of date, so they are updated and checked again |

Suggest **squash** when commits inside a branch are small and messy, which is most projects, and when an assistant writes many of them. Suggest **merge commits** or **semi-linear** when people craft their commits or have to show who signed what. Suggest **rebase** only when people craft their commits and nobody needs signatures.

**Long-lived branches are a case of their own.** Whatever the style for daily work, `dev` goes into `main` with a merge commit; section 2 of `flow.md` says why. So with staged releases, set the method for each branch, and don't require a linear history on `main`.

What each needs:

| Style | Merge buttons | Rule for the branch |
|---|---|---|
| Squash | Squash only, or squash and merge commits with staged releases | `allowed_merge_methods: ["squash"]`, and `required_linear_history` if nothing is promoted into it |
| Rebase | Rebase only | `allowed_merge_methods: ["rebase"]` and `required_linear_history` |
| Merge commit | Merge commits only | `allowed_merge_methods: ["merge"]` |
| Semi-linear | Merge commits only | The same, with required checks and `strict_required_status_checks_policy: true` |

- **Semi-linear isn't a button on GitHub,** as it is on GitLab and Azure DevOps. The strict rule only asks for a branch that is up to date. To keep the graph tidy, update with `gh pr update-branch <n> --rebase` and not with the button that merges. That rewrites the commits, so where they have to be signed, rebase and push on your own computer.
- **With squash,** let the pull request become the commit: `-f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=PR_BODY`. Then `Closes #57` reaches the default branch too.
- **What is there already stays as it is.** Never rewrite the history of a shared branch to fit the new style.

```bash
gh api -X PATCH "repos/{owner}/{repo}" -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false \
  -f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=PR_BODY
```

### Branches after the merge

The answer to question 4 sets one switch on GitHub, which works on later merges only. **It also deletes `dev` after a promotion, unless a branch rule forbids that.** So before you turn it on, check that every long-lived branch besides the default one has a rule against deletion, and add it if not. Like every setting, both go into the table in section 5 and wait for a yes.

```bash
gh api "repos/{owner}/{repo}/rules/branches/dev" --jq 'any(.[]; .type=="deletion")'   # has to say true
gh api -X PATCH "repos/{owner}/{repo}" -F delete_branch_on_merge=true                 # false if branches stay
```

If local copies go too, delete each one after its merge. First make sure that nothing gets lost:

```bash
git rev-parse feat/57-large-export
gh pr view 60 --json state,headRefOid --jq '.state, .headRefOid'   # MERGED, and the same commit
git -C <folder> status --short --ignored                           # if the branch has a folder of its own
```

- **The commits differ:** the branch holds something that was never merged. Keep it and say so.
- **The folder lists files:** deleting it deletes them, ignored ones such as local settings included. Go on only if all of them can be made again, like build output. Otherwise ask.

```bash
git worktree remove <folder>       # with a folder of its own. Never force it
git switch dev                     # without one, if the branch is checked out; the branch PRs go into
git branch -D feat/57-large-export # -d refuses after a squash, because git can't see that the work arrived
```

Never delete a long-lived branch or the branch of an open pull request, and keep the local copy of a branch while another is stacked on it. Branches that were there before the answer are a clean-up of their own: list them and ask.

## 5. Show, apply, read back

Show one table: the setting, what it is now, what it will be, and what the user will notice. Settings bind everyone who works there, so wait for a yes to this table, even after the interview. Then change only what is in it.

Write a branch rule to a file and send it with `gh api -X POST "repos/{owner}/{repo}/rulesets" --input rule.json`. Change an existing one with `-X PUT` on its id and don't add a second for the same branch: rules add up, and the strictest wins.

```json
{
  "name": "main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
      "allowed_merge_methods": ["squash"], "required_approving_review_count": 0, "required_review_thread_resolution": true,
      "dismiss_stale_reviews_on_push": true, "require_code_owner_review": false, "require_last_push_approval": false } },
    { "type": "required_status_checks", "parameters": {
      "strict_required_status_checks_policy": false, "required_status_checks": [{ "context": "<name of a check that has run>" }] } }
  ]
}
```

- A check that never runs blocks every pull request. Take the names from a real one: `gh pr checks <n>`.
- Protect long-lived branches from deletion before you turn on `delete_branch_on_merge`, or a promotion removes `dev`.
- Leave `bypass_actors` out, unless the owner wants a way around the rules. Then say who has it.

Afterwards, run the commands of section 1 again and compare. Write the choices down where the working rules are (`flow.md`, section 1), with the reason, so nobody asks again. If the answer to "who may change the code" is new, bring the contributing guide in line (`setup.md`, section 6).
