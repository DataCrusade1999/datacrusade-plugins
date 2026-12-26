# CLAUDE.md

A marketplace of Claude Code plugins, one folder each under `plugins/`. `docs/publishing.md` is the guide for adding, changing and submitting them; follow it.

- Check with `node scripts/check.mjs` and `claude plugin validate plugins/<name> --strict`. CI also runs the directory checks.
- Every change inside `plugins/<name>/` needs a higher `version` in its `plugin.json`: patch for fixes and wording, minor for something new, major when people have to change how they use it.
- A published plugin's `name` never changes.
- A plugin's README is its public listing. Keep it true to what the plugin runs, sends and fetches.
- Everything here is public: made-up examples only, no private names, hosts or keys.
