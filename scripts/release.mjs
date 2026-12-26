#!/usr/bin/env node
// Releases each plugin whose version has no tag yet.
//   node scripts/release.mjs pack              builds dist/<name>-<version>.tar.gz; pull requests run this too
//   node scripts/release.mjs publish <bundle>  creates the releases, with the archive and its signed provenance
//   node scripts/release.mjs verify            downloads what this commit released and checks it as anyone else would
// Releases are immutable, so each one is made as a draft, filled, and only then published.
import { execFileSync } from "node:child_process";
import { appendFileSync, copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { git, notes, plugins } from "./plugins.mjs";

const [, , step, bundle] = process.argv;
const fresh = plugins().filter((p) => p.isNew);
const gh = (...args) => execFileSync("gh", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

if (step === "pack") {
  mkdirSync("dist", { recursive: true });
  for (const p of fresh) git("archive", "--format=tar.gz", `--prefix=${p.name}/`, "-o", `dist/${p.archive}`, `HEAD:${p.dir}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `names=${fresh.map((p) => p.name).join(",")}\n`);
  console.log(fresh.length ? `Packed ${fresh.map((p) => p.archive).join(", ")}` : "No new version");
} else if (step === "publish") {
  const repo = process.env.GITHUB_REPOSITORY;
  for (const p of fresh) {
    // A run that stopped half-way leaves a draft. It has no tag yet, so it can go.
    let draft = "";
    try {
      draft = gh("release", "view", p.tag, "--json", "isDraft", "--jq", ".isDraft");
    } catch (error) {
      if (!String(error.stderr).includes("release not found")) throw error;
    }
    if (draft === "false") continue;
    if (draft === "true") gh("release", "delete", p.tag, "--yes");

    copyFileSync(bundle, `dist/${p.archive}.sigstore.json`);
    writeFileSync("dist/notes.md", `## What changed

${notes(p.dir, p.version)}
${p.last ? `\n[Every commit in this repo since the last release](https://github.com/${repo}/compare/${p.last}...${p.tag})\n` : ""}
## Get it

In Claude Code:

\`\`\`
/plugin marketplace add ${repo}
/plugin install ${p.name}@datacrusade-plugins
\`\`\`

Already installed? \`claude plugin update ${p.name}@datacrusade-plugins\`

<details>
<summary>Check that this release is genuine</summary>

The archive below holds the plugin's files. This shows that it was built from this repo by its own workflow:

\`\`\`bash
gh release download ${p.tag} -R ${repo} -p "${p.archive}"
gh attestation verify ${p.archive} -R ${repo} \\
  --signer-workflow ${repo}/.github/workflows/plugins.yml --source-ref refs/heads/main
\`\`\`

</details>
`);
    gh("release", "create", p.tag, `dist/${p.archive}`, `dist/${p.archive}.sigstore.json`, "--draft", "--target", process.env.GITHUB_SHA, "--title", `${p.name} ${p.version}`, "--notes-file", "dist/notes.md");
    gh("release", "edit", p.tag, "--draft=false");
    console.log(`Released ${p.tag}`);
  }
} else if (step === "verify") {
  const repo = process.env.GITHUB_REPOSITORY;
  const here = git("tag", "--points-at", "HEAD").split("\n");
  const out = plugins().filter((p) => here.includes(p.tag));
  if (!out.length) console.log("This commit released nothing");
  for (const p of out) {
    gh("release", "download", p.tag, "-R", repo, "-p", p.archive, "-D", "dist");
    gh("attestation", "verify", `dist/${p.archive}`, "-R", repo, "--signer-workflow", `${repo}/.github/workflows/plugins.yml`, "--source-ref", "refs/heads/main");
    if (gh("api", `repos/${repo}/releases/tags/${p.tag}`, "--jq", ".immutable") !== "true") throw new Error(`${p.tag} can still be changed. Turn on immutable releases in the repo's settings.`);
    console.log(`${p.tag} is genuine and can't be changed`);
  }
} else {
  console.error("Usage: release.mjs pack | publish <bundle> | verify");
  process.exit(2);
}
