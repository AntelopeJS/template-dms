import { text } from "node:stream/consumers";

/**
 * The push credential AntelopeJS Cloud answers for this environment's repository.
 *
 * @typedef {{ username: string, password: string, expiresAt: string }} CloudCredential
 */

/**
 * Checks that a decoded response body is a credential with a non-empty username and password.
 *
 * @param {unknown} value The decoded response body.
 * @returns {value is CloudCredential} Whether the body is a usable credential.
 */
function isCloudCredential(value) {
  return (
    typeof value === "object" &&
    value !== null &&
    "username" in value &&
    "password" in value &&
    "expiresAt" in value &&
    typeof value.username === "string" &&
    value.username !== "" &&
    typeof value.password === "string" &&
    value.password !== "" &&
    typeof value.expiresAt === "string"
  );
}

/**
 * Asks AntelopeJS Cloud for a push credential and writes it in git's credential format.
 *
 * @param {string} url The environment's git-credential route.
 * @param {string} token The environment's Cloud token.
 * @returns {Promise<void>} Resolves once the credential is written or the refusal reported on stderr.
 */
async function writeCredential(url, token) {
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  });
  const body = response.status === 200 ? await response.json() : undefined;
  if (!isCloudCredential(body)) {
    console.error(
      `git-credential: ${url} answered ${response.status} without a credential`,
    );
    return;
  }
  const lines = [`username=${body.username}`, `password=${body.password}`];
  const expiry = Date.parse(body.expiresAt);
  if (!Number.isNaN(expiry)) {
    lines.push(`password_expiry_utc=${Math.floor(expiry / 1000)}`);
  }
  process.stdout.write(`${lines.join("\n")}\n`);
}

const {
  ANTELOPE_CLOUD_API_URL: apiUrl,
  ANTELOPE_CLOUD_TOKEN: token,
  ANTELOPE_CLOUD_PROJECT_ID: projectId,
  ANTELOPE_CLOUD_ENVIRONMENT_ID: environmentId,
} = process.env;

if (
  process.argv[2] === "get" &&
  apiUrl &&
  token &&
  projectId &&
  environmentId
) {
  const attributes = new Set((await text(process.stdin)).split("\n"));
  if (attributes.has("protocol=https") && attributes.has("host=github.com")) {
    const url = `${apiUrl.replace(/\/+$/, "")}/api/cloud/projects/${encodeURIComponent(projectId)}/environments/${encodeURIComponent(environmentId)}/git-credential`;
    try {
      await writeCredential(url, token);
    } catch (error) {
      console.error(`git-credential: ${url} failed: ${String(error)}`);
    }
  }
}
