import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

/**
 * Reads a file at the project root.
 *
 * @param {string} path The path relative to the project root.
 * @returns {Promise<string>} The file's text.
 */
function readRoot(path) {
  return readFile(
    fileURLToPath(new URL(`../${path}`, import.meta.url)),
    "utf8",
  );
}

await test("pnpm install links the dms skill for Codex and Claude Code, so a dropped postinstall leaves it missing", async () => {
  assert.match(await readRoot(".agents/skills/dms/SKILL.md"), /^name:\s*dms$/m);
  assert.match(await readRoot(".claude/skills/dms/SKILL.md"), /^name:\s*dms$/m);
});

await test("pnpm dev syncs after the modules install, so the cached modules' skills stay unlinked without it", async () => {
  const pkg = await readRoot("package.json");
  assert.match(
    pkg,
    /"dev":\s*"ajs project modules install && agent-skills sync && ajs project run -w"/,
  );
});
