import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { UserRole } from '../user.entity';

export class CreateUserDto {
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  username: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  deccent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  decagenc?: number;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
