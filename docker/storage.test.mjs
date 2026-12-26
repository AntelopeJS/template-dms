import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const DAY_IN_SECONDS = 24 * 60 * 60;

await test("an upload no one saves expires after a day, not never", async () => {
  Object.assign(globalThis, {
    __dirname: fileURLToPath(new URL("..", import.meta.url)),
  });
  const { default: config } = await import("../antelope.config.ts");
  assert.partialDeepStrictEqual(config, {
    modules: {
      "file-storage-local": { config: { stagingExpiration: DAY_IN_SECONDS } },
    },
  });
});
