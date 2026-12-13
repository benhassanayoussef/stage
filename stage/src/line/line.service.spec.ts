import { BadRequestException, HttpException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In } from 'typeorm';
import { of, throwError } from 'rxjs';
import { LineService } from './line.service';
import { Line } from './entities/line.entity';

describe('LineService', () => {
  let service: LineService;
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
        LineService,
        { provide: HttpService, useValue: http },
        { provide: getRepositoryToken(Line), useValue: repo },
      ],
    }).compile();

    service = module.get<LineService>(LineService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAll', () => {
    it('returns rows from the repository', async () => {
      const rows = [{ denumli: 'U6' }];
      repo.find.mockResolvedValue(rows);
      await expect(service.getAll()).resolves.toEqual(rows);
      expect(repo.find).toHaveBeenCalled();
    });
  });

  describe('getSelectedFields', () => {
    it('selects only the allowed fields', async () => {
      qb.getMany.mockResolvedValue([{ denumli: 'U6' }]);
      await service.getSelectedFields([
        'deccent',
        'decagenc',
        'denumli',
        'dectyli',
        'DROP TABLE',
      ]);
      expect(repo.createQueryBuilder).toHaveBeenCalledWith('l');
      expect(qb.select).toHaveBeenCalledWith([
        'l.deccent',
        'l.decagenc',
        'l.denumli',
        'l.dectyli',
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

  describe('getDenomliByDenumli', () => {
    it('returns denumli/denomli pairs for matching denumli codes', async () => {
      repo.find.mockResolvedValue([
        { denumli: 'U6', denomli: 'Ligne U6' },
        { denumli: 'U19A', denomli: 'Ligne U19A' },
        { denumli: 'U6', denomli: null },
      ]);
      await expect(
        service.getDenomliByDenumli(['U6', 'U19A']),
      ).resolves.toEqual([
        { denumli: 'U6', denomli: 'Ligne U6' },
        { denumli: 'U19A', denomli: 'Ligne U19A' },
      ]);
      expect(repo.find).toHaveBeenCalledWith({
        where: { denumli: In(['U6', 'U19A']) },
      });
    });

    it('returns an empty array when nothing matches', async () => {
      repo.find.mockResolvedValue([]);
      await expect(service.getDenomliByDenumli(['XXX'])).resolves.toEqual([]);
      expect(repo.find).toHaveBeenCalledWith({
        where: { denumli: In(['XXX']) },
      });
    });
  });

  describe('fetchFromApi', () => {
    it('returns items from the ORDS payload', async () => {
      http.get.mockReturnValue(of({ data: { items: [{ denumli: 'U6' }] } }));
      await expect(service.fetchFromApi()).resolves.toEqual([
        { denumli: 'U6' },
      ]);
      expect(http.get).toHaveBeenCalledWith(expect.stringContaining('/ligne'));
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
        of({ data: { items: [{ denumli: 'U6', deccent: 2 }] } }),
      );
      repo.save.mockResolvedValue([{ denumli: 'U6' }]);
      await service.syncFromApi();
      expect(repo.save).toHaveBeenCalledWith([
        expect.objectContaining({
          denumli: 'U6',
          deccent: 2,
        }),
      ]);
    });
  });
});
