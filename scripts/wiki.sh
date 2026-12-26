#!/usr/bin/env bash
# Makes the wiki at $WIKI the same as the folder wiki/, in one commit, and says what changed. $PAGES is its address for people.
set -euo pipefail
: "${WIKI:?}" "${PAGES:?}"
from=$PWD
sha=$(git rev-parse HEAD)
copy=$(mktemp -d)
summary=${GITHUB_STEP_SUMMARY:-/dev/stdout}
trap '[ $? = 0 ] || printf "## ❌ The wiki was not published\n\nIt still shows the old pages. The log of this step says why. Fix that, then run this workflow again from the Actions tab.\n" >> "$summary"' EXIT

[ -f wiki/Home.md ] || { echo "wiki/Home.md is missing, so nothing is published." >&2; exit 1; }
git clone --quiet --depth 1 "$WIKI" "$copy"
cd "$copy"
git rm -rq --ignore-unmatch .
cp -R "$from/wiki/." .
git add -A
if git diff --cached --quiet; then
  printf '## ✅ The wiki is up to date\n\nNothing had changed.\n' >> "$summary"
  exit 0
fi
{
  printf '## 📖 The wiki is published\n\n[Open the wiki](%s)\n\n| Change | File |\n|---|---|\n' "$PAGES"
  git diff --cached --name-status --no-renames | sed -e 's/^A\t/| Added | /' -e 's/^M\t/| Changed | /' -e 's/^D\t/| Removed | /' -e 's/$/ |/'
} > "$copy.md"
git -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
  commit --quiet -m "Publish wiki/ from ${sha:0:7}"
git push --quiet origin HEAD
cat "$copy.md" >> "$summary"
