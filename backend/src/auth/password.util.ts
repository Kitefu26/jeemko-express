import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Password hashing utility that uses argon2 in production
 * and a fast mock in development to avoid native dependencies
 */

@Injectable()
export class PasswordUtil {
  private readonly isDev: boolean;

  constructor(private readonly configService: ConfigService) {
    this.isDev = configService.get('NODE_ENV') === 'development';
  }

  async hash(password: string): Promise<string> {
    if (this.isDev) {
      // Dev mode: simple deterministic hash (NOT for production!)
      // Uses a simple algorithm that's fast and requires no native deps
      const encoder = new TextEncoder();
      const data = encoder.encode(password + 'dev-salt');
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return 'dev$' + hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }

    // Production: use argon2 (will be dynamically imported)
    const argon2 = await import('argon2');
    return argon2.hash(password);
  }

  async verify(hash: string, password: string): Promise<boolean> {
    if (this.isDev) {
      // Dev mode: verify against our mock hash format
      if (!hash.startsWith('dev$')) {
        // Legacy or production hash - can't verify in dev without argon2
        return false;
      }
      const expectedHash = await this.hash(password);
      return hash === expectedHash;
    }

    // Production: use argon2
    const argon2 = await import('argon2');
    return argon2.verify(hash, password);
  }
}