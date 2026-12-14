import { antelopeKnipConfig } from "@antelopejs/tooling-configs/knip";

export default antelopeKnipConfig({
  entry: ["antelope.config.ts"],
  /** The DMS assistant runs the `codex` binary from this project's `node_modules`; no source file imports it. */
  ignoreDependencies: ["@openai/codex"],
});
