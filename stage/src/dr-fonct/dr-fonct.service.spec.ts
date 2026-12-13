import { BadRequestException, HttpException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { getRepositoryToken } from '@nestjs/typeorm';
import { of, throwError } from 'rxjs';
import { DrFonctService } from './dr-fonct.service';
import { Drfonct } from './entities/dr-fonct.entity';

describe('DrFonctService', () => {
  let service: DrFonctService;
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
        DrFonctService,
        { provide: HttpService, useValue: http },
        { provide: getRepositoryToken(Drfonct), useValue: repo },
      ],
    }).compile();

    service = module.get<DrFonctService>(DrFonctService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAll', () => {
    it('returns rows from the repository', async () => {
      const rows = [{ cdfonc: 'F1' }];
      repo.find.mockResolvedValue(rows);
      await expect(service.getAll()).resolves.toEqual(rows);
      expect(repo.find).toHaveBeenCalled();
    });
  });

  describe('getLbfoncByCdfonc', () => {
    it('returns lbfonc for the requested cdfonc codes', async () => {
      http.get.mockReturnValue(
        of({
          data: {
            items: [
              { cdfonc: 'F01', lbfonc: 'Conducteur' },
              { cdfonc: 'F02', lbfonc: 'Receveur' },
              { cdfonc: 'F99', lbfonc: 'Autre' },
            ],
          },
        }),
      );

      await expect(service.getLbfoncByCdfonc(['F01', 'F02'])).resolves.toEqual([
        { cdfonc: 'F01', lbfonc: 'Conducteur' },
        { cdfonc: 'F02', lbfonc: 'Receveur' },
      ]);
    });

    it('returns an empty array and skips the API call when no cdfoncs given', async () => {
      await expect(service.getLbfoncByCdfonc([])).resolves.toEqual([]);
      expect(http.get).not.toHaveBeenCalled();
    });
  });

  describe('getSelectedFields', () => {
    it('selects only the allowed fields', async () => {
      qb.getMany.mockResolvedValue([{ cdfonc: 'F1' }]);
      await service.getSelectedFields([
        'cdfonc',
        'lbfonc',
        'facteur',
        'lbfonc2',
      ]);
      expect(repo.createQueryBuilder).toHaveBeenCalledWith('d');
      expect(qb.select).toHaveBeenCalledWith([
        'd.cdfonc',
        'd.lbfonc',
        'd.facteur',
        'd.lbfonc2',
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
      http.get.mockReturnValue(of({ data: { items: [{ cdfonc: 'F1' }] } }));
      await expect(service.fetchFromApi()).resolves.toEqual([{ cdfonc: 'F1' }]);
      expect(http.get).toHaveBeenCalledWith(
        expect.stringContaining('/drfonct'),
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
        of({ data: { items: [{ cdfonc: 'F1', lbfonc: 'Libelle' }] } }),
      );
      repo.save.mockResolvedValue([{ cdfonc: 'F1' }]);
      await service.syncFromApi();
      expect(repo.save).toHaveBeenCalledWith([
        { cdfonc: 'F1', lbfonc: 'Libelle' },
      ]);
    });
  });
});
