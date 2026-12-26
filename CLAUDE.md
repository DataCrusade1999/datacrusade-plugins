# CLAUDE.md

A marketplace of Claude Code plugins, one folder each under `plugins/`. `docs/publishing.md` is the guide for adding, changing and submitting them; follow it.

## Flow

- Work starts with an issue and a branch off `dev` named `<type>/<issue>-<slug>`. Its pull request goes into `dev` with `Closes #n` and is squashed.
- `main` only takes a pull request from `dev`, merged with a merge commit. That is a release: people get it on their next update. Promote only when the owner asks.
- `main` stays the default branch, because Claude Code and Anthropic's directory read the default branch. So an issue closes at the promotion, not at the merge into `dev`.
- Rulesets hold this: `dev` and `main` need pull requests, passing checks and signed commits, and release tags are permanent. A required check that is renamed has to be renamed in the ruleset too.

## Rules

- Check with `node scripts/check.mjs` and `claude plugin validate plugins/<name> --strict`. CI also runs the directory checks.
- A plugin that changed since its last release needs a higher `version` in its `plugin.json`: patch for fixes and wording, minor for something new, major when people have to change how they use it.
- A published plugin's `name` never changes.
- A plugin's README is its public listing. Keep it, and its privacy policy, true to what the plugin runs, sends and fetches.
- Actions are pinned by full commit SHA, and only `actions/*`, `github/*` and `ossf/*` are allowed.
- Everything here is public: made-up examples only, no private names, hosts or keys.
