# Foreman Guard privacy policy

Last updated: 26 December 2026

**In short:** the maintainer of Foreman Guard receives none of your data. The plugin has no server, analytics or tracking.

## What it reads

In a repo that has a `.github/foreman.json`, a script on your computer reads:

- each message you type to Claude Code, only to see whether it asks for a release,
- each command that Claude is about to run, only to see whether it would merge or release,
- from git on your computer, the checked-out branch, the addresses of the remotes and the settings for pushing,
- from GitHub, the pull requests and issues that the rules are about.

In any other repo it only looks whether that file is there, or on the repo's default branch, `dev` or `develop` if a message or a command mentions something like a merge or a release. It keeps nothing.

## What it keeps

A small folder in your computer's temp folder, named after the session, that stands for your yes to a release. It holds an empty file and, once a merge uses your yes, the id that Claude Code gave that command. The next message you type or the release itself removes it. Messages and commands are never saved.

## Where it goes

- **GitHub** gets the lookups, through the GitHub CLI and your own sign-in. If you agree to the set-up, it also gets two files and the branch rules. See [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
- **Anthropic** processes what Claude reads and writes, as in any Claude session. See [Anthropic's privacy policy](https://www.anthropic.com/legal/privacy).
- **Nobody else.** The plugin sends nothing to its maintainer or to any other service.

## Questions and changes

Ask in an [issue](https://github.com/DataCrusade1999/datacrusade-plugins/issues), or use a [private report](https://github.com/DataCrusade1999/datacrusade-plugins/security/advisories/new) for something sensitive. Changes to this policy show in this file's history.
