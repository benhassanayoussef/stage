import { BadRequestException, HttpException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In } from 'typeorm';
import { of, throwError } from 'rxjs';
import { DeprotatService } from './deprotat.service';
import { Deprotat } from './entities/deprotat.entity';
import { AgentService } from '../agents/agents.service';
import { LineService } from '../line/line.service';

describe('DeprotatService', () => {
  let service: DeprotatService;
  const qb = {
    select: jest.fn(),
    getMany: jest.fn(),
  };
  const repo = {
    find: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    createQueryBuilder: jest.fn(() => qb),
  };
  const http = { get: jest.fn() };
  const agentsService = { getIdentity: jest.fn() };
  const lineService = { getDenomliByDenumli: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    repo.createQueryBuilder.mockReturnValue(qb);
    qb.select.mockReturnThis();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeprotatService,
        { provide: HttpService, useValue: http },
        { provide: getRepositoryToken(Deprotat), useValue: repo },
        { provide: AgentService, useValue: agentsService },
        { provide: LineService, useValue: lineService },
      ],
    }).compile();

    service = module.get<DeprotatService>(DeprotatService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAll', () => {
    it('returns rows from the repository', async () => {
      const rows = [{ id: '1034772_4' }];
      repo.find.mockResolvedValue(rows);
      await expect(service.getAll()).resolves.toEqual(rows);
      expect(repo.find).toHaveBeenCalled();
    });
  });

  describe('getSelectedFields', () => {
    it('selects only the allowed fields', async () => {
      qb.getMany.mockResolvedValue([{ id: '1' }]);
      agentsService.getIdentity.mockResolvedValue([]);
      await service.getSelectedFields([
        'deccent',
        'decagenc',
        'decserv',
        'denumli',
        'hdeparte',
        'harrrete',
        'matric',
        'matric1',
        'DROP TABLE',
      ]);
      expect(repo.createQueryBuilder).toHaveBeenCalledWith('d');
      expect(qb.select).toHaveBeenCalledWith([
        'd.deccent',
        'd.decagenc',
        'd.decserv',
        'd.denumli',
        'd.hdeparte',
        'd.harrrete',
        'd.matric',
        'd.matric1',
      ]);
      expect(qb.getMany).toHaveBeenCalled();
    });

    it('enriches rows with agent and agent1', async () => {
      qb.getMany.mockResolvedValue([
        { id: '1', matric: 10, matric1: 20 },
        { id: '2', matric: null, matric1: null },
        { id: '3', matric: 99, matric1: 20 },
      ]);
      agentsService.getIdentity.mockResolvedValue([
        { matric: '10', nom: 'Doe', prenom: 'John' },
        { matric: '20', nom: 'Roe', prenom: 'Jane' },
      ]);

      const result = await service.getSelectedFields([
        'id',
        'matric',
        'matric1',
      ]);

      expect(agentsService.getIdentity).toHaveBeenCalled();
      expect(result[0]).toMatchObject({
        agent: expect.objectContaining({
          matric: '10',
          nom: 'Doe',
          prenom: 'John',
        }),
        agent1: expect.objectContaining({
          matric: '20',
          nom: 'Roe',
          prenom: 'Jane',
        }),
      });
      expect(result[1].agent).toBeNull();
      expect(result[1].agent1).toBeNull();
      expect(result[2].agent).toBeNull();
      expect(result[2].agent1).toEqual(
        expect.objectContaining({ matric: '20' }),
      );
    });

    it('enriches rows with denomli from the line service', async () => {
      qb.getMany.mockResolvedValue([
        { id: '1', denumli: 'U6', matric: null, matric1: null },
        { id: '2', denumli: 'U19A', matric: null, matric1: null },
        { id: '3', denumli: 'XXX', matric: null, matric1: null },
      ]);
      agentsService.getIdentity.mockResolvedValue([]);
      lineService.getDenomliByDenumli.mockResolvedValue([
        { denumli: 'U6', denomli: 'Ligne U6' },
        { denumli: 'U19A', denomli: 'Ligne U19A' },
      ]);

      const result = await service.getSelectedFields(['id', 'denumli']);

      expect(lineService.getDenomliByDenumli).toHaveBeenCalledWith([
        'U6',
        'U19A',
        'XXX',
      ]);
      expect(result[0].denomli).toBe('Ligne U6');
      expect(result[1].denomli).toBe('Ligne U19A');
      expect(result[2].denomli).toBeNull();
    });

    it('throws BadRequestException when no field is allowed', async () => {
      await expect(
        service.getSelectedFields(['DROP TABLE']),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.createQueryBuilder).not.toHaveBeenCalled();
    });
  });

  describe('getByDenumli', () => {
    it('filters with In and enriches the rows with agent, agent1 and denomli', async () => {
      repo.find.mockResolvedValue([
        { id: '1', denumli: 'U6', matric: 10, matric1: null },
      ]);
      agentsService.getIdentity.mockResolvedValue([
        { matric: '10', nom: 'Doe', prenom: 'John' },
      ]);
      lineService.getDenomliByDenumli.mockResolvedValue([
        { denumli: 'U6', denomli: 'Ligne U6' },
      ]);

      const result = await service.getByDenumli(['U6', 'U19A']);

      expect(repo.find).toHaveBeenCalledWith({
        where: { denumli: In(['U6', 'U19A']) },
      });
      expect(lineService.getDenomliByDenumli).toHaveBeenCalledWith(['U6']);
      expect(result[0]).toMatchObject({
        id: '1',
        denumli: 'U6',
        denomli: 'Ligne U6',
        agent: expect.objectContaining({ matric: '10', nom: 'Doe' }),
        agent1: null,
      });
    });

    it('returns denomli null when no matching line exists', async () => {
      repo.find.mockResolvedValue([
        { id: '1', denumli: 'XXX', matric: null, matric1: null },
      ]);
      agentsService.getIdentity.mockResolvedValue([]);
      lineService.getDenomliByDenumli.mockResolvedValue([]);

      const result = await service.getByDenumli(['XXX']);

      expect(result[0]).toMatchObject({
        id: '1',
        denumli: 'XXX',
        denomli: null,
      });
    });

    it('returns an empty array when nothing matches', async () => {
      repo.find.mockResolvedValue([]);
      agentsService.getIdentity.mockResolvedValue([]);
      lineService.getDenomliByDenumli.mockResolvedValue([]);

      await expect(service.getByDenumli(['XXX'])).resolves.toEqual([]);
      expect(repo.find).toHaveBeenCalledWith({
        where: { denumli: In(['XXX']) },
      });
    });
  });

  describe('fetchFromApi', () => {
    it('returns items from the ORDS payload', async () => {
      http.get.mockReturnValue(of({ data: { items: [{ id: '1' }] } }));
      await expect(service.fetchFromApi()).resolves.toEqual([{ id: '1' }]);
      expect(http.get).toHaveBeenCalledWith(
        expect.stringContaining('/deprotat'),
      );
    });

    it('uses the requested date in the ORDS path', async () => {
      http.get.mockReturnValue(of({ data: { items: [] } }));
      await service.fetchFromApi('2026-12-13');
      expect(http.get).toHaveBeenCalledWith(
        expect.stringContaining('/deprotat/13/12/2026'),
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
    it('maps ORDS ids to ordsId and saves composite-key rows', async () => {
      http.get.mockReturnValue(
        of({
          data: {
            items: [
              {
                id: '42_1',
                dedated: '13/12/2026',
                deccent: 2,
                decagenc: 10,
                denumdp: 35,
                numrotat: 1,
                paye: null,
              },
              {
                id: null,
                dedated: '13/12/2026',
                deccent: 2,
                decagenc: 10,
                denumdp: 36,
                numrotat: 2,
              },
              { id: 'skip', dedated: '13/12/2026', deccent: 2 },
            ],
          },
        }),
      );
      repo.save.mockResolvedValue([]);
      await service.syncFromApi('2026-12-13');
      expect(repo.save).toHaveBeenCalledWith([
        expect.objectContaining({
          ordsId: '42_1',
          dedated: '13/12/2026',
          deccent: 2,
          paye: 0,
          rannul: '0',
        }),
        expect.objectContaining({
          ordsId: null,
          dedated: '13/12/2026',
          denumdp: 36,
        }),
      ]);
    });
  });

  describe('updateSubstitutions', () => {
    it('writes saved substitutions to the sub columns', async () => {
      await service.updateSubstitutions([
        { idapex: 1, matric: 99, matric1: null },
      ]);

      expect(repo.update).toHaveBeenCalledWith(
        { idapex: 1 },
        { subMatric: 99, subMatric1: null },
      );
    });
  });
});
