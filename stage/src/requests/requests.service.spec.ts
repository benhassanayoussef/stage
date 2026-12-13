import {
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { RequestsService } from './requests.service';
import {
  AccountRequest,
  RequestStatus,
  RequestType,
} from './account-request.entity';
import { UsersService } from '../users/users.service';
import { UserRole } from '../users/user.entity';

jest.mock('bcrypt');

describe('RequestsService', () => {
  let service: RequestsService;
  const repo = {
    findOne: jest.fn(),
    find: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };
  const usersService = {
    findByUsername: jest.fn(),
    findById: jest.fn(),
    createFromPasswordHash: jest.fn(),
    updateScope: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RequestsService,
        { provide: getRepositoryToken(AccountRequest), useValue: repo },
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();

    service = module.get<RequestsService>(RequestsService);
  });

  describe('createAccount', () => {
    it('stores a pending request with a hashed password', async () => {
      usersService.findByUsername.mockResolvedValue(null);
      repo.findOne.mockResolvedValue(null);
      repo.create.mockImplementation((r) => r);
      repo.save.mockImplementation((r) => Promise.resolve(r));
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');

      const result = await service.createAccount({
        username: 'alice',
        password: 'secret123',
        deccent: 2,
        decagenc: 1,
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('secret123', 10);
      expect(result).toEqual(
        expect.objectContaining({
          type: RequestType.ACCOUNT_CREATE,
          username: 'alice',
          passwordHash: 'hashed',
          requestedDeccent: 2,
          requestedDecagenc: 1,
          status: RequestStatus.PENDING,
        }),
      );
    });

    it('rejects an existing username', async () => {
      usersService.findByUsername.mockResolvedValue({ id: 'u1' });
      await expect(
        service.createAccount({
          username: 'alice',
          password: 'secret123',
          deccent: 2,
          decagenc: 1,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('rejects a duplicate pending request', async () => {
      usersService.findByUsername.mockResolvedValue(null);
      repo.findOne.mockResolvedValue({ id: 'r1' });
      await expect(
        service.createAccount({
          username: 'alice',
          password: 'secret123',
          deccent: 2,
          decagenc: 1,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('createScopeChange', () => {
    it('stores current and requested center/agency', async () => {
      usersService.findById.mockResolvedValue({
        id: 'u1',
        username: 'bob',
        deccent: 2,
        decagenc: 3,
      });
      repo.findOne.mockResolvedValue(null);
      repo.create.mockImplementation((r) => r);
      repo.save.mockImplementation((r) => Promise.resolve(r));

      const result = await service.createScopeChange('u1', {
        deccent: 8,
        decagenc: 9,
      });

      expect(result).toEqual(
        expect.objectContaining({
          type: RequestType.SCOPE_CHANGE,
          userId: 'u1',
          currentDeccent: 2,
          currentDecagenc: 3,
          requestedDeccent: 8,
          requestedDecagenc: 9,
          status: RequestStatus.PENDING,
        }),
      );
    });

    it('rejects a second pending scope request', async () => {
      usersService.findById.mockResolvedValue({ id: 'u1', username: 'bob' });
      repo.findOne.mockResolvedValue({ id: 'r1' });
      await expect(
        service.createScopeChange('u1', { deccent: 4, decagenc: 5 }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('approve', () => {
    it('creates the user for an account request', async () => {
      const request = {
        id: 'r1',
        type: RequestType.ACCOUNT_CREATE,
        username: 'alice',
        passwordHash: 'hashed',
        requestedDeccent: 2,
        requestedDecagenc: 1,
        status: RequestStatus.PENDING,
      };
      repo.findOne.mockResolvedValue(request);
      repo.save.mockImplementation((r) => Promise.resolve(r));

      await service.approve('r1', 'admin1');

      expect(usersService.createFromPasswordHash).toHaveBeenCalledWith(
        'alice',
        'hashed',
        2,
        1,
        UserRole.USER,
      );
      expect(request.status).toBe(RequestStatus.APPROVED);
      expect(request.passwordHash).toBeNull();
    });

    it('applies a scope change request', async () => {
      const request = {
        id: 'r2',
        type: RequestType.SCOPE_CHANGE,
        userId: 'u1',
        requestedDeccent: 8,
        requestedDecagenc: 9,
        status: RequestStatus.PENDING,
      };
      repo.findOne.mockResolvedValue(request);
      repo.save.mockImplementation((r) => Promise.resolve(r));

      await service.approve('r2', 'admin1');

      expect(usersService.updateScope).toHaveBeenCalledWith('u1', 8, 9);
    });

    it('honours admin overrides for center/agency', async () => {
      const request = {
        id: 'r1',
        type: RequestType.ACCOUNT_CREATE,
        username: 'alice',
        passwordHash: 'hashed',
        requestedDeccent: 2,
        requestedDecagenc: 1,
        status: RequestStatus.PENDING,
      };
      repo.findOne.mockResolvedValue(request);
      repo.save.mockImplementation((r) => Promise.resolve(r));

      await service.approve('r1', 'admin1', { deccent: 7, decagenc: 6 });

      expect(usersService.createFromPasswordHash).toHaveBeenCalledWith(
        'alice',
        'hashed',
        7,
        6,
        UserRole.USER,
      );
    });

    it('rejects an already reviewed request', async () => {
      repo.findOne.mockResolvedValue({
        id: 'r1',
        status: RequestStatus.APPROVED,
      });
      await expect(
        service.approve('r1', 'admin1'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('reject', () => {
    it('marks the request rejected and clears the password', async () => {
      const request = {
        id: 'r1',
        type: RequestType.ACCOUNT_CREATE,
        passwordHash: 'hashed' as string | null,
        status: RequestStatus.PENDING,
        reason: null as string | null,
      };
      repo.findOne.mockResolvedValue(request);
      repo.save.mockImplementation((r) => Promise.resolve(r));

      await service.reject('r1', 'admin1', { reason: 'not allowed' });

      expect(request.status).toBe(RequestStatus.REJECTED);
      expect(request.passwordHash).toBeNull();
      expect(request.reason).toBe('not allowed');
    });
  });

  describe('countPending', () => {
    it('counts pending requests', async () => {
      repo.count.mockResolvedValue(3);
      await expect(service.countPending()).resolves.toBe(3);
      expect(repo.count).toHaveBeenCalledWith({
        where: { status: RequestStatus.PENDING },
      });
    });
  });
});
