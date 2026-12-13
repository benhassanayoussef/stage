import { BadRequestException, HttpException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { getRepositoryToken } from '@nestjs/typeorm';
import { of, throwError } from 'rxjs';
import { DrFoncAgService } from './dr-fonc-ag.service';
import { DrFoncAg } from './entities/dr-fonc-ag.entity';

describe('DrFoncAgService', () => {
  let service: DrFoncAgService;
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
        DrFoncAgService,
        { provide: HttpService, useValue: http },
        { provide: getRepositoryToken(DrFoncAg), useValue: repo },
      ],
    }).compile();

    service = module.get<DrFoncAgService>(DrFoncAgService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAll', () => {
    it('returns rows from the repository', async () => {
      const rows = [{ matric: 1, cdfonc: 'C1' }];
      repo.find.mockResolvedValue(rows);
      await expect(service.getAll()).resolves.toEqual(rows);
      expect(repo.find).toHaveBeenCalled();
    });
  });

  describe('getCdfoncByMatric', () => {
    it('returns the latest dat_eff row per matric from the API', async () => {
      http.get.mockReturnValue(
        of({
          data: {
            items: [
              { matric: 1, cdfonc: 'F01', dat_eff: '2026-01-01' },
              { matric: 1, cdfonc: 'F02', dat_eff: '2026-03-01' },
              { matric: 2, cdfonc: 'F03', dat_eff: '2026-02-01' },
              { matric: 99, cdfonc: 'F99', dat_eff: '2026-01-01' },
            ],
          },
        }),
      );

      await expect(service.getCdfoncByMatric([1, 2])).resolves.toEqual([
        { matric: 1, cdfonc: 'F02' },
        { matric: 2, cdfonc: 'F03' },
      ]);
    });

    it('returns an empty array and skips the API call when no matrics given', async () => {
      await expect(service.getCdfoncByMatric([])).resolves.toEqual([]);
      expect(http.get).not.toHaveBeenCalled();
    });
  });

  describe('getSelectedFields', () => {
    it('selects only the allowed fields', async () => {
      qb.getMany.mockResolvedValue([{ matric: 1 }]);
      await service.getSelectedFields(['matric', 'valide', 'DROP TABLE']);
      expect(repo.createQueryBuilder).toHaveBeenCalledWith('d');
      expect(qb.select).toHaveBeenCalledWith(['d.matric', 'd.valide']);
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
        expect.stringContaining('/drfoncag'),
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
    it('maps the fetched items and saves them', async () => {
      http.get.mockReturnValue(
        of({ data: { items: [{ matric: 1, cdfonc: 'C1' }] } }),
      );
      repo.save.mockResolvedValue([{ matric: 1 }]);
      await service.syncFromApi();
      expect(repo.save).toHaveBeenCalledWith([{ matric: 1, cdfonc: 'C1' }]);
    });
  });
});
