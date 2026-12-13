import {
  Controller,
  Get,
  Post,
  Patch,
  Query,
  Param,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import { DeprotatService } from './deprotat.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { scopeFromUser } from '../common/scope.util';

@UseGuards(JwtAuthGuard)
@Controller('deprotat')
export class DeprotatController {
  constructor(private readonly service: DeprotatService) {}

  @Get()
  getAll(@Req() req: any) {
    return this.service.getAll(scopeFromUser(req.user));
  }

  @Get('fields')
  getFields(
    @Query('fields') fields: string,
    @Req() req: any,
    @Query('date') date?: string,
  ) {
    const fieldList = fields.split(',').map((f) => f.trim());
    return this.service.getSelectedFields(
      fieldList,
      date,
      scopeFromUser(req.user),
    );
  }

  @Get('denumli/:denumli')
  getByDenumli(@Param('denumli') denumli: string, @Req() req: any) {
    const denumlis = denumli
      .split(',')
      .map((v) => v.trim())
      .filter((v) => v.length > 0);
    return this.service.getByDenumli(denumlis, scopeFromUser(req.user));
  }

  @Post('sync')
  sync(@Query('date') date?: string) {
    return this.service.syncFromApi(date);
  }

  @Patch('substitutions')
  updateSubstitutions(@Body() body: { substitutions: { idapex: number; matric?: number | null; matric1?: number | null }[] }, @Req() req: any) {
    return this.service.updateSubstitutions(
      body.substitutions,
      scopeFromUser(req.user),
    );
  }
}
