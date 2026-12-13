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
import { SituAgents } from './entities/situ-agent.entity';

const API_URL = 'http://197.3.5.106:9280/ords/ti/stage/situ_agents';

const ALLOWED_FIELDS = [
  'matric',
  'journee',
  'prenom',
  'nom',
  'daterec',
  'datnais',
  'age',
  'sitfam',
  'nenfant',
  'cdcateg',
  'dat_cat',
  'cdgrade',
  'dat_grad',
  'cdechel',
  'dat_echel',
  'cdchlon',
  'dat_lonag',
  'cdstatu',
  'dat_eff',
  'cdposte',
  'dat_aff',
  'cdtyprep',
  'cdfonc',
  'dat_fonct',
  'cdcollege',
  'dat_collag',
  'deccent',
  'decagenc',
  'jour1',
  'dat_eff_rh',
  'cdnatcat',
  'cod_act',
  'chef_fam',
  'codsoc',
  'noassg',
  'n_cin',
];

@Injectable()
export class SituAgentsService {
  private readonly logger = new Logger(SituAgentsService.name);

  constructor(
    private readonly http: HttpService,
    @InjectRepository(SituAgents)
    private readonly repo: Repository<SituAgents>,
  ) {}

  async fetchFromApi() {
    try {
      const { data } = await firstValueFrom(this.http.get(API_URL));
      return data.items ?? data;
    } catch (err) {
      this.logger.error('Erreur appel API ORDS situ-agents', err);
      throw new HttpException('Impossible de récupérer les données', 502);
    }
  }

  async getAll() {
    return this.repo.find();
  }

  async getCenterAgencyByMatric(
    matrics: number[],
  ): Promise<
    Array<{ matric: number; deccent: number | null; decagenc: number | null }>
  > {
    if (matrics.length === 0) return [];

    const items = await this.fetchFromApi();
    const byMatric = new Map<
      number,
      { deccent: number | null; decagenc: number | null; journee: Date }
    >();

    for (const item of items as Array<Record<string, unknown>>) {
      const matric = Number(item.matric);
      if (!matrics.includes(matric)) continue;
      const journee = new Date(String(item.journee ?? ''));
      const existing = byMatric.get(matric);
      if (existing && journee <= existing.journee) continue;
      byMatric.set(matric, {
        deccent: item.deccent != null ? Number(item.deccent) : null,
        decagenc: item.decagenc != null ? Number(item.decagenc) : null,
        journee,
      });
    }

    return [...byMatric.entries()].map(([matric, value]) => ({
      matric,
      deccent: value.deccent,
      decagenc: value.decagenc,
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
