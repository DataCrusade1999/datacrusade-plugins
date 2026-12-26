# Contributing

Thanks for wanting to help. One person maintains this repo, so ideas and reports are welcome from everyone, while pull requests come from the maintainer.

| You have | Go to |
|---|---|
| A bug | [Open an issue](https://github.com/DataCrusade1999/datacrusade-plugins/issues/new/choose) with steps to reproduce |
| A clear request | [Open an issue](https://github.com/DataCrusade1999/datacrusade-plugins/issues/new/choose) that starts from the problem |
| A question | [Ask in Q&A](https://github.com/DataCrusade1999/datacrusade-plugins/discussions/new?category=q-a) |
| An early idea | [Talk it over in Ideas](https://github.com/DataCrusade1999/datacrusade-plugins/discussions/new?category=ideas) |
| A security problem | [Report it privately](SECURITY.md) |

For anything else, write to [ashutosh.pandeyhlr007@gmail.com](mailto:ashutosh.pandeyhlr007@gmail.com).

Be kind and specific. Criticise the work, not the person. The [code of conduct](CODE_OF_CONDUCT.md) says what that means, and how to report a problem.

## How a change ships

1. **Issue.** It says what is wrong or missing, and how we know it is done.
2. **Branch** off `dev`, named `<type>/<issue>-<slug>`, such as `fix/12-label-colours`.
3. **Pull request into `dev`** with `Closes #12`. The checks run, a bot or Claude reviews it, and every finding gets an answer. It is squashed, so its title becomes the commit.
4. **Promotion:** a pull request from `dev` into `main`, merged with a merge commit. The maintainer approves each one. That is the release, and it closes the issues.

**Tests come with the code.** A change to a script or a hook adds or updates its tests in the same pull request. The checks run them, for a plugin on macOS, Linux and Windows. They also lint scripts, workflows and pages, look for dead links between the repo's own files, and compare each picture with the script that draws it. You don't have to run any of it yourself, but you can:

```bash
node scripts/check.mjs                                      # the plugin folders
node --test scripts/hub.test.mjs                            # the hub's scripts
node --test plugins/foreman-guard/scripts/guard.test.mjs    # Foreman Guard
npm ci --prefix .github/lint                                # once, for the next two
.github/lint/node_modules/.bin/oxlint --deny-warnings       # JavaScript
.github/lint/node_modules/.bin/markdownlint-cli2            # Markdown
```

Claude Code runs Foreman Guard in this repo from `.claude/settings.json`, with or without the plugin. So it needs Node.js 20 or later here, and turning the plugin off in `/plugin` doesn't stop it.

The steps for adding, testing and submitting a plugin are in [docs/publishing.md](docs/publishing.md).
