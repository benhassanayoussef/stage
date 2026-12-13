import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { SituAgentsService } from './situ-agents.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('situ-agents')
export class SituAgentsController {
  constructor(private readonly service: SituAgentsService) {}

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
