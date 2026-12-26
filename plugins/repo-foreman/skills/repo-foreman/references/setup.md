# Setting up a repo

For a new repo, start with who it is open to and how its history looks: `access-and-history.md`. The parts below depend on it.

Agree on the parts with the user first: section 4 of `interview.md` has the question. A solo project may only want labels and templates; add a board when there is more in progress than one person can keep in their head.

## Contents
1. Labels
2. Milestones
3. Board
4. Templates
5. Security policy
6. Contributing guide
7. Roadmap file

## 1. Labels

Keep the labels the repo has, and add only what is missing. If it already has `priority: high`, don't add `p1`.

| Group | Labels | Meaning |
|---|---|---|
| Kind | GitHub's own `bug`, `enhancement`, `documentation` | |
| Priority | `p0`, `p1`, `p2` | Must land before the milestone closes; next in line; worth doing, not urgent |
| Size | `size: s`, `size: m`, `size: l` | About a day; a few days; a week or more |
| Waiting | `needs decision`, `needs design` | Someone has to choose before work starts |
| Structure | `epic`, `tracking`, `review-followup` | |
| Area | Two to eight, named after real parts of the project | |

```bash
gh label create "p0" --color D93F0B --description "Must land before the milestone closes"
gh label create "p1" --color FBCA04 --description "Important, next in line"
gh label create "p2" --color E4E8EE --description "Worth doing, not urgent"
gh label create "size: s" --color DDE6F0 --description "About a day or less"
gh label create "size: m" --color A9C6E0 --description "A few days"
gh label create "size: l" --color 5F9CCB --description "A week or more, or several PRs"
gh label create "needs decision" --color F9D0C4 --description "The owner decides before work starts"
gh label create "needs design" --color F9D0C4 --description "A design is agreed before work starts"
gh label create "epic" --color 1D2340 --description "Groups the issues of one goal"
gh label create "tracking" --color C2CAD6 --description "Work that happens elsewhere"
gh label create "review-followup" --color FEF2C0 --description "Found in a review, fixed later"
```

The command fails on a label that exists. Don't add `--force`: it overwrites the colour and description that someone chose.

If everything is `p1`, priority says nothing. Aim for a handful of `p0`, and `p2` for most of the backlog.

## 2. Milestones

One per goal, in the order they should finish, each with a one-line description. Set a due date only if there is a real one. `gh` has no milestone command:

```bash
gh api "repos/{owner}/{repo}/milestones" -f title="Report sharing" -f description="Teams share reports without exporting"
gh api -X PATCH "repos/{owner}/{repo}/milestones/<number>" -f state=closed
```

For a real date, add `-f due_on="2030-06-30T00:00:00Z"`.

## 3. Board

It needs a sign-in with the `project` scope. If it is missing, `gh` says how to add it; the user does that.

```bash
gh project create --owner <owner> --title "Roadmap"      # prints the URL, which ends in the board's number
gh project link <number> --owner <owner> --repo <repo>
```

`<owner>` is the login of the user or organisation. `link` doesn't accept `"@me"`.

A new board already has a Status field with Todo, In Progress and Done. If work waits for a review or for a release, five steps show more: Todo, In progress, In review, Ready to release (merged, but users don't have it yet) and Done. Pass the id of each status that exists already. One without its id counts as new, and every card that had it loses its status:

```bash
gh project field-list <number> --owner <owner> --format json --jq '.fields[] | select(.name=="Status")'
gh api graphql -f query='mutation { updateProjectV2Field(input: {fieldId: "<field-id>", singleSelectOptions: [
  {id: "<todo-id>", name: "Todo", color: GRAY, description: "Agreed, not started"},
  {id: "<in-progress-id>", name: "In progress", color: BLUE, description: "A branch exists"},
  {name: "In review", color: PURPLE, description: "A pull request is open"},
  {name: "Ready to release", color: YELLOW, description: "Merged, not with users yet"},
  {id: "<done-id>", name: "Done", color: GREEN, description: "Users have it"}]}) { clientMutationId } }'
```

Labels carry priority and size, since they also work in `gh issue list` and in search. Add board fields for them only if the user wants to sort or group by them, and then always set both; two copies that disagree are worse than one.

```bash
gh project field-create <number> --owner <owner> --name Priority --data-type SINGLE_SELECT --single-select-options "P0,P1,P2"
```

A new board already sets Done when an issue closes and adds sub-issues of issues that are on it. It doesn't add new issues from the repo, and `gh` can't switch that on: ask the user to open the board's menu, then Workflows, and turn on **Auto-add to project** for this repo. Until then, pass `--project` when creating an issue.

A new board is private. Making it public is the user's choice.

Add issues that already exist with `gh project item-add <number> --owner <owner> --url <issue-url>`.

## 4. Templates

Copy these from this skill's `assets/` folder and change them to fit the project:

- `assets/ISSUE_TEMPLATE/` goes to `.github/ISSUE_TEMPLATE/`, one form per kind of issue, so each asks only for what that kind needs:
  - `bug_report.yml`: steps to reproduce, expected and actual result, version
  - `feature_request.yml`: the problem, the proposal, alternatives, acceptance criteria
  - `task.yml`: what, and why now
- `assets/pull_request_template.md` goes in `.github/`

If the repo already has a form for a kind, improve that one and don't add a second. A label that a form names has to exist, or GitHub leaves it off without a warning.

Templates work once they are on the default branch. Issue forms apply on the website only; `gh issue create --body-file` skips them, so follow their sections yourself.

## 5. Security policy

Every public repo gets one, however small. Without it, whoever finds a hole has to choose between saying nothing and telling everyone.

1. **See what is there.** Look for `SECURITY.md` in the root, `.github/` and `docs/`, on the branch you work on and on the default branch. Then ask GitHub which policy it shows, and whether private reports are on:

   ```bash
   gh api graphql --jq .data.repository.securityPolicyUrl -f query='{
     repository(owner: "<owner>", name: "<repo>") { securityPolicyUrl } }'
   gh api "repos/{owner}/{repo}/private-vulnerability-reporting" --jq .enabled   # a 404 means not available, as in a private repo
   ```

   - **A file:** improve it where it is, and keep the promises its owner made. A second file would hide it or be hidden by it.
   - **A URL but no file:** the policy comes from the owner's `.github` repo and already covers this one. Ask whether this repo needs its own. If so, start from that text.
   - **Neither:** write one, with the steps below.
2. **Turn private reports on**, with the user's yes. The policy links to them, and a dead link sends people to a public issue:

   ```bash
   gh api -X PUT "repos/{owner}/{repo}/private-vulnerability-reporting"
   ```

   Then check again. **If the answer isn't `true`** (not available, no admin rights, or the user said no), ask the user which contact to name. Put it in place of the whole "Report it privately" sentence, button included, and leave out the advisory line and the link in step 4. Without a contact, don't add a policy yet: it would tell people to stay quiet and give them nowhere to go. Never use an email address that you found somewhere.
3. **If there is no policy yet, copy `assets/SECURITY.md`** to the root. Settle every `<...>` with the repo or the user, not from imagination:
   - **In scope** names real parts: the packages it publishes, the sites it runs, its release workflows.
   - **Reply time** is one the owner can keep on a bad week. Section 5 of `interview.md` has the question.
   - **Versions:** only the latest release is the honest answer for most projects. If older versions really get fixes, say which.
   - **Bounty:** none, unless the owner says so. Don't promise a date for a fix.
4. **Point to it** from the README. If the repo has issue forms, also add it to the `contact_links` in `.github/ISSUE_TEMPLATE/config.yml`, if it isn't there yet, so nobody files a hole as a bug:

   ```yaml
     - name: Report a security problem
       url: https://github.com/<owner>/<repo>/security/advisories/new
       about: Report it privately. Please don't post security problems in public.
   ```

Before you finish, check that no `<...>` is left in either file.

## 6. Contributing guide

Not every repo needs one, and only the owner knows who may contribute. So look, ask, and then write one or advise against it.

1. **Look.** Is there a `CONTRIBUTING.md` in the root, `.github/` or `docs/`, on the branch you work on or the default branch, or a section in the README? If so, improve that one. Then ask GitHub which guide it shows, and who the repo is for:

   ```bash
   gh api graphql --jq .data.repository -f query='{
     repository(owner: "<owner>", name: "<repo>") {
       visibility hasDiscussionsEnabled securityPolicyUrl contributingGuidelines { url } } }'
   ```

   A guide without a file here comes from the owner's `.github` repo and already covers this one. Ask before giving this repo its own, because it replaces the other.
2. **Ask who may contribute** (section 5 of `interview.md`), unless the user or the repo already says so. Tell them what you found ("the repo is public") and don't answer it for them: a public repo isn't always open to contributions, and a private one can have a large team. At the same time, ask how soon they answer and who decides what gets merged, if the guide will say so.

| Answer | What to write |
|---|---|
| Everyone | The whole guide: where to go, set-up, how to make a change, what to expect |
| Everyone may report, only maintainers change code | Say so in the first sentence, so nobody writes a pull request for nothing. Keep the table and what to expect, drop the rest |
| The team only | Set-up and how to make a change. Drop the public links. For a handful of people who talk every day, a few lines in the README do the same; offer that first |
| Nobody for now | No file. Offer a line in the README instead |

3. **Copy `assets/CONTRIBUTING.md`** to the root and keep only the parts that fit the answer.
   - Take the branch, the commands and the links from the repo, and check that each one exists. A guide with a command that fails is worse than none.
   - Reply time and who decides are the owner's promises. Without an answer, drop "What to expect".
   - Link the security row to where the policy is: the file, or `securityPolicyUrl` if it comes from the owner's `.github` repo. Drop the row if there is none.
4. **Link it** from the README, and check that no `<...>` is left.

Leave out a code of conduct, a licence agreement for contributors, or rules on style unless the user asks. Each is a promise that someone has to keep.

## 7. Roadmap file

Copy `assets/ROADMAP.md` to `docs/ROADMAP.md`. It explains the order and the rules, and links to the board for live status. Don't list single issues in it: that list is out of date within a week.

Keep decisions in one place that the repo already has, such as a status file or ADRs, with the date and the reason. If there is none, a "Decisions" section in the roadmap will do. It is what stops a settled question from being filed again as a task.
