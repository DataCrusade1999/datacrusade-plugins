# Versions

Every plugin here has its own version, and it follows [Semantic Versioning](https://semver.org): three numbers, such as `1.4.2`, that tell you what an update does before you take it. The hub itself has no version.

## What the numbers mean

The biggest change since the last release decides which number goes up:

| Goes up | It means for you | Examples |
|---|---|---|
| **Major,** `2.0.0` | You have to change something, or the plugin now does something you didn't agree to before | A command is renamed or removed. It needs a new permission, or sends data somewhere new |
| **Minor,** `1.1.0` | It can do something new, and what you use still works | A new kind of template |
| **Patch,** `1.0.1` | It does the same thing better | A fix, clearer wording, a new icon |

This covers what you touch: a plugin's name, its commands, the settings and files it reads, what it needs, and what it sends. It doesn't cover the exact words of Claude's answers, which differ each time.

**Versions below 1.0.0 are still finding their shape.** There, a minor version may need you to change something, and its notes say so. A patch never does.

## What you can count on

- **Every release says what changed,** in words for the people who use it. You find it in the plugin's `CHANGELOG.md`, and for releases after `repo-foreman` 1.0.2 also in the [release notes](https://github.com/DataCrusade1999/datacrusade-plugins/releases).
- **A released version never changes.** Its tag can't be moved. If a release is wrong, a higher version fixes it.
- **A plugin's name never changes** once it is released.
- **Only the latest version of each plugin gets fixes,** security fixes included. See the [security policy](https://github.com/DataCrusade1999/datacrusade-plugins/blob/main/SECURITY.md).
- **Previews promise nothing.** The [preview channel](preview.md) can change without a new number.

## Which version do you have?

Open `/plugin` and choose the plugin. [Stay up to date](getting-started.md#stay-up-to-date) says how to get the latest.
