import nodemailer from 'nodemailer';
import type { ContactMessage } from './app.js';

export interface Mailer {
  send(msg: ContactMessage): Promise<void>;
}

export interface MailerConfig {
  host?: string;
  port: number;
  user?: string;
  pass?: string;
  from?: string;
  to?: string;
}

export function mailerConfigFromEnv(env: NodeJS.ProcessEnv = process.env): MailerConfig {
  return {
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT ?? 465),
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.SMTP_FROM || env.SMTP_USER,
    to: env.CONTACT_TO || env.SMTP_USER,
  };
}

/** Names of the settings still needed to really send mail (empty: ready). */
export const missingMailerSettings = (cfg: MailerConfig): string[] => [
  ...(cfg.host ? [] : ['SMTP_HOST']),
  ...(cfg.from ? [] : ['SMTP_FROM']),
  ...(cfg.to ? [] : ['CONTACT_TO']),
  ...(cfg.user && !cfg.pass ? ['SMTP_PASS'] : []),
];

const format = (m: ContactMessage) =>
  [`Name: ${m.name}`, `Email: ${m.email}`, `Language: ${m.lang}`, '', m.message].join('\n');

/** SMTP mailer (works with an OVH mailbox: ssl0.ovh.net:465). Falls back to console in dev. */
export function createMailer(cfg: MailerConfig): Mailer {
  if (!cfg.host || !cfg.to) {
    console.warn('[mailer] SMTP not configured: messages will be logged, not sent.');
    return {
      async send(m) {
        console.info('[mailer] (dev) new contact message\n' + format(m));
      },
    };
  }

  const transport = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465,
    auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined,
  });

  return {
    async send(m) {
      await transport.sendMail({
        from: cfg.from,
        to: cfg.to,
        replyTo: { name: m.name, address: m.email },
        subject: `[Portfolio] ${m.name}`,
        text: format(m),
      });
    },
  };
}
