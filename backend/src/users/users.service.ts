import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User, UserRole, UserStatus } from './entities/user.entity.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async create(data: {
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
    passwordHash: string | null;
    phoneVerifiedAt?: Date;
  }): Promise<User> {
    const user = this.usersRepository.create({
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      email: data.email ?? null,
      passwordHash: data.passwordHash,
      phoneVerifiedAt: data.phoneVerifiedAt ?? null,
      role: UserRole.CLIENT,
      status: UserStatus.ACTIVE,
    });

    return this.usersRepository.save(user);
  }

  findAll(): Promise<User[]> {
    return this.usersRepository.find({
      order: {
        createdAt: 'DESC',
      },
    });
  }

  findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { id },
    });
  }

  findByPhone(phone: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { phone },
    });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email },
    });
  }

  async replacePasswordHash(
    id: string,
    previousHash: string,
    passwordHash: string,
  ): Promise<void> {
    await this.usersRepository.update({ id, passwordHash: previousHash }, { passwordHash });
  }

  async markPhoneVerified(user: User, verifiedAt: Date): Promise<User> {
    if (!user.phoneVerifiedAt) user.phoneVerifiedAt = verifiedAt;
    return this.usersRepository.save(user);
  }
}
