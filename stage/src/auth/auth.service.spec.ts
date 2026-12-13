import { UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  const usersService = {
    findByUsername: jest.fn(),
    findById: jest.fn(),
    setHashedRefreshToken: jest.fn(),
  };
  const jwtService = { signAsync: jest.fn() };
  const configService = { get: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    configService.get.mockImplementation((key: string) => {
      switch (key) {
        case 'JWT_ACCESS_SECRET':
          return 'access-secret';
        case 'JWT_REFRESH_SECRET':
          return 'refresh-secret';
        case 'JWT_ACCESS_EXPIRES':
          return '15m';
        case 'JWT_REFRESH_EXPIRES':
          return '7d';
        default:
          return undefined;
      }
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('returns the user when credentials match', async () => {
      const user = { id: '1', username: 'alice', password: 'hash' };
      usersService.findByUsername.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(service.validateUser('alice', 'secret123')).resolves.toEqual(
        user,
      );
      expect(usersService.findByUsername).toHaveBeenCalledWith('alice');
    });

    it('rejects an unknown user', async () => {
      usersService.findByUsername.mockResolvedValue(null);
      await expect(
        service.validateUser('alice', 'secret123'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a wrong password', async () => {
      usersService.findByUsername.mockResolvedValue({
        id: '1',
        username: 'alice',
        password: 'hash',
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.validateUser('alice', 'wrongpass'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a deactivated account', async () => {
      usersService.findByUsername.mockResolvedValue({
        id: '1',
        username: 'alice',
        password: 'hash',
        isActive: false,
      });

      await expect(
        service.validateUser('alice', 'secret123'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('returns tokens and stores a hashed refresh token', async () => {
      jwtService.signAsync.mockResolvedValue('token');
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');

      const result = await service.login({
        id: '1',
        username: 'alice',
        password: 'hash',
        deccent: 12,
        decagenc: 34,
        role: 'user' as any,
        isActive: true,
        hashedRefreshToken: null,
      });

      expect(result).toEqual({
        user: {
          id: '1',
          username: 'alice',
          deccent: 12,
          decagenc: 34,
          role: 'user',
        },
        accessToken: 'token',
        refreshToken: 'token',
      });
      expect(jwtService.signAsync).toHaveBeenCalledTimes(2);
      expect(bcrypt.hash).toHaveBeenCalledWith('token', 10);
      expect(usersService.setHashedRefreshToken).toHaveBeenCalledWith(
        '1',
        'hashed',
      );
    });
  });

  describe('refreshTokens', () => {
    it('rotates tokens when the stored hash matches', async () => {
      usersService.findById.mockResolvedValue({
        id: '1',
        username: 'alice',
        hashedRefreshToken: 'hash',
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtService.signAsync.mockResolvedValue('token');
      (bcrypt.hash as jest.Mock).mockResolvedValue('new-hash');

      const result = await service.refreshTokens('1', 'old-token');

      expect(result).toEqual({
        accessToken: 'token',
        refreshToken: 'token',
      });
      expect(usersService.setHashedRefreshToken).toHaveBeenCalledWith(
        '1',
        'new-hash',
      );
    });

    it('rejects when the user has no stored refresh token', async () => {
      usersService.findById.mockResolvedValue({
        id: '1',
        username: 'alice',
        hashedRefreshToken: null,
      });
      await expect(
        service.refreshTokens('1', 'old-token'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a deactivated user', async () => {
      usersService.findById.mockResolvedValue({
        id: '1',
        username: 'alice',
        hashedRefreshToken: 'hash',
        isActive: false,
      });
      await expect(
        service.refreshTokens('1', 'old-token'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects when the refresh token does not match', async () => {
      usersService.findById.mockResolvedValue({
        id: '1',
        username: 'alice',
        hashedRefreshToken: 'hash',
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.refreshTokens('1', 'old-token'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('clears the stored refresh token', async () => {
      usersService.setHashedRefreshToken.mockResolvedValue(undefined);
      await service.logout('1');
      expect(usersService.setHashedRefreshToken).toHaveBeenCalledWith(
        '1',
        null,
      );
    });
  });
});
