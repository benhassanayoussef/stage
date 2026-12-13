import { PartialType } from '@nestjs/mapped-types';
import { CreateDeprotatDto } from './create-deprotat.dto';

export class UpdateDeprotatDto extends PartialType(CreateDeprotatDto) {}
