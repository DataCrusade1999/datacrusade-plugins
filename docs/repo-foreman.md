# Repo Foreman

![Repo Foreman: runs your GitHub project, from loose plan to merged pull request](../plugins/repo-foreman/images/banner.svg)

Tell Claude what you want to get done. Repo Foreman turns it into clear GitHub issues in the right order, tells you what to do next, and keeps the board honest until the work is merged.

```
/plugin install repo-foreman@datacrusade-plugins
```

It works through the [GitHub CLI](https://cli.github.com), version 2.97 or later. Sign in once with `gh auth login`. For project boards, also run `gh auth refresh -s project`.

## Your first ten minutes

1. **Open a repo you own** in Claude Code.
2. **Give it a plan.** A rough list is enough:

   > Turn this into GitHub issues: export to CSV, dark mode, the login page is slow, and we still have to choose a mail provider.

   Claude looks at your repo first: its labels, its open issues and its rules. Then it shows a table with what becomes an issue, what blocks what, and what it dropped because it's done already.
3. **Change what you want, then say yes.** Nothing is created before that.
4. **Ask what to do first:**

   > What should I work on next?

   You get one recommendation with the reason, and the two after it.

## What you can ask for

| When you want to | Say |
|---|---|
| File one thing | "File a bug: export crashes on big files" |
| Plan something big | "Break the mobile app into an epic" |
| Pick the next task | "What should I work on next?" |
| Start on it | "Start on #42" |
| Work through a review | "Sort out the review comments on PR 31" |
| Tidy up | "Is the board up to date?" |
| Set up a new repo | "Set up labels, milestones and a board for this repo" |
| Decide who may do what | "Set this repo up. Who should be able to do what?" |
| Choose how history looks | "Should we squash or rebase?" |
| Get rid of old branches | "Should merged branches be deleted here?" |
| Agree on how you work | "Agree on working rules for this repo" |
| Prepare a release | "Is dev ready to go to main?" |
| Welcome helpers | "Do we need a contributing guide?" |
| Handle security reports | "Add a security policy" |

## How it writes issues

Every issue starts with one line that says what it is about, so a backlog takes a minute to read. Then each kind answers its own question:

| Kind | Answers |
|---|---|
| Bug | How do I see it myself? With steps to reproduce |
| Feature | Who needs it, and what will they be able to do? |
| Task | What is left to do, and why not later? |
| Epic | What is different once all of it is finished? |
| Decision | What has to be chosen, and what waits for it? |

## You choose, with advice

When something is yours to decide, Repo Foreman interviews you: a few questions at a time, two to four options for each, and a line under every option that says what it means for you. The one it recommends comes first, with the reason. What your repo already answers, it doesn't ask. Nothing changes until you have answered and agreed to the result.

## Open, guarded or private

A new repo lets anyone send code that runs in its checks. Repo Foreman asks who your project is for, shows the settings that fit, and changes them once you agree:

| Kind | Files issues | Sends code |
|---|---|---|
| Open | Everyone | Everyone |
| Open, talk first | Everyone | Everyone, once a maintainer agreed to the issue |
| Public, guarded | Everyone | You and your team |
| Shop window | Nobody | You and your team |
| Private | You and your team | You and your team |

It also asks what you want to see when you look back in a year:

| You want | Style |
|---|---|
| One line for each finished change | Squash |
| Every step, in one straight line | Rebase |
| Every step, and which ones belonged together | Merge commits |
| The same, with every change tested on top of the last | Semi-linear |

And it asks what happens to a branch once it is merged: deleted on GitHub and on your computer, on GitHub only, or kept. It deletes a local branch only if all of it was merged.

Making a repo public or private stays your own click.

## Your rules come first

Repo Foreman reads your labels, your templates and your written rules, and follows them over its own habits. It asks before it creates a batch of issues or changes how the repo is set up. It merges only if you or your repo's rules allow it.

It sees when a part is missing, such as a board or a security policy, and offers it once, after the task you asked for.

To make rules hold even when nobody is looking, add [Foreman Guard](foreman-guard.md).

## What it runs and sends

It runs `gh` and `git` on your computer, with your own sign-in. The text of issues, pull requests and comments goes to GitHub; in a public repo, everyone can read it. It has no server and no tracking. The [privacy policy](https://github.com/DataCrusade1999/datacrusade-plugins/blob/main/plugins/repo-foreman/PRIVACY.md) has the details.
