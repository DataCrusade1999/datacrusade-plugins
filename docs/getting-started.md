# Get started

The plugins work on macOS, Linux and Windows. You need [Claude Code](https://code.claude.com/docs). Each plugin's page says if it needs anything else.

## 1. Add the marketplace

Type this in Claude Code. You do it once:

```
/plugin marketplace add DataCrusade1999/datacrusade-plugins
```

## 2. Install a plugin

Open `/plugin` and look under **Discover**, or install one by name:

```
/plugin install repo-foreman@datacrusade-plugins
```

If Claude Code asks you to reload, run `/reload-plugins`.

## 3. Ask for something

Plugins need no special command. Open a project and say what you want:

> What should I work on next in this repo?

Claude sees that a plugin fits and uses it. To pick one yourself, call it by name, such as `/repo-foreman:repo-foreman`.

## Stay up to date

```
/plugin marketplace update datacrusade-plugins
```

To get updates by themselves, open `/plugin`, go to **Marketplaces**, choose this one and turn on auto-update.

[Versions](versioning.md) explains what a new number means for you.

## Remove it

Open `/plugin`, choose the plugin and uninstall it. This takes out the marketplace and everything you installed from it:

```
/plugin marketplace remove datacrusade-plugins
```

## Something doesn't work?

| You see | Try |
|---|---|
| Claude doesn't use the plugin | Call it by name once. If that works, say more of what you want: "file a GitHub issue for this" instead of "note this" |
| The plugin isn't in `/plugin` | Update the marketplace with the command above |
| An old version after an update | Uninstall the plugin and install it again |

Still stuck? [Ask in Discussions](https://github.com/DataCrusade1999/datacrusade-plugins/discussions/categories/q-a).
