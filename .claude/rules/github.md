---
paths:
  - .github/**
  - scripts/**
  - .coderabbit.yaml
---

# `.github/` and `scripts/`

- **Actions** are pinned by full commit SHA, with the version in a comment, and only `actions/*`, `github/*` and `ossf/*` are allowed. *(Held by the repo's Actions settings.)*
- **Permissions:** `contents: read` for a whole workflow. A job that needs more asks for it itself.
- **No text from outside in a script.** Pass titles, branch names and bodies through `env`, never straight into `run`.
- **Required checks** are listed by name in the rulesets `dev-pull-requests` and `main-promotion`. Rename a job in both at the same time, or every pull request waits forever. Add a new one to the rulesets once it is on `dev`. `works on Windows` and `works on macOS` are not among them, on purpose: a failure there still gets fixed before a release.
- **`works on macOS`, `works on Linux` and `works on Windows`** run the tests of every script that ships, with the oldest Node.js that it supports.
- **Every job writes a summary** that someone can read without opening the log: what was checked, the result, and what to do if it failed.
- **`working-rules.yml`** runs `dev`'s copy of Foreman Guard, so a pull request can't change the check it is judged by. A change to the guard shows up there only after its merge.
- **Releases** are made by `plugins.yml` alone, on a push to `main`: one tag, archive and provenance record for each plugin with a new version. A tag can't be moved or deleted, so a wrong release is fixed with a higher version.
- **Dependabot** comes once a month, in groups. Security updates come at once.
- `.coderabbit.yaml` keeps CodeRabbit to real problems. Don't turn its extras on.
