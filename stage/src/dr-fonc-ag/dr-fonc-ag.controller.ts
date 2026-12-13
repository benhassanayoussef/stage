import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { DrFoncAgService } from './dr-fonc-ag.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('dr-fonc-ag')
export class DrFoncAgController {
  constructor(private readonly service: DrFoncAgService) {}

  @Get()
  getAll() {
    return this.service.getAll();
  }

  @Get('fields')
  getFields(@Query('fields') fields: string) {
    const fieldList = fields.split(',').map((f) => f.trim());
    return this.service.getSelectedFields(fieldList);
  }

  @Post('sync')
  sync() {
    return this.service.syncFromApi();
  }
}
