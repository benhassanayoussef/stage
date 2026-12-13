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
import { DrFoncAg } from './entities/dr-fonc-ag.entity';

const API_URL = 'http://197.3.5.106:9280/ords/ti/stage/drfoncag';

const ALLOWED_FIELDS = ['matric', 'cdfonc', 'dat_eff', 'valide'];

@Injectable()
export class DrFoncAgService {
  private readonly logger = new Logger(DrFoncAgService.name);

  constructor(
    private readonly http: HttpService,
    @InjectRepository(DrFoncAg)
    private readonly repo: Repository<DrFoncAg>,
  ) {}

  async fetchFromApi() {
    try {
      const { data } = await firstValueFrom(this.http.get(API_URL));
      return data.items ?? data;
    } catch (err) {
      this.logger.error('Erreur appel API ORDS drfoncag', err);
      throw new HttpException('Impossible de récupérer les données', 502);
    }
  }

  async getAll() {
    return this.repo.find();
  }

  async getCdfoncByMatric(
    matrics: number[],
  ): Promise<Array<{ matric: number; cdfonc: string | null }>> {
    if (matrics.length === 0) return [];

    const items = await this.fetchFromApi();
    const byMatric = new Map<number, { cdfonc: string | null; datEff: Date }>();

    for (const item of items as Array<Record<string, unknown>>) {
      const matric = Number(item.matric);
      if (!matrics.includes(matric)) continue;
      const datEff = new Date(String(item.dat_eff ?? ''));
      const existing = byMatric.get(matric);
      if (existing && datEff <= existing.datEff) continue;
      byMatric.set(matric, {
        cdfonc: item.cdfonc != null ? String(item.cdfonc) : null,
        datEff,
      });
    }

    return [...byMatric.entries()].map(([matric, value]) => ({
      matric,
      cdfonc: value.cdfonc,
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
