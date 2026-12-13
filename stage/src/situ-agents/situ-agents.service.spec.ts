import { BadRequestException, HttpException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { getRepositoryToken } from '@nestjs/typeorm';
import { of, throwError } from 'rxjs';
import { SituAgentsService } from './situ-agents.service';
import { SituAgents } from './entities/situ-agent.entity';

describe('SituAgentsService', () => {
  let service: SituAgentsService;
  const qb = {
    select: jest.fn(),
    getMany: jest.fn(),
  };
  const repo = {
    find: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(() => qb),
  };
  const http = { get: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    repo.createQueryBuilder.mockReturnValue(qb);
    qb.select.mockReturnThis();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SituAgentsService,
        { provide: HttpService, useValue: http },
        { provide: getRepositoryToken(SituAgents), useValue: repo },
      ],
    }).compile();

    service = module.get<SituAgentsService>(SituAgentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAll', () => {
    it('returns rows from the repository', async () => {
      const rows = [{ matric: 1034772, journee: new Date() }];
      repo.find.mockResolvedValue(rows);
      await expect(service.getAll()).resolves.toEqual(rows);
      expect(repo.find).toHaveBeenCalled();
    });
  });

  describe('getCenterAgencyByMatric', () => {
    it('returns the latest journee row per matric from the API', async () => {
      http.get.mockReturnValue(
        of({
          data: {
            items: [
              { matric: 1, journee: '2026-01-01', deccent: 10, decagenc: 20 },
              { matric: 1, journee: '2026-03-01', deccent: 11, decagenc: 21 },
              { matric: 2, journee: '2026-02-01', deccent: 30, decagenc: 40 },
              { matric: 99, journee: '2026-01-01', deccent: 99, decagenc: 99 },
            ],
          },
        }),
      );

      await expect(service.getCenterAgencyByMatric([1, 2])).resolves.toEqual([
        { matric: 1, deccent: 11, decagenc: 21 },
        { matric: 2, deccent: 30, decagenc: 40 },
      ]);
    });

    it('returns nulls for agents without a situ row', async () => {
      http.get.mockReturnValue(
        of({
          data: {
            items: [
              {
                matric: 3,
                journee: '2026-01-01',
                deccent: null,
                decagenc: null,
              },
            ],
          },
        }),
      );

      await expect(service.getCenterAgencyByMatric([1])).resolves.toEqual([]);
    });

    it('returns an empty array and skips the API call when no matrics given', async () => {
      await expect(service.getCenterAgencyByMatric([])).resolves.toEqual([]);
      expect(http.get).not.toHaveBeenCalled();
    });
  });

  describe('getSelectedFields', () => {
    it('selects only the allowed fields', async () => {
      qb.getMany.mockResolvedValue([{ matric: 1 }]);
      await service.getSelectedFields([
        'matric',
        'nom',
        'prenom',
        'age',
        'DROP TABLE',
      ]);
      expect(repo.createQueryBuilder).toHaveBeenCalledWith('d');
      expect(qb.select).toHaveBeenCalledWith([
        'd.matric',
        'd.nom',
        'd.prenom',
        'd.age',
      ]);
      expect(qb.getMany).toHaveBeenCalled();
    });

    it('throws BadRequestException when no field is allowed', async () => {
      await expect(
        service.getSelectedFields(['DROP TABLE']),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.createQueryBuilder).not.toHaveBeenCalled();
    });
  });

  describe('fetchFromApi', () => {
    it('returns items from the ORDS payload', async () => {
      http.get.mockReturnValue(of({ data: { items: [{ matric: 1 }] } }));
      await expect(service.fetchFromApi()).resolves.toEqual([{ matric: 1 }]);
      expect(http.get).toHaveBeenCalledWith(
        expect.stringContaining('/situ_agents'),
      );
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
        of({ data: { items: [{ matric: 1, nom: 'Doe' }] } }),
      );
      repo.save.mockResolvedValue([{ matric: 1 }]);
      await service.syncFromApi();
      expect(repo.save).toHaveBeenCalledWith([
        expect.objectContaining({
          matric: 1,
          nom: 'Doe',
        }),
      ]);
    });
  });
});
