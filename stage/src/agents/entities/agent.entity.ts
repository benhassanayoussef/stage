import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('agent')
export class Agent {
  // NOTE: la source contient au moins un enregistrement avec matric = null.
  // Une clé primaire ne peut pas être null : il faut soit filtrer ces lignes
  // à l'import, soit générer un matricule de remplacement avant insertion.
  @PrimaryColumn({ type: 'int' })
  matric!: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  cdnivau?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  cdquali?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  cdcessa?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  cdville?: string;
  @Column({ type: 'varchar', length: 100, nullable: true })
  nom?: string;
  @Column({ type: 'varchar', length: 100, nullable: true })
  prenom?: string;
  @Column({ type: 'varchar', length: 5, nullable: true })
  sexe?: string;
  @Column({ type: 'varchar', length: 30, nullable: true })
  datnais?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  regime?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  chefdfa?: string;
  @Column({ type: 'int', nullable: true })
  nenfant?: number;
  @Column({ type: 'varchar', length: 100, nullable: true })
  nomdjf?: string;
  @Column({ type: 'varchar', length: 50, nullable: true })
  nation?: string;
  @Column({ type: 'varchar', length: 100, nullable: true })
  lieu_dn?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  n_cin?: string;
  @Column({ type: 'varchar', length: 30, nullable: true })
  datecin?: string;
  @Column({ type: 'varchar', length: 100, nullable: true })
  lieucin?: string;
  @Column({ type: 'varchar', length: 255, nullable: true })
  adress1?: string;
  @Column({ type: 'varchar', length: 255, nullable: true })
  adress2?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  cdpost?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  numtel?: string;
  @Column({ type: 'varchar', length: 30, nullable: true })
  daterec?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  jr_rep1?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  jr_rep2?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  alloc?: string;
  @Column({ type: 'varchar', length: 100, nullable: true })
  conjoin?: string;
  @Column({ type: 'varchar', length: 30, nullable: true })
  date_nc?: string;
  @Column({ type: 'varchar', length: 100, nullable: true })
  profcon?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  couple?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  matconj?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  permidc?: string;
  @Column({ type: 'varchar', length: 30, nullable: true })
  datepdc?: string;
  @Column({ type: 'varchar', length: 255, nullable: true })
  obs_pdc?: string;
  @Column({ type: 'varchar', length: 255, nullable: true })
  resumcv?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  militaire?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  nja?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  adh_fas?: string;
  @Column({ type: 'varchar', length: 30, nullable: true })
  dat_fas?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  indic1?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  indic2?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  valide_agent?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  indic3?: string;
  @Column({ type: 'varchar', length: 30, nullable: true })
  dat_ces?: string;
  @Column({ type: 'varchar', length: 255, nullable: true })
  observ?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  val_cessa?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  situation?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  sitfam?: string;
  @Column({ type: 'varchar', length: 255, nullable: true })
  identite?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  benefi_agent?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  benefi_ag?: string;
  @Column({ type: 'varchar', length: 30, nullable: true })
  dedatef?: string;
  @Column({ type: 'varchar', length: 255, nullable: true })
  motpass?: string;
  @Column({ type: 'varchar', length: 255, nullable: true })
  adress_fr?: string;
  @Column({ type: 'varchar', length: 20, nullable: true })
  nbr_enf?: number;
  @Column({ type: 'varchar', length: 100, nullable: true })
  prenom_pr?: string;
  @Column({ type: 'varchar', length: 100, nullable: true })
  prenom_mere?: string;
  @Column({ type: 'text', nullable: true })
  photo?: string;
  @Column({ type: 'varchar', length: 30, nullable: true })
  datexppdc?: string;
  @Column({ type: 'varchar', length: 30, nullable: true })
  numpermi?: string;
  @Column({ type: 'int', nullable: true })
  bon_resto?: number;
  @Column({ type: 'varchar', length: 20, nullable: true })
  numtel2?: string;
}
