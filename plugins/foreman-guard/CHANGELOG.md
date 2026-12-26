# Changelog

## 0.1.0

First release.

- **A check on GitHub** that every pull request follows your working rules: where it goes, which issue it closes, and what that issue has to have.
- **A stop in Claude Code** before a merge into a release branch that you didn't ask for. You allow one by typing something like "make a release".
- **Your rules in one file,** `.github/foreman.json`. In a repo without it, nothing is checked or stopped.

**Before you install:** you need Claude Code 2.1.295 or later, Node.js 20 or later, and the GitHub CLI, signed in. Without Node.js, repos that have no rules aren't affected. In a repo with rules, the plugin blocks whatever could be a merge, a release or a push until Node.js is there or you turn the plugin off. On Windows, that part needs Git Bash, which comes with Git for Windows.

It is a 0.x version: the file's format may still change, and the notes here will say so.
