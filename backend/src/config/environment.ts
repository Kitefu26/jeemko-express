const NODE_ENVIRONMENTS = ['development', 'test', 'production'] as const;
const SECRET_KEYS = [
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'OTP_HASH_SECRET',
  'OTP_REGISTRATION_TOKEN_SECRET',
] as const;

type Environment = Record<string, unknown>;

export function validateEnvironment(input: Environment): Environment {
  const environment = { ...input };
  const nodeEnvironment = optionalString(input, 'NODE_ENV') ?? 'development';
  if (!NODE_ENVIRONMENTS.includes(nodeEnvironment as never)) {
    throw new Error('NODE_ENV doit valoir development, test ou production');
  }

  environment.NODE_ENV = nodeEnvironment;
  environment.PORT = integer(input, 'PORT', 3000, 1, 65_535);
  environment.DB_HOST = optionalString(input, 'DB_HOST') ?? 'localhost';
  environment.DB_PORT = integer(input, 'DB_PORT', 5432, 1, 65_535);
  environment.DB_USERNAME = optionalString(input, 'DB_USERNAME') ?? 'postgres';
  const dbPassword = optionalString(input, 'DB_PASSWORD');
  environment.DB_PASSWORD = dbPassword === '' ? undefined : dbPassword;
  environment.DB_NAME = optionalString(input, 'DB_NAME') ?? 'jeemko_express';
  environment.DB_SSL = boolean(input, 'DB_SSL', false);
  environment.DB_SSL_CA = optionalString(input, 'DB_SSL_CA');

  for (const key of SECRET_KEYS) environment[key] = requiredString(input, key);

  const otpProvider = (
    optionalString(input, 'OTP_DELIVERY_PROVIDER') ?? 'development'
  ).toLowerCase();
  if (!['development', 'orange', 'twilio'].includes(otpProvider)) {
    throw new Error('OTP_DELIVERY_PROVIDER doit valoir development, orange ou twilio');
  }
  environment.OTP_DELIVERY_PROVIDER = otpProvider;
  environment.OTP_DEVELOPMENT_CODE = validateDevelopmentOtpCode(
    optionalString(input, 'OTP_DEVELOPMENT_CODE'),
    nodeEnvironment,
    otpProvider,
    String(environment.DB_HOST),
  );

  const corsOrigins =
    optionalString(input, 'CORS_ORIGINS') ?? 'http://localhost:3001';
  parseCorsOrigins(corsOrigins, nodeEnvironment === 'production');
  environment.CORS_ORIGINS = corsOrigins;
  environment.TRUST_PROXY = normalizeTrustProxy(
    optionalString(input, 'TRUST_PROXY') ?? 'false',
  );

  const redisUrl = optionalString(input, 'REDIS_URL');
  if (redisUrl)
    validateUrlProtocol(redisUrl, 'REDIS_URL', ['redis:', 'rediss:']);
  environment.REDIS_URL = redisUrl;
  environment.TRACKING_REDIS_TTL_SECONDS = integer(
    input,
    'TRACKING_REDIS_TTL_SECONDS',
    300,
    1,
    86_400,
  );

  for (const key of [
    'ORANGE_SMS_CLIENT_ID',
    'ORANGE_SMS_CLIENT_SECRET',
    'ORANGE_SMS_SENDER_ADDRESS',
    'ORANGE_SMS_SENDER_NAME',
  ]) {
    environment[key] = optionalString(input, key);
  }

  if (nodeEnvironment === 'production') {
    validateProductionEnvironment(environment);
  }

  return environment;
}

export function parseCorsOrigins(
  configuredOrigins: string,
  requireHttps = false,
): string[] {
  const origins = configuredOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (origins.length === 0 || origins.includes('*')) {
    throw new Error('CORS_ORIGINS doit contenir des origins explicites');
  }
  for (const origin of origins) {
    let url: URL;
    try {
      url = new URL(origin);
    } catch {
      throw new Error(`Origin CORS invalide: ${origin}`);
    }
    if (url.origin !== origin || !['http:', 'https:'].includes(url.protocol)) {
      throw new Error(`Origin CORS invalide: ${origin}`);
    }
    if (requireHttps && url.protocol !== 'https:') {
      throw new Error('CORS_ORIGINS doit utiliser HTTPS en production');
    }
  }
  return origins;
}

export function validateDevelopmentOtpCode(
  code: string | undefined,
  nodeEnvironment: string,
  provider: string,
  databaseHost: string,
): string | undefined {
  if (!code) return undefined;
  if (
    nodeEnvironment !== 'development' ||
    provider !== 'development' ||
    !['localhost', '127.0.0.1', '::1'].includes(databaseHost)
  ) {
    throw new Error(
      'OTP_DEVELOPMENT_CODE est réservé au développement local avec le provider development',
    );
  }
  if (!/^\d{6}$/.test(code)) {
    throw new Error(
      'OTP_DEVELOPMENT_CODE doit contenir exactement six chiffres',
    );
  }
  return code;
}

export function parseTrustProxy(value: string): false | number | string {
  if (value === 'false') return false;
  if (/^[1-9]\d*$/.test(value)) return Number(value);
  if (['loopback', 'linklocal', 'uniquelocal'].includes(value)) return value;
  throw new Error(
    'TRUST_PROXY doit valoir false, un nombre positif, loopback, linklocal ou uniquelocal',
  );
}

function validateProductionEnvironment(environment: Environment): void {
  const dbPassword = environment.DB_PASSWORD;
  if (dbPassword === undefined || dbPassword === null || dbPassword === '' || (typeof dbPassword === 'string' && dbPassword.trim() === '')) {
    throw new Error('DB_PASSWORD est requis en production');
  }
  const secrets = SECRET_KEYS.map((key) => String(environment[key]));
  if (secrets.some((secret) => secret.length < 32)) {
    throw new Error(
      'Les secrets JWT et OTP doivent contenir au moins 32 caractères',
    );
  }
  if (new Set(secrets).size !== secrets.length) {
    throw new Error('Les secrets JWT et OTP doivent être distincts');
  }

  const otpProvider = String(environment.OTP_DELIVERY_PROVIDER);
  if (otpProvider === 'orange') {
    for (const key of [
      'ORANGE_SMS_CLIENT_ID',
      'ORANGE_SMS_CLIENT_SECRET',
      'ORANGE_SMS_SENDER_ADDRESS',
    ]) {
      if (!environment[key]) throw new Error(`${key} est requis en production`);
    }
  } else if (otpProvider === 'twilio') {
    for (const key of [
      'TWILIO_ACCOUNT_SID',
      'TWILIO_AUTH_TOKEN',
      'TWILIO_VERIFY_SERVICE_SID',
    ]) {
      if (!environment[key]) throw new Error(`${key} est requis en production`);
    }
  } else {
    throw new Error('OTP_DELIVERY_PROVIDER doit valoir orange ou twilio en production');
  }
}

function optionalString(input: Environment, key: string): string | undefined {
  const value = input[key];
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') throw new Error(`${key} doit être une chaîne`);
  const trimmed = value.trim();
  return trimmed || undefined;
}

function requiredString(input: Environment, key: string): string {
  const value = optionalString(input, key);
  if (!value) throw new Error(`${key} est requis`);
  return value;
}

function integer(
  input: Environment,
  key: string,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  const raw = optionalString(input, key);
  const value = raw === undefined ? fallback : Number(raw);
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new Error(
      `${key} doit être un entier entre ${minimum} et ${maximum}`,
    );
  }
  return value;
}

function boolean(input: Environment, key: string, fallback: boolean): boolean {
  const value = optionalString(input, key);
  if (value === undefined) return fallback;
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new Error(`${key} doit valoir true ou false`);
}

function normalizeTrustProxy(value: string): string {
  parseTrustProxy(value);
  return value;
}

function validateUrlProtocol(
  value: string,
  key: string,
  protocols: string[],
): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${key} doit être une URL valide`);
  }
  if (!protocols.includes(url.protocol)) {
    throw new Error(`${key} utilise un protocole non autorisé`);
  }
}
