import { createHash, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { hash as hashArgon2, verify as verifyArgon2 } from 'argon2';

@Injectable()
export class PasswordUtil {
  private readonly isDevelopment: boolean;

  constructor(configService: ConfigService) {
    this.isDevelopment = configService.get('NODE_ENV') === 'development';
  }

  hash(value: string): Promise<string> {
    return hashArgon2(value);
  }

  isLegacyDevelopmentHash(hash: string): boolean {
    return this.isDevelopment && /^dev\$[0-9a-f]{64}$/.test(hash);
  }

  async verify(hash: string, value: string): Promise<boolean> {
    if (this.isLegacyDevelopmentHash(hash)) {
      const expected = createHash('sha256').update(value + 'dev-salt').digest();
      return timingSafeEqual(Buffer.from(hash.slice(4), 'hex'), expected);
    }

    if (!/^\$argon2(?:id|i|d)\$/.test(hash)) return false;

    try {
      return await verifyArgon2(hash, value);
    } catch {
      return false;
    }
  }
}
