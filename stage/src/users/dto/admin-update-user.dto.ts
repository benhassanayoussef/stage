import { IsBoolean, IsEnum, IsInt, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { UserRole } from '../user.entity';

export class AdminUpdateUserDto {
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

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
