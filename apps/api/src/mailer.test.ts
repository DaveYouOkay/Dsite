import { describe, expect, it } from 'vitest';
import { mailerConfigFromEnv, missingMailerSettings } from './mailer.js';

const missing = (env: NodeJS.ProcessEnv) => missingMailerSettings(mailerConfigFromEnv(env));

describe('mailer settings', () => {
  it('lists what is missing, treating empty values (compose defaults) as missing', () => {
    expect(missing({ SMTP_HOST: '', SMTP_USER: '', SMTP_PASS: '', CONTACT_TO: '' })).toEqual([
      'SMTP_HOST',
      'SMTP_FROM',
      'CONTACT_TO',
    ]);
    expect(missing({ SMTP_HOST: 'smtp.example', SMTP_USER: 'me@example.com' })).toEqual([
      'SMTP_PASS',
    ]);
  });

  it('accepts a mailbox login, which also serves as sender and recipient', () => {
    expect(
      missing({ SMTP_HOST: 'smtp.example', SMTP_USER: 'me@example.com', SMTP_PASS: 'secret' }),
    ).toEqual([]);
  });

  it('accepts a relay without login', () => {
    expect(
      missing({ SMTP_HOST: 'relay', SMTP_FROM: 'a@example.com', CONTACT_TO: 'b@example.com' }),
    ).toEqual([]);
  });
});
