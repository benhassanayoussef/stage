import { Test, TestingModule } from '@nestjs/testing';
import { AgentsController } from './agents.controller';
import { AgentService } from './agents.service';
import { CreateAgentDto } from './dto/create-agent.dto';
import { UpdateAgentDto } from './dto/update-agent.dto';

describe('AgentsController', () => {
  let controller: AgentsController;
  const service = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    getSelectedFields: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AgentsController],
      providers: [{ provide: AgentService, useValue: service }],
    }).compile();

    controller = module.get<AgentsController>(AgentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('delegates to the service', async () => {
      const dto: CreateAgentDto = { matric: 1234 };
      service.create.mockResolvedValue({ matric: 1234 });
      await expect(controller.create(dto)).resolves.toEqual({ matric: 1234 });
      expect(service.create).toHaveBeenCalledWith(dto);
    });
  });

  describe('findAll', () => {
    it('delegates to the service', async () => {
      service.findAll.mockResolvedValue([{ matric: 1234 }]);
      await expect(controller.findAll()).resolves.toEqual([{ matric: 1234 }]);
      expect(service.findAll).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('delegates to the service with a string id', async () => {
      service.findOne.mockResolvedValue({ matric: 1234 });
      await expect(controller.findOne('1234')).resolves.toEqual({
        matric: 1234,
      });
      expect(service.findOne).toHaveBeenCalledWith('1234');
    });
  });

  describe('getFields', () => {
    const adminReq = {
      user: { role: 'admin', deccent: null, decagenc: null },
    } as any;
    const regularReq = {
      user: { role: 'user', deccent: 2, decagenc: 1 },
    } as any;

    it('splits and trims the fields query param', async () => {
      service.getSelectedFields.mockResolvedValue([{ matric: 1234 }]);
      await expect(
        controller.getFields('matric, nom', adminReq),
      ).resolves.toEqual([{ matric: 1234 }]);
      expect(service.getSelectedFields).toHaveBeenCalledWith(
        ['matric', 'nom'],
        undefined,
        undefined,
      );
    });

    it('forwards the deccent/decagenc filter params for an admin', async () => {
      service.getSelectedFields.mockResolvedValue([{ matric: 1234 }]);
      await expect(
        controller.getFields('matric', adminReq, '1', '3'),
      ).resolves.toEqual([{ matric: 1234 }]);
      expect(service.getSelectedFields).toHaveBeenCalledWith(['matric'], 1, 3);
    });

    it('forces a regular user scope over client params', async () => {
      service.getSelectedFields.mockResolvedValue([]);
      await controller.getFields('matric', regularReq, '9', '9');
      expect(service.getSelectedFields).toHaveBeenCalledWith(['matric'], 2, 1);
    });
  });

  describe('update', () => {
    it('delegates to the service with a string id and user scope', async () => {
      const dto: UpdateAgentDto = { nom: 'New' };
      const adminReq = {
        user: { role: 'admin', deccent: null, decagenc: null },
      } as any;
      service.update.mockResolvedValue({ matric: 1234, nom: 'New' });
      await expect(controller.update('1234', dto, adminReq)).resolves.toEqual({
        matric: 1234,
        nom: 'New',
      });
      expect(service.update).toHaveBeenCalledWith('1234', dto, {
        isAdmin: true,
        deccent: null,
        decagenc: null,
      });
    });
  });

  describe('remove', () => {
    it('delegates to the service with a string id', async () => {
      service.remove.mockResolvedValue(undefined);
      await expect(controller.remove('1234')).resolves.toBeUndefined();
      expect(service.remove).toHaveBeenCalledWith('1234');
    });
  });
});
