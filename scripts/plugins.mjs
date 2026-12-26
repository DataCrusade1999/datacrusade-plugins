// What the scripts here know about the plugins: their version, and the last one that was released.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";

export const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

export function plugins() {
  return readdirSync("plugins", { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(`plugins/${d.name}/.claude-plugin/plugin.json`))
    .map(({ name }) => {
      const { version } = JSON.parse(readFileSync(`plugins/${name}/.claude-plugin/plugin.json`, "utf8"));
      const tag = `${name}--v${version}`;
      const tags = git("tag", "--list", `${name}--v*`, "--sort=-v:refname").split("\n").filter(Boolean);
      return { name, version, tag, dir: `plugins/${name}`, archive: `${name}-${version}.tar.gz`, isNew: !tags.includes(tag), last: tags.find((t) => t !== tag) };
    });
}
