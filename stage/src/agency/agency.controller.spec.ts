import { Test, TestingModule } from '@nestjs/testing';
import { AgencyController } from './agency.controller';
import { AgencyService } from './agency.service';

describe('AgencyController', () => {
  let controller: AgencyController;
  const service = {
    getAll: jest.fn(),
    syncFromApi: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AgencyController],
      providers: [{ provide: AgencyService, useValue: service }],
    }).compile();

    controller = module.get<AgencyController>(AgencyController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getAll', () => {
    it('delegates to the service', async () => {
      service.getAll.mockResolvedValue([{ id: '1' }]);
      await expect(controller.getAll()).resolves.toEqual([{ id: '1' }]);
      expect(service.getAll).toHaveBeenCalled();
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
