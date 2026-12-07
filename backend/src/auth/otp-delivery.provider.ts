import { Injectable, Logger } from '@nestjs/common';

export const OTP_DELIVERY_PROVIDER = Symbol('OTP_DELIVERY_PROVIDER');

export interface OtpDeliveryProvider {
  sendCode(phone: string, code: string): Promise<void>;
}

export enum OtpDeliveryFailure {
  TIMEOUT = 'TIMEOUT',
  NETWORK = 'NETWORK',
  AUTHENTICATION = 'AUTHENTICATION',
  QUOTA = 'QUOTA',
  INVALID_RESPONSE = 'INVALID_RESPONSE',
  INVALID_RECIPIENT = 'INVALID_RECIPIENT',
  REJECTED = 'REJECTED',
}

export class OtpDeliveryError extends Error {
  constructor(readonly failure: OtpDeliveryFailure) {
    super('Le fournisseur OTP est temporairement indisponible');
    this.name = 'OtpDeliveryError';
  }
}

@Injectable()
export class DevelopmentOtpDeliveryProvider implements OtpDeliveryProvider {
  private readonly logger = new Logger(DevelopmentOtpDeliveryProvider.name);

  constructor() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Un fournisseur OTP de production doit être configuré');
    }
  }

  async sendCode(_phone: string, _code: string): Promise<void> {
    this.logger.debug('Code OTP remis au fournisseur local sécurisé');
  }
}
