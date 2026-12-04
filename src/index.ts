import { Logging } from "@antelopejs/interface-core/logging";
import "./home";

interface TemplateDmsConfig {
  /** `SMTP_HOST` in production, `""` when it is unset, and absent in the other environments. */
  smtpHost?: string;
}

export function construct(config: TemplateDmsConfig = {}): void {
  if (config.smtpHost === "") {
    Logging.Warn(
      "[Email] SMTP_HOST is not set: this production start sends no email, and every send fails. Set SMTP_HOST, SMTP_USER, SMTP_PASSWORD and SMTP_FROM to send through your SMTP server.",
    );
  }
}

export async function start(): Promise<void> {}
