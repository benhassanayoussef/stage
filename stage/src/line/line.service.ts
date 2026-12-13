import {
  Injectable,
  Logger,
  HttpException,
  BadRequestException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import { Line } from './entities/line.entity';

const API_URL = 'http://197.3.5.106:9280/ords/ti/stage/ligne';

const ALLOWED_FIELDS = [
  'deccent',
  'decagenc',
  'denumli',
  'dectyli',
  'dectyta',
  'denomli',
  'dectyeq',
  'denbrkm',
  'detparc',
  'statlig',
  'lig',
  'lig1',
  'valide',
];

@Injectable()
export class LineService {
  private readonly logger = new Logger(LineService.name);

  constructor(
    private readonly http: HttpService,
    @InjectRepository(Line)
    private readonly repo: Repository<Line>,
  ) {}

  async fetchFromApi() {
    try {
      const { data } = await firstValueFrom(this.http.get(API_URL));
      return data.items ?? data;
    } catch (err) {
      this.logger.error('Erreur appel API ORDS line', err);
      throw new HttpException('Impossible de récupérer les données', 502);
    }
  }

  async getAll() {
    return this.repo.find();
  }

  async getSelectedFields(fields: string[]) {
    const safeFields = fields.filter((f) => ALLOWED_FIELDS.includes(f));
    if (safeFields.length === 0) {
      throw new BadRequestException('Aucun champ valide fourni');
    }
    return this.repo
      .createQueryBuilder('l')
      .select(safeFields.map((f) => `l.${f}`))
      .getMany();
  }

  async getDenomliByDenumli(
    denumlis: string[],
  ): Promise<Array<{ denumli: string; denomli: string }>> {
    const rows = await this.repo.find({
      where: { denumli: In(denumlis) },
    });
    return rows
      .map((row) => ({ denumli: row.denumli, denomli: row.denomli }))
      .filter(
        (pair): pair is { denumli: string; denomli: string } =>
          pair.denomli != null,
      );
  }

  async syncFromApi() {
    const items = await this.fetchFromApi();
    return this.repo.save(items);
  }
}
