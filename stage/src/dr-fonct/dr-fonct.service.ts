import {
  Injectable,
  Logger,
  HttpException,
  BadRequestException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import { Drfonct } from './entities/dr-fonct.entity';

const API_URL = 'http://197.3.5.106:9280/ords/ti/stage/drfonct';

const ALLOWED_FIELDS = ['cdfonc', 'lbfonc', 'facteur', 'lbfonc2'];

@Injectable()
export class DrFonctService {
  private readonly logger = new Logger(DrFonctService.name);

  constructor(
    private readonly http: HttpService,
    @InjectRepository(Drfonct)
    private readonly repo: Repository<Drfonct>,
  ) {}

  async fetchFromApi() {
    try {
      const { data } = await firstValueFrom(this.http.get(API_URL));
      return data.items ?? data;
    } catch (err) {
      this.logger.error('Erreur appel API ORDS drfonct', err);
      throw new HttpException('Impossible de récupérer les données', 502);
    }
  }

  async getAll() {
    return this.repo.find();
  }

  async getLbfoncByCdfonc(
    cdfoncs: string[],
  ): Promise<Array<{ cdfonc: string; lbfonc: string | null }>> {
    if (cdfoncs.length === 0) return [];

    const items = await this.fetchFromApi();
    const cdfoncSet = new Set(cdfoncs);
    const byCdfonc = new Map<string, string | null>();

    for (const item of items as Array<Record<string, unknown>>) {
      const cdfonc = String(item.cdfonc ?? '');
      if (!cdfoncSet.has(cdfonc)) continue;
      if (byCdfonc.has(cdfonc)) continue;
      byCdfonc.set(cdfonc, item.lbfonc != null ? String(item.lbfonc) : null);
    }

    return [...byCdfonc.entries()].map(([cdfonc, lbfonc]) => ({
      cdfonc,
      lbfonc,
    }));
  }

  async getSelectedFields(fields: string[]) {
    const safeFields = fields.filter((f) => ALLOWED_FIELDS.includes(f));
    if (safeFields.length === 0) {
      throw new BadRequestException('Aucun champ valide fourni');
    }
    return this.repo
      .createQueryBuilder('d')
      .select(safeFields.map((f) => `d.${f}`))
      .getMany();
  }

  async syncFromApi() {
    const items = await this.fetchFromApi();
    return this.repo.save(items);
  }
}
