import type { ConfigService } from '@nestjs/config';

import {
  normalizeSenegalPhone,
  OrangeSmsOtpProvider,
} from './orange-sms-otp.provider.js';
import {
  DevelopmentOtpDeliveryProvider,
  OtpDeliveryError,
  OtpDeliveryFailure,
  type OtpDeliveryProvider,
} from './otp-delivery.provider.js';
import { otpDeliveryProviderFactory } from './otp-delivery.factory.js';

const credentials = {
  OTP_DELIVERY_PROVIDER: 'orange',
  ORANGE_SMS_CLIENT_ID: 'client-id',
  ORANGE_SMS_CLIENT_SECRET: 'client-secret',
  ORANGE_SMS_SENDER_ADDRESS: 'tel:+2210000',
  ORANGE_SMS_SENDER_NAME: "Jeem'ko",
};

describe('OrangeSmsOtpProvider', () => {
  it('is selected when OTP_DELIVERY_PROVIDER=orange', () => {
    expect(otpDeliveryProviderFactory(config(credentials))).toBeInstanceOf(
      OrangeSmsOtpProvider,
    );
  });

  it('gets one OAuth token, reuses it and sends the expected short SMS', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(smsResponse())
      .mockResolvedValueOnce(smsResponse());
    const provider = new OrangeSmsOtpProvider(
      config(credentials),
      fetchMock as unknown as typeof fetch,
    );

    await provider.sendCode('77 123 45 67', '123456');
    await provider.sendCode('+221771234567', '654321');

    expect(fetchMock).toHaveBeenCalledTimes(3);
    const [tokenUrl, tokenRequest] = fetchMock.mock.calls[0];
    expect(tokenUrl).toBe('https://api.orange.com/oauth/v3/token');
    expect(tokenRequest).toMatchObject({
      method: 'POST',
      body: 'grant_type=client_credentials',
    });
    expect(tokenRequest.headers.Authorization).toBe(
      `Basic ${Buffer.from('client-id:client-secret').toString('base64')}`,
    );

    const [smsUrl, smsRequest] = fetchMock.mock.calls[1];
    expect(smsUrl).toBe(
      'https://api.orange.com/smsmessaging/v1/outbound/tel%3A%2B2210000/requests',
    );
    expect(JSON.parse(smsRequest.body)).toEqual({
      outboundSMSMessageRequest: {
        address: 'tel:+221771234567',
        senderAddress: 'tel:+2210000',
        senderName: "Jeem'ko",
        outboundSMSTextMessage: {
          message:
            "Votre code Jeem'ko Express est 123456. Il expire dans 5 minutes.",
        },
      },
    });
  });

  it('renews the cached token once after an Orange 401 response', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(tokenResponse('first-token'))
      .mockResolvedValueOnce(jsonResponse({}, 401))
      .mockResolvedValueOnce(tokenResponse('second-token'))
      .mockResolvedValueOnce(smsResponse());
    const provider = new OrangeSmsOtpProvider(
      config(credentials),
      fetchMock as unknown as typeof fetch,
    );

    await provider.sendCode('+221771234567', '123456');

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls[3][1].headers.Authorization).toBe(
      'Bearer second-token',
    );
  });

  it.each([
    ['771234567', '+221771234567'],
    ['221771234567', '+221771234567'],
    ['00221 77 123 45 67', '+221771234567'],
    ['+221-77-123-45-67', '+221771234567'],
  ])('formats %s for Orange as %s', (input, expected) => {
    expect(normalizeSenegalPhone(input)).toBe(expected);
  });

  it('rejects an ambiguous or non-Senegal recipient', () => {
    expect(() => normalizeSenegalPhone('+33612345678')).toThrowError(
      expect.objectContaining({
        failure: OtpDeliveryFailure.INVALID_RECIPIENT,
      }),
    );
    expect(() => normalizeSenegalPhone('invalid-phone')).toThrowError(
      OtpDeliveryError,
    );
  });

  it.each([
    [
      'timeout',
      () =>
        Promise.reject(
          Object.assign(new Error('private timeout'), { name: 'TimeoutError' }),
        ),
      OtpDeliveryFailure.TIMEOUT,
    ],
    [
      'network',
      () => Promise.reject(new Error('private network details')),
      OtpDeliveryFailure.NETWORK,
    ],
    [
      'authentication',
      () => Promise.resolve(jsonResponse({}, 401)),
      OtpDeliveryFailure.AUTHENTICATION,
    ],
    [
      'invalid response',
      () => Promise.resolve(jsonResponse({ expires_in: 3600 })),
      OtpDeliveryFailure.INVALID_RESPONSE,
    ],
  ])('maps an Orange %s failure', async (_label, implementation, expected) => {
    const fetchMock = vi.fn().mockImplementation(implementation);
    const provider = new OrangeSmsOtpProvider(
      config(credentials),
      fetchMock as unknown as typeof fetch,
    );

    await expect(
      provider.sendCode('+221771234567', '123456'),
    ).rejects.toMatchObject({ failure: expected });
  });

  it('maps an insufficient bundle without exposing Orange details', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(
        jsonResponse({ description: 'Contract has no units left' }, 403),
      );
    const provider = new OrangeSmsOtpProvider(
      config(credentials),
      fetchMock as unknown as typeof fetch,
    );

    await expect(provider.sendCode('+221771234567', '123456')).rejects.toEqual(
      expect.objectContaining({
        failure: OtpDeliveryFailure.QUOTA,
        message: 'Le fournisseur OTP est temporairement indisponible',
      }),
    );
  });

  it('never logs the OTP, client secret or Orange token', async () => {
    const spies = [
      vi.spyOn(console, 'log'),
      vi.spyOn(console, 'info'),
      vi.spyOn(console, 'warn'),
      vi.spyOn(console, 'error'),
      vi.spyOn(console, 'debug'),
    ];
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(tokenResponse('private-access-token'))
      .mockResolvedValueOnce(smsResponse());
    const provider = new OrangeSmsOtpProvider(
      config(credentials),
      fetchMock as unknown as typeof fetch,
    );

    await provider.sendCode('+221771234567', '123456');

    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('keeps fake providers usable and refuses development in production', async () => {
    class FakeOtpDeliveryProvider implements OtpDeliveryProvider {
      sendCode = vi.fn(async () => undefined);
    }
    const fake = new FakeOtpDeliveryProvider();
    await fake.sendCode('+221771234567', '123456');
    expect(fake.sendCode).toHaveBeenCalledOnce();

    const previousEnvironment = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      expect(() =>
        otpDeliveryProviderFactory(
          config({ OTP_DELIVERY_PROVIDER: 'development' }),
        ),
      ).toThrow('Un fournisseur OTP de production');
    } finally {
      if (previousEnvironment === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = previousEnvironment;
      }
    }
    expect(new DevelopmentOtpDeliveryProvider()).toBeInstanceOf(
      DevelopmentOtpDeliveryProvider,
    );
  });
});

function config(values: Record<string, string>): ConfigService {
  return {
    get: vi.fn((key: string) => values[key]),
  } as unknown as ConfigService;
}

function tokenResponse(accessToken = 'orange-access-token'): Response {
  return jsonResponse({
    token_type: 'Bearer',
    access_token: accessToken,
    expires_in: 3600,
  });
}

function smsResponse(): Response {
  return jsonResponse(
    {
      outboundSMSMessageRequest: {
        resourceURL: 'https://api.orange.com/smsmessaging/v1/outbound/resource',
      },
    },
    201,
  );
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
