import { Controller, Get, Post, Query, Param, UseGuards } from '@nestjs/common';
import { LineService } from './line.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('line')
export class LineController {
  constructor(private readonly service: LineService) {}

  @Get()
  getAll() {
    return this.service.getAll();
  }

  @Get('fields')
  getFields(@Query('fields') fields: string) {
    const fieldList = fields.split(',').map((f) => f.trim());
    return this.service.getSelectedFields(fieldList);
  }

  @Get('denumli/:denumli')
  getDenomliByDenumli(@Param('denumli') denumli: string) {
    const denumlis = denumli
      .split(',')
      .map((v) => v.trim())
      .filter((v) => v.length > 0);
    return this.service.getDenomliByDenumli(denumlis);
  }

  @Post('sync')
  sync() {
    return this.service.syncFromApi();
  }
}
