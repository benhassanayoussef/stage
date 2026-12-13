import { BadRequestException, HttpException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { getRepositoryToken } from '@nestjs/typeorm';
import { of, throwError } from 'rxjs';
import { DepartService } from './depart.service';
import { Depart } from './entities/depart.entity';
import { Deprotat } from '../deprotat/entities/deprotat.entity';
import { AgentService } from '../agents/agents.service';
import { LineService } from '../line/line.service';

describe('DepartService', () => {
  let service: DepartService;
  const qb = {
    select: jest.fn(),
    getMany: jest.fn(),
    getRawMany: jest.fn(),
  };
  const repo = {
    find: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(() => qb),
  };
  const deprotatRepo = {
    find: jest.fn(),
  };
  const http = { get: jest.fn() };
  const agentsService = { getIdentity: jest.fn() };
  const lineService = { getDenomliByDenumli: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    repo.createQueryBuilder.mockReturnValue(qb);
    qb.select.mockReturnThis();
    agentsService.getIdentity.mockResolvedValue([]);
    lineService.getDenomliByDenumli.mockResolvedValue([]);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DepartService,
        { provide: HttpService, useValue: http },
        { provide: getRepositoryToken(Depart), useValue: repo },
        { provide: getRepositoryToken(Deprotat), useValue: deprotatRepo },
        { provide: AgentService, useValue: agentsService },
        { provide: LineService, useValue: lineService },
      ],
    }).compile();

    service = module.get<DepartService>(DepartService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAll', () => {
    it('returns rows from the repository', async () => {
      const rows = [{ id: '1' }];
      repo.find.mockResolvedValue(rows);
      deprotatRepo.find.mockResolvedValue([]);
      agentsService.getIdentity.mockResolvedValue([]);

      const result = await service.getAll();
      expect(result).toEqual([
        {
          id: '1',
          deprotat: [],
          agent: null,
          agent1: null,
          subAgent: null,
          subAgent1: null,
          denumli: null,
          subMatric: null,
          subMatric1: null,
        },
      ]);
      expect(repo.find).toHaveBeenCalled();
      expect(deprotatRepo.find).toHaveBeenCalled();
    });
  });

  describe('getSummary', () => {
    it('selects the summary fields and returns raw rows', async () => {
      const summaryRows = [
        {
          deccent: 1,
          decagenc: 2,
          decserv: 3,
          dedated: '2026-08-28',
          matric: 100,
          matric1: null,
        },
      ];
      qb.getRawMany.mockResolvedValue(summaryRows);

      await expect(service.getSummary()).resolves.toEqual(summaryRows);
      expect(repo.createQueryBuilder).toHaveBeenCalledWith('d');
      expect(qb.select).toHaveBeenCalledWith([
        'd.deccent AS "deccent"',
        'd.decagenc AS "decagenc"',
        'd.decserv AS "decserv"',
        'd.dedated AS "dedated"',
        'd.matric AS "matric"',
        'd.matric1 AS "matric1"',
      ]);
      expect(qb.getRawMany).toHaveBeenCalled();
    });
  });

  describe('getSelectedFields', () => {
    it('selects only the allowed fields', async () => {
      qb.getMany.mockResolvedValue([{ id: '1' }]);
      await service.getSelectedFields(['id', 'deccent', 'DROP TABLE']);
      expect(repo.createQueryBuilder).toHaveBeenCalledWith('d');
      expect(qb.select).toHaveBeenCalledWith(['d.id', 'd.deccent']);
      expect(qb.getMany).toHaveBeenCalled();
    });

    it('throws BadRequestException when no field is allowed', async () => {
      await expect(
        service.getSelectedFields(['DROP TABLE']),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('exposes saved substitutions and resolves their agents', async () => {
      qb.getMany.mockResolvedValue([{ id: '1', matric: 10, matric1: 20 }]);
      deprotatRepo.find.mockResolvedValue([
        {
          idapex: 1,
          denumli: 'U6',
          hdeparte: '05:00',
          harrrete: '06:00',
          subMatric: 77,
          subMatric1: null,
        },
      ]);
      agentsService.getIdentity.mockResolvedValue([
        { matric: '10', nom: 'Doe', prenom: 'John' },
        { matric: '77', nom: 'Sub', prenom: 'Stitute' },
      ]);
      lineService.getDenomliByDenumli.mockResolvedValue([
        { denumli: 'U6', denomli: 'Ligne U6' },
      ]);

      const result = await service.getSelectedFields([
        'id',
        'matric',
        'matric1',
        'denumli',
      ]);

      expect(result[0]).toMatchObject({
        subMatric: 77,
        subMatric1: null,
        subAgent: expect.objectContaining({ matric: '77', nom: 'Sub' }),
        subAgent1: null,
      });
    });
  });

  describe('fetchFromApi', () => {
    it('returns items from the ORDS payload', async () => {
      http.get.mockReturnValue(of({ data: { items: [{ id: '1' }] } }));
      await expect(service.fetchFromApi()).resolves.toEqual([{ id: '1' }]);
      expect(http.get).toHaveBeenCalledWith(expect.stringContaining('/depart'));
    });

    it('uses the requested date in the ORDS path', async () => {
      http.get.mockReturnValue(of({ data: { items: [] } }));
      await service.fetchFromApi('2026-01-05');
      expect(http.get).toHaveBeenCalledWith(
        expect.stringContaining('/depart/05/01/2026'),
      );
    });

    it('rejects an invalid date before calling ORDS', async () => {
      await expect(service.fetchFromApi('foo')).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(http.get).not.toHaveBeenCalled();
    });

    it('throws HttpException(502) when the API fails', async () => {
      http.get.mockReturnValue(throwError(() => new Error('boom')));
      await expect(service.fetchFromApi()).rejects.toBeInstanceOf(
        HttpException,
      );
    });
  });

  describe('syncFromApi', () => {
    it('maps items and saves them', async () => {
      http.get.mockReturnValue(
        of({ data: { items: [{ id: '1', deccent: 2 }] } }),
      );
      repo.save.mockResolvedValue([{ id: '1' }]);
      await service.syncFromApi('2026-12-13');
      expect(repo.save).toHaveBeenCalledWith([
        expect.objectContaining({
          id: '1',
          deccent: 2,
        }),
      ]);
    });
  });
});
