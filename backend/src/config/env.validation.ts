import { plainToInstance, Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  MinLength,
  NotEquals,
  validateSync,
} from 'class-validator';

class EnvironmentVariables {
  @IsOptional()
  @Transform(({ value }) => (value !== undefined && value !== '' ? Number(value) : 5000))
  @IsInt()
  @Min(1)
  PORT: number = 5000;

  @IsOptional()
  @IsString()
  NODE_ENV: string = 'development';

  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsOptional()
  @IsString()
  DATABASE_URL_TEST?: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(16)
  @NotEquals('replace_with_a_random_secret', {
    message: 'JWT_SECRET must not use the placeholder value',
  })
  JWT_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_EXPIRES_IN: string = '1d';

  @IsOptional()
  @Transform(({ value }) => (value !== undefined && value !== '' ? Number(value) : 10))
  @IsInt()
  @Min(10)
  BCRYPT_SALT_ROUNDS: number = 10;

  @IsOptional()
  @IsString()
  TZ: string = 'Asia/Ho_Chi_Minh';

  @IsOptional()
  @IsString()
  CORS_ORIGIN: string = 'http://localhost:5173';
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: false,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const messages = errors
      .map((err) => Object.values(err.constraints ?? {}).join(', '))
      .filter(Boolean)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${messages}`);
  }

  return validatedConfig;
}
