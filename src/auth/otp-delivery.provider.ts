import { Injectable, Logger } from '@nestjs/common';

export const OTP_DELIVERY_PROVIDER = Symbol('OTP_DELIVERY_PROVIDER');

export interface OtpDeliveryProvider {
  sendCode(phone: string, code: string): Promise<void>;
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
