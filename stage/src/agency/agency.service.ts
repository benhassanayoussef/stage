import { Injectable, Logger, HttpException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import { Agency } from './entities/agency.entity';

const API_URL = 'http://197.3.5.106:9280/ords/ti/exploitation/agency';

@Injectable()
export class AgencyService {
  private readonly logger = new Logger(AgencyService.name);

  constructor(
    private readonly http: HttpService,
    @InjectRepository(Agency)
    private readonly repo: Repository<Agency>,
  ) {}

  async fetchFromApi() {
    try {
      const { data } = await firstValueFrom(this.http.get(API_URL));
      return data.items ?? data;
    } catch (err) {
      this.logger.error('Erreur appel API ORDS agency', err);
      throw new HttpException('Impossible de récupérer les données', 502);
    }
  }

  async getAll() {
    return this.repo.find();
  }

  async syncFromApi() {
    const items = await this.fetchFromApi();
    const mapped = items.map((item: any) => ({
      id: item.id,
      decagenc: item.decagenc,
      delagenc: item.delagenc,
      deccent: item.deccent,
      dateSync: new Date(),
    }));
    return this.repo.save(mapped);
  }
}
