const DEFAULT_SMTP_PORT = 587;

export function usesTestMailbox() {
  return !process.env.SMTP_HOST;
}

/**
 * The config variables the `nodemailer` entry of `antelope.config.ts` reads. They
 * are computed at each start, so a build follows the environment it starts in.
 */
export function configVars() {
  return {
    MAIL_ETHEREAL: usesTestMailbox(),
    SMTP_PORT: Number(process.env.SMTP_PORT) || DEFAULT_SMTP_PORT,
  };
}
