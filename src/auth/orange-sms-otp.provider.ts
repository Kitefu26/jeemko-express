import type { ConfigService } from '@nestjs/config';

import {
  OtpDeliveryError,
  OtpDeliveryFailure,
  type OtpDeliveryProvider,
} from './otp-delivery.provider.js';

const ORANGE_TOKEN_URL = 'https://api.orange.com/oauth/v3/token';
const ORANGE_SMS_BASE_URL = 'https://api.orange.com/smsmessaging/v1/outbound';
const REQUEST_TIMEOUT_MS = 10_000;
const TOKEN_EXPIRY_MARGIN_MS = 30_000;

type FetchImplementation = typeof fetch;

interface CachedToken {
  value: string;
  validUntil: number;
}

export class OrangeSmsOtpProvider implements OtpDeliveryProvider {
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly senderAddress: string;
  private readonly senderName?: string;
  private cachedToken?: CachedToken;
  private pendingToken?: Promise<string>;

  constructor(
    configService: ConfigService,
    private readonly fetchImplementation: FetchImplementation = globalThis.fetch,
  ) {
    this.clientId = this.required(configService, 'ORANGE_SMS_CLIENT_ID');
    this.clientSecret = this.required(
      configService,
      'ORANGE_SMS_CLIENT_SECRET',
    );
    this.senderAddress = normalizeSenderAddress(
      this.required(configService, 'ORANGE_SMS_SENDER_ADDRESS'),
    );
    this.senderName =
      configService.get<string>('ORANGE_SMS_SENDER_NAME')?.trim() || undefined;
  }

  async sendCode(phone: string, code: string): Promise<void> {
    const recipient = normalizeSenegalPhone(phone);
    let response = await this.sendSms(
      await this.getAccessToken(),
      recipient,
      code,
    );

    if (response.status === 401) {
      this.cachedToken = undefined;
      response = await this.sendSms(
        await this.getAccessToken(true),
        recipient,
        code,
      );
    }

    if (!response.ok) {
      throw await this.mapSmsError(response);
    }

    const body = await parseJson(response);
    if (!hasSmsResource(body)) {
      throw new OtpDeliveryError(OtpDeliveryFailure.INVALID_RESPONSE);
    }
  }

  private async getAccessToken(forceRefresh = false): Promise<string> {
    if (forceRefresh) this.cachedToken = undefined;
    if (this.cachedToken && this.cachedToken.validUntil > Date.now()) {
      return this.cachedToken.value;
    }
    if (this.pendingToken) return this.pendingToken;

    const request = this.requestAccessToken();
    this.pendingToken = request;
    try {
      return await request;
    } finally {
      if (this.pendingToken === request) this.pendingToken = undefined;
    }
  }

  private async requestAccessToken(): Promise<string> {
    let response: Response;
    try {
      response = await this.fetchImplementation(ORANGE_TOKEN_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      throw mapTransportError(error);
    }

    if (!response.ok) {
      throw new OtpDeliveryError(OtpDeliveryFailure.AUTHENTICATION);
    }
    const body = await parseJson(response);
    if (!isTokenResponse(body)) {
      throw new OtpDeliveryError(OtpDeliveryFailure.INVALID_RESPONSE);
    }

    this.cachedToken = {
      value: body.access_token,
      validUntil:
        Date.now() +
        Math.max(0, body.expires_in * 1000 - TOKEN_EXPIRY_MARGIN_MS),
    };
    return this.cachedToken.value;
  }

  private async sendSms(
    accessToken: string,
    recipient: string,
    code: string,
  ): Promise<Response> {
    const outboundSMSMessageRequest: Record<string, unknown> = {
      address: `tel:${recipient}`,
      senderAddress: this.senderAddress,
      outboundSMSTextMessage: {
        message: `Votre code Jeem'ko Express est ${code}. Il expire dans 5 minutes.`,
      },
    };
    if (this.senderName) {
      outboundSMSMessageRequest.senderName = this.senderName;
    }

    try {
      return await this.fetchImplementation(
        `${ORANGE_SMS_BASE_URL}/${encodeURIComponent(this.senderAddress)}/requests`,
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ outboundSMSMessageRequest }),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        },
      );
    } catch (error) {
      throw mapTransportError(error);
    }
  }

  private async mapSmsError(response: Response): Promise<OtpDeliveryError> {
    const body = await parseJson(response, false);
    const description = JSON.stringify(body ?? '').toLowerCase();
    if (response.status === 504) {
      return new OtpDeliveryError(OtpDeliveryFailure.TIMEOUT);
    }
    if (
      response.status === 402 ||
      response.status === 429 ||
      /(bundle|balance|quota|credit|contract|unit)/.test(description)
    ) {
      return new OtpDeliveryError(OtpDeliveryFailure.QUOTA);
    }
    if (response.status === 401 || response.status === 403) {
      return new OtpDeliveryError(OtpDeliveryFailure.AUTHENTICATION);
    }
    if (response.status >= 500) {
      return new OtpDeliveryError(OtpDeliveryFailure.NETWORK);
    }
    return new OtpDeliveryError(OtpDeliveryFailure.REJECTED);
  }

  private required(configService: ConfigService, key: string): string {
    const value = configService.get<string>(key)?.trim();
    if (!value) throw new Error(`Configuration Orange manquante: ${key}`);
    return value;
  }
}

export function normalizeSenegalPhone(phone: string): string {
  let compact = phone.trim().replace(/[\s().-]/g, '');
  if (compact.startsWith('00221')) compact = `+${compact.slice(2)}`;
  if (/^221\d{9}$/.test(compact)) compact = `+${compact}`;
  if (/^\d{9}$/.test(compact)) compact = `+221${compact}`;
  if (!/^\+221\d{9}$/.test(compact)) {
    throw new OtpDeliveryError(OtpDeliveryFailure.INVALID_RECIPIENT);
  }
  return compact;
}

function normalizeSenderAddress(value: string): string {
  const address = value.startsWith('tel:') ? value : `tel:${value}`;
  if (!/^tel:\+\d+$/.test(address)) {
    throw new Error(
      'ORANGE_SMS_SENDER_ADDRESS doit utiliser le format tel:+...',
    );
  }
  return address;
}

function mapTransportError(error: unknown): OtpDeliveryError {
  if (
    error instanceof Error &&
    (error.name === 'TimeoutError' || error.name === 'AbortError')
  ) {
    return new OtpDeliveryError(OtpDeliveryFailure.TIMEOUT);
  }
  return new OtpDeliveryError(OtpDeliveryFailure.NETWORK);
}

async function parseJson(response: Response, strict = true): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    if (strict) {
      throw new OtpDeliveryError(OtpDeliveryFailure.INVALID_RESPONSE);
    }
    return null;
  }
}

function isTokenResponse(
  body: unknown,
): body is { access_token: string; expires_in: number } {
  if (!body || typeof body !== 'object') return false;
  const token = body as Record<string, unknown>;
  return (
    typeof token.access_token === 'string' &&
    token.access_token.length > 0 &&
    typeof token.expires_in === 'number' &&
    Number.isFinite(token.expires_in) &&
    token.expires_in > 0
  );
}

function hasSmsResource(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  const request = (body as Record<string, unknown>).outboundSMSMessageRequest;
  return (
    !!request &&
    typeof request === 'object' &&
    typeof (request as Record<string, unknown>).resourceURL === 'string'
  );
}
