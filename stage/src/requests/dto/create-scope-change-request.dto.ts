import { IsInt } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateScopeChangeRequestDto {
  @Type(() => Number)
  @IsInt()
  deccent: number;

  @Type(() => Number)
  @IsInt()
  decagenc: number;
}
