import { Logging } from "@antelopejs/interface-core/logging";
import { GetRuntimeInfo } from "@antelopejs/interface-core/runtime";
import { configVars, usesTestMailbox } from "./config-vars.ts";

export const provide = configVars;

export function construct(): void {}

export async function start(): Promise<void> {
  const { dev } = await GetRuntimeInfo();
  if (!dev && usesTestMailbox()) {
    Logging.Warn(
      "SMTP_HOST is not set: every e-mail goes to a temporary test mailbox at Ethereal (ethereal.email), a third party, and none reaches its recipient. Set SMTP_HOST to your SMTP server.",
    );
  }
}
