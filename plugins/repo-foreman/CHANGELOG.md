# Changelog

## 1.1.0

New:

- **It interviews you instead of guessing.** Every choice comes with a few options, a line on what each means for you, and a recommendation with the reason. For a new repo, that covers who the project is open to, how its history should look, how work reaches your users, and which parts you want. The repo's settings and branch rules follow from your answers, and nothing changes before you agree. You can ask for that part alone, too.
- **A security policy and a contributing guide** that fit your repo. A private repo, or one that takes no outside code, gets a different guide or none.
- **More ways of working:** `dev` and `main`, a staging branch in between, and stacked pull requests. You also decide whether small chores need an issue.
- **It notices missing set-up,** such as a repo without a board, and keeps the cards on the board in step with the work.

Different from 1.0.2:

- **Issues close with the release.** If pull requests go into `dev` and `main` is the default branch, Claude no longer closes the issue by hand after the merge. It marks it "Ready to release", and GitHub closes it when the work reaches `main`.
- **A merge that releases needs its own yes.** Passing checks, or an earlier yes to another merge, aren't enough, unless your repo's written rules say so.

You don't have to do anything after the update. Repos that are already set up stay as they are until you ask for a change.

## 1.0.2

- Added a privacy policy that says what the plugin reads and changes.

## 1.0.1

- First release: issues, epics, milestones, labels, a board and templates, from a loose plan to a merged pull request.
