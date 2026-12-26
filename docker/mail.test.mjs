import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { afterEach, test } from "node:test";
import { ImplementInterface } from "@antelopejs/interface-core";
import listener from "@antelopejs/interface-core/logging/listener";
import runtime from "@antelopejs/interface-core/runtime";
import manifest from "../package.json" with { type: "json" };
import { provide, start } from "../src/index.ts";

/**
 * Starts the project's module and returns what it logged.
 *
 * @param {boolean} dev Whether the project runs from its sources, not a build.
 * @returns {Promise<string>} The logged text.
 */
async function startupLog(dev) {
  ImplementInterface(runtime, {
    GetRuntimeInfo: () =>
      Promise.resolve({ dev, projectPath: ".", env: "test" }),
    RegisterDevServer: () => Promise.resolve(),
  });
  let text = "";
  listener.default.register(({ args }) => {
    text += args.join(" ");
  });
  await start();
  return text;
}

afterEach(() => {
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_PORT;
});

await test("mail goes to the test mailbox only while no SMTP server is set, not whatever the environment says", () => {
  assert.equal(provide().MAIL_ETHEREAL, true);
  process.env.SMTP_HOST = "smtp.example.invalid";
  assert.equal(provide().MAIL_ETHEREAL, false);
});

await test("nodemailer gets the SMTP port as a number, which it requires, and 587 by default", () => {
  assert.equal(provide().SMTP_PORT, 587);
  process.env.SMTP_PORT = "2525";
  assert.equal(provide().SMTP_PORT, 2525);
});

await test("the dashboard finds every mail setting in the file package.json names, not a wrong path or a missing one", () => {
  const { configVars, configVarsFile } = manifest.antelopeJs;
  const published = execFileSync(
    "node",
    ["-p", `Object.keys(require("./${configVarsFile}").configVars()).join()`],
    { encoding: "utf8" },
  );
  assert.equal(published.trim(), configVars.join());
});

await test("a production start on the test mailbox says so, and no other start does", async () => {
  assert.match(await startupLog(false), /SMTP_HOST is not set/);
  assert.equal(await startupLog(true), "");
  process.env.SMTP_HOST = "smtp.example.invalid";
  assert.equal(await startupLog(false), "");
});
