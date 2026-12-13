import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAgentDto {
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  matric!: number;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  cdnivau?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  nom?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  prenom?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  numtel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  numtel2?: string;
}
