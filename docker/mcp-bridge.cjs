const { spawn } = require("node:child_process");
const path = require("node:path");

const COMMAND =
  "compose exec -T -u node dms node node_modules/.cache/dms/mcp-bridge.cjs";

spawn("docker", [...COMMAND.split(" "), ...process.argv.slice(2)], {
  cwd: path.join(__dirname, "../../.."),
  stdio: "inherit",
}).on("exit", (code) => {
  process.exitCode = code ?? 1;
});
