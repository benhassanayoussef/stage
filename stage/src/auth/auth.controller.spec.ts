import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

describe('AuthController', () => {
  let controller: AuthController;
  const service = {
    validateUser: jest.fn(),
    login: jest.fn(),
    refreshTokens: jest.fn(),
    logout: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: service }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('login', () => {
    it('validates credentials and returns tokens', async () => {
      const dto: LoginDto = { username: 'alice', password: 'secret123' };
      const user = { id: '1', username: 'alice' };
      service.validateUser.mockResolvedValue(user);
      service.login.mockResolvedValue({
        user,
        accessToken: 'access',
        refreshToken: 'refresh',
      });

      await expect(controller.login(dto)).resolves.toEqual({
        user,
        accessToken: 'access',
        refreshToken: 'refresh',
      });
      expect(service.validateUser).toHaveBeenCalledWith('alice', 'secret123');
      expect(service.login).toHaveBeenCalledWith(user);
    });
  });

  describe('refresh', () => {
    it('rotates tokens from the request payload', async () => {
      service.refreshTokens.mockResolvedValue({
        accessToken: 'access',
        refreshToken: 'refresh',
      });
      const req = { user: { sub: '1', refreshToken: 'old' } };

      await expect(controller.refresh(req)).resolves.toEqual({
        accessToken: 'access',
        refreshToken: 'refresh',
      });
      expect(service.refreshTokens).toHaveBeenCalledWith('1', 'old');
    });
  });

  describe('logout', () => {
    it('logs the user out', async () => {
      service.logout.mockResolvedValue(undefined);
      const req = { user: { sub: '1' } };

      await expect(controller.logout(req)).resolves.toEqual({
        message: 'Logged out successfully',
      });
      expect(service.logout).toHaveBeenCalledWith('1');
    });
  });
});
