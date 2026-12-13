import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('SituAgent')
export class SituAgents {
  @PrimaryColumn({ name: 'matric', type: 'int' })
  matric!: number;

  @PrimaryColumn({ name: 'journee', type: 'timestamp' })
  journee!: Date;

  @Column({ name: 'prenom', type: 'varchar', length: 100, nullable: true })
  prenom!: string | null;

  @Column({ name: 'nom', type: 'varchar', length: 100, nullable: true })
  nom!: string | null;

  @Column({ name: 'daterec', type: 'timestamp', nullable: true })
  daterec!: Date | null;

  @Column({ name: 'datnais', type: 'timestamp', nullable: true })
  datnais!: Date | null;

  @Column({
    name: 'age',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
  })
  age!: number | null;

  @Column({ name: 'sitfam', type: 'varchar', length: 5, nullable: true })
  sitfam!: string | null;

  @Column({ name: 'nenfant', type: 'int', nullable: true })
  nenfant!: number | null;

  @Column({ name: 'cdcateg', type: 'varchar', length: 10, nullable: true })
  cdcateg!: string | null;

  @Column({ name: 'dat_cat', type: 'timestamp', nullable: true })
  dat_cat!: Date | null;

  @Column({ name: 'cdgrade', type: 'varchar', length: 10, nullable: true })
  cdgrade!: string | null;

  @Column({ name: 'dat_grad', type: 'timestamp', nullable: true })
  dat_grad!: Date | null;

  @Column({ name: 'cdechel', type: 'int', nullable: true })
  cdechel!: number | null;

  @Column({ name: 'dat_echel', type: 'timestamp', nullable: true })
  dat_echel!: Date | null;

  @Column({ name: 'cdchlon', type: 'int', nullable: true })
  cdchlon!: number | null;

  @Column({ name: 'dat_lonag', type: 'timestamp', nullable: true })
  dat_lonag!: Date | null;

  @Column({ name: 'cdstatu', type: 'varchar', length: 10, nullable: true })
  cdstatu!: string | null;

  @Column({ name: 'dat_eff', type: 'timestamp', nullable: true })
  dat_eff!: Date | null;

  @Column({ name: 'cdposte', type: 'varchar', length: 10, nullable: true })
  cdposte!: string | null;

  @Column({ name: 'dat_aff', type: 'timestamp', nullable: true })
  dat_aff!: Date | null;

  @Column({ name: 'cdtyprep', type: 'varchar', length: 10, nullable: true })
  cdtyprep!: string | null;

  @Column({ name: 'cdfonc', type: 'varchar', length: 10, nullable: true })
  cdfonc!: string | null;

  @Column({ name: 'dat_fonct', type: 'timestamp', nullable: true })
  dat_fonct!: Date | null;

  @Column({ name: 'cdcollege', type: 'varchar', length: 10, nullable: true })
  cdcollege!: string | null;

  @Column({ name: 'dat_collag', type: 'timestamp', nullable: true })
  dat_collag!: Date | null;

  @Column({ name: 'deccent', type: 'int', nullable: true })
  deccent!: number | null;

  @Column({ name: 'decagenc', type: 'int', nullable: true })
  decagenc!: number | null;

  @Column({ name: 'jour1', type: 'varchar', length: 5, nullable: true })
  jour1!: string | null;

  @Column({ name: 'dat_eff_rh', type: 'timestamp', nullable: true })
  dat_eff_rh!: Date | null;

  @Column({ name: 'cdnatcat', type: 'int', nullable: true })
  cdnatcat!: number | null;

  @Column({ name: 'cod_act', type: 'varchar', length: 10, nullable: true })
  cod_act!: string | null;

  @Column({ name: 'chef_fam', type: 'varchar', length: 5, nullable: true })
  chef_fam!: string | null;

  @Column({ name: 'codsoc', type: 'varchar', length: 10, nullable: true })
  codsoc!: string | null;

  @Column({ name: 'noassg', type: 'varchar', length: 5, nullable: true })
  noassg!: string | null;

  @Column({ name: 'n_cin', type: 'varchar', length: 20, nullable: true })
  n_cin!: string | null;
}
