# Backlog health check

Read-only until the user agrees to the fixes. Change the label patterns to the repo's own.

## 1. Issues with something missing, and finished epics

```bash
gh issue list --state open --limit 500 --json number,title,body,labels,subIssuesSummary --jq '
  .[] | . + {l: [.labels[].name]} | . + {missing: [
      (if (.body|test("TL;?DR";"i")|not) then "no TL;DR" else empty end),
      (if (.l|length)==0 then "no labels" else empty end),
      (if (.l|any(test("^(p[0-9]|epic)$"))|not) then "no priority" else empty end),
      (if (.l|any(test("^(size: .*|epic)$"))|not) then "no size" else empty end),
      (if .subIssuesSummary.total>0 and .subIssuesSummary.completed==.subIssuesSummary.total
       then "every sub-issue is closed" else empty end)]}
  | select(.missing|length>0) | "#\(.number)\t\(.missing|join("; "))\t\(.title)"'
```

## 2. Closed epics with open work

```bash
gh issue list --state closed --label epic --limit 200 --json number,title,subIssuesSummary --jq '
  .[] | select(.subIssuesSummary.completed < .subIssuesSummary.total)
  | "#\(.number)\t\(.subIssuesSummary.completed)/\(.subIssuesSummary.total)\t\(.title)"'
```

## 3. Milestones that are finished but open

```bash
gh api "repos/{owner}/{repo}/milestones?state=open&per_page=100" --jq '
  .[] | select(.open_issues==0 and .closed_issues>0) | "\(.number)\t\(.title)"'
```

## 4. Cards that don't match their issue

```bash
gh project item-list <number> --owner <owner> --query 'is:closed -status:Done' --limit 500 --format json --jq '
  .items[] | "#\(.content.number)\t\(.status // "no status")\t\(.title)"'
```

If issues close before the release, because `dev` is the default branch, a closed card on Ready to release is right until its work is out. Section 2 of `flow.md` shows what isn't yet; report only the others.

## 5. By reading

- Cards In Progress with no branch or PR: stalled, or never moved back.
- `needs decision` issues: put them to the user as questions, with the issue's options and your recommendation (`interview.md`, section 1). They are often what really holds a milestone up.
- Open issues that a merged PR already solved, or that contradict a later decision.
- The roadmap file against the milestones: does it call something done that GitHub shows open, or the other way round?

## Report

Start with the verdict in one line, then a table of what is wrong and the fix for each, grouped so the user can say yes to a whole group. Guess a priority or size only as a suggestion. For an issue without a TL;DR, write the line from its text and add it on top; leave the rest of the body as it is. After a yes, make the changes and say what was changed.

Before closing an epic, check its "Done when" list. All sub-issues closed doesn't prove that the goal was met. If something is missing, propose it as a new sub-issue.
