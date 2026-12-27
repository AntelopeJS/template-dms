import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

await test("the local image takes pnpm from package.json, not a version of its own that falls behind", async () => {
  const dockerfile = await readFile(
    new URL("../local.Dockerfile", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(dockerfile, /pnpm@\d/);
  assert.match(dockerfile, /^COPY package\.json /m);
});
