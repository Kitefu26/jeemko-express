import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
} from 'typeorm';

@Entity({ name: 'auth_otp_challenges' })
@Index('idx_auth_otp_challenges_phone_created_at', ['phone', 'createdAt'])
@Index('idx_auth_otp_challenges_expires_at', ['expiresAt'])
@Index('idx_auth_otp_challenges_ip_created_at', [
  'requestedIpHash',
  'createdAt',
])
export class OtpChallenge {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 30 })
  phone: string;

  @Column({ name: 'code_hash', type: 'varchar', length: 64 })
  codeHash: string;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ name: 'resend_available_at', type: 'timestamptz' })
  resendAvailableAt: Date;

  @Column({ name: 'attempt_count', type: 'integer', default: 0 })
  attemptCount: number;

  @Column({ name: 'consumed_at', type: 'timestamptz', nullable: true })
  consumedAt: Date | null;

  @Column({ name: 'invalidated_at', type: 'timestamptz', nullable: true })
  invalidatedAt: Date | null;

  @Column({ name: 'requested_ip_hash', type: 'varchar', length: 64 })
  requestedIpHash: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
