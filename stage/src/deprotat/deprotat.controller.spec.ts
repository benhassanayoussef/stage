import { Test, TestingModule } from '@nestjs/testing';
import { DeprotatController } from './deprotat.controller';
import { DeprotatService } from './deprotat.service';

const adminReq = {
  user: { role: 'admin', deccent: null, decagenc: null },
} as any;
const adminScope = { isAdmin: true, deccent: null, decagenc: null };

describe('DeprotatController', () => {
  let controller: DeprotatController;
  const service = {
    getAll: jest.fn(),
    syncFromApi: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DeprotatController],
      providers: [{ provide: DeprotatService, useValue: service }],
    }).compile();

    controller = module.get<DeprotatController>(DeprotatController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getAll', () => {
    it('delegates to the service with the request scope', async () => {
      service.getAll.mockResolvedValue([{ id: '1' }]);
      await expect(controller.getAll(adminReq)).resolves.toEqual([
        { id: '1' },
      ]);
      expect(service.getAll).toHaveBeenCalledWith(adminScope);
    });
  });

  describe('sync', () => {
    it('delegates to the service', async () => {
      service.syncFromApi.mockResolvedValue([{ id: '1' }]);
      await expect(controller.sync()).resolves.toEqual([{ id: '1' }]);
      expect(service.syncFromApi).toHaveBeenCalled();
    });
  });
});
