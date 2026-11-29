import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const reap = fileURLToPath(new URL("seed-reap.sh", import.meta.url));
const watch = fileURLToPath(new URL("seed-watch.sh", import.meta.url));
const skip = process.platform !== "linux" && "reads /proc";

/**
 * Starts a process that sleeps, tagged with the seed run's mark.
 *
 * @param {string} run The seed run's tag.
 * @returns {number} The process's PID.
 */
function tagged(run) {
  const child = spawn("sleep", ["300"], {
    env: { ...process.env, DMS_SEED_RUN: run },
    stdio: "ignore",
  });
  child.unref();
  assert.ok(child.pid, "sleep did not start");
  return child.pid;
}

/**
 * Checks that a process runs.
 *
 * @param {number} pid The process.
 * @returns {boolean} Whether it runs.
 */
function runs(pid) {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
}

/**
 * Waits until none of the processes runs.
 *
 * @param {number[]} pids The processes.
 * @param {number} ms How long to wait.
 * @returns {Promise<boolean>} Whether they all ended in time.
 */
async function ended(pids, ms) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (!pids.some(runs)) return true;
    await sleep(100);
  }
  return false;
}

await test(
  "the reaper ends every tagged process but the one it spares, without a watcher",
  { skip },
  async () => {
    const run = randomUUID();
    const spared = tagged(run);
    const others = [tagged(run), tagged(run)];
    const untagged = tagged(randomUUID());
    const reaper = spawn("sh", [reap, run, String(spared)], {
      stdio: "ignore",
    });
    await once(reaper, "exit");
    assert.ok(
      await ended(others, 1000),
      "a tagged process outlived the reaper",
    );
    assert.ok(runs(spared), "the reaper ended the process it spares");
    assert.ok(runs(untagged), "the reaper ended a process of another run");
    process.kill(spared);
    process.kill(untagged);
  },
);

await test(
  "the watcher reaps the seed and what it started once the seed's parent is gone",
  { skip },
  async () => {
    const run = randomUUID();
    const parent = spawn(
      "sh",
      ["-c", "sleep 300 & echo $! $(cut -d ' ' -f 22 /proc/$!/stat); wait"],
      {
        env: { ...process.env, DMS_SEED_RUN: run },
        stdio: ["ignore", "pipe", "ignore"],
      },
    );
    assert.ok(parent.pid, "the parent did not start");
    /** @type {unknown} */
    const line = await new Promise((resolve) =>
      parent.stdout.once("data", resolve),
    );
    const [seed, born] = String(line).trim().split(" ").map(Number);
    assert.ok(seed && born, "the parent did not report the seed");
    const started = tagged(run);
    const watcher = spawn(
      "sh",
      [watch, run, String(seed), String(born), String(parent.pid)],
      { stdio: "ignore" },
    );
    await sleep(1500);
    assert.ok(
      runs(seed) && runs(started),
      "the watcher reaped while the seed's parent ran",
    );
    parent.kill("SIGKILL");
    assert.ok(
      await ended([seed, started], 6000),
      "the seed outlived its parent by more than 6 s",
    );
    await once(watcher, "exit");
  },
);

await test(
  "the watcher takes a live PID with another start time for a seed that is gone",
  { skip },
  async () => {
    const run = randomUUID();
    const reused = tagged(run);
    const watcher = spawn(
      "sh",
      [watch, run, String(reused), "1", String(process.pid)],
      { stdio: "ignore" },
    );
    assert.ok(
      await ended([reused], 6000),
      "the watcher kept waiting on a reused PID",
    );
    await once(watcher, "exit");
  },
);
