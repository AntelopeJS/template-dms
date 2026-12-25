import { Logging } from "@antelopejs/interface-core/logging";
import { GetRuntimeInfo } from "@antelopejs/interface-core/runtime";

const DEFAULT_SMTP_PORT = 587;

function usesTestMailbox() {
  return !process.env.SMTP_HOST;
}

/**
 * The config variables the `nodemailer` entry of `antelope.config.ts` reads. They
 * are computed at each start, so a build follows the environment it starts in.
 */
export function provide() {
  return {
    MAIL_ETHEREAL: usesTestMailbox(),
    SMTP_PORT: Number(process.env.SMTP_PORT) || DEFAULT_SMTP_PORT,
  };
}

export function construct(): void {}

export async function start(): Promise<void> {
  const { dev } = await GetRuntimeInfo();
  if (!dev && usesTestMailbox()) {
    Logging.Warn(
      "SMTP_HOST is not set: every e-mail goes to a temporary test mailbox at Ethereal (ethereal.email), a third party, and none reaches its recipient. Set SMTP_HOST to your SMTP server.",
    );
  }
}
