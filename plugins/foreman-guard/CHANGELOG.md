# Changelog

## 0.1.0

First release.

- **A check on GitHub** that every pull request follows your working rules: where it goes, which issue it closes, and what that issue has to have.
- **A stop in Claude Code** before a merge into a release branch that you didn't ask for. You allow one by typing something like "make a release".
- **Your rules in one file,** `.github/foreman.json`. In a repo without it, nothing is checked or stopped.

**Before you install:** you need Claude Code 2.1.295 or later, Node.js 20 or later, and the GitHub CLI, signed in. Install Node.js first. The plugin blocks what it can't check, so without Node.js Claude can't run commands in any repo.

It is a 0.x version: the file's format may still change, and the notes here will say so.
