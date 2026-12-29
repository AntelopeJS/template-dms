import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import {
  chmod,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import mcpJson from "../.mcp.json" with { type: "json" };

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const REQUEST = '{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n';
const skip =
  process.platform !== "linux" &&
  "the folders service runs in a Linux container";

const FAKE_DOCKER = `#!/usr/bin/env node
console.log(process.cwd());
console.log(process.argv.slice(2).join(" "));
process.stdin.pipe(process.stdout);
`;

/**
 * @param {string} command
 * @param {string[]} args
 * @param {string} cwd
 * @param {string} [input]
 * @returns {Promise<{ code: number | null, stdout: string, stderr: string }>}
 */
async function run(command, args, cwd, input = "") {
  const env = { ...process.env, PATH: `${cwd}/bin:${process.env.PATH}` };
  const child = spawn(command, args, { cwd, env });
  child.stdin.on("error", () => {});
  child.stdin.end(input);
  const [stdout, stderr] = await Promise.all([
    text(child.stdout),
    text(child.stderr),
    once(child, "close"),
  ]);
  return { code: child.exitCode, stdout, stderr };
}

await test(
  "an agent on the host reaches the container's MCP bridge, not a launcher only the node_modules volume holds",
  { skip },
  async () => {
    const project = await realpath(await mkdtemp(join(tmpdir(), "mcp-")));
    await cp(join(ROOT, "docker"), join(project, "docker"), {
      recursive: true,
    });
    await mkdir(join(project, "bin"));
    await writeFile(join(project, "bin", "docker"), FAKE_DOCKER);
    await chmod(join(project, "bin", "docker"), 0o755);

    const compose = await readFile(join(ROOT, "compose.yaml"), "utf8");
    const command = /^ {6}- (mkdir .*)$/m.exec(compose)?.[1] ?? "";
    const folders = await run(
      "sh",
      ["-c", command.replaceAll("$$", "$")],
      project,
    );
    assert.equal(folders.code, 0, folders.stderr);

    const { dms } = mcpJson.mcpServers;
    const agent = await run(
      dms.command,
      [...dms.args, "--access=safe"],
      project,
      REQUEST,
    );
    assert.equal(agent.code, 0, agent.stderr);
    assert.equal(
      agent.stdout,
      `${project}\ncompose exec -T -u node dms node ${dms.args[0]} --access=safe\n${REQUEST}`,
    );
  },
);
