---
paths:
  - plugins/**
  - .claude-plugin/**
  - scripts/**
---

# `plugins/` and `scripts/`

`docs/publishing.md` is the guide for adding, changing and submitting a plugin. Follow it. These are the rules that get broken most easily.

- **Version:** a plugin that changed since its last release needs a higher `version` in its `plugin.json`, once per release. `docs/versioning.md` says which number. *(Checked by `scripts/check.mjs`.)*
- **Changelog:** a change that people will notice adds a line to that version's section in `CHANGELOG.md`, in the same pull request. It becomes the release notes. *(That the section exists is checked by `scripts/check.mjs`.)*
- **Name:** a published plugin's `name` never changes. People who installed it would lose it. A new one also goes into `names` in `.github/foreman.json`, so that the owner can ask for its release by name.
- **README and `PRIVACY.md`** say everything the plugin runs, sends, reads and changes. A new `gh` command that changes a setting belongs in both, in the same pull request. The README is the public listing.
- **Words the directory refuses:** install steps, sign-in commands, `$` variables, hook names, and the names of settings files and of files with instructions for Claude. *(Checked by `scripts/check.mjs`, as `REFUSED`.)* Reword; don't loosen the check. Foreman Guard is exempt, as `HUB_ONLY`, because it isn't meant for the directory.
- **Skills:** say why a step matters, keep `SKILL.md` short, and put detail in `references/`. Every command in one was run once against a real repo, or looked up in the current documentation.
- **macOS, Linux and Windows:** a script or hook that ships works on all three. *(Its tests run there in `plugins.yml` and `other-systems.yml`.)*
- **Questions** in Repo Foreman are all in `references/interview.md`: two to four options, a description for each, and one marked as recommended, or none if nothing speaks for one. Where several answers are allowed, each one that fits is marked. Whatever gives up a safeguard is never recommended. An address for contact is asked in plain text, without options, so that nobody makes one up.
- **Hooks** do nothing in a repo that didn't ask for them, also when something they need is missing. So no `onFailure: block`, which can't tell such a repo from others. A hook that blocks says what to do instead.
- **Foreman Guard:** `node --test plugins/foreman-guard/scripts/guard.test.mjs` after every change. A gap that a review finds gets a line in the tests. `.claude/settings.json` runs the same scripts in this repo, so keep its hooks the same as `hooks/hooks.json`.
- **The hub's scripts:** `node --test scripts/hub.test.mjs` after a change to `scripts/`, with a test for the change.
- Check with `node scripts/check.mjs` and `claude plugin validate plugins/<name> --strict`.
