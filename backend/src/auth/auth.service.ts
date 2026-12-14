import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { DomainException } from '../common/exceptions/domain.exception';
import { PublicUserDto, UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './strategies/jwt.strategy';

export interface AuthResponseData {
  accessToken: string;
  user: PublicUserDto;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseData> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new DomainException(
        'EMAIL_ALREADY_EXISTS',
        'Email is already registered',
        HttpStatus.CONFLICT,
      );
    }

    const saltRounds = Number(this.configService.get<number>('BCRYPT_SALT_ROUNDS') ?? 10);
    const passwordHash = await bcrypt.hash(dto.password, saltRounds);

    const user = await this.usersService.createStudent({
      fullName: dto.fullName,
      email: dto.email,
      passwordHash,
    });

    const publicUser = this.usersService.toPublicUser(user);
    const accessToken = await this.signToken(publicUser);

    return {
      accessToken,
      user: publicUser,
    };
  }

  async login(dto: LoginDto): Promise<AuthResponseData> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new DomainException(
        'INVALID_CREDENTIALS',
        'Invalid email or password',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new DomainException(
        'INVALID_CREDENTIALS',
        'Invalid email or password',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const publicUser = this.usersService.toPublicUser(user);
    const accessToken = await this.signToken(publicUser);

    return {
      accessToken,
      user: publicUser,
    };
  }

  async getMe(userId: string): Promise<PublicUserDto> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new DomainException(
        'USER_NOT_FOUND',
        'Authenticated user not found',
        HttpStatus.NOT_FOUND,
      );
    }

    return this.usersService.toPublicUser(user);
  }

  private async signToken(user: PublicUserDto): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    return this.jwtService.signAsync(payload);
  }
}
