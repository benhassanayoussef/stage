import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { getRepositoryToken } from '@nestjs/typeorm';
import { of, throwError } from 'rxjs';
import { AgentService } from './agents.service';
import { Agent } from './entities/agent.entity';
import { CreateAgentDto } from './dto/create-agent.dto';
import { SituAgentsService } from '../situ-agents/situ-agents.service';
import { DrFoncAgService } from '../dr-fonc-ag/dr-fonc-ag.service';
import { DrFonctService } from '../dr-fonct/dr-fonct.service';

describe('AgentService', () => {
  let service: AgentService;
  const qb = {
    select: jest.fn(),
    getMany: jest.fn(),
  };
  const repo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    upsert: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(() => qb),
  };
  const http = { get: jest.fn() };
  const situAgentsService = { getCenterAgencyByMatric: jest.fn() };
  const drFoncAgService = { getCdfoncByMatric: jest.fn() };
  const drFonctService = { getLbfoncByCdfonc: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    repo.createQueryBuilder.mockReturnValue(qb);
    qb.select.mockReturnThis();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AgentService,
        { provide: HttpService, useValue: http },
        { provide: getRepositoryToken(Agent), useValue: repo },
        { provide: SituAgentsService, useValue: situAgentsService },
        { provide: DrFoncAgService, useValue: drFoncAgService },
        { provide: DrFonctService, useValue: drFonctService },
      ],
    }).compile();

    service = module.get<AgentService>(AgentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates and saves a new agent', async () => {
      const dto: CreateAgentDto = { matric: 1, nom: 'Doe' };
      repo.create.mockReturnValue(dto);
      repo.save.mockResolvedValue({ ...dto });
      await expect(service.create(dto)).resolves.toMatchObject({
        matric: 1,
        nom: 'Doe',
      });
      expect(repo.create).toHaveBeenCalledWith(dto);
      expect(repo.save).toHaveBeenCalledWith(dto);
    });
  });

  describe('findAll', () => {
    it('returns rows from the repository', async () => {
      repo.find.mockResolvedValue([{ matric: 1 }]);
      await expect(service.findAll()).resolves.toEqual([{ matric: 1 }]);
      expect(repo.find).toHaveBeenCalled();
    });
  });

  describe('getAll', () => {
    it('selects the summary fields and enriches with deccent/decagenc/cdfonc/lbfonc', async () => {
      const rows = [
        { matric: 1, nom: 'Doe', prenom: 'John', numtel: '1', numtel2: '2' },
        { matric: 2, nom: 'Roe', prenom: 'Jane', numtel: '3', numtel2: '4' },
      ];
      repo.find.mockResolvedValue(rows);
      situAgentsService.getCenterAgencyByMatric.mockResolvedValue([
        { matric: 1, deccent: 12, decagenc: 12 },
      ]);
      drFoncAgService.getCdfoncByMatric.mockResolvedValue([
        { matric: 1, cdfonc: 'F01' },
        { matric: 2, cdfonc: 'F02' },
      ]);
      drFonctService.getLbfoncByCdfonc.mockResolvedValue([
        { cdfonc: 'F01', lbfonc: 'Conducteur' },
        { cdfonc: 'F02', lbfonc: 'Receveur' },
      ]);

      await expect(service.getAll()).resolves.toEqual([
        {
          matric: 1,
          nom: 'Doe',
          prenom: 'John',
          numtel: '1',
          numtel2: '2',
          deccent: 12,
          decagenc: 12,
          cdfonc: 'F01',
          lbfonc: 'Conducteur',
        },
        {
          matric: 2,
          nom: 'Roe',
          prenom: 'Jane',
          numtel: '3',
          numtel2: '4',
          deccent: null,
          decagenc: null,
          cdfonc: 'F02',
          lbfonc: 'Receveur',
        },
      ]);
      expect(repo.find).toHaveBeenCalledWith({
        select: {
          matric: true,
          nom: true,
          prenom: true,
          numtel: true,
          numtel2: true,
        },
      });
      expect(situAgentsService.getCenterAgencyByMatric).toHaveBeenCalledWith([
        1, 2,
      ]);
      expect(drFoncAgService.getCdfoncByMatric).toHaveBeenCalledWith([1, 2]);
      expect(drFonctService.getLbfoncByCdfonc).toHaveBeenCalledWith([
        'F01',
        'F02',
      ]);
    });

    it('falls back to null when no matches exist', async () => {
      repo.find.mockResolvedValue([
        { matric: 1, nom: 'Doe', prenom: 'John', numtel: '1', numtel2: '2' },
      ]);
      situAgentsService.getCenterAgencyByMatric.mockResolvedValue([]);
      drFoncAgService.getCdfoncByMatric.mockResolvedValue([]);
      drFonctService.getLbfoncByCdfonc.mockResolvedValue([]);

      await expect(service.getAll()).resolves.toEqual([
        {
          matric: 1,
          nom: 'Doe',
          prenom: 'John',
          numtel: '1',
          numtel2: '2',
          deccent: null,
          decagenc: null,
          cdfonc: null,
          lbfonc: null,
        },
      ]);
    });

    it('does not call dr-fonct when no cdfonc values exist', async () => {
      repo.find.mockResolvedValue([
        { matric: 1, nom: 'Doe', prenom: 'John', numtel: '1', numtel2: '2' },
      ]);
      situAgentsService.getCenterAgencyByMatric.mockResolvedValue([]);
      drFoncAgService.getCdfoncByMatric.mockResolvedValue([]);
      drFonctService.getLbfoncByCdfonc.mockResolvedValue([]);

      await service.getAll();

      expect(drFonctService.getLbfoncByCdfonc).toHaveBeenCalledWith([]);
    });

    it('returns an empty array when there are no agents', async () => {
      repo.find.mockResolvedValue([]);
      situAgentsService.getCenterAgencyByMatric.mockResolvedValue([]);
      drFoncAgService.getCdfoncByMatric.mockResolvedValue([]);
      drFonctService.getLbfoncByCdfonc.mockResolvedValue([]);

      await expect(service.getAll()).resolves.toEqual([]);
      expect(situAgentsService.getCenterAgencyByMatric).toHaveBeenCalledWith(
        [],
      );
      expect(drFoncAgService.getCdfoncByMatric).toHaveBeenCalledWith([]);
    });
  });

  describe('getIdentity', () => {
    it('selects matric, nom, prenom only', async () => {
      const rows = [{ matric: 1, nom: 'Doe', prenom: 'John' }];
      repo.find.mockResolvedValue(rows);
      await expect(service.getIdentity()).resolves.toEqual(rows);
      expect(repo.find).toHaveBeenCalledWith({
        select: {
          matric: true,
          nom: true,
          prenom: true,
        },
      });
    });
  });

  describe('getSelectedFields', () => {
    it('selects only the allowed fields', async () => {
      qb.getMany.mockResolvedValue([{ matric: 1 }]);
      situAgentsService.getCenterAgencyByMatric.mockResolvedValue([]);
      await service.getSelectedFields([
        'matric',
        'nom',
        'prenom',
        'numtel',
        'numtel2',
        'DROP TABLE',
      ]);
      expect(repo.createQueryBuilder).toHaveBeenCalledWith('d');
      expect(qb.select).toHaveBeenCalledWith([
        'd.matric',
        'd.nom',
        'd.prenom',
        'd.numtel',
        'd.numtel2',
      ]);
      expect(qb.getMany).toHaveBeenCalled();
    });

    it('throws BadRequestException when no field is allowed', async () => {
      await expect(
        service.getSelectedFields(['DROP TABLE']),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('enriches and filters by deccent/decagenc', async () => {
      qb.getMany.mockResolvedValue([{ matric: 1 }, { matric: 2 }]);
      situAgentsService.getCenterAgencyByMatric.mockResolvedValue([
        { matric: 1, deccent: 1, decagenc: 1 },
        { matric: 2, deccent: 2, decagenc: 3 },
      ]);
      drFoncAgService.getCdfoncByMatric.mockResolvedValue([]);
      drFonctService.getLbfoncByCdfonc.mockResolvedValue([]);
      await expect(
        service.getSelectedFields(['matric', 'deccent', 'decagenc'], 1, 1),
      ).resolves.toEqual([
        { matric: 1, deccent: 1, decagenc: 1, cdfonc: null, lbfonc: null },
      ]);
      expect(situAgentsService.getCenterAgencyByMatric).toHaveBeenCalledWith([
        1, 2,
      ]);
    });
  });

  describe('findOne', () => {
    it('returns the agent by matric', async () => {
      repo.findOne.mockResolvedValue({ matric: 1 });
      await expect(service.findOne('1')).resolves.toEqual({ matric: 1 });
      expect(repo.findOne).toHaveBeenCalledWith({ where: { matric: 1 } });
    });

    it('throws NotFoundException when missing', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(service.findOne('1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('updates the row and returns the refreshed agent', async () => {
      repo.update.mockResolvedValue({});
      repo.findOne.mockResolvedValue({ matric: 1, nom: 'New' });
      await expect(service.update('1', { nom: 'New' })).resolves.toEqual({
        matric: 1,
        nom: 'New',
      });
      expect(repo.update).toHaveBeenCalledWith({ matric: 1 }, { nom: 'New' });
    });

    it('rejects updating an agent outside a regular user scope', async () => {
      situAgentsService.getCenterAgencyByMatric.mockResolvedValue([
        { matric: 1, deccent: 9, decagenc: 9 },
      ]);
      await expect(
        service.update(
          '1',
          { nom: 'New' },
          { isAdmin: false, deccent: 2, decagenc: 1 },
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repo.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('deletes the agent by matric', async () => {
      repo.delete.mockResolvedValue({});
      await service.remove('1');
      expect(repo.delete).toHaveBeenCalledWith({ matric: 1 });
    });
  });

  describe('fetchFromApi', () => {
    it('returns items from the ORDS payload', async () => {
      http.get.mockReturnValue(of({ data: { items: [{ matric: 1 }] } }));
      await expect(service.fetchFromApi()).resolves.toEqual([{ matric: 1 }]);
      expect(http.get).toHaveBeenCalledWith(
        expect.stringContaining('agent'),
        expect.objectContaining({ params: { limit: 1000, offset: 0 } }),
      );
    });

    it('paginates until hasMore is false', async () => {
      http.get
        .mockReturnValueOnce(
          of({
            data: { items: [{ matric: 1 }, { matric: 2 }], hasMore: true },
          }),
        )
        .mockReturnValueOnce(
          of({ data: { items: [{ matric: 3 }], hasMore: false } }),
        );
      await expect(service.fetchFromApi()).resolves.toEqual([
        { matric: 1 },
        { matric: 2 },
        { matric: 3 },
      ]);
      expect(http.get).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('agent'),
        expect.objectContaining({ params: { limit: 1000, offset: 0 } }),
      );
      expect(http.get).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('agent'),
        expect.objectContaining({ params: { limit: 1000, offset: 2 } }),
      );
    });

    it('throws HttpException(502) when the API fails', async () => {
      http.get.mockReturnValue(throwError(() => new Error('boom')));
      await expect(service.fetchFromApi()).rejects.toBeInstanceOf(
        HttpException,
      );
    });

    it('throws HttpException(502) with a 404 hint when the resource is missing', async () => {
      http.get.mockReturnValue(
        throwError(() => ({ message: '404', response: { status: 404 } })),
      );
      const err = await service.fetchFromApi().catch((e) => e);
      expect(err).toBeInstanceOf(HttpException);
      expect(err.getStatus()).toBe(502);
      expect(err.getResponse()).toEqual(expect.stringContaining('404'));
    });
  });

  describe('syncFromApi', () => {
    it('maps only the safe fields, casts matric to int and upserts', async () => {
      http.get.mockReturnValue(
        of({
          data: {
            items: [
              {
                matric: '2623',
                nom: 'الكتاري',
                prenom: 'فيصل',
                numtel: '25764490',
              },
            ],
          },
        }),
      );
      repo.upsert.mockResolvedValue({ identifiers: [{ matric: 2623 }] });
      await service.syncFromApi();
      expect(repo.upsert).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            matric: 2623,
            nom: 'الكتاري',
            prenom: 'فيصل',
            numtel: '25764490',
            numtel2: undefined,
          }),
        ],
        ['matric'],
      );
    });

    it('drops rows with a null or empty matric before upserting', async () => {
      http.get.mockReturnValue(
        of({
          data: {
            items: [
              { matric: 1, nom: 'Doe' },
              { matric: null, nom: 'Sans matricule' },
              { matric: '', nom: 'Matricule vide' },
            ],
          },
        }),
      );
      repo.upsert.mockResolvedValue({ identifiers: [{ matric: 1 }] });
      await service.syncFromApi();
      expect(repo.upsert).toHaveBeenCalledWith(
        [expect.objectContaining({ matric: 1 })],
        ['matric'],
      );
    });
  });
});
