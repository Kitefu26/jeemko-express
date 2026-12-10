import { createHash } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { hash } from 'argon2';
import { PasswordUtil } from './password.util.js';

describe('PasswordUtil', () => {
  const development = new PasswordUtil(new ConfigService({ NODE_ENV: 'development' }));
  const production = new PasswordUtil(new ConfigService({ NODE_ENV: 'production' }));

  it('uses Argon2id in development and accepts existing Argon2 hashes', async () => {
    const password = 'existing-password';
    const existingHash = await hash(password);

    await expect(development.hash(password)).resolves.toMatch(/^\$argon2id\$/);
    await expect(development.verify(existingHash, password)).resolves.toBe(true);
    await expect(development.verify(existingHash, 'wrong-password')).resolves.toBe(false);
  });

  it('keeps legacy development passwords and refresh tokens usable in development only', async () => {
    const value = 'legacy-value';
    const digest = createHash('sha256').update(value + 'dev-salt').digest('hex');
    const legacyHash = `dev$${digest}`;

    await expect(development.verify(legacyHash, value)).resolves.toBe(true);
    await expect(development.verify(legacyHash, 'wrong-value')).resolves.toBe(false);
    await expect(production.verify(legacyHash, value)).resolves.toBe(false);
    await expect(production.verify('$argon2id$invalid', value)).resolves.toBe(false);
  });
});
