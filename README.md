<div align="center">

![datacrusade-plugins: skills, plugins and MCP servers for Claude](images/banner.svg)

**Skills, plugins and MCP servers for [Claude Code](https://code.claude.com/docs), in one marketplace.**<br>
Add it once, then install what you need.

[![Checks](https://github.com/DataCrusade1999/datacrusade-plugins/actions/workflows/plugins.yml/badge.svg)](https://github.com/DataCrusade1999/datacrusade-plugins/actions/workflows/plugins.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/DataCrusade1999/datacrusade-plugins/badge)](https://scorecard.dev/viewer/?uri=github.com/DataCrusade1999/datacrusade-plugins)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/18733/badge)](https://www.bestpractices.dev/projects/18733)
[![Latest release](https://img.shields.io/github/v/release/DataCrusade1999/datacrusade-plugins?label=release&color=0078bf)](https://github.com/DataCrusade1999/datacrusade-plugins/releases)
[![MIT license](https://img.shields.io/badge/license-MIT-0078bf)](LICENSE)

[Get started](#get-started) · [Plugins](#plugins) · [Docs](docs/index.md) · [Discussions](https://github.com/DataCrusade1999/datacrusade-plugins/discussions) · [Wiki](https://github.com/DataCrusade1999/datacrusade-plugins/wiki) · [Roadmap](docs/ROADMAP.md)

</div>

## Get started

In Claude Code, add the marketplace and install a plugin:

```
/plugin marketplace add DataCrusade1999/datacrusade-plugins
/plugin install repo-foreman@datacrusade-plugins
```

Then open one of your projects and just ask:

> **What should I work on next in this repo?**

## Plugins

<table>
<tr>
<td width="50%" valign="top">

[![Repo Foreman](plugins/repo-foreman/images/banner.svg)](plugins/repo-foreman)

### 👷 [Repo Foreman](plugins/repo-foreman)

Runs your GitHub project from loose plan to merged pull request.

- *"Turn this plan into GitHub issues"*
- *"Is the board up to date?"*
- *"Is dev ready to go to main?"*

[Guide](docs/repo-foreman.md) · `repo-foreman`

</td>
<td width="50%" valign="top">

[![Foreman Guard](plugins/foreman-guard/images/banner.svg)](plugins/foreman-guard)

### 🛡️ [Foreman Guard](plugins/foreman-guard)

Makes a repo's working rules hold, on GitHub and in Claude Code.

- *"Every pull request needs an issue"*
- *"Nothing goes into main without my yes"*
- *"Why was this blocked?"*

[Guide](docs/foreman-guard.md) · `foreman-guard`

</td>
</tr>
</table>

## See it at work

![Someone asks Claude to turn a loose plan into GitHub issues. Claude answers with four issues in order, with priority, size and what blocks them. It leaves out an idea that is already done, and asks before it creates anything.](images/at-work.svg)

## Safe by design

| What | How |
|---|---|
| 🔏 **Signed** | Every commit is signed, and each new release carries a record of how it was built |
| 🔍 **Checked and reviewed** | A change gets in once its checks pass and every finding of its review has an answer |
| 📖 **Open about itself** | Each plugin's README says what it runs, sends and reads. No tracking |
| 🔢 **Versioned** | [The number tells you](docs/versioning.md) if an update needs something from you, and a changelog says what is new |
| ✋ **Released by a person** | Nothing reaches you until the maintainer says so |

[How it works, and what it can't promise](docs/safety.md)

## Try what's next

New plugins and versions wait on the `dev` branch before a release. You can install them from there today.

> [!WARNING]
> Previews are offered as they are. They may not work properly, and there is no promise that problems in them get fixed.

[How to switch to the preview, and back](docs/preview.md)

## Help

| You want to | Go to |
|---|---|
| Report something broken | [Issues](https://github.com/DataCrusade1999/datacrusade-plugins/issues/new/choose) |
| Ask, suggest or show something | [Discussions](https://github.com/DataCrusade1999/datacrusade-plugins/discussions) |
| Report a security problem | [Report it privately](https://github.com/DataCrusade1999/datacrusade-plugins/security/advisories/new), never in public. [Security policy](SECURITY.md) |
| Reach the maintainer | [ashutosh.pandeyhlr007@gmail.com](mailto:ashutosh.pandeyhlr007@gmail.com) |
| Tell us about a barrier | [Accessibility](ACCESSIBILITY.md) |
| Change something here | [CONTRIBUTING.md](CONTRIBUTING.md) |

---

<div align="center">

© 2026 [Ashutosh Pandey](https://github.com/DataCrusade1999) · [MIT license](LICENSE)<br>
Pictures in the style of [riso-tape](https://github.com/DataCrusade1999/riso-tape), a design system that looks like print

</div>
