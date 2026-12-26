# The interview

Many people have never chosen a merge style. So don't ask them to know the answer: show what they can choose, what each choice means for them, and which one you would take.

1. How to ask
2. Who it is for
3. How work flows
4. Which parts to set up
5. Contributing guide and security policy

## 1. How to ask

1. **Look first.** Don't ask what the repo, its written rules or the user already says. State it instead: "Work goes into `dev`, so I'll keep that."
2. **Use the question dialog** (`AskUserQuestion`) if you have it. It takes up to four questions at a time and two to four options for each, and adds "Other" by itself. Without it, write the same as a numbered list, options lettered, so that "1a, 2b" is an answer.
3. **Each question gets a header** of up to 12 characters, and **each option a label of a few words and a description.** The description says what happens to the user if they choose it, and what it costs. No option without one, and no jargon that it doesn't explain.
4. **Recommend one,** first in the list, with "(Recommended)" after its label. Say why in its description, from what you saw: "You work alone here, so nobody could approve." The tables below say when an option fits. If nothing speaks for one, recommend none and say that it is a matter of taste.
5. **Go in rounds.** Ask the next round after the answers to the last, and leave out what they settled. Offer only options that fit. More than three rounds is too many.
6. **A recommendation is not an answer.** If a question stays open, that part stays as it is. "Set it up properly" answers none of them, but "take your recommendations" answers all.
7. **Then show what follows from the answers** as one table, and wait for a yes before you change anything.

Ask this way whenever the user has to choose: also for a `needs decision` issue, or when a plan can be cut in two good ways. Don't make an interview out of a small task. Filing one issue takes none.

The options below are the wording to start from. Put the repo's own names in, such as its branches.

## 2. Who it is for

**"Who is this project for?"** Header: `Access`. Section 3 of `access-and-history.md` has more kinds and what each needs. Offer the three or four that fit.

| Option | Description | Recommend it when |
|---|---|---|
| Public, guarded | Everyone can read it and report problems. Only you and your team can send code | A public repo by one person or a small team |
| Open | Everyone can also send code. You get help, and have to review it | A library or tool that already gets pull requests from others |
| Open, talk first | Everyone can send code, once you agreed to it in an issue. Fewer surprises, a little slower | The same, with little time for reviews |
| Private | Only people you invite see anything | The repo is private. Never recommend a change from private to public, or back |

**"Who else approves and merges?"** Header: `Team`

| Option | Description | Recommend it when |
|---|---|---|
| Only me | No approval is needed, because nobody can approve their own pull request. The checks still have to pass | One person has write access |
| Me and others | One other person approves each pull request before it merges | Two or more people merge |

**"When you look back in a year, what do you want to see in the history?"** Header: `History`. Section 4 of `access-and-history.md` has the settings and the costs.

| Option | Description | Recommend it when |
|---|---|---|
| One line per change | Each pull request becomes one commit. Easy to read and to take back. The small steps inside are gone. GitHub calls it squash | Commits inside a branch are small or messy, or an assistant writes many of them |
| Every step, grouped | All commits stay as they were, and you see which ones belonged together. Busier to read. GitHub calls it a merge commit | People craft their commits, or have to show who signed what |
| Grouped and tidy | The same, and every change was tested on top of the one before it. Open pull requests have to be updated more often. Known as semi-linear | The same, and the checks are quick |
| Every step, one line | All commits in one straight line. Each has to work by itself, and GitHub adds them unsigned. GitHub calls it rebase | People craft their commits, and nobody needs signatures |

**"What happens to a branch once it is merged?"** Header: `Old branches`

| Option | Description | Recommend it when |
|---|---|---|
| Delete it everywhere | It goes on GitHub and on this computer, after a check that all of it was merged | Nothing shows that old branches are kept on purpose |
| Delete it on GitHub | The copy on this computer stays until you delete it | Other tools or people use the local copies |
| Keep it | Nothing is deleted. The list of branches grows | Old branches are kept on purpose, such as one per version |

## 3. How work flows

`flow.md` has what each answer leads to.

**"How does work reach your users?"** Header: `Branches`

| Option | Description | Recommend it when |
|---|---|---|
| Straight into main | One branch. Whatever is merged counts as done | Nothing is released, or every merge may go out |
| dev, then main | Work collects on `dev`, and goes out together when you say so | People install or use what is on `main` |
| dev, stage, main | The same, with a stop in between to test it as users will get it | There is a test system that `stage` can go to |

**"Which changes need an issue first?"** Header: `Issues`

| Option | Description | Recommend it when |
|---|---|---|
| All but small ones | Typos and small wording fixes go straight to a pull request. Everything else can be traced to a reason | Most repos |
| Every change | Nothing without an issue. Complete, and more to write | The project has to account for every change |
| Only planned work | Issues for what needs thinking. Fixes go straight to a pull request | An early project, or one that nobody else follows |

**"Who says yes to a release?"** Header: `Releases`. Leave it out if work goes straight into main and nothing is released.

| Option | Description | Recommend it when |
|---|---|---|
| Me, each time | Claude prepares it, shows what would go out, and waits for you | Always |
| Once checks pass | It goes out by itself when all checks pass. Fast, and nobody looks at it first | Never recommend it. It is the user's to pick |

**"May a pull request build on another open one?"** Header: `Stacking`. Ask only if recent work did that, or the user brings it up.

| Option | Description | Recommend it when |
|---|---|---|
| Only when needed | Usually each starts on the common branch. One may build on another if it needs code from it | Most repos |
| Never | Each waits until the one before it is merged. Simple, and slower | People who are new to pull requests work here |

## 4. Which parts to set up

Two questions in one round, and more than one answer is fine in each (`multiSelect`), so mark every part that you recommend. Offer every part that is missing, and none that is there. With only one part missing in a question, ask it as yes or no.

**"What should keep the work in order?"** Header: `Order`. `setup.md` has the steps.

| Option | Description | Recommend it when |
|---|---|---|
| Labels and forms | Priority and size at a glance, and forms that ask reporters for what you need | They are missing |
| Board | Shows what is waiting, in progress and done, on one page | More is in progress than one person keeps in their head |
| Milestones and roadmap | Groups issues by goal, and says what comes first and why | About five issues or more share a goal |

**"What should keep the project safe and welcoming?"** Header: `Safety`. `setup.md` has the steps, and section 5 of `access-and-history.md` those for branch protection.

| Option | Description | Recommend it when |
|---|---|---|
| Branch protection | GitHub refuses changes that skip the pull request or fail the checks | Something runs or gets installed from the branch, and the plan allows it |
| Security policy | Tells people how to report a hole without telling everyone | The repo is public |
| Contributing guide | Tells helpers where to start and what to expect | People other than the maintainers send code or ask to |

## 5. Contributing guide and security policy

Ask only what the part that they chose still needs.

**"Who may contribute?"** Header: `Helpers`. The answer to `Access` usually settles it.

| Option | Description | Recommend it when |
|---|---|---|
| Everyone | A full guide, from the first question to the merged change | The repo is open |
| Reports only | Everyone may report problems. The guide says first that code comes from you | The repo is public and guarded |
| Only the team | How to set up and make a change, without the public links | A private repo with more than a handful of people |
| Nobody for now | No guide. A line in the README says so | Nobody has asked |

**"How soon do you answer?"** Header: `Reply time`. This is a promise in public, so recommend the longest that is still useful.

| Option | Description | Recommend it when |
|---|---|---|
| Within 7 days | Realistic next to a job, also in a bad week | One person maintains it |
| Within 2 days | Good for a tool that people rely on. Somebody has to look every day | A team maintains it |
| No promise | The guide leaves it out. For security reports, people then don't know when to ask again | The owner can't say |

**"Where should security reports go?"** Ask only if private reports on GitHub are not available or not wanted, and in plain text, not in the dialog: only the user can name an address, or say that there is none for now. Never suggest one that you found somewhere.
