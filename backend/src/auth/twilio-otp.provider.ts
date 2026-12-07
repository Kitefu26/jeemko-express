import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import twilio from 'twilio';
import {
  OtpDeliveryError,
  OtpDeliveryFailure,
  type OtpDeliveryProvider,
} from './otp-delivery.provider.js';

@Injectable()
export class TwilioOtpProvider implements OtpDeliveryProvider {
  private readonly client: twilio.Twilio;
  private readonly verifyServiceSid: string;
  private readonly fromPhoneNumber?: string;

  constructor(configService: ConfigService) {
    const accountSid = configService.getOrThrow<string>('TWILIO_ACCOUNT_SID');
    const authToken = configService.getOrThrow<string>('TWILIO_AUTH_TOKEN');
    this.verifyServiceSid = configService.getOrThrow<string>('TWILIO_VERIFY_SERVICE_SID');
    this.fromPhoneNumber = configService.get<string>('TWILIO_PHONE_NUMBER')?.trim();
    this.client = twilio(accountSid, authToken);
  }

  async sendCode(phone: string, code: string): Promise<void> {
    const formatted = this.formatSenegalPhone(phone);

    try {
      if (this.fromPhoneNumber) {
        await this.sendCustomSms(formatted, code);
      } else {
        await this.sendViaVerify(formatted, code);
      }
    } catch (error: any) {
      throw this.mapTwilioError(error);
    }
  }

  private async sendViaVerify(to: string, code: string): Promise<void> {
    await this.client.verify.v2.services(this.verifyServiceSid).verificationChecks.create({
      to,
      code,
    });
  }

  private async sendCustomSms(to: string, code: string): Promise<void> {
    await this.client.messages.create({
      body: `Votre code Jeem'ko Express est ${code}. Il expire dans 5 minutes.`,
      from: this.fromPhoneNumber!,
      to,
    });
  }

  private formatSenegalPhone(phone: string): string {
    let compact = phone.trim().replace(/[\s().-]/g, '');
    if (compact.startsWith('00221')) compact = `+${compact.slice(2)}`;
    if (/^221\d{9}$/.test(compact)) compact = `+${compact}`;
    if (/^\d{9}$/.test(compact)) compact = `+221${compact}`;
    if (!/^\+221\d{9}$/.test(compact)) {
      throw new OtpDeliveryError(OtpDeliveryFailure.INVALID_RECIPIENT);
    }
    return compact;
  }

  private mapTwilioError(error: any): OtpDeliveryError {
    const code = error.code;
    const status = error.statusCode;

    if (code === 20404 || code === 21211 || code === 21212) {
      return new OtpDeliveryError(OtpDeliveryFailure.INVALID_RECIPIENT);
    }
    if (code === 21610 || code === 21614 || code === 21408) {
      return new OtpDeliveryError(OtpDeliveryFailure.REJECTED);
    }
    if (code === 21612 || code === 63008 || status === 429) {
      return new OtpDeliveryError(OtpDeliveryFailure.QUOTA);
    }
    if (status === 401 || status === 403 || code === 20003) {
      return new OtpDeliveryError(OtpDeliveryFailure.AUTHENTICATION);
    }
    if (status >= 500 || code === 20429) {
      return new OtpDeliveryError(OtpDeliveryFailure.NETWORK);
    }
    if (code === 60200 || code === 60202) {
      return new OtpDeliveryError(OtpDeliveryFailure.TIMEOUT);
    }
    return new OtpDeliveryError(OtpDeliveryFailure.REJECTED);
  }
}