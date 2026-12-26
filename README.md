![datacrusade-plugins: skills, plugins and MCP servers for Claude](images/banner.svg)

# datacrusade-plugins

Skills, plugins and MCP servers for [Claude Code](https://code.claude.com/docs), in one marketplace. Add it once, then install what you need.

[![Checks](https://github.com/DataCrusade1999/datacrusade-plugins/actions/workflows/plugins.yml/badge.svg)](https://github.com/DataCrusade1999/datacrusade-plugins/actions/workflows/plugins.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-125452)](LICENSE)

## Get started

In Claude Code:

```
/plugin marketplace add DataCrusade1999/datacrusade-plugins
```

Then open `/plugin` and look under **Discover**, or install one by name:

```
/plugin install repo-foreman@datacrusade-plugins
```

## Plugins

| | Plugin | What it does | Try saying |
|---|---|---|---|
| 👷 | [**Repo Foreman**](plugins/repo-foreman) | Runs your GitHub project from loose plan to merged pull request | "Turn this plan into GitHub issues" |

## Updates

```
/plugin marketplace update datacrusade-plugins
```

To get updates by themselves, open `/plugin`, go to **Marketplaces**, choose this one and turn on auto-update.

## For maintainers

How to add, release and submit a plugin: [docs/publishing.md](docs/publishing.md).

## License

[MIT](LICENSE)
