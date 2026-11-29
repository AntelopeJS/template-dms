import { readFileSync } from "node:fs";
import { createServer } from "node:http";

/**
 * Reads the boot step that `workspace.sh` and `start.sh` last wrote.
 *
 * @param {string | undefined} file The step file, or undefined when none was given.
 * @returns {string} The step, or "Starting" while the file is missing or empty.
 */
function currentStep(file) {
  try {
    return (file && readFileSync(file, "utf8").trim()) || "Starting";
  } catch {
    return "Starting";
  }
}

/**
 * Escapes the characters HTML gives a meaning to.
 *
 * @param {string} text The text to put in the page.
 * @returns {string} The text with `&`, `<`, `>` and `"` as character references.
 */
function escapeHtml(text) {
  return text.replace(
    /[&<>"]/g,
    (character) => `&#${character.charCodeAt(0)};`,
  );
}

const stepFile = process.argv[2];

createServer((request, response) => {
  const step = currentStep(stepFile);
  const url = URL.parse(request.url ?? "/", "http://placeholder");
  if (url === null) {
    response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Bad request target\n");
    return;
  }
  const { pathname } = url;
  if (pathname === "/api" || pathname.startsWith("/api/")) {
    response.writeHead(503, {
      "Content-Type": "text/plain; charset=utf-8",
      "Retry-After": "5",
    });
    response.end(`Starting your DMS: ${step}\n`);
    return;
  }
  response.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="5"><title>Starting your DMS</title></head><body><h1>Starting your DMS</h1><p>${escapeHtml(step)}</p></body></html>\n`,
  );
}).listen(Number(process.env.PORT || 3001), process.env.HOST || "0.0.0.0");
