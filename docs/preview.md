# Preview channel

Try plugins, and new versions of them, before they are released. The preview is the `dev` branch of this repo, where finished work waits for the next release. There is nothing to download: Claude Code installs from the branch.

> [!WARNING]
> **Previews are offered as they are.** They passed the automatic checks, but they may not work properly, may change from one day to the next, and may never be released. There is no promise that a problem you find in one gets fixed. Don't use them in a repo where a mistake would hurt.

## Switch to the preview

One place can hold only one channel, so take the stable one out first. That also uninstalls its plugins:

```
/plugin marketplace remove datacrusade-plugins
/plugin marketplace add DataCrusade1999/datacrusade-plugins#dev
```

Then install what you want to try:

```
/plugin install repo-foreman@datacrusade-plugins
```

To see which channel you have, open `/plugin`, then **Marketplaces**: the preview's source ends in `#dev`. The version alone doesn't tell, because a preview can have the same number as the plugin's latest [release](https://github.com/DataCrusade1999/datacrusade-plugins/releases).

## Get the newest preview

A preview can change without a new version number, and then an update does nothing. Install it again instead:

```
/plugin marketplace update datacrusade-plugins
/plugin uninstall repo-foreman@datacrusade-plugins
/plugin install repo-foreman@datacrusade-plugins
```

## Go back to stable

```
/plugin marketplace remove datacrusade-plugins
/plugin marketplace add DataCrusade1999/datacrusade-plugins
/plugin install repo-foreman@datacrusade-plugins
```

## Found something?

Tell us, it helps: [open an issue](https://github.com/DataCrusade1999/datacrusade-plugins/issues/new/choose) and write "preview" next to the version.
