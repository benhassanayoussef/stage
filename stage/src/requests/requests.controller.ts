import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { RequestsService } from './requests.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/user.entity';
import { CreateAccountRequestDto } from './dto/create-account-request.dto';
import { CreateScopeChangeRequestDto } from './dto/create-scope-change-request.dto';
import { ApproveRequestDto } from './dto/approve-request.dto';
import { RejectRequestDto } from './dto/reject-request.dto';

@Controller('requests')
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  /** Public: a visitor asks for an account. Nothing is created until approval. */
  @Post('account')
  async createAccount(@Body() dto: CreateAccountRequestDto) {
    return this.sanitize(await this.requestsService.createAccount(dto));
  }

  @UseGuards(JwtAuthGuard)
  @Post('scope')
  async createScopeChange(
    @Req() req: any,
    @Body() dto: CreateScopeChangeRequestDto,
  ) {
    return this.sanitize(
      await this.requestsService.createScopeChange(req.user.sub, dto),
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async mine(@Req() req: any) {
    const items = await this.requestsService.listForUser(req.user.sub);
    return items.map((item) => this.sanitize(item));
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('pending-count')
  async pendingCount() {
    return { count: await this.requestsService.countPending() };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get()
  async findAll(@Query('status') status?: string) {
    const items = await this.requestsService.listAll(status);
    return items.map((item) => this.sanitize(item));
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch(':id/approve')
  async approve(
    @Param('id') id: string,
    @Body() dto: ApproveRequestDto,
    @Req() req: any,
  ) {
    return this.sanitize(
      await this.requestsService.approve(id, req.user.sub, dto),
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch(':id/reject')
  async reject(
    @Param('id') id: string,
    @Body() dto: RejectRequestDto,
    @Req() req: any,
  ) {
    return this.sanitize(
      await this.requestsService.reject(id, req.user.sub, dto),
    );
  }

  private sanitize<T extends { passwordHash?: string | null }>(request: T) {
    const { passwordHash: _passwordHash, ...rest } = request;
    return rest;
  }
}
