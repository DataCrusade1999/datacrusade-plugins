# Publishing a plugin

Everything in this repo is a plugin: a folder under `plugins/`. A plugin can hold skills, slash commands, agents, hooks, MCP servers, or a mix.

## 1. Add the folder

```
plugins/<name>/
├── .claude-plugin/plugin.json   name, displayName, version, description, author
├── .claude-plugin/icon.png      square PNG, 512 to 2048 px, under 2 MB
├── README.md                    becomes the listing in Anthropic's directory
├── CHANGELOG.md                 what changed for people, a section per version
├── LICENSE
├── PRIVACY.md                  what it reads, sends and keeps; set as privacyPolicyUrl in plugin.json
├── skills/<skill>/SKILL.md      for a skill
└── .mcp.json                    for an MCP server
```

Copy `plugins/repo-foreman` as a start. Then:

- Add the plugin to `.claude-plugin/marketplace.json`, with the source `./plugins/<name>`.
- Add it under **Plugins** in the main `README.md`, and to `docs/index.md` with a guide of its own in `docs/`. Put the guide into `SIDEBAR` in `docs/conf.py` too, or the docs don't build.

**Choose the name with care: it shouldn't change after publishing.** Use lowercase letters, digits and hyphens. Don't use someone else's brand, and don't start with `claude-` or `anthropic-`.

**Get the icon right before you submit.** The directory takes it from the repo only once, the first time the plugin is saved or submitted there.

**Some words get a plugin refused.** The directory's automatic check looks at every file for install steps, sign-in commands, `$` variables, hook names, and the names of settings files and of files with instructions for Claude. It matches words, not meaning. `node scripts/check.mjs` looks for the same ones, as far as they are known. Say it in other words, or explain in an appeal why the plugin needs it.

**It has to work on macOS, Linux and Windows.** That matters most for scripts and hooks: give them tests, and add those to `plugins.yml` (the `linux` job) and `other-systems.yml` in `.github/workflows`. A merge and a release wait for Linux only; a failure on Windows or macOS gets fixed before the release. A hook must do no harm where something that it needs is missing.

**The README must say everything the plugin runs, sends or fetches.** Reviewers compare it with the files.

## 2. Try it

```bash
node scripts/check.mjs
claude plugin validate plugins/<name> --strict
claude --plugin-dir plugins/<name>
```

## 3. Merge into `dev`, then promote to `main`

`main` is what people install, and what Anthropic's directory reads. Both use the default branch, so `main` has to stay the default.

1. Open a pull request into `dev`. The checks run, including Claude Code's checks for Anthropic's directory.
2. Try `dev` as people would get it, in a throwaway config folder:

   ```bash
   export CLAUDE_CONFIG_DIR="$(mktemp -d)"
   claude plugin marketplace add DataCrusade1999/datacrusade-plugins#dev
   claude plugin install <name>@datacrusade-plugins
   ```

3. Open a pull request from `dev` into `main`, and merge it with a merge commit.

Then the workflow tags each new version (`<name>--v1.0.0`) and creates its GitHub release, with the plugin as an archive and a signed record of where it was built. People can install or update it, and Anthropic's directory picks it up if the plugin is listed there. Another workflow brings the wiki in line with the folder `wiki/`.

**Say what changed in `CHANGELOG.md`,** under `## <version>`. That section, up to the next version, becomes the release notes, so write it for someone who decides whether to update: what is new, what works differently, and whether they have to do something. Don't paste commit messages. If a known security hole was fixed, name it. The checks fail when the section is missing.

**Raise `version` in `plugin.json` once per release.** Without a new number, people keep the old copy. The checks compare each plugin with its last release and fail if you forget. [Versions](versioning.md) is the policy: the biggest change since the last release decides which number goes up.

## 4. Submit it to Anthropic's directory, once per plugin

The first submission is made by hand on the website. You need a paid Claude plan, and a GitHub account connected to claude.ai that can push to this repo.

1. Open [claude.ai/directory/manage](https://claude.ai/directory/manage) and choose **Submit new**, then **Plugin bundle**.
2. **Repository:** `DataCrusade1999/datacrusade-plugins`. Open **Plugin in a subfolder** and enter `plugins/<name>`. Leave the branch empty. Select **Validate**.
3. Check the listing, answer the questions about data, and read and confirm the four statements. They have to be true for this plugin.
4. Submit it, and follow it on the same page.

The directory looks for new commits on `main` about every 6 hours. Once a plugin is live, connecting the Claude GitHub App on its page cuts that to minutes. A new version may still wait for a reviewer.

The rules in full: [submitting](https://claude.com/docs/plugins/submit) and the [checklist](https://claude.com/docs/plugins/pre-submission-checklist).

## MCP servers

- **Runs on the user's computer:** put it in a plugin, with its command in `.mcp.json`. Publish the server's own code to npm or PyPI and pin the exact version.
- **Runs on your server:** a plugin's `.mcp.json` can point to its URL. A hosted server can also be submitted by itself, as an **MCP connector** instead of a **Plugin bundle**.
- **Secrets:** never put a key in the repo. Let the user supply it.
