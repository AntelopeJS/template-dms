import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { chmod, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const START_SCRIPT = fileURLToPath(new URL("start.sh", import.meta.url));
const DEADLINE_MS = 10_000;
const skip = process.platform === "win32" && "start.sh runs in the container";

/** Stands for `ajs`: a backend that needs half a second to shut down, or a dashboard. */
const FAKE_AJS = `#!/usr/bin/env node
const fs = require("node:fs");
const role = process.argv[2] === "dms" ? "dashboard" : "backend";
process.on("SIGTERM", () => setTimeout(() => {
  fs.writeFileSync(role + ".stopped", "");
  process.exit(0);
}, role === "backend" ? 500 : 0));
const server = require("node:http").createServer((_, res) => res.end());
server.listen(0, () => {
  if (role === "backend") {
    const endpoints = [{ port: server.address().port }];
    fs.mkdirSync(".antelope", { recursive: true });
    fs.writeFileSync(".antelope/dev.json", JSON.stringify({ servers: { api: { endpoints } } }));
  }
  fs.writeFileSync(role + ".pid", String(process.pid));
});
`;

/** Stands for a failing `agent-skills sync` that records whether the backend was ready. */
const FAILING_SYNC = `#!/bin/sh
[ -f backend.pid ] && touch synced-when-ready
exit 1
`;

/**
 * Runs `start.sh` over a fake `ajs` and waits until both processes are up.
 *
 * @returns {Promise<{ script: import("node:child_process").ChildProcess, project: string }>}
 *   The running script and the folder it runs in.
 */
async function startProject() {
  const project = await mkdtemp(join(tmpdir(), "start-"));
  const bin = join(project, "node_modules", ".bin");
  await mkdir(bin, { recursive: true });
  await writeFile(join(bin, "ajs"), FAKE_AJS);
  await writeFile(join(bin, "pnpm"), "#!/bin/sh\n");
  await writeFile(join(bin, "agent-skills"), FAILING_SYNC);
  await chmod(join(bin, "agent-skills"), 0o755);
  await chmod(join(bin, "ajs"), 0o755);
  await chmod(join(bin, "pnpm"), 0o755);
  const script = spawn("sh", [START_SCRIPT], {
    cwd: project,
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
    stdio: "ignore",
    detached: true,
  });
  const started = Date.now();
  while (!existsSync(join(project, "dashboard.pid"))) {
    assert.ok(Date.now() - started < DEADLINE_MS, "the dashboard never ran");
    await delay(50);
  }
  return { script, project };
}

/**
 * Kills the script and every process it left running.
 *
 * @param {import("node:child_process").ChildProcess} script A script started in its own group.
 */
function killGroup(script) {
  try {
    process.kill(-Number(script.pid), "SIGKILL");
  } catch {
    script.kill("SIGKILL");
  }
}

/**
 * Waits for the script to end, and kills it when it does not.
 *
 * @param {import("node:child_process").ChildProcess} script The running script.
 * @returns {Promise<number | string | null>} Its exit code, or `"running"`.
 */
async function exitCode(script) {
  const timeout = new AbortController();
  const result = await Promise.race([
    once(script, "exit").then(() => script.exitCode),
    delay(DEADLINE_MS, "running", { signal: timeout.signal }),
  ]);
  timeout.abort();
  killGroup(script);
  return result;
}

await test(
  "a dead backend ends the container, not a dashboard that answers 502 for ever",
  { skip },
  async () => {
    const { script, project } = await startProject();
    const exited = exitCode(script);
    process.kill(
      Number(await readFile(join(project, "backend.pid"), "utf8")),
      "SIGKILL",
    );
    assert.equal(await exited, 137);
    assert.equal(existsSync(join(project, "dashboard.stopped")), true);
  },
);

await test(
  "stopping the container waits for the backend to shut down, not kills it midway",
  { skip },
  async () => {
    const { script, project } = await startProject();
    const exited = exitCode(script);
    script.kill("SIGTERM");
    assert.equal(await exited, 0);
    assert.equal(existsSync(join(project, "backend.stopped")), true);
  },
);

await test(
  "skills sync once the backend is ready, and a failed sync still starts the dashboard",
  { skip },
  async () => {
    const { script, project } = await startProject();
    const exited = exitCode(script);
    script.kill("SIGTERM");
    assert.equal(await exited, 0);
    assert.equal(existsSync(join(project, "synced-when-ready")), true);
  },
);
