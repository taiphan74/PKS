import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, User, UserRole } from '@prisma/client';
import { DomainException } from '../common/exceptions/domain.exception';
import { PrismaService } from '../prisma/prisma.service';

export interface PublicUserDto {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  toPublicUser(user: Pick<User, 'id' | 'fullName' | 'email' | 'role'>): PublicUserDto {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    };
  }

  async findByEmail(email: string): Promise<User | null> {
    const normalized = this.normalizeEmail(email);
    return this.prisma.user.findUnique({
      where: { email: normalized },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async createStudent(params: {
    fullName: string;
    email: string;
    passwordHash: string;
  }): Promise<User> {
    const normalizedEmail = this.normalizeEmail(params.email);

    try {
      return await this.prisma.user.create({
        data: {
          fullName: params.fullName.trim(),
          email: normalizedEmail,
          passwordHash: params.passwordHash,
          role: UserRole.STUDENT,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new DomainException(
          'EMAIL_ALREADY_EXISTS',
          'Email is already registered',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }
}
