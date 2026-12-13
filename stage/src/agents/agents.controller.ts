import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AgentService } from './agents.service';
import { CreateAgentDto } from './dto/create-agent.dto';
import { UpdateAgentDto } from './dto/update-agent.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/user.entity';
import { scopeFromUser } from '../common/scope.util';

@UseGuards(JwtAuthGuard)
@Controller('agents')
export class AgentsController {
  constructor(private readonly agentsService: AgentService) {}

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post()
  create(@Body() createAgentDto: CreateAgentDto) {
    return this.agentsService.create(createAgentDto);
  }

  @Get()
  findAll() {
    return this.agentsService.findAll();
  }

  @Get('fields')
  getFields(
    @Query('fields') fields: string,
    @Req() req: any,
    @Query('deccent') deccent?: string,
    @Query('decagenc') decagenc?: string,
  ) {
    const fieldList = fields.split(',').map((f) => f.trim());
    const scope = scopeFromUser(req.user);

    let deccentNum =
      deccent != null && deccent !== '' ? Number(deccent) : undefined;
    let decagencNum =
      decagenc != null && decagenc !== '' ? Number(decagenc) : undefined;

    if (!scope.isAdmin) {
      deccentNum = scope.deccent ?? undefined;
      decagencNum = scope.decagenc ?? undefined;
    }

    return this.agentsService.getSelectedFields(
      fieldList,
      deccentNum != null && Number.isNaN(deccentNum)
        ? undefined
        : deccentNum,
      decagencNum != null && Number.isNaN(decagencNum)
        ? undefined
        : decagencNum,
    );
  }

  @Post('sync')
  sync() {
    return this.agentsService.syncFromApi();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.agentsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateAgentDto: UpdateAgentDto,
    @Req() req: any,
  ) {
    return this.agentsService.update(
      id,
      updateAgentDto,
      scopeFromUser(req.user),
    );
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.agentsService.remove(id);
  }
}
