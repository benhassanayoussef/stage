import {
  Injectable,
  Logger,
  HttpException,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import { Agent } from './entities/agent.entity';
import { CreateAgentDto } from './dto/create-agent.dto';
import { UpdateAgentDto } from './dto/update-agent.dto';
import { SituAgentsService } from '../situ-agents/situ-agents.service';
import { DrFoncAgService } from '../dr-fonc-ag/dr-fonc-ag.service';
import { DrFonctService } from '../dr-fonct/dr-fonct.service';
import { Scope, scopedCenter } from '../common/scope.util';

const DEFAULT_API_URL = 'http://197.3.5.106:9280/ords/ti/stage/dragents';

const ALLOWED_FIELDS = [
  'matric',
  'nom',
  'prenom',
  'numtel',
  'numtel2',
  'deccent',
  'decagenc',
  'cdfonc',
  'lbfonc',
];

function toSafeString(value: unknown, maxLength: number): string | null {
  if (value == null) return null;
  const text = String(value);
  return text.length > maxLength ? text.slice(0, maxLength) : text;
}

function toSafeMatric(value: unknown): number | null {
  if (value == null || value === '') return null;
  const matric = Number(value);
  return Number.isNaN(matric) ? null : matric;
}

interface SyncAgentRow {
  matric: number;
  nom: string | undefined;
  prenom: string | undefined;
  numtel: string | undefined;
  numtel2: string | undefined;
}

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);

  constructor(
    private readonly http: HttpService,
    @InjectRepository(Agent)
    private readonly repo: Repository<Agent>,
    private readonly situAgentsService: SituAgentsService,
    private readonly drFoncAgService: DrFoncAgService,
    private readonly drFonctService: DrFonctService,
  ) {}

  async fetchFromApi() {
    const apiUrl = process.env.AGENT_API_URL ?? DEFAULT_API_URL;
    const all: any[] = [];
    let offset = 0;
    for (;;) {
      try {
        const { data } = await firstValueFrom(
          this.http.get(apiUrl, { params: { limit: 1000, offset } }),
        );
        const items = data.items ?? [];
        all.push(...items);
        if (!data.hasMore) break;
        offset += items.length;
      } catch (err) {
        this.logger.error(`Erreur appel API ORDS agent (${apiUrl})`, err);
        const status = (err as { response?: { status?: number } }).response
          ?.status;
        if (status === 404) {
          throw new HttpException(
            'Source des agents introuvable (HTTP 404) — vérifiez l’URL de l’API ORDS.',
            502,
          );
        }
        throw new HttpException('Impossible de récupérer les données', 502);
      }
    }
    return all;
  }

  async getAll() {
    const agents = await this.repo.find({
      select: {
        matric: true,
        nom: true,
        prenom: true,
        numtel: true,
        numtel2: true,
      },
    });
    const matrics = agents.map((a) => a.matric);

    const centerAgency =
      await this.situAgentsService.getCenterAgencyByMatric(matrics);
    const byMatric = new Map(centerAgency.map((c) => [c.matric, c]));

    const cdfoncByMatric = new Map(
      (await this.drFoncAgService.getCdfoncByMatric(matrics)).map((c) => [
        c.matric,
        c.cdfonc,
      ]),
    );
    const cdfoncs = [
      ...new Set(
        [...cdfoncByMatric.values()].filter((c): c is string => c != null),
      ),
    ];
    const lbfoncByCdfonc = new Map(
      (await this.drFonctService.getLbfoncByCdfonc(cdfoncs)).map((l) => [
        l.cdfonc,
        l.lbfonc,
      ]),
    );

    return agents.map((agent) => {
      const cdfonc = cdfoncByMatric.get(agent.matric) ?? null;
      return {
        ...agent,
        deccent: byMatric.get(agent.matric)?.deccent ?? null,
        decagenc: byMatric.get(agent.matric)?.decagenc ?? null,
        cdfonc,
        lbfonc: cdfonc != null ? (lbfoncByCdfonc.get(cdfonc) ?? null) : null,
      };
    });
  }

  async getIdentity() {
    return this.repo.find({
      select: {
        matric: true,
        nom: true,
        prenom: true,
      },
    });
  }

  async getSelectedFields(
    fields: string[],
    deccent?: number,
    decagenc?: number,
  ) {
    const DB_FIELDS = ['matric', 'nom', 'prenom', 'numtel', 'numtel2'];
    const ENRICHED_FIELDS = ['deccent', 'decagenc', 'cdfonc', 'lbfonc'];
    const safeFields = fields.filter((f) => ALLOWED_FIELDS.includes(f));
    const dbFields = safeFields.filter((f) => DB_FIELDS.includes(f));
    if (safeFields.length === 0 || dbFields.length === 0) {
      throw new BadRequestException('Aucun champ valide fourni');
    }
    const needEnrich =
      deccent != null ||
      decagenc != null ||
      safeFields.some((f) => ENRICHED_FIELDS.includes(f));

    const rows = await this.repo
      .createQueryBuilder('d')
      .select(dbFields.map((f) => `d.${f}`))
      .getMany();

    if (!needEnrich) {
      return rows;
    }

    const matrics = rows
      .map((row) => (row as { matric?: number }).matric)
      .filter((m): m is number => typeof m === 'number');
    const byMatric = new Map(
      (await this.situAgentsService.getCenterAgencyByMatric(matrics)).map(
        (c) => [c.matric, c],
      ),
    );

    const cdfoncByMatric = new Map(
      (await this.drFoncAgService.getCdfoncByMatric(matrics)).map((c) => [
        c.matric,
        c.cdfonc,
      ]),
    );
    const cdfoncs = [
      ...new Set(
        [...cdfoncByMatric.values()].filter((c): c is string => c != null),
      ),
    ];
    const lbfoncByCdfonc = new Map(
      (await this.drFonctService.getLbfoncByCdfonc(cdfoncs)).map((l) => [
        l.cdfonc,
        l.lbfonc,
      ]),
    );

    return rows
      .map((row) => {
        const matric = (row as { matric?: number }).matric ?? -1;
        const cdfonc = cdfoncByMatric.get(matric) ?? null;
        return {
          ...row,
          deccent: byMatric.get(matric)?.deccent ?? null,
          decagenc: byMatric.get(matric)?.decagenc ?? null,
          cdfonc,
          lbfonc: cdfonc != null ? (lbfoncByCdfonc.get(cdfonc) ?? null) : null,
        };
      })
      .filter(
        (row) =>
          deccent == null ||
          decagenc == null ||
          (row.deccent === deccent && row.decagenc === decagenc),
      );
  }

  async syncFromApi() {
    const items = await this.fetchFromApi();
    const rows: SyncAgentRow[] = items
      .map((item: any) => ({
        matric: toSafeMatric(item.matric),
        nom: toSafeString(item.nom, 100) ?? undefined,
        prenom: toSafeString(item.prenom, 100) ?? undefined,
        numtel: toSafeString(item.numtel, 20) ?? undefined,
        numtel2: toSafeString(item.numtel2, 20) ?? undefined,
      }))
      .filter((row): row is SyncAgentRow => row.matric != null);
    return this.repo.upsert(rows, ['matric']);
  }

  async create(dto: CreateAgentDto): Promise<Agent> {
    return this.repo.save(this.repo.create(dto));
  }

  async findAll(): Promise<Agent[]> {
    return this.repo.find();
  }

  async findOne(id: string): Promise<Agent> {
    const agent = await this.repo.findOne({ where: { matric: Number(id) } });
    if (!agent) throw new NotFoundException(`Agent ${id} not found`);
    return agent;
  }

  async update(id: string, dto: UpdateAgentDto, scope?: Scope): Promise<Agent> {
    const center = scopedCenter(scope);
    if (center) {
      const matches = await this.situAgentsService.getCenterAgencyByMatric([
        Number(id),
      ]);
      const inScope = matches.some(
        (m) => m.deccent === center.deccent && m.decagenc === center.decagenc,
      );
      if (!inScope) {
        throw new ForbiddenException(
          'Agents can only be updated within your center and agency',
        );
      }
    }
    await this.repo.update({ matric: Number(id) }, dto);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.repo.delete({ matric: Number(id) });
  }
}
