import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import {
  AccountRequest,
  RequestStatus,
  RequestType,
} from './account-request.entity';
import { UsersService } from '../users/users.service';
import { UserRole } from '../users/user.entity';
import { CreateAccountRequestDto } from './dto/create-account-request.dto';
import { CreateScopeChangeRequestDto } from './dto/create-scope-change-request.dto';
import { ApproveRequestDto } from './dto/approve-request.dto';
import { RejectRequestDto } from './dto/reject-request.dto';

@Injectable()
export class RequestsService {
  constructor(
    @InjectRepository(AccountRequest)
    private readonly repo: Repository<AccountRequest>,
    private readonly usersService: UsersService,
  ) {}

  async createAccount(
    dto: CreateAccountRequestDto,
  ): Promise<AccountRequest> {
    const existing = await this.usersService.findByUsername(dto.username);
    if (existing) {
      throw new ConflictException('This username is already taken');
    }

    const pending = await this.repo.findOne({
      where: {
        type: RequestType.ACCOUNT_CREATE,
        username: dto.username,
        status: RequestStatus.PENDING,
      },
    });
    if (pending) {
      throw new ConflictException(
        'A request for this username is already pending',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    return this.repo.save(
      this.repo.create({
        type: RequestType.ACCOUNT_CREATE,
        username: dto.username,
        passwordHash,
        userId: null,
        currentDeccent: null,
        currentDecagenc: null,
        requestedDeccent: dto.deccent,
        requestedDecagenc: dto.decagenc,
        status: RequestStatus.PENDING,
        reviewedBy: null,
        reviewedAt: null,
        reason: null,
      }),
    );
  }

  async createScopeChange(
    userId: string,
    dto: CreateScopeChangeRequestDto,
  ): Promise<AccountRequest> {
    const user = await this.usersService.findById(userId);

    const pending = await this.repo.findOne({
      where: {
        type: RequestType.SCOPE_CHANGE,
        userId,
        status: RequestStatus.PENDING,
      },
    });
    if (pending) {
      throw new ConflictException(
        'You already have a pending center/agency change request',
      );
    }

    return this.repo.save(
      this.repo.create({
        type: RequestType.SCOPE_CHANGE,
        username: user.username,
        passwordHash: null,
        userId,
        currentDeccent: user.deccent,
        currentDecagenc: user.decagenc,
        requestedDeccent: dto.deccent,
        requestedDecagenc: dto.decagenc,
        status: RequestStatus.PENDING,
        reviewedBy: null,
        reviewedAt: null,
        reason: null,
      }),
    );
  }

  async listForUser(userId: string): Promise<AccountRequest[]> {
    return this.repo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async listAll(status?: string): Promise<AccountRequest[]> {
    const where =
      status === RequestStatus.PENDING ||
      status === RequestStatus.APPROVED ||
      status === RequestStatus.REJECTED
        ? { status: status as RequestStatus }
        : {};
    return this.repo.find({ where, order: { createdAt: 'DESC' } });
  }

  async countPending(): Promise<number> {
    return this.repo.count({ where: { status: RequestStatus.PENDING } });
  }

  async approve(
    id: string,
    actorId: string,
    overrides?: ApproveRequestDto,
  ): Promise<AccountRequest> {
    const request = await this.getPending(id);

    const deccent = overrides?.deccent ?? request.requestedDeccent;
    const decagenc = overrides?.decagenc ?? request.requestedDecagenc;

    if (request.type === RequestType.ACCOUNT_CREATE) {
      if (deccent == null || decagenc == null) {
        throw new BadRequestException('A center and an agency are required');
      }
      if (!request.passwordHash) {
        throw new BadRequestException(
          'This request has no password and cannot be approved',
        );
      }
      await this.usersService.createFromPasswordHash(
        request.username,
        request.passwordHash,
        deccent,
        decagenc,
        UserRole.USER,
      );
    } else {
      if (deccent == null || decagenc == null || request.userId == null) {
        throw new BadRequestException('A center and an agency are required');
      }
      await this.usersService.updateScope(request.userId, deccent, decagenc);
    }

    request.status = RequestStatus.APPROVED;
    request.reviewedBy = actorId;
    request.reviewedAt = new Date();
    request.passwordHash = null;
    request.reason = null;
    return this.repo.save(request);
  }

  async reject(
    id: string,
    actorId: string,
    dto: RejectRequestDto,
  ): Promise<AccountRequest> {
    const request = await this.getPending(id);

    request.status = RequestStatus.REJECTED;
    request.reviewedBy = actorId;
    request.reviewedAt = new Date();
    request.passwordHash = null;
    request.reason = dto.reason ?? null;
    return this.repo.save(request);
  }

  private async getPending(id: string): Promise<AccountRequest> {
    const request = await this.repo.findOne({ where: { id } });
    if (!request) throw new NotFoundException('Request not found');
    if (request.status !== RequestStatus.PENDING) {
      throw new BadRequestException('This request has already been reviewed');
    }
    return request;
  }
}
