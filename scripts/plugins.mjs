// What the scripts here know about the plugins: their version, and the last one that was released.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";

export const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

/** What a plugin's CHANGELOG.md says about a version. Every heading with a version number starts a section, in a code block too. */
export function notes(dir, version) {
  const text = existsSync(`${dir}/CHANGELOG.md`) ? readFileSync(`${dir}/CHANGELOG.md`, "utf8") : "";
  const [, ...parts] = text.split(/^##\s+\[?(\d+\.\d+\.\d+[\w.+-]*).*$/m); // a version, its text, the next version, its text ...
  const at = parts.findIndex((part, i) => i % 2 === 0 && part === version);
  return at < 0 ? "" : parts[at + 1].trim();
}

/** Every plugin whose plugin.json can be read; check.mjs reports the others. */
export function plugins() {
  return readdirSync("plugins", { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(`plugins/${d.name}/.claude-plugin/plugin.json`))
    .flatMap(({ name }) => {
      let version;
      try {
        ({ version } = JSON.parse(readFileSync(`plugins/${name}/.claude-plugin/plugin.json`, "utf8")));
      } catch {
        return [];
      }
      const tag = `${name}--v${version}`;
      const tags = git("tag", "--list", `${name}--v*`, "--sort=-v:refname").split("\n").filter(Boolean);
      return { name, version, tag, dir: `plugins/${name}`, archive: `${name}-${version}.tar.gz`, isNew: !tags.includes(tag), last: tags.find((t) => t !== tag) };
    });
}
