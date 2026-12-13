import { Test, TestingModule } from '@nestjs/testing';
import { DepartController } from './depart.controller';
import { DepartService } from './depart.service';

const regularReq = {
  user: { role: 'user', deccent: 2, decagenc: 1 },
} as any;
const regularScope = { isAdmin: false, deccent: 2, decagenc: 1 };

describe('DepartController', () => {
  let controller: DepartController;
  const service = {
    getAll: jest.fn(),
    getSummary: jest.fn(),
    getSelectedFields: jest.fn(),
    syncFromApi: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DepartController],
      providers: [{ provide: DepartService, useValue: service }],
    }).compile();

    controller = module.get<DepartController>(DepartController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getAll', () => {
    it('delegates to the service with the request scope', async () => {
      service.getAll.mockResolvedValue([{ id: '1' }]);
      await expect(controller.getAll(regularReq)).resolves.toEqual([
        { id: '1' },
      ]);
      expect(service.getAll).toHaveBeenCalledWith(regularScope);
    });
  });

  describe('getSummary', () => {
    it('delegates to the service with the request scope', async () => {
      const summary = [
        {
          deccent: 1,
          decagenc: 2,
          decserv: 3,
          dedated: '2026-08-28',
          matric: 100,
          matric1: null,
        },
      ];
      service.getSummary.mockResolvedValue(summary);
      await expect(controller.getSummary(regularReq)).resolves.toEqual(summary);
      expect(service.getSummary).toHaveBeenCalledWith(regularScope);
    });
  });

  describe('getFields', () => {
    it('splits and trims the fields query param', async () => {
      service.getSelectedFields.mockResolvedValue([{ id: '1' }]);
      await expect(
        controller.getFields('id, deccent', regularReq),
      ).resolves.toEqual([{ id: '1' }]);
      expect(service.getSelectedFields).toHaveBeenCalledWith(
        ['id', 'deccent'],
        undefined,
        regularScope,
      );
    });

    it('passes the date query param through', async () => {
      service.getSelectedFields.mockResolvedValue([]);
      await controller.getFields('id', regularReq, '2026-12-13');
      expect(service.getSelectedFields).toHaveBeenCalledWith(
        ['id'],
        '2026-12-13',
        regularScope,
      );
    });
  });

  describe('sync', () => {
    it('delegates to the service', async () => {
      service.syncFromApi.mockResolvedValue([{ id: '1' }]);
      await expect(controller.sync()).resolves.toEqual([{ id: '1' }]);
      expect(service.syncFromApi).toHaveBeenCalled();
    });

    it('passes the date query param through', async () => {
      service.syncFromApi.mockResolvedValue([]);
      await controller.sync('2026-12-13');
      expect(service.syncFromApi).toHaveBeenCalledWith('2026-12-13');
    });
  });
});
