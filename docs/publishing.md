# Publishing a plugin

Everything in this repo is a plugin: a folder under `plugins/`. A plugin can hold skills, slash commands, agents, hooks, MCP servers, or a mix.

## 1. Add the folder

```
plugins/<name>/
├── .claude-plugin/plugin.json   name, displayName, version, description, author
├── .claude-plugin/icon.png      square PNG, 512 to 2048 px, under 2 MB
├── README.md                    becomes the listing in Anthropic's directory
├── LICENSE
├── PRIVACY.md                  what it reads, sends and keeps; set as privacyPolicyUrl in plugin.json
├── skills/<skill>/SKILL.md      for a skill
└── .mcp.json                    for an MCP server
```

Copy `plugins/repo-foreman` as a start. Then:

- Add the plugin to `.claude-plugin/marketplace.json`, with the source `./plugins/<name>`.
- Add it to the table in the main `README.md`.

**Choose the name with care: it shouldn't change after publishing.** Use lowercase letters, digits and hyphens. Don't use someone else's brand, and don't start with `claude-` or `anthropic-`.

**Get the icon right before you submit.** The directory takes it from the repo only once, the first time the plugin is saved or submitted there.

**The README must say everything the plugin runs, sends or fetches.** Reviewers compare it with the files.

## 2. Try it

```bash
node scripts/check.mjs
claude plugin validate plugins/<name> --strict
claude --plugin-dir plugins/<name>
```

## 3. Merge to `main`

A pull request runs all the checks, including Claude Code's checks for Anthropic's directory. Once it is merged:

1. The workflow tags the version (`<name>--v1.0.0`) and creates a GitHub release.
2. People who added this marketplace can install or update it.
3. If the plugin is in Anthropic's directory, the directory picks up the new version and checks it.

**Raise `version` in `plugin.json` with every change to a plugin.** Without a new number, people keep the old copy. The checks fail if you forget.

## 4. Submit it to Anthropic's directory, once per plugin

The first submission is made by hand on the website. You need a paid Claude plan, and a GitHub account connected to claude.ai that can push to this repo.

1. Open [claude.ai/directory/manage](https://claude.ai/directory/manage) and choose **Submit new**, then **Plugin bundle**.
2. **Repository:** `DataCrusade1999/datacrusade-plugins`. **Plugin path:** `plugins/<name>`. Leave the branch empty. Select **Validate**.
3. Answer the questions about data, and read and confirm the acknowledgements.
4. For updates, choose **GitHub push webhook** and, if you want them to go live without a click, **Auto-publish passing versions**.
5. Submit it for review.

After that, a merge to `main` with a new version is enough.

The rules in full: [submitting](https://claude.com/docs/plugins/submit) and the [checklist](https://claude.com/docs/plugins/pre-submission-checklist).

## MCP servers

- **Runs on the user's computer:** put it in a plugin, with its command in `.mcp.json`. Publish the server's own code to npm or PyPI and pin the exact version.
- **Runs on your server:** a plugin's `.mcp.json` can point to its URL. A hosted server can also be submitted by itself, as an **MCP connector** instead of a **Plugin bundle**.
- **Secrets:** never put a key in the repo. Let the user supply it.
