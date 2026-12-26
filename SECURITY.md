# Security policy

## Report a security problem

**Report it privately:** open [a private report](https://github.com/DataCrusade1999/datacrusade-plugins/security/advisories/new), or use **Report a vulnerability** on the **Security** tab. Please don't open an issue, a discussion or a pull request for it.

No GitHub account? Write to [ashutosh.pandeyhlr007@gmail.com](mailto:ashutosh.pandeyhlr007@gmail.com) instead.

Say what you found, which plugin and version, the steps to reproduce it, and what an attacker could do with it.

## What to expect

One person maintains this repo.

- You get a first answer within 7 days, and news until the problem is fixed or closed.
- A fix ships as a new version of the plugin. Only the latest version of each plugin gets fixes. [How versions work](docs/versioning.md).
- The fix is published as a security advisory that credits you, unless you'd rather not be named.
- There is no bug bounty.

## In scope

- **The plugins** in `plugins/`: their skills, scripts, hooks and MCP servers. A plugin runs with your own permissions, so this includes text that steers Claude into something you didn't ask for. An example is an issue or a file that makes a skill leak a secret or change another repo.
- **The way they reach you:** `.claude-plugin/marketplace.json`, the workflows and the release tags.

## Out of scope

- Problems in Claude Code, GitHub or another tool that this repo doesn't cause. Report those to their makers.
- Social engineering, and tests that overload a service.
- Scanner output without a way to exploit it.

## How a plugin is kept safe

- Every change is a pull request with a review. `main` only takes `dev`, when the checks pass and the maintainer approves the release.
- Every commit is signed. A release's tag can't be moved or deleted, and the files of any release after 1.0.2 can't be replaced.
- Each release archive carries build provenance, a signed record of the commit and workflow that made it: the notes of each release show how to check it. The first releases, up to 1.0.2, don't have one.
- Workflows use pinned actions and start with read-only access. CodeQL, secret scanning and [OpenSSF Scorecard](https://scorecard.dev/viewer/?uri=github.com/DataCrusade1999/datacrusade-plugins) watch the repo.
- Each plugin's README says what it runs and sends.
