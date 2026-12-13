import { HttpException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { getRepositoryToken } from '@nestjs/typeorm';
import { of, throwError } from 'rxjs';
import { AgencyService } from './agency.service';
import { Agency } from './entities/agency.entity';

describe('AgencyService', () => {
  let service: AgencyService;
  const repo = {
    find: jest.fn(),
    save: jest.fn(),
  };
  const http = { get: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AgencyService,
        { provide: HttpService, useValue: http },
        { provide: getRepositoryToken(Agency), useValue: repo },
      ],
    }).compile();

    service = module.get<AgencyService>(AgencyService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAll', () => {
    it('returns rows from the repository', async () => {
      const rows = [{ id: '1', delagenc: 'Agence A' }];
      repo.find.mockResolvedValue(rows);
      await expect(service.getAll()).resolves.toEqual(rows);
      expect(repo.find).toHaveBeenCalled();
    });
  });

  describe('fetchFromApi', () => {
    it('returns items from the ORDS payload', async () => {
      http.get.mockReturnValue(of({ data: { items: [{ id: '1' }] } }));
      await expect(service.fetchFromApi()).resolves.toEqual([{ id: '1' }]);
      expect(http.get).toHaveBeenCalledWith(expect.stringContaining('/agency'));
    });

    it('throws HttpException(502) when the API fails', async () => {
      http.get.mockReturnValue(throwError(() => new Error('boom')));
      await expect(service.fetchFromApi()).rejects.toBeInstanceOf(
        HttpException,
      );
    });
  });

  describe('syncFromApi', () => {
    it('maps items, stamps dateSync and saves them', async () => {
      http.get.mockReturnValue(
        of({ data: { items: [{ id: '1', decagenc: 5 }] } }),
      );
      repo.save.mockResolvedValue([{ id: '1' }]);
      await service.syncFromApi();
      expect(repo.save).toHaveBeenCalledWith([
        expect.objectContaining({
          id: '1',
          decagenc: 5,
          dateSync: expect.any(Date),
        }),
      ]);
    });
  });
});
