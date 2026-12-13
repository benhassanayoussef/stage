import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AgencyService } from './agency.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('agency')
export class AgencyController {
  constructor(private readonly service: AgencyService) {}

  @Get()
  getAll() {
    return this.service.getAll();
  }

  @Post('sync')
  sync() {
    return this.service.syncFromApi();
  }
}
