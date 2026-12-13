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
import { Depart } from './entities/depart.entity';
import { Deprotat } from '../deprotat/entities/deprotat.entity';
import { AgentService } from '../agents/agents.service';
import { LineService } from '../line/line.service';
import { DepartSummaryDto } from './dto/depart-summary.dto';
import {
  parseOptionalDate,
  resolveSyncDate,
  toOrdsDate,
} from '../common/date.util';
import { Scope, scopedCenter } from '../common/scope.util';

const API_BASE_URL = 'http://197.3.5.106:9280/ords/ti/stage/depart';

const ALLOWED_FIELDS = [
  'id',
  'deccent',
  'decagenc',
  'decserv',
  'decoper',
  'decsean',
  'dedated',
  'denumdp',
  'matric',
  'matric1',
  'cdmac',
  'deheups',
  'deheufs',
  'deannul',
  'execute',
  'denumli',
  'hdeparte',
  'harrrete',
];

const DEPROTAT_FIELDS = ['denumli', 'hdeparte', 'harrrete'] as const;

function truncateDate(val: unknown): string | undefined {
  if (val == null) return undefined;
  if (typeof val === 'string') return val.slice(0, 10);
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  if (typeof val === 'number') return val.toString().slice(0, 10);
  return undefined;
}


@Injectable()
export class DepartService {
  private readonly logger = new Logger(DepartService.name);

  constructor(
    private readonly http: HttpService,
    @InjectRepository(Depart)
    private readonly repo: Repository<Depart>,
    @InjectRepository(Deprotat)
    private readonly deprotatRepo: Repository<Deprotat>,
    private readonly agentsService: AgentService,
    private readonly lineService: LineService,
  ) {}

  async fetchFromApi(
    dateYmd?: string,
  ): Promise<Array<Record<string, unknown>>> {
    const date = resolveSyncDate(dateYmd);
    const url = `${API_BASE_URL}/${toOrdsDate(date)}`;
    this.logger.log(`Synchronisation depart pour ${date} (${url})`);
    try {
      const { data } = await firstValueFrom(
        this.http.get<{ items?: Array<Record<string, unknown>> }>(url),
      );
      if (data.items) {
        return data.items;
      }
      if (Array.isArray(data)) {
        return data as Array<Record<string, unknown>>;
      }
      return [];
    } catch (err) {
      this.logger.error('Erreur appel API ORDS depart', err);
      throw new HttpException('Impossible de récupérer les données', 502);
    }
  }

  async getAll(scope?: Scope) {
    const center = scopedCenter(scope);
    const departs = center
      ? await this.repo.find({
          where: { deccent: center.deccent, decagenc: center.decagenc },
        })
      : await this.repo.find();

    const idApexes = departs.map((d) => Number(d.id));
    if (idApexes.length === 0) return departs;

    const deprotatRows = await this.deprotatRepo.find({
      where: { idapex: In(idApexes) },
    });

    const deprotatByApex = new Map<number, Deprotat[]>();
    for (const row of deprotatRows) {
      if (row.idapex == null) continue;
      const list = deprotatByApex.get(row.idapex) ?? [];
      list.push(row);
      deprotatByApex.set(row.idapex, list);
    }

    const enriched = departs.map((d) => {
      const dp = (deprotatByApex.get(Number(d.id)) ?? [])[0];
      return {
        ...d,
        deprotat: (deprotatByApex.get(Number(d.id)) ?? []).map((row) => ({
          denumli: row.denumli,
          hdeparte: row.hdeparte,
          harrrete: row.harrrete,
        })),
        denumli: dp?.denumli ?? null,
        subMatric: dp?.subMatric ?? null,
        subMatric1: dp?.subMatric1 ?? null,
      };
    });

    const withAgents = await this.enrichWithAgents(enriched);
    return this.enrichWithDenomli(withAgents);
  }

  private async enrichWithAgents<
    T extends {
      matric?: number | null;
      matric1?: number | null;
      subMatric?: number | null;
      subMatric1?: number | null;
    },
  >(rows: T[]) {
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
      subAgent:
        row.subMatric != null
          ? (byMatric.get(String(row.subMatric)) ?? null)
          : null,
      subAgent1:
        row.subMatric1 != null
          ? (byMatric.get(String(row.subMatric1)) ?? null)
          : null,
    }));
  }

  async getSummary(scope?: Scope): Promise<DepartSummaryDto[]> {
    const center = scopedCenter(scope);
    const query = this.repo
      .createQueryBuilder('d')
      .select([
        'd.deccent AS "deccent"',
        'd.decagenc AS "decagenc"',
        'd.decserv AS "decserv"',
        'd.dedated AS "dedated"',
        'd.matric AS "matric"',
        'd.matric1 AS "matric1"',
      ]);
    if (center) {
      query.andWhere(
        'd.deccent = :scopeCent AND d.decagenc = :scopeAgenc',
        { scopeCent: center.deccent, scopeAgenc: center.decagenc },
      );
    }
    const raw = await query.getRawMany<Record<string, unknown>>();

    return raw.map((row) => ({
      deccent: Number(row.deccent),
      decagenc: Number(row.decagenc),
      decserv: Number(row.decserv),
      dedated: String(row.dedated ?? ''),
      matric: row.matric != null ? Number(row.matric) : null,
      matric1: row.matric1 != null ? Number(row.matric1) : null,
    }));
  }

  async getSelectedFields(fields: string[], dateYmd?: string, scope?: Scope) {
    const safeFields = fields.filter((f) => ALLOWED_FIELDS.includes(f));
    if (safeFields.length === 0) {
      throw new BadRequestException('Aucun champ valide fourni');
    }

    const date = parseOptionalDate(dateYmd);
    const center = scopedCenter(scope);
    const departFields = safeFields.filter(
      (f) => !DEPROTAT_FIELDS.includes(f as any),
    );
    const needDeprotat = safeFields.some((f) =>
      DEPROTAT_FIELDS.includes(f as any),
    );

    let departs: Depart[];
    if (departFields.length > 0) {
      const query = this.repo
        .createQueryBuilder('d')
        .select([...new Set(['d.id', ...departFields.map((f) => `d.${f}`)])]);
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
        query.where(
          'd.deccent = :scopeCent AND d.decagenc = :scopeAgenc',
          { scopeCent: center.deccent, scopeAgenc: center.decagenc },
        );
      }
      departs = await query.getMany();
    } else {
      const where: Record<string, unknown> = center
        ? { deccent: center.deccent, decagenc: center.decagenc }
        : {};
      if (date) {
        departs = await this.repo.find({
          where: [
            { ...where, dedated: toOrdsDate(date) },
            { ...where, dedated: date },
          ],
        });
      } else {
        departs = await this.repo.find({ where });
      }
    }

    if (!needDeprotat) {
      return this.enrichWithAgents(departs);
    }

    const idApexes = departs.map((d) => Number(d.id));
    const deprotatRows =
      idApexes.length > 0
        ? await this.deprotatRepo.find({ where: { idapex: In(idApexes) } })
        : [];

    const deprotatByApex = new Map<number, Deprotat[]>();
    for (const row of deprotatRows) {
      if (row.idapex == null) continue;
      const list = deprotatByApex.get(row.idapex) ?? [];
      list.push(row);
      deprotatByApex.set(row.idapex, list);
    }

    const enriched = departs.map((d) => {
      const dp = (deprotatByApex.get(Number(d.id)) ?? [])[0];
      return {
        ...d,
        denumli: dp?.denumli ?? null,
        hdeparte: dp?.hdeparte ?? null,
        harrrete: dp?.harrrete ?? null,
        subMatric: dp?.subMatric ?? null,
        subMatric1: dp?.subMatric1 ?? null,
      };
    });

    const withAgents = await this.enrichWithAgents(enriched);
    return this.enrichWithDenomli(withAgents);
  }

  private async enrichWithDenomli<T extends { denumli?: string | null }>(
    rows: T[],
  ): Promise<Array<T & { denomli: string | null }>> {
    const denumlis = [
      ...new Set(
        rows.map((r) => r.denumli).filter((d): d is string => d != null),
      ),
    ];
    if (denumlis.length === 0)
      return rows as Array<T & { denomli: string | null }>;

    const pairs = await this.lineService.getDenomliByDenumli(denumlis);
    const map = new Map(pairs.map((p) => [p.denumli, p.denomli]));

    return rows.map((row) => ({
      ...row,
      denomli: (row.denumli != null ? map.get(row.denumli) : null) ?? null,
    }));
  }

  async syncFromApi(dateYmd?: string): Promise<Depart[]> {
    const items = await this.fetchFromApi(dateYmd);
    const mapped = items
      .filter((item) => item.id != null && item.id !== '')
      .map((item) => ({ ...item }) as unknown as Depart);
    return this.repo.save(mapped);
  }
}
