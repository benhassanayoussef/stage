import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { UsersService } from './users.service';
import { User, UserRole } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';

jest.mock('bcrypt');

describe('UsersService', () => {
  let service: UsersService;
  const repo = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: repo },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('hashes the password and saves the user', async () => {
      const dto: CreateUserDto = {
        username: 'alice',
        password: 'secret123',
        deccent: 12,
        decagenc: 12,
      };
      repo.findOne.mockResolvedValue(null);
      repo.create.mockImplementation((u) => u);
      repo.save.mockImplementation((u) => Promise.resolve(u));
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');

      await expect(service.create(dto)).resolves.toEqual(
        expect.objectContaining({
          username: 'alice',
          password: 'hashed',
          deccent: 12,
          decagenc: 12,
          role: UserRole.USER,
          isActive: true,
        }),
      );
      expect(repo.findOne).toHaveBeenCalledWith({
        where: { username: 'alice' },
      });
      expect(bcrypt.hash).toHaveBeenCalledWith('secret123', 10);
      expect(repo.save).toHaveBeenCalledWith({
        username: 'alice',
        password: 'hashed',
        role: UserRole.USER,
        isActive: true,
        deccent: 12,
        decagenc: 12,
      });
    });

    it('throws ConflictException when the username already exists', async () => {
      repo.findOne.mockResolvedValue({ id: '1', username: 'alice' });
      await expect(
        service.create({
          username: 'alice',
          password: 'secret123',
          deccent: 12,
          decagenc: 12,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('rejects a regular user without a center/agency', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(
        service.create({ username: 'bob', password: 'secret123' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('allows an admin without a center/agency', async () => {
      repo.findOne.mockResolvedValue(null);
      repo.create.mockImplementation((u) => u);
      repo.save.mockImplementation((u) => Promise.resolve(u));
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');

      await expect(
        service.create({
          username: 'root',
          password: 'secret123',
          role: UserRole.ADMIN,
        }),
      ).resolves.toEqual(
        expect.objectContaining({
          role: UserRole.ADMIN,
          deccent: null,
          decagenc: null,
        }),
      );
    });
  });

  describe('createFromPasswordHash', () => {
    it('saves the provided hash without re-hashing', async () => {
      repo.findOne.mockResolvedValue(null);
      repo.create.mockImplementation((u) => u);
      repo.save.mockImplementation((u) => Promise.resolve(u));

      await expect(
        service.createFromPasswordHash('carol', 'prehashed', 4, 5),
      ).resolves.toEqual(
        expect.objectContaining({
          username: 'carol',
          password: 'prehashed',
          role: UserRole.USER,
          isActive: true,
          deccent: 4,
          decagenc: 5,
        }),
      );
      expect(bcrypt.hash).not.toHaveBeenCalled();
    });
  });

  describe('findByUsername', () => {
    it('returns the user when found', async () => {
      const user = { id: '1', username: 'alice' };
      repo.findOne.mockResolvedValue(user);
      await expect(service.findByUsername('alice')).resolves.toEqual(user);
      expect(repo.findOne).toHaveBeenCalledWith({
        where: { username: 'alice' },
      });
    });

    it('returns null when not found', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(service.findByUsername('ghost')).resolves.toBeNull();
    });
  });

  describe('findById', () => {
    it('returns the user when found', async () => {
      const user = { id: '1', username: 'alice' };
      repo.findOne.mockResolvedValue(user);
      await expect(service.findById('1')).resolves.toEqual(user);
      expect(repo.findOne).toHaveBeenCalledWith({ where: { id: '1' } });
    });

    it('throws NotFoundException when not found', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(service.findById('nope')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('setHashedRefreshToken', () => {
    it('updates the hashed refresh token column', async () => {
      repo.update.mockResolvedValue({});
      await service.setHashedRefreshToken('1', 'hash');
      expect(repo.update).toHaveBeenCalledWith('1', {
        hashedRefreshToken: 'hash',
      });
    });
  });

  describe('updateByAdmin', () => {
    const admin = {
      id: 'a1',
      username: 'admin',
      role: UserRole.ADMIN,
      isActive: true,
      deccent: null,
      decagenc: null,
      hashedRefreshToken: 'x',
    };

    it('refuses to demote the last active admin', async () => {
      repo.findOne.mockResolvedValue({ ...admin });
      repo.count.mockResolvedValue(1);

      await expect(
        service.updateByAdmin('a1', { role: UserRole.USER }, 'other'),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('refuses to deactivate your own account', async () => {
      repo.findOne.mockResolvedValue({ ...admin });
      await expect(
        service.updateByAdmin('a1', { isActive: false }, 'a1'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('deactivates another user and clears their refresh token', async () => {
      const user = {
        id: 'u1',
        username: 'bob',
        role: UserRole.USER,
        isActive: true,
        deccent: 2,
        decagenc: 3,
        hashedRefreshToken: 'token',
      };
      repo.findOne.mockResolvedValue({ ...user });
      repo.save.mockImplementation((u) => Promise.resolve(u));

      const result = await service.updateByAdmin(
        'u1',
        { isActive: false },
        'a1',
      );

      expect(result.isActive).toBe(false);
      expect(result.hashedRefreshToken).toBeNull();
      expect(repo.save).toHaveBeenCalled();
    });
  });

  describe('updateScope', () => {
    it('updates a regular user center/agency', async () => {
      repo.findOne.mockResolvedValue({
        id: 'u1',
        username: 'bob',
        role: UserRole.USER,
        deccent: 2,
        decagenc: 3,
      });
      repo.save.mockImplementation((u) => Promise.resolve(u));

      const result = await service.updateScope('u1', 8, 9);
      expect(result.deccent).toBe(8);
      expect(result.decagenc).toBe(9);
    });
  });

  describe('resetPassword', () => {
    it('hashes the new password and clears the refresh token', async () => {
      repo.findOne.mockResolvedValue({
        id: 'u1',
        username: 'bob',
        role: UserRole.USER,
        deccent: 2,
        decagenc: 3,
        hashedRefreshToken: 'old',
      });
      repo.save.mockImplementation((u) => Promise.resolve(u));
      (bcrypt.hash as jest.Mock).mockResolvedValue('newhash');

      const result = await service.resetPassword('u1', {
        newPassword: 'newsecret',
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('newsecret', 10);
      expect(result.password).toBe('newhash');
      expect(result.hashedRefreshToken).toBeNull();
    });
  });
});
