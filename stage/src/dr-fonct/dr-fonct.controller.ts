import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { DrFonctService } from './dr-fonct.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('dr-fonct')
export class DrFonctController {
  constructor(private readonly service: DrFonctService) {}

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
