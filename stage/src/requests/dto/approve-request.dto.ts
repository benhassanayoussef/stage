import { IsInt, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class ApproveRequestDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  deccent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  decagenc?: number;
}
