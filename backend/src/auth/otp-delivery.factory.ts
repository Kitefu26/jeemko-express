import type { ConfigService } from '@nestjs/config';

import { OrangeSmsOtpProvider } from './orange-sms-otp.provider.js';
import { TwilioOtpProvider } from './twilio-otp.provider.js';
import {
  DevelopmentOtpDeliveryProvider,
  type OtpDeliveryProvider,
} from './otp-delivery.provider.js';

export function otpDeliveryProviderFactory(
  configService: ConfigService,
): OtpDeliveryProvider {
  const provider = configService
    .get<string>('OTP_DELIVERY_PROVIDER')
    ?.trim()
    .toLowerCase();

  if (provider === 'orange') {
    return new OrangeSmsOtpProvider(configService);
  }
  if (provider === 'twilio') {
    return new TwilioOtpProvider(configService);
  }
  if (!provider || provider === 'development') {
    return new DevelopmentOtpDeliveryProvider();
  }

  throw new Error(`Provider OTP inconnu: ${provider}`);
}
