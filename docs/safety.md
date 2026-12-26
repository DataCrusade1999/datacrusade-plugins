# How this hub stays safe

A plugin works with your permissions, on your computer. So it should be clear what goes into one, and hard to slip something in.

## Before a plugin reaches you

| Step | What holds it |
|---|---|
| Every change is a pull request | GitHub refuses a direct push to `dev` and `main` |
| Every commit is signed | GitHub refuses one that isn't, on every branch |
| Every pull request is checked | GitHub refuses the merge until the checks pass: the plugin's structure and version, its tests on Linux and Windows, linters for scripts, workflows and pages, links between the repo's own files, these docs, the hub's [working rules](foreman-guard.md) and new dependencies. The tests also run on macOS, but don't hold a merge up, because GitHub is often short of machines for it |
| Every pull request is reviewed | The maintainer's own rule. Findings are answered in the open, and GitHub refuses the merge while one has no answer |
| The code is scanned | CodeQL, secret scanning and OpenSSF Scorecard |
| A person approves each release | Work waits on `dev` until the maintainer says so |

## Check it yourself

- **What a plugin runs and sends** is in its README and privacy policy.
- **The archive of a release** carries build provenance: a signed record of the commit and the workflow that made it. The notes of each release after `repo-foreman` 1.0.2 show the command that checks it. The workflow runs the same check on what it has just released.
- **The score:** see the hub's [OpenSSF Scorecard](https://scorecard.dev/viewer/?uri=github.com/DataCrusade1999/datacrusade-plugins). A few checks stay low here, because they ask for a second maintainer or a longer history.

## What this can't promise

Claude reads text and decides what to do. A plugin that reads an issue also reads what a stranger wrote in it. The plugins here ask before steps that are hard to undo, and you should still read what Claude proposes before you say yes.

## Report a problem

Please don't open a public issue for a security problem. [Report it privately](https://github.com/DataCrusade1999/datacrusade-plugins/security/advisories/new) instead. The [security policy](https://github.com/DataCrusade1999/datacrusade-plugins/blob/main/SECURITY.md) says what happens then.
