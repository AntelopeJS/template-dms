import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

await test("each project's Compose stack is named after its folder, so two projects never share a database volume", async () => {
  const compose = await readFile(
    new URL("../compose.yaml", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(compose, /^name:/m);
});
