# Repo Foreman privacy policy

Last updated: 26 December 2026

**In short:** the maintainer of Repo Foreman receives none of your data. The plugin is text files that Claude reads. It has no server, analytics or tracking.

## What it reads

When you ask for something, Claude uses the GitHub CLI (`gh`) and `git` on your computer to read what the task needs from the repo you are working in: files, issues, labels, milestones, boards, branches, pull requests and their comments. When you set up a repo, it also reads the repo's settings and who has access to it. If you choose so, it deletes merged branches and their work folders on your computer. What it reads can hold personal data, such as GitHub usernames, names and what people wrote.

## Where it goes

- **GitHub** gets the changes you ask for, such as new issues, comments, labels, board updates, pull requests and files. In a public repo, everyone can read them. If you agree, it also changes the repo's settings, such as whether issues are on, who may open pull requests, how they are merged, whether merged branches are deleted, branch rules, what runs in GitHub Actions and private vulnerability reports, or archives it. See [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
- **Anthropic** processes what Claude reads and writes, as in any Claude session. See [Anthropic's privacy policy](https://www.anthropic.com/legal/privacy).
- **Nobody else.** The plugin sends nothing to its maintainer or to any other service.

## Your sign-in

`gh` and `git` use the sign-in you already have on your computer. The plugin doesn't ask Claude to read, show, copy or send your tokens or passwords.

## How long it is kept

The plugin and its maintainer keep nothing. What is on GitHub stays until you or the repo's owners delete it. Your Claude settings decide how long Claude sessions are kept.

## Questions and changes

Ask in an [issue](https://github.com/DataCrusade1999/datacrusade-plugins/issues), or use a [private report](https://github.com/DataCrusade1999/datacrusade-plugins/security/advisories/new) for something sensitive. Changes to this policy show in this file's history.
