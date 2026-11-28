import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { connect, createServer } from "node:net";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const placeholder = fileURLToPath(new URL("placeholder.mjs", import.meta.url));

/**
 * Checks that a server's address is a TCP address with a port number.
 *
 * @param {ReturnType<import("node:net").Server["address"]>} address The server's address.
 * @returns {address is import("node:net").AddressInfo} Whether the address carries a port.
 */
function isTcpAddress(address) {
  return (
    typeof address === "object" &&
    address !== null &&
    typeof address.port === "number"
  );
}

/**
 * Finds a TCP port nothing listens on.
 *
 * @returns {Promise<number>} The port.
 */
async function freePort() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  server.close();
  assert.ok(isTcpAddress(address), "the server has no TCP address");
  return address.port;
}

/**
 * Sends one raw HTTP/1.1 request, so the request target reaches the server unnormalized.
 *
 * @param {number} port The server's port.
 * @param {string} target The request target, as the request line carries it.
 * @returns {Promise<number | undefined>} The response status, or undefined when the connection failed or closed without one.
 */
async function statusOf(port, target) {
  return new Promise((resolve) => {
    const socket = connect(port, "127.0.0.1", () => {
      socket.end(
        `GET ${target} HTTP/1.1\r\nHost: placeholder\r\nConnection: close\r\n\r\n`,
      );
    });
    let received = "";
    socket.setEncoding("utf8");
    socket.on("data", (chunk) => {
      received += chunk;
    });
    socket.on("error", () => resolve(undefined));
    socket.on("close", () => {
      const status = /^HTTP\/1\.1 (\d{3}) /.exec(received)?.[1];
      resolve(status === undefined ? undefined : Number(status));
    });
  });
}

/**
 * Starts the placeholder on a free port and waits until it answers.
 *
 * @param {import("node:test").TestContext} t The test, which stops the placeholder when it ends.
 * @returns {Promise<number>} The placeholder's port.
 */
async function startPlaceholder(t) {
  const port = await freePort();
  const child = spawn(process.execPath, [placeholder], {
    env: { ...process.env, PORT: String(port), HOST: "127.0.0.1" },
    stdio: "ignore",
  });
  t.after(() => child.kill());
  for (let attempt = 0; attempt < 100; attempt++) {
    if ((await statusOf(port, "/")) === 200) return port;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("the placeholder did not answer");
}

await test("the placeholder answers a malformed request target with an error and keeps serving", async (t) => {
  const port = await startPlaceholder(t);
  for (const target of ["//", "///", "http://["]) {
    const status = await statusOf(port, target);
    assert.ok(
      status !== undefined && status >= 400 && status < 500,
      `${target} answered ${status}`,
    );
  }
  assert.equal(await statusOf(port, "/"), 200);
});

await test("the placeholder answers 503 on the API and 200 on the dashboard", async (t) => {
  const port = await startPlaceholder(t);
  assert.equal(await statusOf(port, "/api/session"), 503);
  assert.equal(await statusOf(port, "/apis"), 200);
});
