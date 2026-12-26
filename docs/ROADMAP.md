# Roadmap

The [board](https://github.com/users/DataCrusade1999/projects/7) is the live view. This page explains the order and how the work is organised.

## Milestones, in order

| Milestone | What it covers |
|---|---|
| [A hub people can trust](https://github.com/DataCrusade1999/datacrusade-plugins/milestone/1) | Protected branches, reviews, signed releases with notes for people, a versioning policy, tests on macOS, Linux and Windows, a front page, docs, and a wiki that is published from this repo |
| [Repo Foreman 1.1](https://github.com/DataCrusade1999/datacrusade-plugins/milestone/2) | Set-up that starts with an interview, security policy, contributing guide, staged releases, a board that stays true, and Foreman Guard to make rules hold |
| [Repo Foreman 1.2](https://github.com/DataCrusade1999/datacrusade-plugins/milestone/3) | Works through GitHub's own MCP server where it is connected. Starts when 1.1 is out and the maintainer says so |

Inside a milestone, blocked-by links come first, then priority. An issue labelled `needs decision` waits for the maintainer.

## How an issue moves

| Status | Meaning |
|---|---|
| Todo | Agreed, not started |
| In progress | A branch exists |
| In review | A pull request into `dev` is open |
| Ready to release | On `dev`, so in the [preview channel](preview.md) |
| Done | Released |

## Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-26 | `main` stays the default branch, and work collects on `dev` | Claude Code and Anthropic's directory install from the default branch |
| 2026-12-26 | The preview is the `dev` branch, not a set of downloads | One command to get it, one to leave, and nothing that goes stale |
| 2026-12-26 | Each plugin has its own version, and the hub has none | An update of one plugin says nothing about the others |
| 2026-12-26 | The wiki is written in this repo and published from `main` | Its pages get the same review, and describe what people can install |
| 2026-12-26 | Repo Foreman interviews: options, what each means, and a recommendation | Most people never had to choose a merge style. Advice helps, guessing for them doesn't |
| 2026-12-26 | Foreman Guard leaves repos without rules alone, whatever is missing | A plugin must not get in the way of work that it has nothing to do with |
| 2026-12-26 | Enforcement is a plugin of its own | Not everyone who wants issues written wants rules enforced |

## Left out on purpose

- **Version numbers in Repo Foreman.** Every language has its own release tools, and they do it better.

## Have an idea?

[Share it in Discussions](https://github.com/DataCrusade1999/datacrusade-plugins/discussions/categories/ideas).
