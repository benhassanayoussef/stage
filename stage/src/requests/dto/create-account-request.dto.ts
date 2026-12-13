import {
  IsInt,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAccountRequestDto {
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  username: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  @Type(() => Number)
  @IsInt()
  deccent: number;

  @Type(() => Number)
  @IsInt()
  decagenc: number;
}
