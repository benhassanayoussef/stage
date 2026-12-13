import { Test, TestingModule } from '@nestjs/testing';
import { DrFoncAgController } from './dr-fonc-ag.controller';
import { DrFoncAgService } from './dr-fonc-ag.service';

describe('DrFoncAgController', () => {
  let controller: DrFoncAgController;
  const service = {
    getAll: jest.fn(),
    getSelectedFields: jest.fn(),
    syncFromApi: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DrFoncAgController],
      providers: [{ provide: DrFoncAgService, useValue: service }],
    }).compile();

    controller = module.get<DrFoncAgController>(DrFoncAgController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getAll', () => {
    it('delegates to the service', async () => {
      service.getAll.mockResolvedValue([{ matric: 1 }]);
      await expect(controller.getAll()).resolves.toEqual([{ matric: 1 }]);
      expect(service.getAll).toHaveBeenCalled();
    });
  });

  describe('getFields', () => {
    it('splits and trims the fields query param', async () => {
      service.getSelectedFields.mockResolvedValue([{ matric: 1 }]);
      await expect(controller.getFields('matric, cdfonc')).resolves.toEqual([
        { matric: 1 },
      ]);
      expect(service.getSelectedFields).toHaveBeenCalledWith([
        'matric',
        'cdfonc',
      ]);
    });
  });

  describe('sync', () => {
    it('delegates to the service', async () => {
      service.syncFromApi.mockResolvedValue([{ matric: 1 }]);
      await expect(controller.sync()).resolves.toEqual([{ matric: 1 }]);
      expect(service.syncFromApi).toHaveBeenCalled();
    });
  });
});
