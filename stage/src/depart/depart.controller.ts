import {
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { DepartService } from './depart.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { scopeFromUser } from '../common/scope.util';

@UseGuards(JwtAuthGuard)
@Controller('depart')
export class DepartController {
  constructor(private readonly service: DepartService) {}

  @Get()
  getAll(@Req() req: any) {
    return this.service.getAll(scopeFromUser(req.user));
  }

  @Get('summary')
  getSummary(@Req() req: any) {
    return this.service.getSummary(scopeFromUser(req.user));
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

  @Post('sync')
  sync(@Query('date') date?: string) {
    return this.service.syncFromApi(date);
  }
}
