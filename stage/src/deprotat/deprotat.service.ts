import {
  Injectable,
  Logger,
  HttpException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import { Deprotat } from './entities/deprotat.entity';
import { AgentService } from '../agents/agents.service';
import { LineService } from '../line/line.service';
import {
  parseOptionalDate,
  resolveSyncDate,
  toOrdsDate,
} from '../common/date.util';
import { Scope, scopedCenter } from '../common/scope.util';

const API_BASE_URL = 'http://197.3.5.106:9280/ords/ti/stage/deprotat';

const ALLOWED_FIELDS = [
  'deccent',
  'decagenc',
  'dedated',
  'decserv',
  'denumli',
  'hdeparte',
  'harrrete',
  'matric',
  'matric1',
];

@Injectable()
export class DeprotatService {
  private readonly logger = new Logger(DeprotatService.name);

  constructor(
    private readonly http: HttpService,
    @InjectRepository(Deprotat)
    private readonly repo: Repository<Deprotat>,
    private readonly agentsService: AgentService,
    private readonly lineService: LineService,
  ) {}

  async fetchFromApi(dateYmd?: string) {
    const date = resolveSyncDate(dateYmd);
    const url = `${API_BASE_URL}/${toOrdsDate(date)}`;
    this.logger.log(`Synchronisation deprotat pour ${date} (${url})`);
    try {
      const { data } = await firstValueFrom(this.http.get(url));
      return data.items ?? data;
    } catch (err) {
      this.logger.error('Erreur appel API ORDS deprotat', err);
      throw new HttpException('Impossible de récupérer les données', 502);
    }
  }

  async getAll(scope?: Scope) {
    const center = scopedCenter(scope);
    return center
      ? this.repo.find({
          where: { deccent: center.deccent, decagenc: center.decagenc },
        })
      : this.repo.find();
  }

  async getSelectedFields(fields: string[], dateYmd?: string, scope?: Scope) {
    const safeFields = fields.filter((f) => ALLOWED_FIELDS.includes(f));
    if (safeFields.length === 0) {
      throw new BadRequestException('Aucun champ valide fourni');
    }
    const date = parseOptionalDate(dateYmd);
    const center = scopedCenter(scope);
    const query = this.repo
      .createQueryBuilder('d')
      .select(safeFields.map((f) => `d.${f}`));
    if (date) {
      query.where('(d.dedated = :ordsDate OR d.dedated = :ymd)', {
        ordsDate: toOrdsDate(date),
        ymd: date,
      });
      if (center) {
        query.andWhere(
          'd.deccent = :scopeCent AND d.decagenc = :scopeAgenc',
          { scopeCent: center.deccent, scopeAgenc: center.decagenc },
        );
      }
    } else if (center) {
      query.where('d.deccent = :scopeCent AND d.decagenc = :scopeAgenc', {
        scopeCent: center.deccent,
        scopeAgenc: center.decagenc,
      });
    }
    const rows = await query.getMany();
    return this.enrichWithDenomli(await this.enrichWithAgents(rows));
  }

  async getByDenumli(denumlis: string[], scope?: Scope) {
    const center = scopedCenter(scope);
    const rows = await this.repo.find({
      where: center
        ? {
            denumli: In(denumlis),
            deccent: center.deccent,
            decagenc: center.decagenc,
          }
        : { denumli: In(denumlis) },
    });
    return this.enrichWithDenomli(await this.enrichWithAgents(rows));
  }

  private async enrichWithAgents(rows: Deprotat[]) {
    const agents = await this.agentsService.getIdentity();
    const byMatric = new Map(agents.map((a) => [String(a.matric), a]));

    return rows.map((row) => ({
      ...row,
      agent:
        row.matric != null ? (byMatric.get(String(row.matric)) ?? null) : null,
      agent1:
        row.matric1 != null
          ? (byMatric.get(String(row.matric1)) ?? null)
          : null,
    }));
  }

  private async enrichWithDenomli<T extends Deprotat>(
    rows: T[],
  ): Promise<Array<T & { denomli: string | null }>> {
    const denumlis = [
      ...new Set(rows.map((r) => r.denumli).filter((d) => d != null)),
    ];
    if (denumlis.length === 0)
      return rows as Array<T & { denomli: string | null }>;

    const denomliByDenumli = new Map(
      (await this.lineService.getDenomliByDenumli(denumlis)).map((pair) => [
        pair.denumli,
        pair.denomli,
      ]),
    );

    return rows.map((row) => ({
      ...row,
      denomli: denomliByDenumli.get(row.denumli) ?? null,
    }));
  }

  async syncFromApi(dateYmd?: string) {
    const items = await this.fetchFromApi(dateYmd);
    const mapped = items
      .filter(
        (item: any) =>
          item.dedated != null &&
          item.dedated !== '' &&
          item.deccent != null &&
          item.decagenc != null &&
          item.denumdp != null &&
          item.numrotat != null,
      )
      .map((item: any) => {
        const { id, ...rest } = item;
        return {
          ...rest,
          ordsId: id != null && id !== '' ? String(id) : null,
          paye: rest.paye ?? 0,
          rannul: rest.rannul ?? '0',
          dedated: String(rest.dedated),
        } as Deprotat;
      });
    return this.repo.save(mapped);
  }

  async updateSubstitutions(
    substitutions: { idapex: number; matric?: number | null; matric1?: number | null }[],
    scope?: Scope,
  ) {
    const center = scopedCenter(scope);
    if (center) {
      const ids = [...new Set(substitutions.map((s) => s.idapex))];
      if (ids.length > 0) {
        const rows = await this.repo.find({ where: { idapex: In(ids) } });
        const allowed = new Set(
          rows
            .filter(
              (row) =>
                row.deccent === center.deccent &&
                row.decagenc === center.decagenc,
            )
            .map((row) => row.idapex),
        );
        for (const sub of substitutions) {
          if (!allowed.has(sub.idapex)) {
            throw new ForbiddenException(
              'Substitutions are limited to your center and agency',
            );
          }
        }
      }
    }

    for (const sub of substitutions) {
      const update: Record<string, any> = {};
      if (sub.matric !== undefined) update.subMatric = sub.matric;
      if (sub.matric1 !== undefined) update.subMatric1 = sub.matric1;
      if (Object.keys(update).length > 0) {
        await this.repo.update({ idapex: sub.idapex }, update);
      }
    }
  }
}
