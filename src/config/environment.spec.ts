import {
  parseCorsOrigins,
  parseTrustProxy,
  validateEnvironment,
} from './environment.js';

const strongEnvironment = {
  NODE_ENV: 'production',
  DB_PASSWORD: 'production-database-password',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  OTP_HASH_SECRET: 'c'.repeat(32),
  OTP_REGISTRATION_TOKEN_SECRET: 'd'.repeat(32),
  OTP_DELIVERY_PROVIDER: 'orange',
  ORANGE_SMS_CLIENT_ID: 'client-id',
  ORANGE_SMS_CLIENT_SECRET: 'client-secret',
  ORANGE_SMS_SENDER_ADDRESS: 'tel:+2210000',
  CORS_ORIGINS: 'https://admin.example.test',
};

describe('production environment', () => {
  it('normalizes a valid production configuration', () => {
    expect(validateEnvironment(strongEnvironment)).toMatchObject({
      NODE_ENV: 'production',
      PORT: 3000,
      DB_PORT: 5432,
      DB_SSL: false,
      OTP_DELIVERY_PROVIDER: 'orange',
      TRACKING_REDIS_TTL_SECONDS: 300,
    });
  });

  it.each([
    ['JWT_ACCESS_SECRET', undefined],
    ['DB_PASSWORD', ''],
    ['OTP_DELIVERY_PROVIDER', 'development'],
    ['ORANGE_SMS_CLIENT_SECRET', undefined],
    ['CORS_ORIGINS', '*'],
  ])('rejects an unsafe %s', (key, value) => {
    expect(() =>
      validateEnvironment({ ...strongEnvironment, [key]: value }),
    ).toThrow();
  });

  it('rejects short or reused production secrets', () => {
    expect(() =>
      validateEnvironment({ ...strongEnvironment, JWT_ACCESS_SECRET: 'short' }),
    ).toThrow(/32 caractères/);
    expect(() =>
      validateEnvironment({
        ...strongEnvironment,
        JWT_REFRESH_SECRET: strongEnvironment.JWT_ACCESS_SECRET,
      }),
    ).toThrow(/distincts/);
  });

  it('validates explicit CORS origins and controlled proxy values', () => {
    expect(parseCorsOrigins('http://localhost:3001')).toEqual([
      'http://localhost:3001',
    ]);
    expect(() =>
      parseCorsOrigins('http://admin.example.test', true),
    ).toThrow(/HTTPS/);
    expect(parseTrustProxy('1')).toBe(1);
    expect(parseTrustProxy('loopback')).toBe('loopback');
    expect(parseTrustProxy('false')).toBe(false);
    expect(() => parseTrustProxy('true')).toThrow();
  });
});
