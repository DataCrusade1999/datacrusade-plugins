#!/bin/sh
# Runs beside guard.mjs, before each command. If Node.js is missing or too old, guard.mjs can't start, and Claude Code
# then lets the command through. So this blocks what could be a merge, a release or a push, but only in a repo with
# working rules. Every other command, and every other repo, goes on as if the plugin weren't there.
RULES=.github/foreman.json

# Without the folders and Claude's own description, which say nothing about what the command does.
# Then without quotes and backslashes, so that they can't split a word.
LC_ALL=C sed -E 's/"(cwd|transcript_path|description)": *"([^"\\]|\\.)*"//g' | tr -d "\"'\`^\\\\" | grep -Eiq 'merge|release|push|ship|promote|publish|refs|graphql|create_or_update|delete_file' || exit 0
node -e 'process.exit(parseInt(process.versions.node) < 20 ? 1 : 0)' >/dev/null 2>&1 && exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
until [ -e .git ] || [ -f "$RULES" ]; do
  here=$PWD
  cd ..
  [ "$PWD" = "$here" ] && exit 0 # the top: no repo
done

found=
[ -f "$RULES" ] && found=yes
for branch in HEAD dev develop; do # as guard.mjs does, for a checked-out branch without the file
  [ -n "$found" ] || [ -z "$(git ls-tree --name-only "refs/remotes/origin/$branch" "$RULES" 2>/dev/null)" ] || found=yes
done
[ -n "$found" ] || exit 0

echo "This repo has working rules in $RULES, and Foreman Guard needs Node.js 20 or later to check them. It can't find one, so it blocks whatever could be a merge, a release or a push here. Everything else still works. Tell the user, and let them choose: install Node.js from https://nodejs.org and start Claude Code again, or turn Foreman Guard off in /plugin. Do not look for another way to run this." >&2
exit 2
