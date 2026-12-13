import { Test, TestingModule } from '@nestjs/testing';
import { LineController } from './line.controller';
import { LineService } from './line.service';

describe('LineController', () => {
  let controller: LineController;
  const service = {
    getAll: jest.fn(),
    getSelectedFields: jest.fn(),
    getDenomliByDenumli: jest.fn(),
    syncFromApi: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LineController],
      providers: [{ provide: LineService, useValue: service }],
    }).compile();

    controller = module.get<LineController>(LineController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getAll', () => {
    it('delegates to the service', async () => {
      service.getAll.mockResolvedValue([{ denumli: 'U6' }]);
      await expect(controller.getAll()).resolves.toEqual([{ denumli: 'U6' }]);
      expect(service.getAll).toHaveBeenCalled();
    });
  });

  describe('getFields', () => {
    it('splits and trims the fields query param', async () => {
      service.getSelectedFields.mockResolvedValue([{ denumli: 'U6' }]);
      await expect(controller.getFields('denumli, lig')).resolves.toEqual([
        { denumli: 'U6' },
      ]);
      expect(service.getSelectedFields).toHaveBeenCalledWith([
        'denumli',
        'lig',
      ]);
    });
  });

  describe('getDenomliByDenumli', () => {
    it('splits and trims the denumli param, delegating to the service', async () => {
      service.getDenomliByDenumli.mockResolvedValue([
        { denumli: 'U6', denomli: 'Ligne U6' },
      ]);
      await expect(controller.getDenomliByDenumli('U6, U19A')).resolves.toEqual(
        [{ denumli: 'U6', denomli: 'Ligne U6' }],
      );
      expect(service.getDenomliByDenumli).toHaveBeenCalledWith(['U6', 'U19A']);
    });
  });

  describe('sync', () => {
    it('delegates to the service', async () => {
      service.syncFromApi.mockResolvedValue([{ denumli: 'U6' }]);
      await expect(controller.sync()).resolves.toEqual([{ denumli: 'U6' }]);
      expect(service.syncFromApi).toHaveBeenCalled();
    });
  });
});
