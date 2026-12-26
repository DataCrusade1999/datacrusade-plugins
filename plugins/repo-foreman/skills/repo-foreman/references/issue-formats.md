# Issue formats

Every format starts with the TL;DR line. Leave out a section that has nothing to say; an empty heading is noise.

## Contents
Bug, Feature, Task, Epic, Decision or design first, Review follow-up, Tracking

## Bug

Title: the symptom, as a user would see it.

```markdown
> **TL;DR:** The date filter shows no results for users west of UTC. It compares local dates with UTC dates.

## Steps to reproduce
1. Set the system time zone to America/Los_Angeles
2. Open Reports and choose "Today"

## Expected and actual
Expected: today's 14 orders. Actual: an empty table.

## Where
v2.3.1, Chrome and Firefox. `src/reports/filter.ts:42` builds the range with `new Date()`, while the API stores UTC.

## Acceptance criteria
- [ ] "Today" shows the same orders in UTC-8, UTC and UTC+9
- [ ] A test covers all three
```

Steps start from a state anyone can get to, and name the exact input. If it happens only sometimes, say how often. If you found the bug by reading the code, or couldn't reproduce it, keep the section and say so:

```markdown
## Steps to reproduce
Not reproduced yet. Seen twice in the logs on 3 March, both times during an import of more than 10,000 rows.
```

If you haven't found the cause, write "Cause unknown" and what you ruled out. A wrong cause sends the next person the wrong way.

## Feature

Title: what people will be able to do.

```markdown
> **TL;DR:** Let people save a report's filters under a name, so they stop setting them up again every week.

## Problem
Who has it, how often, and what they do today. "Accounting runs the same report every Monday and sets six filters by hand."

## Proposal
- "Save filters" on the report page asks for a name
- Saved filters are listed above the report, and one click applies them

## Not included
- Sharing saved filters with other people (#61)

## Alternatives
Filters in the page address: no storage needed, but nobody would find or name them.

## Acceptance criteria
- [ ] A saved set of filters is still there after signing out and in
- [ ] Applying one gives the same rows as setting its filters by hand
- [ ] The user guide covers saving and deleting
```

Start from the problem. A request that only names a solution ("add a save button") can't be judged or done another way. Leave out Alternatives if there was no real one, and add a link to the design or spec if one exists.

## Task

For upkeep, tooling, docs and refactors: work that users don't see directly. Title: the result.

```markdown
> **TL;DR:** Move CI to Node 24 before Node 22 stops getting security fixes.

## What
Change the version in the three workflows and `.nvmrc`, and fix what breaks.

## Why now
Two dependencies already warn about Node 22.

## Acceptance criteria
- [ ] Every CI job runs on Node 24 and passes
- [ ] The README names the new version
```

## Epic

Title: `Epic: <name>`. Give it a milestone of the same name and the `epic` label.

```markdown
> **TL;DR:** Let teams share reports, so nobody has to email exported files.

## Goal
Who needs this and what is different for them when it is done. Two or three sentences.

## Done when
- [ ] A teammate can open a shared report without an export
- [ ] The owner of a report can stop sharing it
- [ ] The user guide covers sharing

## Not included
- Sharing with people outside the team
```

"Done when" describes the result, not the list of sub-issues; GitHub already shows those with their progress. That way the epic can show that all its issues are closed and the goal is still not met.

## Decision or design first

Use it when work can't start until someone chooses. Label it `needs decision`, or `needs design` for a look or a structure, and let it block the issues that wait for it.

```markdown
> **TL;DR:** Choose how shared links expire, before the sharing page is built.

## Options
| Option | For | Against |
|---|---|---|
| Never expire | Simplest | Old links stay open |
| 30 days | Safe default | People must share again |

## Recommendation
30 days, with a "keep open" switch.

## Decision
_Waiting for the owner._
```

Once it is made, write the decision into the issue and into the place where the project keeps its decisions, then close the issue. A decision that lives only in a chat gets made again.

## Review follow-up

One issue per PR, label `review-followup`.

```markdown
> **TL;DR:** Three small things found while reviewing #88. None of them blocks a release.

- [ ] `parseRange` accepts an end before its start (`src/range.ts:18`)
- [ ] The empty state has no text for screen readers
- [ ] The retry test waits for real time
```

Something bigger than a line or two gets its own issue in the normal format, with a link to the comment.

## Tracking

For work that happens somewhere else, such as an upstream bug. Label it `tracking`. Say what you wait for, where to look, and what to do here when it lands.
