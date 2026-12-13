import { Test, TestingModule } from '@nestjs/testing';
import { DrFonctController } from './dr-fonct.controller';
import { DrFonctService } from './dr-fonct.service';

describe('DrFonctController', () => {
  let controller: DrFonctController;
  const service = {
    getAll: jest.fn(),
    getSelectedFields: jest.fn(),
    syncFromApi: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DrFonctController],
      providers: [{ provide: DrFonctService, useValue: service }],
    }).compile();

    controller = module.get<DrFonctController>(DrFonctController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getAll', () => {
    it('delegates to the service', async () => {
      service.getAll.mockResolvedValue([{ cdfonc: 'F1' }]);
      await expect(controller.getAll()).resolves.toEqual([{ cdfonc: 'F1' }]);
      expect(service.getAll).toHaveBeenCalled();
    });
  });

  describe('getFields', () => {
    it('splits and trims the fields query param', async () => {
      service.getSelectedFields.mockResolvedValue([{ cdfonc: 'F1' }]);
      await expect(controller.getFields('cdfonc, lbfonc')).resolves.toEqual([
        { cdfonc: 'F1' },
      ]);
      expect(service.getSelectedFields).toHaveBeenCalledWith([
        'cdfonc',
        'lbfonc',
      ]);
    });
  });

  describe('sync', () => {
    it('delegates to the service', async () => {
      service.syncFromApi.mockResolvedValue([{ cdfonc: 'F1' }]);
      await expect(controller.sync()).resolves.toEqual([{ cdfonc: 'F1' }]);
      expect(service.syncFromApi).toHaveBeenCalled();
    });
  });
});
